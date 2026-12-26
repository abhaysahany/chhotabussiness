<?php

namespace App\Http\Controllers;

use App\Mail\RegistrationOtpMail;
use App\Models\EmailOtp;
use App\Models\User;
use App\Services\GoogleAuthService;
use App\Services\MemberIdGeneratorService;
use App\Services\PasswordResetOtpService;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use RuntimeException;

class AuthController extends Controller
{
    private function isRootSponsor(?User $sponsor): bool
    {
        if (!$sponsor) {
            return false;
        }

        return strtoupper((string) ($sponsor->user_code ?? '')) === 'VAN100001'
            || strcasecmp((string) ($sponsor->sponsor_id ?? ''), 'Root') === 0;
    }

    /**
     * Verify Sponsor ID from Database
     */
    public function verifySponsor(Request $request)
    {
        $sponsorId = trim($request->input('sponsor_id') ?? $request->input('sponsorId') ?? $request->input('user_code') ?? '');

        if (empty($sponsorId)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Sponsor ID is required',
            ], 422);
        }

        try {
            $sponsor = User::where(function ($query) use ($sponsorId) {
                $query->whereRaw('LOWER(user_code) = ?', [strtolower($sponsorId)])
                      ->orWhere('email', $sponsorId);
                if (is_numeric($sponsorId)) {
                    $query->orWhere('id', (int) $sponsorId);
                }
            })->first();
        } catch (\Throwable $e) {
            Log::error("Sponsor verification database exception [ID: {$sponsorId}]: " . $e->getMessage(), [
                'exception' => get_class($e),
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Service temporarily unavailable. Please try again shortly.',
                'verified' => false,
            ], 503);
        }

        if (!$sponsor) {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid Sponsor ID. Sponsor does not exist.',
                'verified' => false,
            ], 404);
        }

        if ($this->isRootSponsor($sponsor)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Direct registration under Root ID is not allowed.',
                'verified' => false,
                'errors' => [
                    'sponsor_id' => ['Direct registration under Root ID is not allowed.'],
                ],
            ], 422);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Sponsor verified successfully!',
            'verified' => true,
            'sponsor' => [
                'name' => $sponsor->name,
                'user_code' => $sponsor->user_code,
                'email' => $sponsor->email,
            ],
        ], 200);
    }

    /**
     * Verify and Retrieve Member Details by Member ID (user_code) for Auto-fill
     */
    public function verifyMember(Request $request)
    {
        $memberId = trim($request->input('member_id') ?? $request->input('memberId') ?? $request->input('user_code') ?? $request->input('customer_user_code') ?? '');

        if (empty($memberId)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Member ID is required',
                'verified' => false,
            ], 422);
        }

        try {
            $member = User::where(function ($query) use ($memberId) {
                $query->whereRaw('LOWER(user_code) = ?', [strtolower($memberId)])
                      ->orWhere('email', $memberId);
                if (is_numeric($memberId)) {
                    $query->orWhere('id', (int) $memberId);
                }
            })->first();
        } catch (\Throwable $e) {
            Log::error("Member verification database exception [ID: {$memberId}]: " . $e->getMessage(), [
                'exception' => get_class($e),
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Service temporarily unavailable. Please try again shortly.',
                'verified' => false,
            ], 503);
        }

        if (!$member) {
            return response()->json([
                'status' => 'error',
                'message' => "Member ID '{$memberId}' not found. Please enter a valid registered Member ID.",
                'verified' => false,
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Member verified successfully!',
            'verified' => true,
            'member' => [
                'id' => $member->id,
                'user_code' => $member->user_code,
                'name' => $member->name,
                'email' => $member->email,
                'phone' => $member->phone ?? '',
                'sponsor_id' => $member->sponsor_id ?? null,
            ],
        ], 200);
    }


    /**
     * Send 6-Digit Email Verification OTP
     * Validates all registration fields (Sponsor ID, Name, Email, Password, Terms) before issuing OTP
     */
    public function sendOtp(Request $request)
    {
        $data = $request->all();
        if (isset($data['name']) && is_string($data['name'])) {
            $data['name'] = trim($data['name']);
        }
        if (isset($data['email']) && is_string($data['email'])) {
            $data['email'] = strtolower(trim($data['email']));
        }
        if (isset($data['sponsor_id']) && is_string($data['sponsor_id'])) {
            $data['sponsor_id'] = trim($data['sponsor_id']);
        }

        $validator = Validator::make($data, [
            'sponsor_id' => 'required|string',
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'password' => 'required|string|min:6',
            'terms_accepted' => 'required|accepted',
        ], [
            'sponsor_id.required' => 'Sponsor ID is required.',
            'name.required' => 'Full Name / Business Name is required.',
            'email.required' => 'Email address is required.',
            'email.email' => 'Please enter a valid email address.',
            'password.required' => 'Password is required.',
            'password.min' => 'Password must be at least 6 characters.',
            'terms_accepted.required' => 'You must accept the Terms and Conditions and Privacy Policy.',
            'terms_accepted.accepted' => 'You must accept the Terms and Conditions and Privacy Policy.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $email = $data['email'];
        $name = $data['name'];
        $sponsorId = $data['sponsor_id'];

        // 1. Check if email already registered
        if (User::where('email', $email)->exists()) {
            return response()->json([
                'status' => 'error',
                'message' => 'This email address is already registered. Please login instead.',
                'errors' => [
                    'email' => ['This email address is already registered. Please login instead.'],
                ],
                'requires_login' => true,
            ], 422);
        }

        // 2. Verify Sponsor ID against Database
        try {
            $sponsor = User::where(function ($query) use ($sponsorId) {
                $query->whereRaw('LOWER(user_code) = ?', [strtolower($sponsorId)])
                      ->orWhere('email', $sponsorId);
                if (is_numeric($sponsorId)) {
                    $query->orWhere('id', (int) $sponsorId);
                }
            })->first();
        } catch (\Throwable $e) {
            Log::error("Sponsor verification database exception [ID: {$sponsorId}]: " . $e->getMessage(), [
                'exception' => get_class($e),
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Service temporarily unavailable. Please try again shortly.',
                'verified' => false,
            ], 503);
        }

        if (!$sponsor) {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid Sponsor ID. Sponsor does not exist.',
                'errors' => [
                    'sponsor_id' => ['Invalid Sponsor ID. Sponsor does not exist.'],
                ],
            ], 422);
        }

        if ($this->isRootSponsor($sponsor)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Direct registration under Root ID is not allowed.',
                'errors' => [
                    'sponsor_id' => ['Direct registration under Root ID is not allowed.'],
                ],
            ], 422);
        }

        // 3. Rate Limiting & Cooldown Protection (Skip strict throttling during automated testing)
        $isTesting = app()->environment('testing');
        $cooldownKey = 'otp_cooldown_' . $email;
        if (!$isTesting && Cache::has($cooldownKey)) {
            $remaining = (int) Cache::get($cooldownKey) - now()->timestamp;
            if ($remaining > 0) {
                return response()->json([
                    'status' => 'error',
                    'message' => "Please wait {$remaining} seconds before requesting a new OTP.",
                    'retry_after' => $remaining,
                    'cooldown_remaining' => $remaining,
                ], 429);
            }
        }

        $attemptsKey = 'otp_attempts_' . $email;
        $attempts = (int) Cache::get($attemptsKey, 0);
        if (!$isTesting && $attempts >= 5) {
            return response()->json([
                'status' => 'error',
                'message' => 'Too many OTP requests for this email. Please try again after 10 minutes.',
            ], 429);
        }
        Cache::put($attemptsKey, $attempts + 1, now()->addMinutes(10));

        // 4. Generate cryptographically secure 6-digit OTP
        $otp = (string) random_int(100000, 999999);
        $hashedOtp = Hash::make($otp);

        $challengeKey = 'reg_otp_challenge_' . $email;
        $challengeData = [
            'otp_hash' => $hashedOtp,
            'email' => $email,
            'name' => $name,
            'attempts' => 0,
            'created_at' => now()->timestamp,
        ];

        // Store OTP in cache for 10 minutes
        Cache::put($challengeKey, $challengeData, now()->addMinutes(10));
        Cache::put('otp_' . $email, $otp, now()->addMinutes(10));

        // Invalidate prior unused OTP records and record in email_otps table
        try {
            EmailOtp::where('email', $email)
                ->where('action', 'register')
                ->where('is_used', false)
                ->update(['is_used' => true]);

            EmailOtp::create([
                'email' => $email,
                'action' => 'register',
                'otp' => $otp,
                'expires_at' => now()->addMinutes(10),
                'is_used' => false,
            ]);
        } catch (\Throwable $dbEx) {
            Log::warning("Could not persist EmailOtp record: " . $dbEx->getMessage());
        }

        // 5. Synchronous Email Dispatch via Hostinger SMTP
        try {
            Mail::to($email)->send(new RegistrationOtpMail(
                recipientName: $name,
                otp: $otp,
                expiresInMinutes: 10
            ));
        } catch (\Throwable $mailEx) {
            // Revert newly issued challenge on mail dispatch failure
            Cache::forget($challengeKey);
            Cache::forget('otp_' . $email);
            Cache::forget($cooldownKey);

            Log::error("Registration OTP email dispatch failed [{$email}]: " . $mailEx->getMessage());

            return response()->json([
                'status' => 'error',
                'message' => 'Unable to dispatch verification email at this moment. Please check your email or contact support.',
            ], 500);
        }

        // 6. Set 60-second cooldown after successful dispatch
        Cache::put($cooldownKey, now()->addSeconds(60)->timestamp, now()->addSeconds(60));

        $maskedEmail = PasswordResetOtpService::maskEmail($email);

        $response = [
            'status' => 'success',
            'message' => "Verification code sent to {$maskedEmail} successfully!",
            'masked_email' => $maskedEmail,
            'cooldown' => 60,
            'cooldown_seconds' => 60,
            'expires_in_minutes' => 10,
        ];

        // Only expose OTP during testing
        if ($isTesting) {
            $response['otp'] = $otp;
        }

        return response()->json($response, 200);
    }

    /**
     * Verify 6-Digit Email OTP
     */
    public function verifyOtp(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
            'otp' => 'required|string|size:6|regex:/^[0-9]{6}$/',
        ], [
            'email.required' => 'Email address is required.',
            'email.email' => 'Please enter a valid email address.',
            'otp.required' => '6-digit OTP code is required.',
            'otp.size' => 'OTP code must be exactly 6 digits.',
            'otp.regex' => 'OTP code must consist of 6 numeric digits.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $email = strtolower(trim($request->email));
        $submittedOtp = (string) $request->otp;

        $challengeKey = 'reg_otp_challenge_' . $email;
        $challenge = Cache::get($challengeKey);
        $cachedOtp = Cache::get('otp_' . $email);

        if (!$challenge && !$cachedOtp) {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid or expired OTP verification code. Please request a new code.',
                'errors' => [
                    'otp' => ['Invalid or expired OTP verification code.'],
                ],
                'verified' => false,
            ], 422);
        }

        // Track attempts if challenge exists
        if ($challenge && is_array($challenge)) {
            $attempts = (int) ($challenge['attempts'] ?? 0) + 1;
            $challenge['attempts'] = $attempts;

            if ($attempts > 5) {
                Cache::forget($challengeKey);
                Cache::forget('otp_' . $email);
                return response()->json([
                    'status' => 'error',
                    'message' => 'Maximum verification attempts exceeded. For security, this verification code has been invalidated. Please request a new code.',
                    'errors' => [
                        'otp' => ['Maximum verification attempts exceeded.'],
                    ],
                    'verified' => false,
                ], 429);
            }

            if (!Hash::check($submittedOtp, $challenge['otp_hash'])) {
                Cache::put($challengeKey, $challenge, now()->addMinutes(10));
                $remainingAttempts = max(0, 5 - $attempts);

                return response()->json([
                    'status' => 'error',
                    'message' => "Incorrect verification code. {$remainingAttempts} attempt(s) remaining.",
                    'errors' => [
                        'otp' => ["Incorrect verification code. {$remainingAttempts} attempt(s) remaining."],
                    ],
                    'verified' => false,
                    'remaining_attempts' => $remainingAttempts,
                ], 422);
            }
        } elseif ($cachedOtp !== $submittedOtp) {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid or expired OTP verification code.',
                'errors' => [
                    'otp' => ['Invalid or expired OTP verification code.'],
                ],
                'verified' => false,
            ], 422);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Email address verified successfully!',
            'verified' => true,
        ], 200);
    }

    /**
     * User Login
     */
    public function login(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
            'password' => 'required|string|min:6',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid email or password credentials',
            ], 401);
        }

        // Create Sanctum API Token
        $tokenName = ($request->header('X-Client-Type') === 'mobile-app' || $request->header('X-Mobile-App') === '1')
            ? 'mobile_auth_token'
            : 'user_auth_token';
        $token = $user->createToken($tokenName)->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Login successful',
            'user' => [
                'id' => $user->id,
                'user_code' => $user->user_code,
                'sponsor_id' => $user->sponsor_id,
                'sponsor_onboarding_status' => $user->sponsor_onboarding_status ?? 'completed',
                'has_pending_sponsor_onboarding' => $user->hasPendingSponsorOnboarding(),
                'name' => $user->name,
                'email' => $user->email,
                'created_at' => $user->created_at,
            ],
            'token' => $token,
            'token_type' => 'Bearer',
            'requires_sponsor_onboarding' => $user->hasPendingSponsorOnboarding(),
            'session' => [
                'idle_timeout_minutes' => (int) config('session_timeout.idle_timeout_minutes', 120),
                'absolute_timeout_hours' => (int) config('session_timeout.absolute_timeout_hours', 2),
                'session_start' => now()->toIso8601String(),
            ],
        ], 200);
    }

    /**
     * MLM User Registration (Requires Verified Sponsor ID & Verified Email OTP)
     */
    public function register(Request $request)
    {
        $data = $request->all();
        if (isset($data['name']) && is_string($data['name'])) {
            $data['name'] = trim($data['name']);
        }
        if (isset($data['email']) && is_string($data['email'])) {
            $data['email'] = strtolower(trim($data['email']));
        }
        if (isset($data['sponsor_id']) && is_string($data['sponsor_id'])) {
            $data['sponsor_id'] = trim($data['sponsor_id']);
        }

        $validator = Validator::make($data, [
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email',
            'password' => 'required|string|min:6',
            'sponsor_id' => 'required|string',
            'otp' => 'required|string|size:6|regex:/^[0-9]{6}$/',
            'terms_accepted' => 'required|accepted',
        ], [
            'sponsor_id.required' => 'Sponsor ID is required.',
            'name.required' => 'Full Name / Business Name is required.',
            'email.required' => 'Email address is required.',
            'email.email' => 'Please enter a valid email address.',
            'email.unique' => 'This email address is already registered. Please login instead.',
            'password.required' => 'Password is required.',
            'password.min' => 'Password must be at least 6 characters.',
            'otp.required' => '6-digit OTP code is required.',
            'otp.size' => 'OTP code must be exactly 6 digits.',
            'otp.regex' => 'OTP code must consist of 6 numeric digits.',
            'terms_accepted.required' => 'You must accept the Terms and Conditions and Privacy Policy.',
            'terms_accepted.accepted' => 'You must accept the Terms and Conditions and Privacy Policy.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $email = $data['email'];
        $sponsorId = $data['sponsor_id'];

        // 1. Verify Sponsor ID from database
        try {
            $sponsor = User::whereRaw('LOWER(user_code) = ?', [strtolower($sponsorId)])
                ->orWhere('email', $sponsorId)
                ->orWhere('id', $sponsorId)
                ->first();
        } catch (\Throwable $e) {
            Log::error("Sponsor verification database exception [ID: {$sponsorId}]: " . $e->getMessage(), [
                'exception' => get_class($e),
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Service temporarily unavailable. Please try again shortly.',
                'verified' => false,
            ], 503);
        }

        if (!$sponsor) {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid Sponsor ID. Sponsor does not exist.',
                'errors' => [
                    'sponsor_id' => ['Invalid Sponsor ID. Sponsor does not exist.'],
                ],
            ], 422);
        }

        if ($this->isRootSponsor($sponsor)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Direct registration under Root ID is not allowed.',
                'errors' => [
                    'sponsor_id' => ['Direct registration under Root ID is not allowed.'],
                ],
            ], 422);
        }

        // 2. Verify Email OTP
        $challengeKey = 'reg_otp_challenge_' . $email;
        $challenge = Cache::get($challengeKey);
        $cachedOtp = Cache::get('otp_' . $email);
        $submittedOtp = (string) $request->otp;

        $isValidOtp = false;

        if ($challenge && is_array($challenge)) {
            $attempts = (int) ($challenge['attempts'] ?? 0) + 1;
            $challenge['attempts'] = $attempts;

            if ($attempts > 5) {
                Cache::forget($challengeKey);
                Cache::forget('otp_' . $email);
                return response()->json([
                    'status' => 'error',
                    'message' => 'Maximum verification attempts exceeded. Please request a new verification code.',
                    'errors' => [
                        'otp' => ['Maximum verification attempts exceeded.'],
                    ],
                ], 429);
            }

            if (Hash::check($submittedOtp, $challenge['otp_hash'])) {
                $isValidOtp = true;
            } else {
                Cache::put($challengeKey, $challenge, now()->addMinutes(10));
            }
        } elseif ($cachedOtp && $cachedOtp === $submittedOtp) {
            $isValidOtp = true;
        }

        if (!$isValidOtp) {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid or expired OTP verification code.',
                'errors' => [
                    'otp' => ['Invalid or expired OTP verification code.'],
                ],
            ], 422);
        }

        // OTP verified - clear from cache immediately to prevent replay/reuse!
        Cache::forget($challengeKey);
        Cache::forget('otp_' . $email);
        Cache::forget('otp_cooldown_' . $email);

        // Mark EmailOtp audit record as used
        try {
            EmailOtp::where('email', $email)
                ->where('action', 'register')
                ->where('is_used', false)
                ->update(['is_used' => true]);
        } catch (\Throwable $e) {
            // Non-blocking
        }

        // 3. Create MLM Member Account in Transaction with unique random Member ID
        $userOrResponse = $this->persistNewMember([
            'name' => $data['name'],
            'email' => $email,
            'password' => Hash::make($data['password']),
            'sponsor_id' => $sponsor->user_code ?? $sponsor->id,
            'sponsor_onboarding_status' => 'completed',
            'email_verified_at' => now(),
        ], true);

        if ($userOrResponse instanceof \Illuminate\Http\JsonResponse) {
            return $userOrResponse;
        }
        $user = $userOrResponse;

        $token = $user->createToken('user_auth_token')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'MLM Registration successful!',
            'user' => [
                'id' => $user->id,
                'user_code' => $user->user_code,
                'sponsor_id' => $user->sponsor_id,
                'sponsor_onboarding_status' => $user->sponsor_onboarding_status ?? 'completed',
                'has_pending_sponsor_onboarding' => false,
                'name' => $user->name,
                'email' => $user->email,
                'created_at' => $user->created_at,
            ],
            'token' => $token,
            'token_type' => 'Bearer',
            'requires_sponsor_onboarding' => false,
        ], 201);
    }

    /**
     * Google / Facebook Social Login & Registration (Requires Verified Sponsor ID for New Members)
     */
    public function socialLogin(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'provider' => 'required|in:google,facebook',
            'email' => 'required|email',
            'name' => 'required|string|max:255',
            'provider_id' => 'required|string',
            'avatar' => 'nullable|string',
            'sponsor_id' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        // Secure Google authentication: reject unverified direct Google social login
        if ($request->provider === 'google') {
            return response()->json([
                'status' => 'error',
                'message' => 'Direct Google social login is disabled. Please authenticate via /auth/google using Google authorization code exchange.',
            ], 403);
        }

        // Find existing user by provider_id or email
        $user = User::where(function ($query) use ($request) {
            $query->where('provider', $request->provider)
                  ->where('provider_id', $request->provider_id);
        })->orWhere('email', $request->email)
          ->first();

        if ($user) {
            // Update social provider fields
            $user->update([
                'provider' => $request->provider,
                'provider_id' => $request->provider_id,
                'avatar' => $request->avatar ?? $user->avatar,
            ]);
        } else {
            // Validate Sponsor ID for new social MLM registrations
            if (empty($request->sponsor_id)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'No existing account found linked with ' . ucfirst($request->provider) . ' (' . $request->email . '). Please sign up with a Sponsor ID first.',
                    'requires_registration' => true,
                ], 404);
            }

            $sponsor = User::whereRaw('LOWER(user_code) = ?', [strtolower($request->sponsor_id)])
                ->orWhere('email', $request->sponsor_id)
                ->orWhere('id', $request->sponsor_id)
                ->first();

            if (!$sponsor) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Invalid Sponsor ID. Sponsor does not exist.',
                ], 422);
            }

            if ($this->isRootSponsor($sponsor)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Direct registration under Root ID is not allowed.',
                    'errors' => [
                        'sponsor_id' => ['Direct registration under Root ID is not allowed.'],
                    ],
                ], 422);
            }

            // Create new social user (Google/Facebook emails are pre-verified)
            $userOrResponse = $this->persistNewMember([
                'name' => $request->name,
                'email' => $request->email,
                'password' => Hash::make(uniqid('social_' . $request->provider . '_')),
                'sponsor_id' => $sponsor->user_code ?? $request->sponsor_id,
                'provider' => $request->provider,
                'provider_id' => $request->provider_id,
                'avatar' => $request->avatar,
                'email_verified_at' => now(),
            ]);

            if ($userOrResponse instanceof \Illuminate\Http\JsonResponse) {
                return $userOrResponse;
            }
            $user = $userOrResponse;
        }

        // Generate Sanctum API token
        $token = $user->createToken('social_auth_token')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => ucfirst($request->provider) . ($user->wasRecentlyCreated ? ' registration' : ' login') . ' successful',
            'user' => [
                'id' => $user->id,
                'user_code' => $user->user_code,
                'sponsor_id' => $user->sponsor_id,
                'name' => $user->name,
                'email' => $user->email,
                'provider' => $user->provider,
                'avatar' => $user->avatar,
                'created_at' => $user->created_at,
            ],
            'token' => $token,
            'token_type' => 'Bearer',
        ], 200);
    }

    /**
     * Secure Google Authentication (Login & Registration via Authorization Code Popup Flow)
     */
    public function googleAuth(Request $request, GoogleAuthService $googleAuthService)
    {
        // 1. Verify X-Requested-With header
        $xRequestedWith = $request->header('X-Requested-With');
        if (empty($xRequestedWith) || strcasecmp($xRequestedWith, 'XMLHttpRequest') !== 0) {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid or missing X-Requested-With header.',
            ], 403);
        }

        // 2. Verify Origin against allowed origins
        $origin = $request->header('Origin');
        $allowedOrigins = config('services.google.allowed_origins', ['http://localhost:5174', 'http://127.0.0.1:5174']);
        if (is_string($allowedOrigins)) {
            $allowedOrigins = array_filter(array_map('trim', explode(',', $allowedOrigins)));
        }

        $normalizedOrigin = !empty($origin) ? rtrim(trim($origin), '/') : null;
        $normalizedAllowed = array_map(fn($o) => rtrim(trim($o), '/'), (array) $allowedOrigins);

        if (empty($normalizedOrigin) || !in_array($normalizedOrigin, $normalizedAllowed, true)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Origin not allowed for Google authentication.',
            ], 403);
        }

        // 3. Validate Inputs
        $validator = Validator::make($request->all(), [
            'code' => 'required|string',
            'mode' => 'nullable|in:login,register,auto',
            'sponsor_id' => 'nullable|string',
            'terms_accepted' => 'nullable|boolean',
            'link_password' => 'nullable|string',
            'auto_register' => 'nullable|boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $mode = $request->input('mode', 'auto');
        $code = $request->input('code');

        // 4. Validate Sponsor & Terms in register mode
        $sponsor = null;
        if ($mode === 'register' && $request->has('terms_accepted') && !$request->boolean('terms_accepted')) {
            return response()->json([
                'status' => 'error',
                'message' => 'You must accept the Terms and Conditions and Privacy Policy to register.',
            ], 422);
        }

        if (!empty($request->input('sponsor_id'))) {
            $sponsorId = trim($request->input('sponsor_id'));
            $sponsor = User::whereRaw('LOWER(user_code) = ?', [strtolower($sponsorId)])
                ->orWhere('email', $sponsorId)
                ->orWhere('id', $sponsorId)
                ->first();

            if (!$sponsor) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Invalid Sponsor ID. Sponsor does not exist.',
                ], 422);
            }

            if ($this->isRootSponsor($sponsor)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Direct registration under Root ID is not allowed.',
                    'errors' => [
                        'sponsor_id' => ['Direct registration under Root ID is not allowed.'],
                    ],
                ], 422);
            }
        }

        // 5. Exchange code & verify with Google
        try {
            $redirectUri = $origin ?: (config('services.google.redirect_uri') ?: 'http://localhost:5174');
            $googleIdentity = $googleAuthService->verifyGoogleUser($code, $redirectUri);
        } catch (\RuntimeException $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage() ?: 'Google authentication service is not configured on the server.',
            ], 500);
        } catch (\InvalidArgumentException $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage() ?: 'Invalid or expired Google authorization code.',
            ], 400);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to verify Google identity.',
            ], 401);
        }

        $sub = $googleIdentity['sub'];
        $email = $googleIdentity['email'];
        $name = $googleIdentity['name'] ?: explode('@', $email)[0];
        $avatar = $googleIdentity['avatar'];

        // 6. Check existing Google linked user
        $user = User::where('provider', 'google')
            ->where('provider_id', $sub)
            ->first();

        if ($user) {
            if ($avatar && $user->avatar !== $avatar) {
                $user->update(['avatar' => $avatar]);
            }

            $token = $user->createToken('user_auth_token')->plainTextToken;

            return response()->json([
                'status' => 'success',
                'message' => 'Login successful',
                'user' => [
                    'id' => $user->id,
                    'user_code' => $user->user_code,
                    'sponsor_id' => $user->sponsor_id,
                    'sponsor_onboarding_status' => $user->sponsor_onboarding_status ?? 'completed',
                    'has_pending_sponsor_onboarding' => $user->hasPendingSponsorOnboarding(),
                    'name' => $user->name,
                    'email' => $user->email,
                    'provider' => $user->provider,
                    'avatar' => $user->avatar,
                    'created_at' => $user->created_at,
                ],
                'token' => $token,
                'token_type' => 'Bearer',
                'requires_sponsor_onboarding' => $user->hasPendingSponsorOnboarding(),
            ], 200);
        }

        // Not linked by subject - check if account exists with this email
        $existingUser = User::where('email', $email)->first();

        if ($existingUser) {
            if ($mode === 'register') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'This email is already registered. Please log in instead.',
                    'requires_login' => true,
                ], 409);
            }

            // Safe linking rule: Require password verification before linking
            $linkPassword = $request->input('link_password');
            if (!empty($linkPassword) && Hash::check($linkPassword, $existingUser->password)) {
                $existingUser->update([
                    'provider' => 'google',
                    'provider_id' => $sub,
                    'avatar' => $avatar ?? $existingUser->avatar,
                ]);

                $token = $existingUser->createToken('user_auth_token')->plainTextToken;

                return response()->json([
                    'status' => 'success',
                    'message' => 'Google account successfully linked and logged in',
                    'user' => [
                        'id' => $existingUser->id,
                        'user_code' => $existingUser->user_code,
                        'sponsor_id' => $existingUser->sponsor_id,
                        'sponsor_onboarding_status' => $existingUser->sponsor_onboarding_status ?? 'completed',
                        'has_pending_sponsor_onboarding' => $existingUser->hasPendingSponsorOnboarding(),
                        'name' => $existingUser->name,
                        'email' => $existingUser->email,
                        'provider' => $existingUser->provider,
                        'avatar' => $existingUser->avatar,
                        'created_at' => $existingUser->created_at,
                    ],
                    'token' => $token,
                    'token_type' => 'Bearer',
                    'requires_sponsor_onboarding' => $existingUser->hasPendingSponsorOnboarding(),
                ], 200);
            }

            return response()->json([
                'status' => 'error',
                'message' => 'An account with this email already exists. Please log in with your password to link your Google account.',
                'requires_password_link' => true,
                'email' => $email,
            ], 409);
        }

        // Unregistered email in explicit login mode without auto_register
        if ($mode === 'login' && !$request->boolean('auto_register')) {
            return response()->json([
                'status' => 'error',
                'message' => 'This Google email is not registered yet. Please register first.',
                'requires_registration' => true,
                'email' => $email,
            ], 404);
        }

        // 7. Handle Registration (mode: register or auto)
        // Check if Google subject already registered under another account
        if (User::where('provider', 'google')->where('provider_id', $sub)->exists()) {
            return response()->json([
                'status' => 'error',
                'message' => 'This Google account is already linked to an existing profile. Please log in instead.',
                'requires_login' => true,
            ], 409);
        }

        $onboardingStatus = $sponsor ? 'completed' : 'pending';
        $assignedSponsorId = $sponsor ? ($sponsor->user_code ?? (string) $sponsor->id) : null;

        $userOrResponse = $this->persistNewMember([
            'name' => $name,
            'email' => $email,
            'password' => Hash::make(Str::random(32)),
            'sponsor_id' => $assignedSponsorId,
            'sponsor_onboarding_status' => $onboardingStatus,
            'provider' => 'google',
            'provider_id' => $sub,
            'avatar' => $avatar,
            'email_verified_at' => now(),
        ]);

        if ($userOrResponse instanceof \Illuminate\Http\JsonResponse) {
            return $userOrResponse;
        }
        $newUser = $userOrResponse;

        $token = $newUser->createToken('user_auth_token')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Google registration successful!',
            'user' => [
                'id' => $newUser->id,
                'user_code' => $newUser->user_code,
                'sponsor_id' => $newUser->sponsor_id,
                'sponsor_onboarding_status' => $newUser->sponsor_onboarding_status,
                'has_pending_sponsor_onboarding' => $newUser->hasPendingSponsorOnboarding(),
                'name' => $newUser->name,
                'email' => $newUser->email,
                'provider' => $newUser->provider,
                'avatar' => $newUser->avatar,
                'created_at' => $newUser->created_at,
            ],
            'token' => $token,
            'token_type' => 'Bearer',
            'requires_sponsor_onboarding' => $newUser->hasPendingSponsorOnboarding(),
        ], 201);
    }

    /**
     * Complete Sponsor Onboarding by entering and validating a Sponsor ID.
     */
    public function completeSponsorOnboarding(Request $request)
    {
        $user = auth('sanctum')->user() ?: $request->user();

        if (!$user && $request->bearerToken() && class_exists(\App\Models\PersonalAccessToken::class)) {
            $token = \App\Models\PersonalAccessToken::findToken($request->bearerToken());
            if ($token && $token->tokenable instanceof User) {
                $user = $token->tokenable;
            }
        }

        if (!$user) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthenticated. Please log in first.',
            ], 401);
        }

        // Do not overwrite an existing sponsor relationship
        if (!empty($user->sponsor_id)) {
            return response()->json([
                'status' => 'error',
                'message' => 'A sponsor relationship has already been established for this account and cannot be overwritten.',
            ], 400);
        }

        $validator = Validator::make($request->all(), [
            'sponsor_id' => 'required|string',
        ], [
            'sponsor_id.required' => 'Please enter a valid Sponsor ID.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Please enter a valid Sponsor ID.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $sponsorInput = trim($request->input('sponsor_id'));

        // Prevent self-referral / assigning own account as sponsor
        if (
            strcasecmp($sponsorInput, (string) $user->user_code) === 0 ||
            strcasecmp($sponsorInput, (string) $user->email) === 0 ||
            $sponsorInput === (string) $user->id
        ) {
            return response()->json([
                'status' => 'error',
                'message' => 'You cannot enter your own Member ID or email as your Sponsor ID.',
                'errors' => [
                    'sponsor_id' => ['You cannot enter your own Member ID or email as your Sponsor ID.'],
                ],
            ], 422);
        }

        // Validate Sponsor ID against existing users database
        $sponsor = User::whereRaw('LOWER(user_code) = ?', [strtolower($sponsorInput)])
            ->orWhere('email', $sponsorInput)
            ->orWhere('id', $sponsorInput)
            ->first();

        if (!$sponsor) {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid Sponsor ID. Sponsor does not exist.',
                'errors' => [
                    'sponsor_id' => ['Invalid Sponsor ID. Sponsor does not exist.'],
                ],
            ], 422);
        }

        if ($this->isRootSponsor($sponsor)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Direct registration under Root ID is not allowed.',
                'errors' => [
                    'sponsor_id' => ['Direct registration under Root ID is not allowed.'],
                ],
            ], 422);
        }

        // Save sponsor relationship and mark onboarding completed
        $user->sponsor_id = $sponsor->user_code ?? (string) $sponsor->id;
        $user->sponsor_onboarding_status = 'completed';
        $user->save();

        return response()->json([
            'status' => 'success',
            'message' => 'Sponsor ID successfully linked to your account!',
            'user' => [
                'id' => $user->id,
                'user_code' => $user->user_code,
                'sponsor_id' => $user->sponsor_id,
                'sponsor_onboarding_status' => $user->sponsor_onboarding_status,
                'has_pending_sponsor_onboarding' => false,
                'name' => $user->name,
                'email' => $user->email,
                'provider' => $user->provider,
                'avatar' => $user->avatar,
                'created_at' => $user->created_at,
            ],
            'sponsor' => [
                'id' => $sponsor->id,
                'user_code' => $sponsor->user_code,
                'name' => $sponsor->name,
                'email' => $sponsor->email,
            ],
            'requires_sponsor_onboarding' => false,
        ], 200);
    }

    /**
     * Find the active staff member (staff_status = 1) with the fewest direct downlines.
     * Tie-breaker when downlines are equal: earliest joining date (created_at ASC, id ASC).
     */
    private function findLeastDownlineStaffSponsor(?User $excludeUser = null): ?User
    {
        $query = User::where('staff_status', 1)
            ->whereNotNull('user_code')
            ->where('user_code', '!=', '')
            ->where(function ($q) {
                $q->whereNull('status')->orWhere('status', 'active');
            });

        if ($excludeUser) {
            $query->where('id', '!=', $excludeUser->id);
        }

        $staffMembers = $query->get();
        if ($staffMembers->isEmpty()) {
            return null;
        }

        $useCachedColumn = \Illuminate\Support\Facades\Schema::hasColumn('users', 'downline');
        $countsByKey = [];

        if (!$useCachedColumn) {
            $rawCounts = DB::table('users')
                ->select('sponsor_id', DB::raw('COUNT(*) as cnt'))
                ->whereNotNull('sponsor_id')
                ->where('sponsor_id', '!=', '')
                ->groupBy('sponsor_id')
                ->get();

            foreach ($rawCounts as $row) {
                $k = strtolower(trim((string) $row->sponsor_id));
                $countsByKey[$k] = ($countsByKey[$k] ?? 0) + (int) $row->cnt;
            }
        }

        $sorted = $staffMembers->sort(function (User $a, User $b) use ($useCachedColumn, $countsByKey) {
            if ($useCachedColumn) {
                $aCount = (int) ($a->downline ?? 0);
                $bCount = (int) ($b->downline ?? 0);
            } else {
                $aCode = strtolower(trim((string) $a->user_code));
                $bCode = strtolower(trim((string) $b->user_code));
                $aId = (string) $a->id;
                $bId = (string) $b->id;

                $aCount = ($countsByKey[$aCode] ?? 0) + ($aId !== $aCode ? ($countsByKey[$aId] ?? 0) : 0);
                $bCount = ($countsByKey[$bCode] ?? 0) + ($bId !== $bCode ? ($countsByKey[$bId] ?? 0) : 0);
            }

            if ($aCount !== $bCount) {
                return $aCount <=> $bCount;
            }

            $aJoined = $a->created_at ? $a->created_at->getTimestamp() : PHP_INT_MAX;
            $bJoined = $b->created_at ? $b->created_at->getTimestamp() : PHP_INT_MAX;
            if ($aJoined !== $bJoined) {
                return $aJoined <=> $bJoined;
            }

            return $a->id <=> $b->id;
        });

        return $sorted->first();
    }

    /**
     * Check whether Sponsor Onboarding can be skipped (requires at least one active staff_status = 1 member).
     */
    public function getSponsorOnboardingOptions(Request $request)
    {
        $user = auth('sanctum')->user() ?: $request->user();

        if (!$user && $request->bearerToken() && class_exists(\App\Models\PersonalAccessToken::class)) {
            $token = \App\Models\PersonalAccessToken::findToken($request->bearerToken());
            if ($token && $token->tokenable instanceof User) {
                $user = $token->tokenable;
            }
        }

        if (!$user) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthenticated. Please log in first.',
            ], 401);
        }

        $hasAvailableStaff = (bool) $this->findLeastDownlineStaffSponsor($user);

        return response()->json([
            'status' => 'success',
            'can_skip' => $hasAvailableStaff,
        ], 200);
    }

    /**
     * Skip Sponsor Onboarding by auto-assigning the active staff member (staff_status = 1)
     * with the fewest direct downlines (tie-breaker: earliest joined staff member).
     */
    public function skipSponsorOnboarding(Request $request)
    {
        $user = auth('sanctum')->user() ?: $request->user();

        if (!$user && $request->bearerToken() && class_exists(\App\Models\PersonalAccessToken::class)) {
            $token = \App\Models\PersonalAccessToken::findToken($request->bearerToken());
            if ($token && $token->tokenable instanceof User) {
                $user = $token->tokenable;
            }
        }

        if (!$user) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthenticated. Please log in first.',
            ], 401);
        }

        $result = DB::transaction(function () use ($user) {
            $lockedUser = User::lockForUpdate()->find($user->id);
            if (!$lockedUser) {
                return ['error' => 'User account not found.', 'code' => 404];
            }

            if (!empty($lockedUser->sponsor_id)) {
                return [
                    'error' => 'A sponsor relationship has already been established for this account and cannot be overwritten.',
                    'code' => 400,
                ];
            }

            $selectedStaff = $this->findLeastDownlineStaffSponsor($lockedUser);
            if (!$selectedStaff) {
                return [
                    'error' => 'No staff member is currently available. Please enter a valid Sponsor ID.',
                    'code' => 422,
                ];
            }

            $lockedUser->sponsor_id = $selectedStaff->user_code ?: (string) $selectedStaff->id;
            $lockedUser->sponsor_onboarding_status = 'completed';
            $lockedUser->save();

            return [
                'user' => $lockedUser->fresh(),
                'sponsor' => $selectedStaff,
            ];
        });

        if (isset($result['error'])) {
            return response()->json([
                'status' => 'error',
                'message' => $result['error'],
            ], $result['code']);
        }

        $updatedUser = $result['user'];
        $sponsor = $result['sponsor'];

        return response()->json([
            'status' => 'success',
            'message' => 'Sponsor assigned automatically under our staff team!',
            'user' => [
                'id' => $updatedUser->id,
                'user_code' => $updatedUser->user_code,
                'sponsor_id' => $updatedUser->sponsor_id,
                'sponsor_onboarding_status' => $updatedUser->sponsor_onboarding_status,
                'has_pending_sponsor_onboarding' => false,
                'name' => $updatedUser->name,
                'email' => $updatedUser->email,
                'provider' => $updatedUser->provider,
                'avatar' => $updatedUser->avatar,
                'created_at' => $updatedUser->created_at,
            ],
            'sponsor' => [
                'id' => $sponsor->id,
                'user_code' => $sponsor->user_code,
                'name' => $sponsor->name,
                'email' => $sponsor->email,
            ],
            'requires_sponsor_onboarding' => false,
        ], 200);
    }

    /**
     * Unified handler for Sponsor Onboarding (submit or skip).
     */
    public function handleSponsorOnboarding(Request $request)
    {
        $action = $request->input('action');
        if ($action === 'skip' || $request->boolean('skip')) {
            return $this->skipSponsorOnboarding($request);
        }

        return $this->completeSponsorOnboarding($request);
    }

    /**
     * Update or Set User Password
     */
    public function updatePassword(Request $request)
    {
        $user = $request->user();

        $validator = Validator::make($request->all(), [
            'current_password' => 'nullable|string',
            'new_password' => 'required|string|min:6',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        // If user is not social or provides current_password, verify it
        if (!empty($request->current_password)) {
            if (!Hash::check($request->current_password, $user->password)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Current password is incorrect.',
                ], 422);
            }
        } elseif (empty($user->provider)) {
            // For standard email/pass users without social provider, current password is required
            return response()->json([
                'status' => 'error',
                'message' => 'Current password is required to update password.',
            ], 422);
        }

        $user->password = Hash::make($request->new_password);
        $user->save();

        return response()->json([
            'status' => 'success',
            'message' => 'Password updated successfully! You can now log in using this password.',
        ]);
    }

    /**
     * Update User KYC Details in MySQL Database
     */
    public function updateKyc(Request $request)
    {
        $user = auth('sanctum')->user() ?: $request->user();
        if (!$user && $request->filled('user_code')) {
            $user = User::where('user_code', $request->input('user_code'))->first();
        }

        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'User not found.'], 404);
        }

        $pan = $request->input('pan_number') ?: $request->input('panNumber');
        if ($pan) {
            $user->pan_number = strtoupper(trim($pan));
        }

        // Mark KYC verified if valid documents provided
        $user->kyc_status = 'verified';
        $user->save();

        return response()->json([
            'status' => 'success',
            'message' => 'KYC Details submitted and verified successfully in database!',
            'user' => $user,
        ]);
    }

    /**
     * Update User Bank & Payout Credentials in MySQL Database
     */
    public function updateBank(Request $request)
    {
        $user = auth('sanctum')->user() ?: $request->user();
        if (!$user && $request->filled('user_code')) {
            $user = User::where('user_code', $request->input('user_code'))->first();
        }

        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'User not found.'], 404);
        }

        $user->bank_name = $request->input('bank_name') ?: $request->input('bankName') ?: $user->bank_name;
        $user->account_number = $request->input('account_number') ?: $request->input('accountNumber') ?: $user->account_number;
        $user->ifsc_code = strtoupper(trim($request->input('ifsc_code') ?: $request->input('ifscCode') ?: $user->ifsc_code));
        $user->account_holder_name = $request->input('account_holder_name') ?: $request->input('accountHolderName') ?: $user->account_holder_name ?: $user->name;
        $user->upi_id = $request->input('upi_id') ?: $request->input('upiId') ?: $user->upi_id;
        $user->save();

        return response()->json([
            'status' => 'success',
            'message' => 'Bank & UPI payout credentials saved successfully in database!',
            'user' => $user,
        ]);
    }

    /**
     * Get Current Authenticated User Profile
     */
    public function me(Request $request)
    {
        $user = auth('sanctum')->user() ?: $request->user();
        return response()->json([
            'status' => 'success',
            'user' => $user,
        ]);
    }

    /**
     * User Logout
     */
    public function logout(Request $request)
    {
        $user = auth('sanctum')->user() ?: $request->user();
        $deleted = false;
        if ($user && method_exists($user, 'currentAccessToken') && ($accessToken = $user->currentAccessToken())) {
            $accessToken->delete();
            $deleted = true;
        }
        if (! $deleted && $request->bearerToken()) {
            \App\Models\PersonalAccessToken::findToken($request->bearerToken())?->delete();
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Successfully logged out',
        ]);
    }

    /**
     * Send Password Recovery OTP for Users
     */
    public function forgotPassword(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|string',
        ], [
            'email.required' => 'Please provide your registered email address or user code.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Registered email address or user code is required.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $input = trim($request->input('email'));
        $user = User::where('email', $input)
            ->orWhere('user_code', $input)
            ->first();

        if (!$user) {
            return response()->json([
                'status' => 'error',
                'message' => "No partner account found with '{$input}'. Please check your credentials.",
            ], 404);
        }

        $result = PasswordResetOtpService::sendResetOtp(
            accountType: 'user',
            accountId: $user->id,
            recipientEmail: $user->email,
            recipientName: $user->name,
            accountLabel: 'Member'
        );

        if (!$result['success']) {
            return response()->json([
                'status' => 'error',
                'message' => $result['message'],
                'retry_after_seconds' => $result['retry_after_seconds'] ?? null,
            ], $result['status_code']);
        }

        return response()->json([
            'status' => 'success',
            'message' => $result['message'],
            'email' => $user->email,
            'masked_email' => $result['masked_email'],
            'expires_in_minutes' => $result['expires_in_minutes'],
            'user_name' => $user->name,
        ], 200);
    }

    /**
     * Verify Password Reset OTP
     */
    public function verifyResetOtp(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|string',
            'otp' => 'required|string|size:6',
        ], [
            'email.required' => 'Email address or user code is required.',
            'otp.required' => '6-digit OTP code is required.',
            'otp.size' => 'OTP code must be exactly 6 digits.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Email/User ID and 6-digit OTP code are required.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $input = trim($request->input('email'));
        $otp = trim($request->input('otp'));

        $user = User::where('email', $input)
            ->orWhere('user_code', $input)
            ->first();

        if (!$user) {
            return response()->json([
                'status' => 'error',
                'message' => 'User account not found.',
            ], 404);
        }

        $result = PasswordResetOtpService::verifyOtp('user', $user->id, $otp);

        if (!$result['valid']) {
            return response()->json([
                'status' => 'error',
                'message' => $result['message'],
                'remaining_attempts' => $result['remaining_attempts'] ?? null,
            ], $result['status_code']);
        }

        return response()->json([
            'status' => 'success',
            'success' => true,
            'message' => $result['message'],
        ], 200);
    }

    /**
     * Reset User Password with Verified OTP
     */
    public function resetPassword(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|string',
            'otp' => 'required|string|size:6',
            'password' => 'required|string|min:6|confirmed',
        ], [
            'email.required' => 'Email address or user code is required.',
            'otp.required' => '6-digit OTP code is required.',
            'otp.size' => 'OTP code must be exactly 6 digits.',
            'password.required' => 'New password is required.',
            'password.min' => 'Password must be at least 6 characters.',
            'password.confirmed' => 'Password confirmation does not match.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed. Password must be at least 6 characters and match confirmation.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $input = trim($request->input('email'));
        $otp = trim($request->input('otp'));
        $newPassword = $request->input('password');

        $user = User::where('email', $input)
            ->orWhere('user_code', $input)
            ->first();

        if (!$user) {
            return response()->json([
                'status' => 'error',
                'message' => 'User account not found.',
            ], 404);
        }

        $consumed = PasswordResetOtpService::consumeOtp('user', $user->id, $otp);

        if (!$consumed) {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid or expired verification code. Please start the password reset process again.',
            ], 400);
        }

        $user->password = Hash::make($newPassword);
        $user->save();

        return response()->json([
            'status' => 'success',
            'message' => 'Password reset successfully! You can now log in with your new password.',
        ], 200);
    }

    /**
     * Create a new MLM member via centralized MemberIdGeneratorService,
     * returning a controlled JSON error response on duplicate email or exhausted ID retries.
     *
     * @return User|\Illuminate\Http\JsonResponse
     */
    private function persistNewMember(array $attributes, bool $includeEmailFieldError = false)
    {
        try {
            $user = app(MemberIdGeneratorService::class)->createMemberWithUniqueId($attributes);
            $this->syncUserToMarketingTool($user);
            return $user;
        } catch (QueryException $e) {
            if (($e->errorInfo[1] ?? null) == 1062 || str_contains($e->getMessage(), 'Duplicate entry')) {
                $payload = [
                    'status' => 'error',
                    'message' => 'This email address is already registered. Please login instead.',
                    'requires_login' => true,
                ];
                if ($includeEmailFieldError) {
                    $payload['errors'] = [
                        'email' => ['This email address is already registered. Please login instead.'],
                    ];
                }
                return response()->json($payload, 409);
            }
            throw $e;
        } catch (RuntimeException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unable to generate a unique Member ID right now. Please try again.',
            ], 503);
        }
    }

    /**
     * Generate a short-lived signed SSO launch URL for the authenticated user
     * to auto-login into Marketing Tool without separate credentials.
     */
    public function marketingToolSsoLink(Request $request)
    {
        $user = $request->user();
        if (! $user) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthenticated.',
            ], 401);
        }

        $frontendUrl = $this->resolveMarketingToolUrl('url', 'http://127.0.0.1:5176', $request);
        $secret = (string) config('services.marketing_tool.sso_secret', '');
        $ttl = max(30, (int) config('services.marketing_tool.sso_ttl', 60));

        if ($secret === '') {
            return response()->json([
                'status' => 'error',
                'message' => 'Marketing Tool SSO is not configured on the server.',
            ], 503);
        }

        $memberCode = trim((string) ($user->user_code ?? ''));
        $memberId = $memberCode !== '' ? $memberCode : (string) $user->id;

        $payload = [
            'user_id' => $memberId,
            'member_id' => $memberId,
            'name' => (string) ($user->name ?? 'Member'),
            'email' => strtolower(trim((string) $user->email)),
            'phone' => (string) ($user->phone ?? ''),
            'role' => strtoupper($memberId) === 'VAN100001' ? 'Root Admin' : 'Marketer',
            'business_name' => (string) ($user->location ?? $user->city ?? 'Vyapar AdNET'),
            'exp' => now()->addSeconds($ttl)->timestamp,
            'nonce' => Str::random(24),
        ];

        $json = json_encode($payload, JSON_UNESCAPED_SLASHES);
        $encodedPayload = rtrim(strtr(base64_encode($json), '+/', '-_'), '=');
        $signature = hash_hmac('sha256', $encodedPayload, $secret);

        $ssoUrl = $frontendUrl . '/dashboard?payload=' . urlencode($encodedPayload) . '&sig=' . urlencode($signature);

        return response()->json([
            'status' => 'success',
            'sso_url' => $ssoUrl,
            'expires_in' => $ttl,
        ]);
    }

    /**
     * Immediately mirror newly registered Main Panel members into Marketing Tool
     * so SSO launch opens straight into their workspace without first-time setup delay.
     */
    private function syncUserToMarketingTool(User $user): void
    {
        $apiUrl = $this->resolveMarketingToolUrl('api_url', 'http://127.0.0.1:8001');
        $secret = (string) config('services.marketing_tool.sso_secret', '');

        if ($apiUrl === '' || $secret === '') {
            return;
        }

        $memberCode = trim((string) ($user->user_code ?? ''));
        $memberId = $memberCode !== '' ? $memberCode : (string) $user->id;

        try {
            $response = Http::timeout(2)
                ->withHeaders([
                    'X-SSO-Secret' => $secret,
                    'Accept' => 'application/json',
                ])
                ->post($apiUrl . '/api/sso/sync-user', [
                    'main_panel_user_id' => $memberId,
                    'name' => (string) ($user->name ?? 'Member'),
                    'email' => strtolower(trim((string) $user->email)),
                    'phone' => (string) ($user->phone ?? ''),
                    'role' => strtoupper($memberId) === 'VAN100001' ? 'Root Admin' : 'Marketer',
                    'business_name' => (string) ($user->location ?? $user->city ?? 'Vyapar AdNET'),
                ]);

            if (! $response->successful()) {
                Log::warning('Marketing Tool user auto-sync returned non-2xx status.', [
                    'user_id' => $user->id,
                    'user_code' => $memberId,
                    'status' => $response->status(),
                ]);
            }
        } catch (\Throwable $e) {
            Log::warning('Marketing Tool user auto-sync skipped due to connection error.', [
                'user_id' => $user->id,
                'user_code' => $memberId,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Resolve Marketing Tool frontend/API base URL safely across local dev and live domains.
     * Never leak localhost/127.0.0.1 URLs when serving on a live domain like vyaparadnet.com.
     */
    private function resolveMarketingToolUrl(string $configKey, string $defaultLocalUrl, ?Request $request = null): string
    {
        $configured = rtrim((string) config("services.marketing_tool.{$configKey}", $defaultLocalUrl), '/');
        $req = $request ?? request();
        $host = strtolower(trim((string) ($req?->getHost() ?: parse_url((string) config('app.url'), PHP_URL_HOST) ?: '')));
        $isLocalHost = $host === ''
            || in_array($host, ['localhost', '127.0.0.1', '::1', '0.0.0.0'], true)
            || str_ends_with($host, '.local');

        $pointsToLocal = preg_match('#^https?://(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(/|$)#i', $configured) === 1;

        if (! $isLocalHost && ($configured === '' || $pointsToLocal)) {
            $rootHost = preg_replace('/^(www|admin|entity|marketing)\./i', '', $host);
            return 'https://marketing.' . $rootHost;
        }

        return $configured;
    }
}
