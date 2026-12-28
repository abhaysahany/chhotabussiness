<?php

namespace App\Http\Controllers;

use App\Models\CommissionSetting;
use App\Models\DirectIncome;
use App\Models\LevelIncome;
use App\Models\User;
use App\Models\UserBankAccount;
use App\Models\UserPayout;
use App\Models\UserUpiAccount;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class UserProfileController extends Controller
{
    /**
     * Retrieve authenticated user profile with live database stats
     */
    public function getProfile(Request $request)
    {
        $user = auth('sanctum')->user() ?: $request->user();

        if (!$user) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthenticated.',
            ], 401);
        }

        $userCode = $user->user_code ?: '';

        $directDownlinesCount = User::where(function ($q) use ($user, $userCode) {
            if ($userCode !== '') {
                $q->where('sponsor_id', $userCode);
            }
            if (!empty($user->email)) {
                $q->orWhere('sponsor_id', $user->email);
            }
            $q->orWhere('sponsor_id', (string) $user->id);
        })->count();

        $allowedLevels = CommissionSetting::getAllowedLevelsForUser($user);

        $directIncome = $userCode !== ''
            ? (float) DirectIncome::where('user_code', $userCode)->sum('total_amount')
            : 0.0;
        $levelIncome = $userCode !== ''
            ? (float) LevelIncome::where('user_code', $userCode)->whereIn('level', $allowedLevels)->sum('amount')
            : 0.0;
        $totalIncome = round($directIncome + $levelIncome, 2);

        $paidPayouts = (float) UserPayout::where(function ($q) use ($user, $userCode) {
            $q->where('user_id', $user->id);
            if ($userCode !== '') {
                $q->orWhere('user_code', $userCode);
            }
        })->whereIn('status', ['completed', 'paid'])->sum('net_payable_amount');

        $bankCount = UserBankAccount::where(function ($q) use ($user, $userCode) {
            $q->where('user_id', $user->id);
            if ($userCode !== '') {
                $q->orWhere('user_code', $userCode);
            }
        })->count();
        if ($bankCount === 0 && !empty($user->account_number) && !empty($user->bank_name)) {
            $bankCount = 1;
        }

        $upiCount = UserUpiAccount::where(function ($q) use ($user, $userCode) {
            $q->where('user_id', $user->id);
            if ($userCode !== '') {
                $q->orWhere('user_code', $userCode);
            }
        })->count();
        if ($upiCount === 0 && !empty($user->upi_id)) {
            $upiCount = 1;
        }

        return response()->json([
            'status' => 'success',
            'user' => $user,
            'profile_stats' => [
                'direct_downlines_count' => $directDownlinesCount,
                'direct_income' => $directIncome,
                'level_income' => $levelIncome,
                'total_income' => $totalIncome,
                'total_earnings' => round($paidPayouts + (float) ($user->commission_balance ?? 0), 2),
                'wallet_balance' => round((float) ($user->commission_balance ?? 0), 2),
                'team_volume_bv' => (int) ($user->group_pv ?: 0),
                'rank' => $user->rank ?: 'Member',
                'kyc_status' => strtolower($user->kyc_status ?: 'unverified'),
                'account_status' => strtolower($user->status ?: 'active'),
                'bank_accounts_count' => $bankCount,
                'upi_accounts_count' => $upiCount,
                'member_since' => $user->created_at ? $user->created_at->format('M Y') : null,
            ],
        ]);
    }

    /**
     * Update user personal profile details
     */
    public function updateProfile(Request $request)
    {
        $user = auth('sanctum')->user() ?: $request->user();

        if (!$user) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthenticated.',
            ], 401);
        }

        $validator = Validator::make($request->all(), [
            'name' => 'required|string|min:2|max:100',
            'phone' => 'nullable|digits_between:10,15',
            'dob' => 'nullable|date_format:Y-m-d',
            'gender' => 'nullable|string|in:Male,Female,Other',
            'address' => 'nullable|string|max:500',
            'city' => 'nullable|string|max:100',
            'state' => 'nullable|string|max:100',
            'country' => 'nullable|string|max:100',
            'zip_code' => 'nullable|string|max:20',
            'bio' => 'nullable|string|max:1000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $user->name = trim($request->input('name'));
        if ($request->has('phone')) {
            $user->phone = $request->input('phone') ? trim((string) $request->input('phone')) : null;
        }
        if ($request->has('dob')) {
            $user->dob = $request->input('dob');
        }
        if ($request->has('gender')) {
            $user->gender = $request->input('gender');
        }
        if ($request->has('address')) {
            $user->address = $request->input('address');
        }
        if ($request->has('city')) {
            $user->city = $request->input('city');
        }
        if ($request->has('state')) {
            $user->state = $request->input('state');
        }
        if ($request->has('country')) {
            $user->country = $request->input('country') ?: 'India';
        }
        if ($request->has('zip_code')) {
            $user->zip_code = $request->input('zip_code');
        }
        if ($request->has('bio')) {
            $user->bio = $request->input('bio');
        }

        $user->save();

        return response()->json([
            'status' => 'success',
            'message' => 'Profile updated successfully!',
            'user' => $user->fresh(),
        ]);
    }

    /**
     * Upload and update user profile photo
     */
    public function uploadPhoto(Request $request)
    {
        $user = auth('sanctum')->user() ?: $request->user();

        if (!$user) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthenticated.',
            ], 401);
        }

        $fileKey = $request->hasFile('photo') ? 'photo' : ($request->hasFile('avatar') ? 'avatar' : null);

        if (!$fileKey) {
            return response()->json([
                'status' => 'error',
                'message' => 'Please select an image file to upload (photo or avatar field is required).',
                'errors' => [
                    'photo' => ['Please select an image file.'],
                ],
            ], 422);
        }

        $validator = Validator::make($request->all(), [
            $fileKey => 'required|image|mimes:jpeg,png,jpg,webp|max:5120',
        ], [
            "{$fileKey}.image" => 'The uploaded file must be a valid image.',
            "{$fileKey}.mimes" => 'Allowed image formats are: JPEG, PNG, JPG, WEBP.',
            "{$fileKey}.max" => 'The image size may not exceed 5MB.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $uploadedFile = $request->file($fileKey);

        $uploadDir = public_path('uploads/avatars');
        if (!File::isDirectory($uploadDir)) {
            File::makeDirectory($uploadDir, 0755, true, true);
        }

        // Delete old custom avatar if previously saved in uploads/avatars/
        if (!empty($user->avatar) && str_starts_with($user->avatar, 'uploads/avatars/')) {
            $oldPath = public_path($user->avatar);
            if (File::exists($oldPath)) {
                @File::delete($oldPath);
            }
        }

        $ext = strtolower($uploadedFile->getClientOriginalExtension()) ?: 'png';
        $fileName = 'avatar_' . $user->id . '_' . time() . '_' . substr(uniqid(), 0, 6) . '.' . $ext;
        $uploadedFile->move($uploadDir, $fileName);

        $user->avatar = 'uploads/avatars/' . $fileName;
        $user->save();

        return response()->json([
            'status' => 'success',
            'message' => 'Profile photo updated successfully!',
            'avatar' => $user->avatar,
            'avatar_url' => $user->avatar_url,
            'user' => $user->fresh(),
        ]);
    }

    /**
     * Remove custom profile photo and revert to neutral initials
     */
    public function removePhoto(Request $request)
    {
        $user = auth('sanctum')->user() ?: $request->user();

        if (!$user) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthenticated.',
            ], 401);
        }

        if (!empty($user->avatar) && str_starts_with($user->avatar, 'uploads/avatars/')) {
            $oldPath = public_path($user->avatar);
            if (File::exists($oldPath)) {
                @File::delete($oldPath);
            }
        }

        $user->avatar = null;
        $user->save();

        return response()->json([
            'status' => 'success',
            'message' => 'Profile photo removed successfully.',
            'avatar' => null,
            'avatar_url' => null,
            'user' => $user->fresh(),
        ]);
    }

    /**
     * Publicly retrieve a registered user's profile details by username, slugified name, or user_code.
     * Returns 404 if no registered user matches.
     */
    public function getPublicProfile(Request $request, string $username)
    {
        $rawIdentifier = trim(urldecode($username));
        if ($rawIdentifier === '' || mb_strlen($rawIdentifier) > 120) {
            return response()->json([
                'status' => 'error',
                'found' => false,
                'message' => 'User not found.',
            ], 404);
        }

        $lowerRaw = strtolower($rawIdentifier);
        $slug = Str::slug($rawIdentifier);
        $selectCols = [
            'id',
            'name',
            'email',
            'phone',
            'user_code',
            'avatar',
            'rank',
            'status',
            'kyc_status',
            'city',
            'state',
            'country',
            'location',
            'bio',
            'created_at',
        ];

        $hasUsernameColumn = Schema::hasColumn('users', 'username');
        if ($hasUsernameColumn) {
            $selectCols[] = 'username';
        }

        // 1. Direct lookup on username (if present), user_code, or exact name
        $user = User::select($selectCols)
            ->where(function ($query) use ($hasUsernameColumn, $lowerRaw, $slug) {
                if ($hasUsernameColumn) {
                    $query->whereRaw('LOWER(username) = ?', [$lowerRaw]);
                    if ($slug !== '') {
                        $query->orWhereRaw('LOWER(username) = ?', [$slug]);
                    }
                }
                $query->orWhereRaw('LOWER(user_code) = ?', [$lowerRaw])
                    ->orWhereRaw('LOWER(TRIM(name)) = ?', [$lowerRaw])
                    ->orWhereRaw('LOWER(REPLACE(TRIM(name), " ", "-")) = ?', [$lowerRaw]);
            })
            ->first();

        // 2. Fallback normalized slug matching (handles punctuation/extra spaces/name-code slugs)
        if (!$user && $slug !== '') {
            $user = User::select($selectCols)
                ->orderBy('id')
                ->get()
                ->first(function ($candidate) use ($slug, $hasUsernameColumn) {
                    if ($hasUsernameColumn && !empty($candidate->username) && Str::slug($candidate->username) === $slug) {
                        return true;
                    }
                    if (!empty($candidate->name) && Str::slug($candidate->name) === $slug) {
                        return true;
                    }
                    if (!empty($candidate->name) && !empty($candidate->user_code) && Str::slug($candidate->name . '-' . $candidate->user_code) === $slug) {
                        return true;
                    }
                    return false;
                });
        }

        if (!$user) {
            return response()->json([
                'status' => 'error',
                'found' => false,
                'message' => 'Registered user not found.',
            ], 404);
        }

        $directConnectionsCount = User::where('sponsor_id', $user->user_code)
            ->orWhere('sponsor_id', (string) $user->id)
            ->count();

        $kycStatus = strtolower((string) ($user->kyc_status ?? 'pending'));
        $isKycVerified = in_array($kycStatus, ['verified', 'approved'], true);
        $publicUsername = ($hasUsernameColumn && !empty($user->username))
            ? $user->username
            : (Str::slug($user->name ?: '') ?: $user->user_code);

        $locationParts = array_filter([
            $user->city ? trim($user->city) : null,
            $user->state ? trim($user->state) : null,
            $user->country ? trim($user->country) : null,
        ]);
        $formattedLocation = !empty($locationParts)
            ? implode(', ', $locationParts)
            : ($user->location ? trim($user->location) : null);

        return response()->json([
            'status' => 'success',
            'found' => true,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $publicUsername,
                'user_code' => $user->user_code,
                'avatar_url' => $user->avatar_url,
                'rank' => $user->rank ?: 'Authorized Partner',
                'status' => $user->status ?: 'active',
                'kyc_verified' => $isKycVerified,
                'city' => $user->city,
                'state' => $user->state,
                'country' => $user->country ?: 'India',
                'location' => $formattedLocation,
                'bio' => $user->bio,
                'email_masked' => $this->maskEmail($user->email),
                'phone_masked' => $this->maskPhone($user->phone),
                'direct_connections_count' => $directConnectionsCount,
                'joined_at' => $user->created_at?->toIso8601String(),
                'referral_path' => '/register/' . ($user->user_code ?: $user->id),
            ],
        ]);
    }

    private function maskEmail(?string $email): ?string
    {
        if (empty($email) || !str_contains($email, '@')) {
            return null;
        }
        [$local, $domain] = explode('@', $email, 2);
        $visible = mb_substr($local, 0, min(2, mb_strlen($local)));
        return $visible . str_repeat('*', max(2, mb_strlen($local) - mb_strlen($visible))) . '@' . $domain;
    }

    private function maskPhone(?string $phone): ?string
    {
        if (empty($phone)) {
            return null;
        }
        $digits = preg_replace('/\D+/', '', $phone);
        if (strlen($digits) < 4) {
            return null;
        }
        return str_repeat('*', max(4, strlen($digits) - 4)) . substr($digits, -4);
    }
}
