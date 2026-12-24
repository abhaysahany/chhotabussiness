<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CentralLead;
use App\Models\CentralLeadFollowUp;
use App\Models\CentralLeadStatusHistory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class CentralLeadController extends Controller
{
    /**
     * Validate server-to-server internal secret for Marketing Tool bridge.
     */
    private function authorizeInternal(Request $request): bool
    {
        $expected = (string) config('services.marketing_tool.sso_secret', '');
        $provided = (string) $request->header('X-Internal-Secret', '');
        return $expected !== '' && hash_equals($expected, $provided);
    }

    private function applyFilters($query, Request $request): void
    {
        if ($cat = $request->query('lead_category')) {
            if (in_array($cat, ['company', 'individual'], true)) {
                $query->where('lead_category', $cat);
            }
        }

        if ($approval = $request->query('approval_status')) {
            if (in_array($approval, ['pending', 'approved', 'rejected'], true)) {
                $query->where('approval_status', $approval);
            }
        }

        if ($status = $request->query('lead_status')) {
            if (in_array($status, CentralLead::STATUSES, true)) {
                $query->where('lead_status', $status);
            }
        }

        if ($userCode = trim((string) $request->query('marketing_user_code', ''))) {
            $query->where('marketing_user_code', $userCode);
        }

        if ($from = $request->query('date_from')) {
            $query->whereDate('created_at', '>=', $from);
        }

        if ($to = $request->query('date_to')) {
            $query->whereDate('created_at', '<=', $to);
        }

        if ($search = trim((string) $request->query('search', ''))) {
            $like = "%{$search}%";
            $query->where(function ($q) use ($like) {
                $q->where('lead_code', 'like', $like)
                    ->orWhere('company_name', 'like', $like)
                    ->orWhere('contact_person_name', 'like', $like)
                    ->orWhere('full_name', 'like', $like)
                    ->orWhere('email', 'like', $like)
                    ->orWhere('contact_number', 'like', $like)
                    ->orWhere('marketing_user_name', 'like', $like)
                    ->orWhere('marketing_user_code', 'like', $like)
                    ->orWhere('lead_source', 'like', $like)
                    ->orWhere('city', 'like', $like);
            });
        }
    }

    private function buildSummary($leads): array
    {
        $total = $leads->count();
        $approved = $leads->where('approval_status', 'approved')->count();
        $success = $leads->where('lead_status', 'Success')->count();
        $conversionRate = $approved > 0 ? round(($success / $approved) * 100, 1) : 0.0;

        return [
            'total_leads' => $total,
            'new_leads' => $leads->where('lead_status', 'New')->count(),
            'pending_approvals' => $leads->where('approval_status', 'pending')->count(),
            'approved_leads' => $approved,
            'rejected_leads' => $leads->where('approval_status', 'rejected')->count(),
            'following_up' => $leads->where('lead_status', 'Following Up')->count(),
            'success_leads' => $success,
            'cancelled_leads' => $leads->where('lead_status', 'Cancelled')->count(),
            'hold_leads' => $leads->where('lead_status', 'Hold')->count(),
            'conversion_rate' => $conversionRate,
            'total_deal_value' => (float) $leads->sum('deal_value'),
            'won_deal_value' => (float) $leads->where('lead_status', 'Success')->sum('deal_value'),
            'total_budget' => (float) $leads->sum('estimated_budget'),
            'won_budget' => (float) $leads->where('lead_status', 'Success')->sum('estimated_budget'),
        ];
    }

    private function adminMeta(Request $request): array
    {
        $user = $request->user();
        return [
            'id' => $user?->id,
            'name' => $user?->name ?? $user?->username ?? 'Administrator',
        ];
    }

    // =========================================================================
    // INTERNAL BRIDGE ENDPOINTS (CALLED BY MARKETING TOOL BACKEND)
    // =========================================================================

    public function internalStore(Request $request): JsonResponse
    {
        if (!$this->authorizeInternal($request)) {
            return response()->json(['status' => 'error', 'message' => 'Unauthorized internal call.'], 403);
        }

        $category = (string) $request->input('lead_category', 'company');

        $rules = [
            'lead_category' => ['required', Rule::in(['company', 'individual'])],
            'marketing_user_id' => ['nullable', 'integer'],
            'marketing_user_code' => ['required', 'string', 'max:60'],
            'marketing_user_name' => ['required', 'string', 'max:150'],
            'marketing_user_email' => ['nullable', 'email', 'max:180'],
            'email' => ['nullable', 'email', 'max:180'],
            'contact_number' => ['required', 'string', 'max:40'],
            'alternate_contact_number' => ['nullable', 'string', 'max:40'],
            'city' => ['nullable', 'string', 'max:100'],
            'state' => ['nullable', 'string', 'max:100'],
            'country' => ['nullable', 'string', 'max:100'],
            'requirement_details' => ['required', 'string', 'max:5000'],
            'lead_source' => ['required', 'string', 'max:100'],
            'additional_notes' => ['nullable', 'string', 'max:3000'],
        ];

        if ($category === 'company') {
            $rules['company_name'] = ['required', 'string', 'max:200'];
            $rules['contact_person_name'] = ['required', 'string', 'max:150'];
            $rules['designation'] = ['nullable', 'string', 'max:120'];
            $rules['website'] = ['nullable', 'string', 'max:255'];
            $rules['industry'] = ['nullable', 'string', 'max:120'];
            $rules['company_address'] = ['nullable', 'string', 'max:1000'];
        } else {
            $rules['full_name'] = ['required', 'string', 'max:150'];
        }

        $validated = $request->validate($rules);

        // Duplicate prevention hash (same category + normalized phone + primary name within 24h)
        $primaryName = $category === 'company'
            ? strtolower(trim((string) ($validated['company_name'] ?? '')))
            : strtolower(trim((string) ($validated['full_name'] ?? '')));
        $cleanPhone = preg_replace('/\D+/', '', (string) $validated['contact_number']);
        $dupHash = hash('sha256', "{$category}|{$cleanPhone}|{$primaryName}");

        $duplicate = CentralLead::where('duplicate_hash', $dupHash)
            ->where('created_at', '>=', now()->subHours(24))
            ->where('approval_status', '!=', 'rejected')
            ->first();

        if ($duplicate) {
            return response()->json([
                'status' => 'error',
                'message' => "A matching lead ({$duplicate->lead_code}) was already submitted in the last 24 hours.",
            ], 409);
        }

        $lead = DB::transaction(function () use ($validated, $category, $dupHash) {
            $lead = CentralLead::create([
                ...$validated,
                'lead_code' => CentralLead::generateLeadCode(),
                'lead_category' => $category,
                'approval_status' => 'pending',
                'lead_status' => 'New',
                'duplicate_hash' => $dupHash,
            ]);

            CentralLeadStatusHistory::create([
                'lead_id' => $lead->id,
                'previous_status' => null,
                'new_status' => 'New',
                'action_type' => 'created',
                'reason' => 'Lead submitted by marketing user for admin verification.',
                'updated_by_type' => 'marketing_user',
                'updated_by_id' => $validated['marketing_user_id'] ?? null,
                'updated_by_name' => $validated['marketing_user_name'],
                'created_at' => now(),
            ]);

            return $lead;
        });

        return response()->json([
            'status' => 'success',
            'message' => "Lead {$lead->lead_code} submitted successfully for Admin verification.",
            'lead' => $lead->toMarketingArray(),
        ], 201);
    }

    public function internalMarketingIndex(Request $request): JsonResponse
    {
        if (!$this->authorizeInternal($request)) {
            return response()->json(['status' => 'error', 'message' => 'Unauthorized internal call.'], 403);
        }

        $userCode = trim((string) $request->query('marketing_user_code', ''));
        if ($userCode === '') {
            return response()->json(['status' => 'error', 'message' => 'marketing_user_code is required.'], 422);
        }

        $baseQuery = CentralLead::where('marketing_user_code', $userCode);
        $allOwned = (clone $baseQuery)->get();

        $filteredQuery = (clone $baseQuery)->with(['statusHistories'])->latest();
        $this->applyFilters($filteredQuery, $request);
        $leads = $filteredQuery->get()->map(fn (CentralLead $l) => $l->toMarketingArray());

        return response()->json([
            'status' => 'success',
            'summary' => $this->buildSummary($allOwned),
            'leads' => $leads,
            'sources' => CentralLead::SOURCES,
            'statuses' => CentralLead::STATUSES,
        ]);
    }

    public function internalMarketingShow(Request $request, int $id): JsonResponse
    {
        if (!$this->authorizeInternal($request)) {
            return response()->json(['status' => 'error', 'message' => 'Unauthorized internal call.'], 403);
        }

        $userCode = trim((string) $request->query('marketing_user_code', ''));
        $lead = CentralLead::with(['statusHistories'])
            ->where('id', $id)
            ->where('marketing_user_code', $userCode)
            ->first();

        if (!$lead) {
            return response()->json(['status' => 'error', 'message' => 'Lead not found.'], 404);
        }

        return response()->json([
            'status' => 'success',
            'lead' => $lead->toMarketingArray(),
        ]);
    }

    // =========================================================================
    // ADMIN PANEL ENDPOINTS (PROTECTED BY SANCTUM)
    // =========================================================================

    public function analytics(Request $request): JsonResponse
    {
        $query = CentralLead::query();
        $this->applyFilters($query, $request);
        $leads = $query->get();

        $summary = $this->buildSummary($leads);

        // Marketing User Performance Leaderboard
        $userPerformance = $leads->groupBy(fn ($l) => $l->marketing_user_code ?: 'UNKNOWN')
            ->map(function ($group, $code) {
                $first = $group->first();
                $approved = $group->where('approval_status', 'approved')->count();
                $success = $group->where('lead_status', 'Success')->count();
                return [
                    'marketing_user_code' => $code,
                    'marketing_user_name' => $first->marketing_user_name ?: $code,
                    'marketing_user_email' => $first->marketing_user_email,
                    'total_leads' => $group->count(),
                    'pending_leads' => $group->where('approval_status', 'pending')->count(),
                    'approved_leads' => $approved,
                    'rejected_leads' => $group->where('approval_status', 'rejected')->count(),
                    'following_up' => $group->where('lead_status', 'Following Up')->count(),
                    'success_leads' => $success,
                    'cancelled_leads' => $group->where('lead_status', 'Cancelled')->count(),
                    'hold_leads' => $group->where('lead_status', 'Hold')->count(),
                    'conversion_rate' => $approved > 0 ? round(($success / $approved) * 100, 1) : 0.0,
                    'total_budget' => (float) $group->sum('estimated_budget'),
                ];
            })
            ->sortByDesc('total_leads')
            ->values();

        // Source Breakdown
        $bySource = $leads->groupBy(fn ($l) => $l->lead_source ?: 'Other')
            ->map(fn ($group, $source) => [
                'label' => $source,
                'count' => $group->count(),
            ])
            ->sortByDesc('count')
            ->values();

        // Category Breakdown
        $byCategory = [
            ['label' => 'Company / Business', 'key' => 'company', 'count' => $leads->where('lead_category', 'company')->count()],
            ['label' => 'Individual Person', 'key' => 'individual', 'count' => $leads->where('lead_category', 'individual')->count()],
        ];

        // Distinct Marketing Users for Filter Dropdown
        $marketingUsers = CentralLead::query()
            ->select('marketing_user_code', 'marketing_user_name')
            ->whereNotNull('marketing_user_code')
            ->distinct()
            ->orderBy('marketing_user_name')
            ->get();

        return response()->json([
            'status' => 'success',
            'summary' => $summary,
            'user_performance' => $userPerformance,
            'by_source' => $bySource,
            'by_category' => $byCategory,
            'marketing_users' => $marketingUsers,
            'sources' => CentralLead::SOURCES,
            'statuses' => CentralLead::STATUSES,
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $query = CentralLead::withCount('followUps')->latest();

        $tab = $request->query('tab', 'all');
        if ($tab === 'new') {
            $query->where('approval_status', 'pending');
        } elseif ($tab === 'active') {
            $query->where('approval_status', 'approved');
        } elseif ($tab === 'rejected') {
            $query->where('approval_status', 'rejected');
        }

        $this->applyFilters($query, $request);

        return response()->json([
            'status' => 'success',
            'leads' => $query->get(),
        ]);
    }

    public function show(int $id): JsonResponse
    {
        $lead = CentralLead::with(['followUps', 'statusHistories'])->find($id);
        if (!$lead) {
            return response()->json(['status' => 'error', 'message' => 'Lead not found.'], 404);
        }

        return response()->json([
            'status' => 'success',
            'lead' => $lead,
        ]);
    }

    public function approve(Request $request, int $id): JsonResponse
    {
        $lead = CentralLead::find($id);
        if (!$lead) {
            return response()->json(['status' => 'error', 'message' => 'Lead not found.'], 404);
        }

        $admin = $this->adminMeta($request);
        $remark = trim((string) $request->input('remark', ''));

        DB::transaction(function () use ($lead, $admin, $remark) {
            $prev = $lead->lead_status;
            $lead->update([
                'approval_status' => 'approved',
                'lead_status' => 'Following Up',
                'approved_by_admin_id' => $admin['id'],
                'approved_by_admin_name' => $admin['name'],
                'approved_at' => now(),
                'rejection_reason' => null,
                'admin_public_remark' => $remark !== '' ? $remark : $lead->admin_public_remark,
            ]);

            CentralLeadStatusHistory::create([
                'lead_id' => $lead->id,
                'previous_status' => $prev,
                'new_status' => 'Following Up',
                'action_type' => 'approved',
                'reason' => $remark !== '' ? $remark : 'Admin accepted lead and started Following Up.',
                'updated_by_type' => 'admin',
                'updated_by_id' => $admin['id'],
                'updated_by_name' => $admin['name'],
                'created_at' => now(),
            ]);
        });

        return response()->json([
            'status' => 'success',
            'message' => "Lead {$lead->lead_code} moved to Following Up.",
            'lead' => $lead->fresh(['followUps', 'statusHistories']),
        ]);
    }

    public function reject(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'reason' => ['required', 'string', 'min:3', 'max:1500'],
        ]);

        $lead = CentralLead::find($id);
        if (!$lead) {
            return response()->json(['status' => 'error', 'message' => 'Lead not found.'], 404);
        }

        $admin = $this->adminMeta($request);

        DB::transaction(function () use ($lead, $admin, $validated) {
            $prev = $lead->lead_status;
            $lead->update([
                'approval_status' => 'rejected',
                'lead_status' => 'Cancelled',
                'rejection_reason' => $validated['reason'],
                'cancellation_reason' => $validated['reason'],
                'admin_public_remark' => $validated['reason'],
                'rejected_by_admin_id' => $admin['id'],
                'rejected_by_admin_name' => $admin['name'],
                'rejected_at' => now(),
                'closed_at' => now(),
            ]);

            CentralLeadStatusHistory::create([
                'lead_id' => $lead->id,
                'previous_status' => $prev,
                'new_status' => 'Cancelled',
                'action_type' => 'rejected',
                'reason' => $validated['reason'],
                'updated_by_type' => 'admin',
                'updated_by_id' => $admin['id'],
                'updated_by_name' => $admin['name'],
                'created_at' => now(),
            ]);
        });

        return response()->json([
            'status' => 'success',
            'message' => "Lead {$lead->lead_code} rejected.",
            'lead' => $lead->fresh(['followUps', 'statusHistories']),
        ]);
    }

    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'lead_status' => ['required', Rule::in(CentralLead::STATUSES)],
            'reason' => ['nullable', 'string', 'max:1500'],
            'admin_public_remark' => ['nullable', 'string', 'max:1500'],
            'closure_summary' => ['nullable', 'string', 'max:2000'],
        ]);

        if ($validated['lead_status'] === 'Cancelled' && trim((string) ($validated['reason'] ?? '')) === '') {
            return response()->json([
                'status' => 'error',
                'message' => 'A cancellation reason is mandatory when setting status to Cancelled.',
            ], 422);
        }

        $lead = CentralLead::find($id);
        if (!$lead) {
            return response()->json(['status' => 'error', 'message' => 'Lead not found.'], 404);
        }

        if ($lead->approval_status !== 'approved') {
            return response()->json([
                'status' => 'error',
                'message' => 'Please approve this lead first before updating its workflow status.',
            ], 422);
        }

        $admin = $this->adminMeta($request);

        DB::transaction(function () use ($lead, $admin, $validated) {
            $prev = $lead->lead_status;
            $updates = [
                'lead_status' => $validated['lead_status'],
            ];

            if (!empty($validated['reason']) && $validated['lead_status'] === 'Cancelled') {
                $updates['cancellation_reason'] = $validated['reason'];
            }
            if (array_key_exists('admin_public_remark', $validated) && $validated['admin_public_remark'] !== null) {
                $updates['admin_public_remark'] = $validated['admin_public_remark'];
            }
            if (array_key_exists('closure_summary', $validated) && $validated['closure_summary'] !== null) {
                $updates['closure_summary'] = $validated['closure_summary'];
            }
            if (in_array($validated['lead_status'], ['Success', 'Cancelled'], true)) {
                $updates['closed_at'] = now();
            }

            $lead->update($updates);

            CentralLeadStatusHistory::create([
                'lead_id' => $lead->id,
                'previous_status' => $prev,
                'new_status' => $validated['lead_status'],
                'action_type' => 'status_changed',
                'reason' => $validated['reason'] ?? ($validated['admin_public_remark'] ?? null),
                'updated_by_type' => 'admin',
                'updated_by_id' => $admin['id'],
                'updated_by_name' => $admin['name'],
                'created_at' => now(),
            ]);
        });

        return response()->json([
            'status' => 'success',
            'message' => "Status updated to {$validated['lead_status']}.",
            'lead' => $lead->fresh(['followUps', 'statusHistories']),
        ]);
    }

    public function storeFollowUp(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'channel' => ['required', 'string', 'max:40'],
            'summary' => ['required', 'string', 'max:255'],
            'notes' => ['nullable', 'string', 'max:3000'],
            'next_follow_up_date' => ['nullable', 'date'],
            'next_follow_up_time' => ['nullable', 'string', 'max:10'],
            'visible_to_marketing' => ['nullable', 'boolean'],
        ]);

        $lead = CentralLead::find($id);
        if (!$lead) {
            return response()->json(['status' => 'error', 'message' => 'Lead not found.'], 404);
        }

        if ($lead->approval_status !== 'approved') {
            return response()->json([
                'status' => 'error',
                'message' => 'Rejected or pending leads cannot receive follow-ups. Approve the lead first.',
            ], 422);
        }

        $admin = $this->adminMeta($request);

        DB::transaction(function () use ($lead, $admin, $validated) {
            $isPublic = (bool) ($validated['visible_to_marketing'] ?? false);

            CentralLeadFollowUp::create([
                'lead_id' => $lead->id,
                'admin_id' => $admin['id'],
                'admin_name' => $admin['name'],
                'channel' => $validated['channel'],
                'summary' => $validated['summary'],
                'notes' => $validated['notes'] ?? null,
                'next_follow_up_date' => $validated['next_follow_up_date'] ?? null,
                'next_follow_up_time' => $validated['next_follow_up_time'] ?? null,
                'visible_to_marketing' => $isPublic,
            ]);

            $updates = [];
            if (!empty($validated['next_follow_up_date'])) {
                $updates['next_follow_up_date'] = $validated['next_follow_up_date'];
            }
            if (!empty($validated['next_follow_up_time'])) {
                $updates['next_follow_up_time'] = $validated['next_follow_up_time'];
            }

            $prev = $lead->lead_status;
            if ($lead->approval_status === 'approved' && $lead->lead_status === 'New') {
                $updates['lead_status'] = 'Following Up';
            }

            if (!empty($updates)) {
                $lead->update($updates);
            }

            CentralLeadStatusHistory::create([
                'lead_id' => $lead->id,
                'previous_status' => $prev,
                'new_status' => $lead->lead_status,
                'action_type' => 'follow_up_added',
                'reason' => $isPublic
                    ? "[{$validated['channel']}] {$validated['summary']}"
                    : 'Internal follow-up logged by Admin.',
                'updated_by_type' => 'admin',
                'updated_by_id' => $admin['id'],
                'updated_by_name' => $admin['name'],
                'created_at' => now(),
            ]);
        });

        return response()->json([
            'status' => 'success',
            'message' => 'Follow-up recorded successfully.',
            'lead' => $lead->fresh(['followUps', 'statusHistories']),
        ], 201);
    }

    public function updateFinancials(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'quotation_amount' => ['nullable', 'numeric', 'min:0'],
            'project_amount' => ['nullable', 'numeric', 'min:0'],
            'deal_value' => ['nullable', 'numeric', 'min:0'],
            'payment_status' => ['nullable', Rule::in(CentralLead::PAYMENT_STATUSES)],
            'payment_notes' => ['nullable', 'string', 'max:2000'],
            'interest_level' => ['nullable', Rule::in(CentralLead::INTEREST_LEVELS)],
            'requirement_details' => ['nullable', 'string', 'max:5000'],
        ]);

        $lead = CentralLead::find($id);
        if (!$lead) {
            return response()->json(['status' => 'error', 'message' => 'Lead not found.'], 404);
        }

        if ($lead->approval_status !== 'approved') {
            return response()->json([
                'status' => 'error',
                'message' => 'Start Following Up on this lead first before managing financials.',
            ], 422);
        }

        $admin = $this->adminMeta($request);

        DB::transaction(function () use ($lead, $admin, $validated) {
            $lead->update($validated);

            CentralLeadStatusHistory::create([
                'lead_id' => $lead->id,
                'previous_status' => $lead->lead_status,
                'new_status' => $lead->lead_status,
                'action_type' => 'financials_updated',
                'reason' => 'Admin updated quotation / deal / payment details.',
                'updated_by_type' => 'admin',
                'updated_by_id' => $admin['id'],
                'updated_by_name' => $admin['name'],
                'created_at' => now(),
            ]);
        });

        return response()->json([
            'status' => 'success',
            'message' => 'Financial & deal details updated.',
            'lead' => $lead->fresh(['followUps', 'statusHistories']),
        ]);
    }

    public function updateNotes(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'internal_admin_note' => ['nullable', 'string', 'max:5000'],
            'admin_public_remark' => ['nullable', 'string', 'max:2000'],
            'assigned_to_admin_name' => ['nullable', 'string', 'max:150'],
        ]);

        $lead = CentralLead::find($id);
        if (!$lead) {
            return response()->json(['status' => 'error', 'message' => 'Lead not found.'], 404);
        }

        $lead->update($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Notes & assignment updated.',
            'lead' => $lead->fresh(['followUps', 'statusHistories']),
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $lead = CentralLead::find($id);
        if (!$lead) {
            return response()->json(['status' => 'error', 'message' => 'Lead not found.'], 404);
        }
        $lead->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Lead deleted successfully.',
        ]);
    }
}
