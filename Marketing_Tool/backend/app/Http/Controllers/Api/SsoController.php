<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SsoNonce;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class SsoController extends Controller
{
    /**
     * Verify signed one-time SSO payload from the Main Panel and issue an auth token.
     */
    public function verify(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'payload' => ['required', 'string'],
            'sig' => ['required', 'string'],
        ]);

        $secret = (string) config('sso.shared_secret');
        $expectedSig = hash_hmac('sha256', $validated['payload'], $secret);

        if (! hash_equals($expectedSig, $validated['sig'])) {
            return response()->json([
                'message' => 'Invalid SSO signature.',
            ], 401);
        }

        $decoded = base64_decode(strtr($validated['payload'], '-_', '+/'), true);
        $data = $decoded ? json_decode($decoded, true) : null;

        if (! is_array($data) || empty($data['email']) || empty($data['exp']) || empty($data['nonce'])) {
            return response()->json([
                'message' => 'Malformed SSO payload.',
            ], 422);
        }

        if (now()->timestamp > (int) $data['exp']) {
            return response()->json([
                'message' => 'SSO link has expired. Please launch again from the Main Panel.',
            ], 401);
        }

        // Clean up expired nonces opportunistically
        SsoNonce::where('expires_at', '<', now())->delete();

        if (SsoNonce::where('nonce', $data['nonce'])->exists()) {
            return response()->json([
                'message' => 'SSO link has already been used.',
            ], 401);
        }

        SsoNonce::create([
            'nonce' => $data['nonce'],
            'expires_at' => now()->addSeconds((int) config('sso.token_ttl', 60)),
        ]);

        $mainUserId = isset($data['user_id'])
            ? (string) $data['user_id']
            : (isset($data['member_id']) ? (string) $data['member_id'] : null);

        $user = null;
        if ($mainUserId) {
            $user = User::where('main_panel_user_id', $mainUserId)->first();
        }
        if (! $user) {
            $user = User::where('email', $data['email'])->first();
        }

        if ($user) {
            $user->fill([
                'main_panel_user_id' => $mainUserId ?? $user->main_panel_user_id,
                'name' => $data['name'] ?? $user->name,
                'email' => $data['email'],
                'phone' => $data['phone'] ?? $user->phone,
                'role' => $data['role'] ?? $user->role,
                'business_name' => $data['business_name'] ?? $user->business_name,
            ]);
            if ($user->isDirty()) {
                $user->save();
            }
        } else {
            $user = User::create([
                'main_panel_user_id' => $mainUserId,
                'name' => $data['name'] ?? explode('@', $data['email'])[0],
                'email' => $data['email'],
                'phone' => $data['phone'] ?? null,
                'role' => $data['role'] ?? 'Marketer',
                'business_name' => $data['business_name'] ?? null,
                'password' => Str::random(32),
            ]);
        }

        $user->syncRootAdminAccess();

        $token = $user->createToken('marketing-tool-sso')->plainTextToken;

        return response()->json([
            'message' => 'SSO authentication successful.',
            'user' => $user,
            'token' => $token,
        ]);
    }

    /**
     * Server-to-server user/password sync webhook from Main Panel.
     */
    public function syncUser(Request $request): JsonResponse
    {
        $secret = (string) config('sso.shared_secret');
        $headerSecret = (string) $request->header('X-SSO-Secret', '');

        if (! $headerSecret || ! hash_equals($secret, $headerSecret)) {
            return response()->json(['message' => 'Unauthorized.'], 401);
        }

        $validated = $request->validate([
            'main_panel_user_id' => ['required', 'string'],
            'email' => ['required', 'email'],
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:30'],
            'role' => ['nullable', 'string', 'max:80'],
            'business_name' => ['nullable', 'string', 'max:150'],
            'password' => ['nullable', 'string', 'min:6'],
        ]);

        $email = strtolower(trim($validated['email']));
        $mainUserId = trim($validated['main_panel_user_id']);
        $role = $validated['role'] ?? (strtoupper($mainUserId) === User::ROOT_ADMIN_ID ? 'Root Admin' : 'Marketer');

        $user = User::where('main_panel_user_id', $mainUserId)->first()
            ?? User::where('email', $email)->first();

        if ($user) {
            $updateData = [
                'main_panel_user_id' => $mainUserId,
                'name' => $validated['name'],
                'email' => $email,
                'phone' => $validated['phone'] ?? $user->phone,
                'role' => $role,
                'business_name' => $validated['business_name'] ?? $user->business_name,
            ];
            if (! empty($validated['password'])) {
                $updateData['password'] = $validated['password'];
            }
            $user->update($updateData);
        } else {
            $user = User::create([
                'main_panel_user_id' => $mainUserId,
                'name' => $validated['name'],
                'email' => $email,
                'phone' => $validated['phone'] ?? null,
                'role' => $role,
                'business_name' => $validated['business_name'] ?? null,
                'password' => ! empty($validated['password']) ? $validated['password'] : Str::random(32),
            ]);
        }

        $user->syncRootAdminAccess();

        return response()->json([
            'message' => 'User synced.',
            'user_id' => $user->id,
            'main_panel_user_id' => $user->main_panel_user_id,
        ]);
    }

    /**
     * Local development helper to generate a signed SSO redirect URL for testing.
     */
    public function testLink(Request $request): JsonResponse
    {
        if (! app()->environment(['local', 'testing']) || ! config('sso.enable_dev_test', false)) {
            return response()->json(['message' => 'Direct SSO test links are disabled. Launch via the Main Panel.'], 403);
        }

        $ssoUrl = $this->buildSignedSsoUrl([
            'user_id' => $request->query('member_id', $request->query('user_id', 'VAN100001')),
            'name' => $request->query('name', 'Abhay Sahany'),
            'email' => $request->query('email', 'abhay@mainpanel.test'),
            'phone' => $request->query('phone', '+91 84399 92660'),
            'role' => $request->query('role', 'Root Admin'),
            'business_name' => $request->query('business_name', 'Sargi Boutique Shop'),
        ]);

        return response()->json([
            'sso_url' => $ssoUrl,
            'expires_in_seconds' => (int) config('sso.token_ttl', 60),
        ]);
    }

    /**
     * Local development web redirect simulating a click from the Main Panel.
     */
    public function testRedirect(Request $request)
    {
        if (! app()->environment(['local', 'testing']) || ! config('sso.enable_dev_test', false)) {
            abort(403, 'Direct SSO test links are disabled. Launch via the Main Panel.');
        }

        $ssoUrl = $this->buildSignedSsoUrl([
            'user_id' => $request->query('member_id', $request->query('user_id', 'VAN100001')),
            'name' => $request->query('name', 'Abhay Sahany'),
            'email' => $request->query('email', 'abhay@mainpanel.test'),
            'phone' => $request->query('phone', '+91 84399 92660'),
            'role' => $request->query('role', 'Root Admin'),
            'business_name' => $request->query('business_name', 'Sargi Boutique Shop'),
        ]);

        return redirect()->away($ssoUrl);
    }

    private function buildSignedSsoUrl(array $memberData): string
    {
        $payloadData = array_merge($memberData, [
            'nonce' => Str::random(32),
            'exp' => now()->addSeconds((int) config('sso.token_ttl', 60))->timestamp,
        ]);

        $payload = rtrim(strtr(base64_encode(json_encode($payloadData)), '+/', '-_'), '=');
        $sig = hash_hmac('sha256', $payload, (string) config('sso.shared_secret'));
        $frontendUrl = rtrim((string) config('sso.frontend_url', 'http://localhost:5173'), '/');

        return "{$frontendUrl}/sso-login?payload={$payload}&sig={$sig}";
    }

    /**
     * Resolve Main Panel base URL safely across local dev and live subdomains (e.g. marketing.vyaparadnet.com).
     */
    public static function resolveMainPanelUrl(?Request $request = null): string
    {
        $configured = rtrim((string) config('sso.main_panel_url', 'http://localhost:5174'), '/');
        $req = $request ?? request();
        $host = strtolower(trim((string) ($req?->getHost() ?: parse_url((string) config('app.url'), PHP_URL_HOST) ?: '')));
        $isLocalHost = $host === ''
            || in_array($host, ['localhost', '127.0.0.1', '::1', '0.0.0.0'], true)
            || str_ends_with($host, '.local');

        $pointsToLocal = preg_match('#^https?://(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(/|$)#i', $configured) === 1;

        if (! $isLocalHost && ($configured === '' || $pointsToLocal)) {
            $mainHost = preg_replace('/^marketing\./i', '', $host);
            return 'https://' . $mainHost;
        }

        return $configured;
    }
}
