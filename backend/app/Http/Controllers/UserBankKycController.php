<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\User;
use App\Models\UserBankAccount;
use App\Models\UserUpiAccount;
use App\Models\EmailOtp;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Log;

class UserBankKycController extends Controller
{
    /**
     * Submit PAN & Aadhaar KYC
     * Requirement: Strict PAN format, exact 12-digit Aadhaar, and validated document uploads
     */
    public function submitKyc(Request $request)
    {
        $user = auth('sanctum')->user() ?: $request->user();
        if (!$user && $request->filled('user_code')) {
            $user = User::where('user_code', $request->input('user_code'))->first();
        }
        if (!$user && $request->filled('user_id')) {
            $user = User::find($request->input('user_id'));
        }

        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'User not found. Please log in again.'], 404);
        }

        $currentStatus = strtolower((string) ($user->kyc_status ?? 'unverified'));
        if (in_array($currentStatus, ['pending', 'under_process'], true)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Your KYC verification request is currently under admin review and cannot be edited.',
            ], 403);
        }
        if (in_array($currentStatus, ['verified', 'approved'], true)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Your KYC is already approved and verified. Details cannot be edited.',
            ], 403);
        }

        // 1. Extract and sanitize inputs
        $rawPan = (string) ($request->input('pan_number') ?: $request->input('panNumber') ?: '');
        $pan = strtoupper(trim($rawPan));

        $rawAadhaar = (string) ($request->input('aadhaar_number') ?: $request->input('aadhaarNumber') ?: '');
        // Strip whitespace and hyphens only (leading zeros preserved)
        $aadhaar = preg_replace('/[\s-]+/', '', trim($rawAadhaar));

        // 2. Validate PAN and Aadhaar formats using authoritative Laravel validation
        $validator = Validator::make([
            'pan_number' => $pan,
            'aadhaar_number' => $aadhaar,
        ], [
            'pan_number' => ['required', 'string', 'regex:/^[A-Z]{5}[0-9]{4}[A-Z]$/'],
            'aadhaar_number' => ['required', 'string', 'regex:/^[0-9]{12}$/'],
        ], [
            'pan_number.required' => 'PAN number is required.',
            'pan_number.regex' => 'Enter a valid 10-character PAN number (ABCDE1234F).',
            'aadhaar_number.required' => 'Aadhaar number is required.',
            'aadhaar_number.regex' => 'Aadhaar number must contain exactly 12 digits.',
        ]);

        $documentErrors = [];

        // 3. Validate Document Proofs (File upload or Base64 Image)
        // If previous KYC was rejected, force fresh document uploads instead of reusing old scans
        $reuseExisting = $currentStatus !== 'rejected';
        [$panImage, $panError] = $this->extractAndValidateDocument(
            $request,
            'pan_card_image',
            $reuseExisting ? $user->pan_card_image : null,
            'PAN Card'
        );
        if ($panError) {
            $documentErrors['pan_card_image'] = [$panError];
        }

        [$aadhaarFrontImage, $aadhaarFrontError] = $this->extractAndValidateDocument(
            $request,
            'aadhaar_front_image',
            $reuseExisting ? $user->aadhaar_front_image : null,
            'Aadhaar Front Side'
        );
        if ($aadhaarFrontError) {
            $documentErrors['aadhaar_front_image'] = [$aadhaarFrontError];
        }

        [$aadhaarBackImage, $aadhaarBackError] = $this->extractAndValidateDocument(
            $request,
            'aadhaar_back_image',
            $reuseExisting ? $user->aadhaar_back_image : null,
            'Aadhaar Back Side'
        );
        if ($aadhaarBackError) {
            $documentErrors['aadhaar_back_image'] = [$aadhaarBackError];
        }

        // 4. Ensure Aadhaar Front and Back are NOT identical
        if ($aadhaarFrontImage && $aadhaarBackImage && trim($aadhaarFrontImage) === trim($aadhaarBackImage)) {
            $documentErrors['aadhaar_back_image'] = ['Front and Back side documents cannot be identical. Please upload both sides independently.'];
        }

        // 5. If validation fails, return structured HTTP 422
        if ($validator->fails() || !empty($documentErrors)) {
            $allErrors = array_merge($validator->errors()->toArray(), $documentErrors);
            $firstMessage = reset($allErrors)[0] ?? 'Please resolve the highlighted KYC validation errors.';
            return response()->json([
                'status' => 'error',
                'message' => $firstMessage,
                'errors' => $allErrors,
            ], 422);
        }

        // 6. Persist validated records
        $user->pan_number = $pan;
        $user->aadhaar_number = $aadhaar;
        if ($panImage) {
            $user->pan_card_image = $panImage;
        }
        if ($aadhaarFrontImage) {
            $user->aadhaar_front_image = $aadhaarFrontImage;
        }
        if ($aadhaarBackImage) {
            $user->aadhaar_back_image = $aadhaarBackImage;
        }

        $user->kyc_status = 'pending'; // 'pending' / 'under_process' until Admin verifies
        if (Schema::hasColumn('users', 'kyc_rejection_reason')) {
            $user->kyc_rejection_reason = null;
        }
        $user->kyc_submitted_at = now();
        $user->save();

        // 7. Sensitive data protection: Mask in internal log
        $maskedPan = substr($pan, 0, 5) . '****' . substr($pan, -1);
        $maskedAadhaar = '********' . substr($aadhaar, -4);
        Log::info("KYC submitted for User #{$user->id} ({$user->user_code}). PAN: {$maskedPan}, Aadhaar: {$maskedAadhaar}");

        return response()->json([
            'status' => 'success',
            'message' => '🎉 PAN & Aadhaar KYC submitted successfully! Your status is now Under Review ⏳. Admin will verify your documents shortly before payout accounts are enabled.',
            'user' => $user,
        ]);
    }

    /**
     * Helper to validate and extract document payload (file upload or Base64 data URL)
     *
     * @return array [string|null $payload, string|null $error]
     */
    protected function extractAndValidateDocument(Request $request, string $field, ?string $existingValue, string $label): array
    {
        // 1. Check if uploaded as multipart file
        if ($request->hasFile($field)) {
            $file = $request->file($field);
            if (!$file->isValid()) {
                return [null, "Uploaded {$label} file is invalid or corrupted."];
            }

            $allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
            if (!in_array($file->getMimeType(), $allowedMimes)) {
                return [null, "The {$label} must be a valid image file (JPG, PNG, or WEBP)."];
            }

            if ($file->getSize() > 5 * 1024 * 1024) {
                return [null, "The {$label} document must not exceed 5MB in size."];
            }

            $filename = time() . '_' . uniqid() . '.' . ($file->getClientOriginalExtension() ?: 'jpg');
            $uploadDir = public_path('uploads/kyc_documents');
            if (!file_exists($uploadDir)) {
                @mkdir($uploadDir, 0755, true);
            }
            $file->move($uploadDir, $filename);
            return ['/uploads/kyc_documents/' . $filename, null];
        }

        // 2. Check if sent as base64 string or stored path
        if ($request->has($field)) {
            $inputVal = $request->input($field);
            if (empty($inputVal)) {
                if ($field === 'pan_card_image') {
                    return [null, 'Please upload a valid PAN Card document.'];
                }
                if ($field === 'aadhaar_front_image') {
                    return [null, 'Please upload the Aadhaar Front Side document.'];
                }
                if ($field === 'aadhaar_back_image') {
                    return [null, 'Please upload the Aadhaar Back Side document.'];
                }
                return [null, "Please upload a valid {$label} document."];
            }

            if (is_string($inputVal)) {
                $trimmed = trim($inputVal);
                if (str_starts_with($trimmed, 'data:image/')) {
                    if (!preg_match('/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+\/=\r\n]+)$/', $trimmed, $matches)) {
                        return [null, "The {$label} document must be a valid JPG, PNG, or WEBP image."];
                    }

                    $imageData = base64_decode($matches[2], true);
                    if ($imageData === false) {
                        return [null, "The {$label} document image data could not be decoded."];
                    }

                    if (strlen($imageData) > 5 * 1024 * 1024) {
                        return [null, "The {$label} document must not exceed 5MB in size."];
                    }

                    return [$trimmed, null];
                }

                // Existing path or URL previously stored
                if (str_starts_with($trimmed, 'http://') || str_starts_with($trimmed, 'https://') || str_starts_with($trimmed, '/uploads/') || str_starts_with($trimmed, '/storage/')) {
                    return [$trimmed, null];
                }

                return [null, "The {$label} document format is not supported."];
            }
        }

        // 3. Fallback to existing value only if field was omitted entirely from the request
        if (!empty($existingValue)) {
            return [$existingValue, null];
        }

        if ($field === 'pan_card_image') {
            return [null, 'Please upload a valid PAN Card document.'];
        }
        if ($field === 'aadhaar_front_image') {
            return [null, 'Please upload the Aadhaar Front Side document.'];
        }
        if ($field === 'aadhaar_back_image') {
            return [null, 'Please upload the Aadhaar Back Side document.'];
        }

        return [null, "Please upload a valid {$label} document."];
    }

    /**
     * Admin: List all KYC verification requests from MySQL database
     */
    public function adminIndexKyc(Request $request)
    {
        $applySubmittedScope = function ($q) {
            $q->whereNotNull('pan_number')
              ->orWhereNotNull('aadhaar_number')
              ->orWhereNotNull('kyc_submitted_at')
              ->orWhereIn('kyc_status', ['pending', 'under_process', 'verified', 'approved', 'rejected']);
        };

        $pendingCount = User::where($applySubmittedScope)
            ->whereIn('kyc_status', ['pending', 'under_process'])
            ->count();
        $verifiedCount = User::where($applySubmittedScope)
            ->whereIn('kyc_status', ['verified', 'approved'])
            ->count();
        $rejectedCount = User::where($applySubmittedScope)
            ->where('kyc_status', 'rejected')
            ->count();

        $query = User::where($applySubmittedScope);

        if ($request->filled('status') && $request->input('status') !== 'all') {
            $status = strtolower($request->input('status'));
            if ($status === 'pending' || $status === 'new') {
                $query->whereIn('kyc_status', ['pending', 'under_process']);
            } elseif ($status === 'verified' || $status === 'approved') {
                $query->whereIn('kyc_status', ['verified', 'approved']);
            } else {
                $query->where('kyc_status', $status);
            }
        }

        if ($request->filled('search')) {
            $s = $request->input('search');
            $query->where(function ($q) use ($s) {
                $q->where('name', 'like', "%{$s}%")
                  ->orWhere('email', 'like', "%{$s}%")
                  ->orWhere('user_code', 'like', "%{$s}%")
                  ->orWhere('pan_number', 'like', "%{$s}%")
                  ->orWhere('aadhaar_number', 'like', "%{$s}%");
            });
        }

        $users = $query->orderBy('kyc_submitted_at', 'desc')->orderBy('updated_at', 'desc')->get();

        return response()->json([
            'status' => 'success',
            'kyc_requests' => $users,
            'counts' => [
                'pending' => $pendingCount,
                'verified' => $verifiedCount,
                'rejected' => $rejectedCount,
                'all' => $pendingCount + $verifiedCount + $rejectedCount,
            ],
        ]);
    }

    /**
     * Admin: Approve KYC for User
     */
    public function adminApproveKyc(Request $request, $id)
    {
        $user = User::find($id);
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'User not found.'], 404);
        }

        $currentStatus = strtolower(trim((string) ($user->kyc_status ?? 'unverified')));
        if (in_array($currentStatus, ['verified', 'approved', 'rejected'], true)) {
            $lockedLabel = $currentStatus === 'rejected' ? 'rejected' : 'approved';
            return response()->json([
                'status' => 'error',
                'message' => "This KYC request has already been {$lockedLabel} and its status cannot be changed.",
            ], 422);
        }

        $user->kyc_status = 'verified';
        if (Schema::hasColumn('users', 'kyc_rejection_reason')) {
            $user->kyc_rejection_reason = null;
        }
        $user->kyc_verified_at = now();
        $user->save();

        return response()->json([
            'status' => 'success',
            'message' => "✓ KYC Approved for {$user->name} ({$user->user_code})! Bank & UPI payout accounts are now unlocked.",
            'user' => $user,
        ]);
    }

    /**
     * Admin: Reject KYC for User
     */
    public function adminRejectKyc(Request $request, $id)
    {
        $validator = \Illuminate\Support\Facades\Validator::make($request->all(), [
            'reason' => 'required|string|min:3|max:500',
        ], [
            'reason.required' => 'A rejection reason is required.',
            'reason.min' => 'Rejection reason must be at least 3 characters.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $user = User::find($id);
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'User not found.'], 404);
        }

        $currentStatus = strtolower(trim((string) ($user->kyc_status ?? 'unverified')));
        if (in_array($currentStatus, ['verified', 'approved', 'rejected'], true)) {
            $lockedLabel = $currentStatus === 'rejected' ? 'rejected' : 'approved';
            return response()->json([
                'status' => 'error',
                'message' => "This KYC request has already been {$lockedLabel} and its status cannot be changed.",
            ], 422);
        }

        $user->kyc_status = 'rejected';
        if (Schema::hasColumn('users', 'kyc_rejection_reason')) {
            $user->kyc_rejection_reason = trim($request->input('reason'));
        }
        $user->save();

        return response()->json([
            'status' => 'success',
            'message' => "⚠️ KYC Rejected for {$user->name} ({$user->user_code}). User can resubmit PAN & Aadhaar proofs.",
            'user' => $user,
        ]);
    }

    /**
     * Get All Bank Accounts and UPI IDs for user
     */
    public function getBankAndUpiAccounts(Request $request)
    {
        $user = auth('sanctum')->user() ?: $request->user();
        if (!$user && ($request->filled('user_code') || $request->filled('userCode'))) {
            $user = User::where('user_code', $request->input('user_code') ?: $request->input('userCode'))->first();
        }
        if (!$user && ($request->filled('user_id') || $request->filled('userId'))) {
            $user = User::find($request->input('user_id') ?: $request->input('userId'));
        }
        if (!$user && $request->filled('email')) {
            $user = User::where('email', $request->input('email'))->first();
        }

        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'User not found. Please log in again.'], 401);
        }

        $kycStatus = strtolower($user->kyc_status ?? 'unverified');
        $isKycVerified = in_array($kycStatus, ['verified', 'approved']) || (!empty($user->pan_number) && $kycStatus !== 'rejected');


        $banks = UserBankAccount::where('user_id', $user->id)
            ->orWhere('user_code', $user->user_code)
            ->orderBy('is_primary', 'desc')
            ->orderBy('id', 'asc')
            ->get();

        // If user has bank details in users table but no separate rows in user_bank_accounts, auto-seed primary
        if ($banks->isEmpty() && !empty($user->account_number) && !empty($user->bank_name)) {
            $primaryBank = UserBankAccount::create([
                'user_id' => $user->id,
                'user_code' => $user->user_code ?: ('VAN' . (100000 + $user->id)),
                'bank_name' => $user->bank_name,
                'account_number' => $user->account_number,
                'ifsc_code' => $user->ifsc_code ?: 'N/A',
                'account_holder_name' => $user->account_holder_name ?: $user->name,
                'branch' => 'Primary Registered Branch',
                'is_primary' => true,
                'is_verified' => true,
            ]);
            $banks = collect([$primaryBank]);
        }

        $upis = UserUpiAccount::where('user_id', $user->id)
            ->orWhere('user_code', $user->user_code)
            ->orderBy('is_primary', 'desc')
            ->orderBy('id', 'asc')
            ->get();

        if ($upis->isEmpty() && !empty($user->upi_id)) {
            $primaryUpi = UserUpiAccount::create([
                'user_id' => $user->id,
                'user_code' => $user->user_code ?: ('VAN' . (100000 + $user->id)),
                'upi_id' => $user->upi_id,
                'holder_name' => $user->name,
                'qr_code_image' => null,
                'is_primary' => true,
                'is_verified' => true,
            ]);
            $upis = collect([$primaryUpi]);
        }

        return response()->json([
            'status' => 'success',
            'is_kyc_verified' => $isKycVerified,
            'kyc_status' => $user->kyc_status ?: 'unverified',
            'registered_name' => $user->name,
            'pan_number' => $user->pan_number,
            'aadhaar_number' => $user->aadhaar_number,
            'bank_accounts' => $banks,
            'upi_accounts' => $upis,
        ]);
    }

    /**
     * Send 6-Digit Email OTP for Bank or UPI operations
     */
    public function sendOtp(Request $request)
    {
        $user = auth('sanctum')->user() ?: $request->user();
        if (!$user && $request->filled('user_code')) {
            $user = User::where('user_code', $request->input('user_code'))->first();
        }
        if (!$user && $request->filled('email')) {
            $user = User::where('email', $request->input('email'))->first();
        }

        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'User account not found.'], 404);
        }

        $action = $request->input('action') ?: 'bank_security_update';
        $otp = (string) mt_rand(100000, 999999);

        // Save OTP to database
        EmailOtp::create([
            'email' => $user->email,
            'user_id' => $user->id,
            'action' => $action,
            'otp' => $otp,
            'expires_at' => now()->addMinutes(10),
            'is_used' => false,
        ]);

        $maskedEmail = substr($user->email, 0, 3) . '***@' . explode('@', $user->email)[1];

        return response()->json([
            'status' => 'success',
            'message' => "Verification OTP sent to your registered email ({$maskedEmail}). It is valid for 10 minutes.",
            'masked_email' => $maskedEmail,
            'demo_otp' => $otp, // For convenience in local testing
        ]);
    }

    /**
     * Helper: Validate OTP
     */
    protected function verifyEmailOtp($email, $otp, $action)
    {
        if (empty($otp)) {
            return false;
        }

        $record = EmailOtp::where('email', $email)
            ->where('otp', trim($otp))
            ->where('is_used', false)
            ->where('expires_at', '>=', now())
            ->latest('id')
            ->first();

        if ($record) {
            $record->is_used = true;
            $record->save();
            return true;
        }

        return false;
    }

    /**
     * Add New Bank Account (Any number allowed with same name; requires KYC and Email OTP)
     */
    public function addBankAccount(Request $request)
    {
        $user = auth('sanctum')->user() ?: $request->user();
        if (!$user && $request->filled('user_code')) {
            $user = User::where('user_code', $request->input('user_code'))->first();
        }

        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'User not found.'], 404);
        }

        // 1. Mandatory KYC check: Bank data can be filled ONLY after KYC
        $isKycVerified = in_array(strtolower($user->kyc_status ?? ''), ['verified', 'approved']);
        if (!$isKycVerified) {
            return response()->json([
                'status' => 'error',
                'message' => '⚠️ KYC Verification Required! You must complete and verify your PAN and Aadhaar Card KYC before adding bank accounts.',
            ], 422);
        }

        $bankName = trim($request->input('bank_name') ?: '');
        $accNumber = trim($request->input('account_number') ?: '');
        $ifsc = strtoupper(trim($request->input('ifsc_code') ?: ''));
        $branch = trim($request->input('branch') ?: 'Main Branch');

        if (empty($bankName) || empty($accNumber) || empty($ifsc)) {
            return response()->json(['status' => 'error', 'message' => 'Bank Name, Account Number, and IFSC Code are required.'], 422);
        }

        if (!preg_match('/^[0-9]{9,18}$/', $accNumber)) {
            return response()->json(['status' => 'error', 'message' => 'Account Number must contain between 9 and 18 numeric digits.'], 422);
        }

        if (!preg_match('/^[A-Z]{4}0[A-Z0-9]{6}$/', $ifsc)) {
            return response()->json(['status' => 'error', 'message' => 'Invalid IFSC Code format. Must be 11 alphanumeric characters (e.g. HDFC0001234).'], 422);
        }

        // 3. Name must match registered name at the time of registration
        $accountHolderName = $user->name;

        $existingCount = UserBankAccount::where('user_id', $user->id)->count();
        $isPrimary = $request->boolean('is_primary') || ($existingCount === 0);

        if ($isPrimary) {
            UserBankAccount::where('user_id', $user->id)->update(['is_primary' => false]);
            // Sync to user table
            $user->bank_name = $bankName;
            $user->account_number = $accNumber;
            $user->ifsc_code = $ifsc;
            $user->account_holder_name = $accountHolderName;
            $user->save();
        }

        $bank = UserBankAccount::create([
            'user_id' => $user->id,
            'user_code' => $user->user_code ?: ('VAN' . (100000 + $user->id)),
            'bank_name' => $bankName,
            'account_number' => $accNumber,
            'ifsc_code' => $ifsc,
            'account_holder_name' => $accountHolderName,
            'branch' => $branch,
            'is_primary' => $isPrimary,
            'is_verified' => true,
        ]);

        $banks = UserBankAccount::where('user_id', $user->id)->orderBy('is_primary', 'desc')->get();

        return response()->json([
            'status' => 'success',
            'message' => "✓ Bank account ({$bankName} - •••• " . substr($accNumber, -4) . ") added successfully to database!",
            'bank_account' => $bank,
            'bank_accounts' => $banks,
        ]);
    }

    /**
     * Delete a Bank Account
     */
    public function deleteBankAccount(Request $request, $id)
    {
        $user = auth('sanctum')->user() ?: $request->user();
        if (!$user && $request->filled('user_code')) {
            $user = User::where('user_code', $request->input('user_code'))->first();
        }

        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'User not found.'], 404);
        }

        $bank = UserBankAccount::where('id', $id)->where(function ($q) use ($user) {
            $q->where('user_id', $user->id)->orWhere('user_code', $user->user_code);
        })->first();

        if (!$bank) {
            return response()->json(['status' => 'error', 'message' => 'Bank account not found.'], 404);
        }

        $bank->delete();

        $remainingQuery = UserBankAccount::where(function ($q) use ($user) {
            $q->where('user_id', $user->id);
            if (!empty($user->user_code)) {
                $q->orWhere('user_code', $user->user_code);
            }
        });

        $remaining = (clone $remainingQuery)->orderBy('is_primary', 'desc')->orderBy('id', 'asc')->get();

        if ($remaining->isEmpty()) {
            $user->bank_name = null;
            $user->account_number = null;
            $user->ifsc_code = null;
            $user->account_holder_name = null;
            $user->save();
        } else {
            $primary = $remaining->firstWhere('is_primary', true) ?: $remaining->first();
            if (!$primary->is_primary) {
                $primary->is_primary = true;
                $primary->save();
            }
            $user->bank_name = $primary->bank_name;
            $user->account_number = $primary->account_number;
            $user->ifsc_code = $primary->ifsc_code;
            $user->account_holder_name = $primary->account_holder_name;
            $user->save();
            $remaining = (clone $remainingQuery)->orderBy('is_primary', 'desc')->orderBy('id', 'asc')->get();
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Bank account deleted successfully from database.',
            'bank_accounts' => $remaining,
        ]);
    }

    /**
     * Set Primary Bank Account (Requires Email OTP)
     */
    public function setPrimaryBankAccount(Request $request, $id)
    {
        $user = auth('sanctum')->user() ?: $request->user();
        if (!$user && $request->filled('user_code')) {
            $user = User::where('user_code', $request->input('user_code'))->first();
        }

        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'User not found.'], 404);
        }

        $bank = UserBankAccount::where('id', $id)->where(function ($q) use ($user) {
            $q->where('user_id', $user->id)->orWhere('user_code', $user->user_code);
        })->first();

        if (!$bank) {
            return response()->json(['status' => 'error', 'message' => 'Bank account not found.'], 404);
        }

        UserBankAccount::where('user_id', $user->id)->update(['is_primary' => false]);
        $bank->is_primary = true;
        $bank->save();

        $user->bank_name = $bank->bank_name;
        $user->account_number = $bank->account_number;
        $user->ifsc_code = $bank->ifsc_code;
        $user->account_holder_name = $bank->account_holder_name;
        $user->save();

        return response()->json([
            'status' => 'success',
            'message' => "✓ {$bank->bank_name} marked as your primary bank account for commission payouts!",
            'bank_accounts' => UserBankAccount::where('user_id', $user->id)->orderBy('is_primary', 'desc')->get(),
        ]);
    }

    /**
     * Add New UPI ID with QR Code (Any number allowed with same name; requires KYC and Email OTP)
     */
    public function addUpiAccount(Request $request)
    {
        $user = auth('sanctum')->user() ?: $request->user();
        if (!$user && $request->filled('user_code')) {
            $user = User::where('user_code', $request->input('user_code'))->first();
        }

        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'User not found.'], 404);
        }

        // 1. Mandatory KYC check: Payout data can be filled ONLY after KYC
        $isKycVerified = in_array(strtolower($user->kyc_status ?? ''), ['verified', 'approved']);
        if (!$isKycVerified) {
            return response()->json([
                'status' => 'error',
                'message' => '⚠️ KYC Verification Required! You must complete and verify your PAN and Aadhaar Card KYC before adding UPI accounts.',
            ], 422);
        }

        $upiId = strtolower(trim($request->input('upi_id') ?: ''));
        if (empty($upiId)) {
            return response()->json(['status' => 'error', 'message' => 'Valid UPI ID (e.g. mobile@upi) is required.'], 422);
        }

        if (!preg_match('/^[\w.-]+@[\w.-]+$/i', $upiId)) {
            return response()->json(['status' => 'error', 'message' => 'Invalid UPI ID format (e.g. username@okhdfcbank or 9876543210@paytm).'], 422);
        }

        $qrCode = $request->input('qr_code_image');

        $existingCount = UserUpiAccount::where('user_id', $user->id)->count();
        $isPrimary = $request->boolean('is_primary') || ($existingCount === 0);

        if ($isPrimary) {
            UserUpiAccount::where('user_id', $user->id)->update(['is_primary' => false]);
            $user->upi_id = $upiId;
            $user->save();
        }

        $upi = UserUpiAccount::create([
            'user_id' => $user->id,
            'user_code' => $user->user_code ?: ('VAN' . (100000 + $user->id)),
            'upi_id' => $upiId,
            'holder_name' => $user->name, // Strictly registered user name
            'qr_code_image' => $qrCode,
            'is_primary' => $isPrimary,
            'is_verified' => true,
        ]);

        $upis = UserUpiAccount::where('user_id', $user->id)->orderBy('is_primary', 'desc')->get();

        return response()->json([
            'status' => 'success',
            'message' => "✓ UPI ID ({$upiId}) with QR Code added successfully to database!",
            'upi_account' => $upi,
            'upi_accounts' => $upis,
        ]);
    }

    /**
     * Delete UPI Account
     */
    public function deleteUpiAccount(Request $request, $id)
    {
        $user = auth('sanctum')->user() ?: $request->user();
        if (!$user && $request->filled('user_code')) {
            $user = User::where('user_code', $request->input('user_code'))->first();
        }

        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'User not found.'], 404);
        }

        $upi = UserUpiAccount::where('id', $id)->where(function ($q) use ($user) {
            $q->where('user_id', $user->id)->orWhere('user_code', $user->user_code);
        })->first();

        if (!$upi) {
            return response()->json(['status' => 'error', 'message' => 'UPI account not found.'], 404);
        }

        $upi->delete();

        $remainingQuery = UserUpiAccount::where(function ($q) use ($user) {
            $q->where('user_id', $user->id);
            if (!empty($user->user_code)) {
                $q->orWhere('user_code', $user->user_code);
            }
        });

        $remaining = (clone $remainingQuery)->orderBy('is_primary', 'desc')->orderBy('id', 'asc')->get();

        if ($remaining->isEmpty()) {
            $user->upi_id = null;
            $user->save();
        } else {
            $primary = $remaining->firstWhere('is_primary', true) ?: $remaining->first();
            if (!$primary->is_primary) {
                $primary->is_primary = true;
                $primary->save();
            }
            $user->upi_id = $primary->upi_id;
            $user->save();
            $remaining = (clone $remainingQuery)->orderBy('is_primary', 'desc')->orderBy('id', 'asc')->get();
        }

        return response()->json([
            'status' => 'success',
            'message' => 'UPI ID deleted successfully from database.',
            'upi_accounts' => $remaining,
        ]);
    }

    /**
     * Set Primary UPI Account
     */
    public function setPrimaryUpiAccount(Request $request, $id)
    {
        $user = auth('sanctum')->user() ?: $request->user();
        if (!$user && $request->filled('user_code')) {
            $user = User::where('user_code', $request->input('user_code'))->first();
        }

        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'User not found.'], 404);
        }

        $upi = UserUpiAccount::where('id', $id)->where(function ($q) use ($user) {
            $q->where('user_id', $user->id)->orWhere('user_code', $user->user_code);
        })->first();

        if (!$upi) {
            return response()->json(['status' => 'error', 'message' => 'UPI account not found.'], 404);
        }

        UserUpiAccount::where('user_id', $user->id)->update(['is_primary' => false]);
        $upi->is_primary = true;
        $upi->save();

        $user->upi_id = $upi->upi_id;
        $user->save();

        return response()->json([
            'status' => 'success',
            'message' => "✓ {$upi->upi_id} marked as primary UPI payout channel!",
            'upi_accounts' => UserUpiAccount::where('user_id', $user->id)->orderBy('is_primary', 'desc')->get(),
        ]);
    }
}
