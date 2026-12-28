<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\MemberIdGeneratorService;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use RuntimeException;

class AdminStaffController extends Controller
{
    /**
     * Resolve the platform Root Sponsor account (e.g. VAN100001).
     */
    private function resolveRootSponsor(): ?User
    {
        return User::where('user_code', 'VAN100001')
            ->orWhere('sponsor_id', 'Root')
            ->orderBy('id')
            ->first();
    }

    /**
     * Return Root Sponsor details for the Staff Registration form.
     */
    public function rootSponsorInfo()
    {
        $root = $this->resolveRootSponsor();

        if (!$root) {
            return response()->json([
                'status' => 'error',
                'message' => 'Root Sponsor account not found.',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'root_sponsor' => [
                'id' => $root->id,
                'user_code' => $root->user_code,
                'name' => $root->name,
                'email' => $root->email,
            ],
        ]);
    }

    /**
     * List all registered staff accounts (staff_status = 1).
     */
    public function index(Request $request)
    {
        $query = User::where('staff_status', 1)->orderBy('id', 'desc');

        if ($request->filled('search')) {
            $search = '%' . trim($request->search) . '%';
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', $search)
                    ->orWhere('email', 'like', $search)
                    ->orWhere('phone', 'like', $search)
                    ->orWhere('user_code', 'like', $search);
            });
        }

        if ($request->filled('status') && $request->status !== 'all') {
            $query->where('status', strtolower($request->status));
        }

        $staff = $query->get()->map(function ($u) {
            return [
                'id' => $u->id,
                'user_code' => $u->user_code,
                'name' => $u->name,
                'email' => $u->email,
                'phone' => $u->phone ?: '',
                'sponsor_id' => $u->sponsor_id ?: 'VAN100001',
                'staff_status' => (int) ($u->staff_status ?? 1),
                'status' => ucfirst($u->status ?: 'active'),
                'rank' => $u->rank ?: 'Bronze Starter',
                'created_at' => $u->created_at ? $u->created_at->format('Y-m-d H:i:s') : null,
            ];
        });

        return response()->json([
            'status' => 'success',
            'staff' => $staff,
            'total' => $staff->count(),
        ]);
    }

    /**
     * Register a new Staff account in the `users` table directly under the Root ID.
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
        if (isset($data['phone']) && is_string($data['phone'])) {
            $data['phone'] = trim($data['phone']);
        }

        $validator = Validator::make($data, [
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email',
            'phone' => 'nullable|digits_between:10,15',
            'password' => 'required|string|min:6',
        ], [
            'name.required' => 'Full Name is required.',
            'email.required' => 'Email address is required.',
            'email.email' => 'Please enter a valid email address.',
            'email.unique' => 'This email address is already registered.',
            'password.required' => 'Password is required.',
            'password.min' => 'Password must be at least 6 characters.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $rootSponsor = $this->resolveRootSponsor();
        if (!$rootSponsor) {
            return response()->json([
                'status' => 'error',
                'message' => 'Root Sponsor ID (VAN100001) not found. Cannot register staff.',
            ], 422);
        }

        try {
            $user = app(MemberIdGeneratorService::class)->createMemberWithUniqueId([
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => !empty($data['phone']) ? $data['phone'] : null,
                'password' => Hash::make($data['password']),
                'sponsor_id' => $rootSponsor->user_code ?: (string) $rootSponsor->id,
                'sponsor_onboarding_status' => 'completed',
                'email_verified_at' => now(),
                'status' => 'active',
                'staff_status' => 1,
            ]);
        } catch (QueryException $e) {
            if (($e->errorInfo[1] ?? null) == 1062 || str_contains($e->getMessage(), 'Duplicate entry')) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'This email address is already registered.',
                    'errors' => [
                        'email' => ['This email address is already registered.'],
                    ],
                ], 409);
            }
            throw $e;
        } catch (RuntimeException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unable to generate a unique Member ID right now. Please try again.',
            ], 503);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Staff registration successful! Account created under Root ID.',
            'staff' => [
                'id' => $user->id,
                'user_code' => $user->user_code,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'sponsor_id' => $user->sponsor_id,
                'staff_status' => (int) $user->staff_status,
                'status' => $user->status,
                'created_at' => $user->created_at,
            ],
        ], 201);
    }
}

