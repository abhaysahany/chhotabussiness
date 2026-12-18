<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;

class AuthController extends Controller
{
    /**
     * Direct standalone registration is disabled. Users must register and log in via Main Panel SSO.
     */
    public function register(Request $request): JsonResponse
    {
        return response()->json([
            'message' => 'Direct registration is disabled. Please register via the Main Panel and launch Marketing Tool from your dashboard.',
            'main_panel_url' => rtrim((string) config('sso.main_panel_url', 'http://localhost:5174'), '/'),
        ], 403);
    }

    /**
     * Direct standalone login is disabled. Users must authenticate via Main Panel SSO.
     */
    public function login(Request $request): JsonResponse
    {
        return response()->json([
            'message' => 'Direct login is disabled. Please sign in to the Main Panel and click Marketing Tool in your sidebar.',
            'main_panel_url' => rtrim((string) config('sso.main_panel_url', 'http://localhost:5174'), '/'),
        ], 403);
    }

    /**
     * Return the currently authenticated user.
     */
    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'user' => $request->user(),
        ]);
    }

    /**
     * Revoke the current access token.
     */
    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Logged out successfully.',
        ]);
    }

    /**
     * Fallback credential verification against Main Panel server-to-server endpoint.
     */
    private function verifyWithMainPanel(string $email, string $password, string $verifyUrl): ?User
    {
        try {
            $response = Http::timeout(5)
                ->withHeaders([
                    'X-SSO-Secret' => config('sso.shared_secret'),
                    'Accept' => 'application/json',
                ])
                ->post($verifyUrl, [
                    'email' => $email,
                    'password' => $password,
                ]);

            if (! $response->successful()) {
                return null;
            }

            $data = $response->json('user');
            if (! is_array($data) || empty($data['email'])) {
                return null;
            }

            return User::updateOrCreate(
                ['email' => $data['email']],
                [
                    'main_panel_user_id' => $data['id'] ?? null,
                    'name' => $data['name'] ?? explode('@', $email)[0],
                    'phone' => $data['phone'] ?? null,
                    'role' => $data['role'] ?? 'Marketer',
                    'business_name' => $data['business_name'] ?? null,
                    'password' => $password,
                ]
            );
        } catch (\Throwable) {
            return null;
        }
    }
}
