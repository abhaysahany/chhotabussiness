<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class CentralLeadProxyController extends Controller
{
    private function mainApiBase(): string
    {
        return rtrim((string) config('sso.main_panel_api_url', 'http://127.0.0.1:8000/api'), '/');
    }

    private function secret(): string
    {
        return (string) config('sso.shared_secret', '');
    }

    private function userCode(Request $request): string
    {
        $user = $request->user();
        return (string) ($user->main_panel_user_id ?: 'MKT-' . $user->id);
    }

    public function index(Request $request): JsonResponse
    {
        $query = array_merge($request->query(), [
            'marketing_user_code' => $this->userCode($request),
        ]);

        try {
            $response = Http::timeout(12)
                ->withHeaders(['X-Internal-Secret' => $this->secret(), 'Accept' => 'application/json'])
                ->get($this->mainApiBase() . '/internal/central-leads', $query);

            return response()->json($response->json() ?? [], $response->status());
        } catch (\Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Could not reach Central Lead Server: ' . $e->getMessage(),
            ], 502);
        }
    }

    public function show(Request $request, int $id): JsonResponse
    {
        try {
            $response = Http::timeout(12)
                ->withHeaders(['X-Internal-Secret' => $this->secret(), 'Accept' => 'application/json'])
                ->get($this->mainApiBase() . "/internal/central-leads/{$id}", [
                    'marketing_user_code' => $this->userCode($request),
                ]);

            return response()->json($response->json() ?? [], $response->status());
        } catch (\Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Could not reach Central Lead Server: ' . $e->getMessage(),
            ], 502);
        }
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        $payload = array_merge($request->all(), [
            'marketing_user_id' => $user->id,
            'marketing_user_code' => $this->userCode($request),
            'marketing_user_name' => $user->name,
            'marketing_user_email' => $user->email,
        ]);

        try {
            $response = Http::timeout(15)
                ->withHeaders(['X-Internal-Secret' => $this->secret(), 'Accept' => 'application/json'])
                ->post($this->mainApiBase() . '/internal/central-leads', $payload);

            return response()->json($response->json() ?? [], $response->status());
        } catch (\Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Could not reach Central Lead Server: ' . $e->getMessage(),
            ], 502);
        }
    }
}
