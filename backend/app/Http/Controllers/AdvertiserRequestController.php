<?php

namespace App\Http\Controllers;

use App\Models\AdvertiserRequest;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class AdvertiserRequestController extends Controller
{
    private function resolveAuthenticatedUser(Request $request): ?User
    {
        $user = auth('sanctum')->user() ?: $request->user();
        if (!$user && $request->filled('user_code')) {
            $user = User::where('user_code', $request->input('user_code'))->first();
        }
        if (!$user && $request->filled('user_id')) {
            $user = User::find($request->input('user_id'));
        }

        return $user instanceof User ? $user : null;
    }

    /**
     * User: Get current advertiser status and latest/past requests.
     */
    public function getMyStatus(Request $request)
    {
        $user = $this->resolveAuthenticatedUser($request);
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'Unauthenticated.'], 401);
        }

        $requests = AdvertiserRequest::where('user_id', $user->id)
            ->orderByDesc('id')
            ->get();

        $latest = $requests->first();
        $advertiserStatus = strtolower((string) ($user->advertiser_status ?? 'none'));
        if ($advertiserStatus === 'none' && $latest) {
            $advertiserStatus = strtolower((string) $latest->status);
        }
        $userType = ($user->user_type && strtolower((string) $user->user_type) !== 'normal')
            ? $user->user_type
            : ($advertiserStatus === 'approved' ? 'Advertiser' : 'Associate');

        return response()->json([
            'status' => 'success',
            'advertiser_status' => $advertiserStatus,
            'user_type' => $userType,
            'is_advertiser' => $advertiserStatus === 'approved' || strtolower((string) $userType) === 'advertiser',
            'latest_request' => $latest,
            'requests' => $requests,
            'user' => $user,
        ]);
    }

    /**
     * User: Submit a new Advertiser Request to Admin.
     */
    public function storeRequest(Request $request)
    {
        $user = $this->resolveAuthenticatedUser($request);
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'Unauthenticated.'], 401);
        }

        $currentStatus = strtolower((string) ($user->advertiser_status ?? 'none'));
        if ($currentStatus === 'approved') {
            return response()->json([
                'status' => 'error',
                'message' => 'You are already an approved Advertiser.',
            ], 422);
        }

        $hasPending = AdvertiserRequest::where('user_id', $user->id)
            ->where('status', 'pending')
            ->exists();

        if ($hasPending || $currentStatus === 'pending') {
            return response()->json([
                'status' => 'error',
                'message' => 'Your advertiser request is already pending admin approval.',
            ], 422);
        }

        $validator = Validator::make($request->all(), [
            'business_category' => 'nullable|string|max:120',
            'message' => 'nullable|string|max:2000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $created = DB::transaction(function () use ($request, $user) {
            $reqRow = AdvertiserRequest::create([
                'user_id' => $user->id,
                'user_code' => $user->user_code,
                'business_name' => trim((string) ($user->name ?: 'Member')),
                'contact_name' => trim((string) ($user->name ?: 'Member')),
                'email' => trim((string) ($user->email ?: '')),
                'phone' => trim((string) ($user->phone ?: 'N/A')),
                'website_or_social' => null,
                'business_category' => trim((string) $request->input('business_category', '')),
                'ad_budget' => null,
                'message' => trim((string) $request->input('message', '')),
                'status' => 'pending',
            ]);

            $user->advertiser_status = 'pending';
            $user->save();

            return $reqRow;
        });

        return response()->json([
            'status' => 'success',
            'message' => 'Advertiser request sent to Admin successfully! You will become an Advertiser once approved.',
            'advertiser_status' => 'pending',
            'latest_request' => $created,
            'user' => $user->fresh(),
        ], 201);
    }

    /**
     * Admin: List all Advertiser Requests with status counts & search.
     */
    public function adminIndex(Request $request)
    {
        $pendingCount = AdvertiserRequest::where('status', 'pending')->count();
        $approvedCount = AdvertiserRequest::where('status', 'approved')->count();
        $rejectedCount = AdvertiserRequest::where('status', 'rejected')->count();

        $query = AdvertiserRequest::with('user:id,name,email,phone,user_code,advertiser_status,user_type,rank,status');

        if ($request->filled('status') && $request->input('status') !== 'all') {
            $query->where('status', strtolower((string) $request->input('status')));
        }

        if ($request->filled('search')) {
            $s = trim((string) $request->input('search'));
            $query->where(function ($q) use ($s) {
                $q->where('business_name', 'like', "%{$s}%")
                    ->orWhere('contact_name', 'like', "%{$s}%")
                    ->orWhere('email', 'like', "%{$s}%")
                    ->orWhere('phone', 'like', "%{$s}%")
                    ->orWhere('user_code', 'like', "%{$s}%")
                    ->orWhere('business_category', 'like', "%{$s}%");
            });
        }

        $items = $query->orderByDesc('id')->get();

        return response()->json([
            'status' => 'success',
            'requests' => $items,
            'counts' => [
                'pending' => $pendingCount,
                'approved' => $approvedCount,
                'rejected' => $rejectedCount,
                'all' => $pendingCount + $approvedCount + $rejectedCount,
            ],
        ]);
    }

    /**
     * Admin: Approve an Advertiser Request and upgrade user's advertiser_status to approved.
     */
    public function adminApprove(Request $request, $id)
    {
        $advRequest = AdvertiserRequest::find($id);
        if (!$advRequest) {
            return response()->json(['status' => 'error', 'message' => 'Advertiser request not found.'], 404);
        }

        if (strtolower((string) $advRequest->status) !== 'pending') {
            return response()->json([
                'status' => 'error',
                'message' => "This advertiser request has already been {$advRequest->status} and cannot be modified.",
            ], 422);
        }

        $validator = Validator::make($request->all(), [
            'training_completed' => 'required|accepted',
        ], [
            'training_completed.required' => 'Training Completed checkbox must be ticked before approving this advertiser request.',
            'training_completed.accepted' => 'Training Completed checkbox must be ticked before approving this advertiser request.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $admin = auth('admin')->user() ?: auth('sanctum')->user() ?: $request->user();

        DB::transaction(function () use ($advRequest, $request, $admin) {
            $advRequest->status = 'approved';
            $advRequest->admin_note = $request->filled('note') ? trim((string) $request->input('note')) : null;
            $advRequest->reviewed_by_admin_id = $admin?->id;
            $advRequest->reviewed_at = now();
            $advRequest->save();

            $user = User::find($advRequest->user_id);
            if ($user) {
                $user->advertiser_status = 'approved';
                $user->user_type = 'Advertiser';
                $user->save();
            }
        });

        return response()->json([
            'status' => 'success',
            'message' => "✓ {$advRequest->contact_name} ({$advRequest->user_code}) is now an approved Advertiser!",
            'request' => $advRequest->fresh('user:id,name,email,phone,user_code,advertiser_status,user_type,rank,status'),
        ]);
    }

    /**
     * Admin: Reject an Advertiser Request with reason.
     */
    public function adminReject(Request $request, $id)
    {
        $validator = Validator::make($request->all(), [
            'reason' => 'required|string|min:3|max:500',
        ], [
            'reason.required' => 'Rejection reason is required.',
            'reason.min' => 'Rejection reason must be at least 3 characters.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $advRequest = AdvertiserRequest::find($id);
        if (!$advRequest) {
            return response()->json(['status' => 'error', 'message' => 'Advertiser request not found.'], 404);
        }

        if (strtolower((string) $advRequest->status) !== 'pending') {
            return response()->json([
                'status' => 'error',
                'message' => "This advertiser request has already been {$advRequest->status} and cannot be modified.",
            ], 422);
        }

        $admin = auth('admin')->user() ?: auth('sanctum')->user() ?: $request->user();

        DB::transaction(function () use ($advRequest, $request, $admin) {
            $advRequest->status = 'rejected';
            $advRequest->admin_note = trim((string) $request->input('reason'));
            $advRequest->reviewed_by_admin_id = $admin?->id;
            $advRequest->reviewed_at = now();
            $advRequest->save();

            $user = User::find($advRequest->user_id);
            if ($user) {
                $user->advertiser_status = 'rejected';
                $user->user_type = 'Associate';
                $user->save();
            }
        });

        return response()->json([
            'status' => 'success',
            'message' => "⚠️ Advertiser request rejected for {$advRequest->contact_name}.",
            'request' => $advRequest->fresh('user:id,name,email,phone,user_code,advertiser_status,user_type,rank,status'),
        ]);
    }
}
