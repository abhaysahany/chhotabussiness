<?php

namespace App\Http\Controllers;

use App\Models\Admin;
use App\Models\BusinessGroup;
use App\Models\BusinessLink;
use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Laravel\Sanctum\PersonalAccessToken;

class SocialNetworkController extends Controller
{
    /**
     * Fetch all WhatsApp / business groups submitted by the authenticated user.
     */
    public function getBusinessGroup(Request $request)
    {
        $user = auth('sanctum')->user() ?: $request->user();
        if (!$user instanceof User) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized user access.',
            ], 403);
        }

        $businessGroups = BusinessGroup::where('user_id', $user->id)
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'status' => 'success',
            'business_groups' => $businessGroups,
            'business_group' => $businessGroups->first(),
        ]);
    }

    /**
     * View a single WhatsApp / business group owned by the authenticated user.
     */
    public function showBusinessGroup(Request $request, $id)
    {
        $user = auth('sanctum')->user() ?: $request->user();
        if (!$user instanceof User) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized user access.',
            ], 403);
        }

        $businessGroup = BusinessGroup::find($id);
        if (!$businessGroup) {
            return response()->json([
                'status' => 'error',
                'message' => 'WhatsApp group not found.',
            ], 404);
        }

        if ((int) $businessGroup->user_id !== (int) $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'You do not have permission to view this WhatsApp group.',
            ], 403);
        }

        return response()->json([
            'status' => 'success',
            'business_group' => $businessGroup,
        ]);
    }

    /**
     * Create a new WhatsApp group or update a specific existing group owned by the authenticated user.
     */
    public function saveBusinessGroup(Request $request, $id = null)
    {
        $user = auth('sanctum')->user() ?: $request->user();
        if (!$user instanceof User) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized user access.',
            ], 403);
        }

        $rawMemberCount = $request->input('member_count');
        $normalizedMemberCount = is_string($rawMemberCount) ? trim($rawMemberCount) : $rawMemberCount;

        $input = [
            'group_name' => trim((string) $request->input('group_name', '')),
            'member_count' => $normalizedMemberCount === '' ? null : $normalizedMemberCount,
        ];

        $validator = Validator::make($input, [
            'group_name' => 'required|string|min:2|max:180',
            'member_count' => 'required|integer|min:1|max:1000000',
        ], [
            'group_name.required' => 'Group name is required.',
            'group_name.min' => 'Group name must be at least 2 characters.',
            'member_count.required' => 'Group member count is required.',
            'member_count.integer' => 'Group member count must be a whole number.',
            'member_count.min' => 'Group member count must be at least 1.',
            'member_count.max' => 'Group member count cannot exceed 1,000,000.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $targetId = $id ?? ($request->isMethod('put') ? $request->input('id') : null);

        if ($targetId !== null && $targetId !== '') {
            $businessGroup = BusinessGroup::find($targetId);
            if (!$businessGroup) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'WhatsApp group not found.',
                ], 404);
            }

            if ((int) $businessGroup->user_id !== (int) $user->id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You do not have permission to edit this WhatsApp group.',
                ], 403);
            }

            $businessGroup->update([
                'group_name' => $input['group_name'],
                'member_count' => (int) $input['member_count'],
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'WhatsApp group details updated successfully!',
                'is_updated' => true,
                'business_group' => $businessGroup->fresh(),
            ], 200);
        }

        $businessGroup = BusinessGroup::create([
            'user_id' => $user->id,
            'group_name' => $input['group_name'],
            'member_count' => (int) $input['member_count'],
            'status' => 'active',
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'WhatsApp group submitted successfully!',
            'is_updated' => false,
            'business_group' => $businessGroup,
        ], 201);
    }

    /**
     * Validate http(s) URL before returning links to clients.
     */
    private function normalizeSafeHttpUrl(?string $value): ?string
    {
        $url = trim((string) $value);
        if ($url === '' || filter_var($url, FILTER_VALIDATE_URL) === false) {
            return null;
        }
        return preg_match('/^https?:\/\//i', $url) === 1 ? $url : null;
    }

    /**
     * Fetch active business links dynamically from Admin Platform Master Settings
     * (`social_platform_links`) and any active rows in `business_links`.
     */
    public function getBusinessLinks()
    {
        $platformCatalog = [
            'youtube' => [
                'label' => 'YouTube',
                'title' => 'YouTube Channel',
                'urlField' => 'channelUrl',
                'embedField' => 'embedVideoUrl',
                'handleLabel' => 'Handle',
                'countLabel' => 'Subscribers',
                'description' => 'Official YouTube channel and video updates.',
            ],
            'instagram' => [
                'label' => 'Instagram',
                'title' => 'Instagram Profile',
                'urlField' => 'profileUrl',
                'handleLabel' => 'Handle',
                'countLabel' => 'Followers',
                'description' => 'Official Instagram profile, reels, and announcements.',
            ],
            'whatsapp' => [
                'label' => 'WhatsApp',
                'title' => 'WhatsApp Channel / Group',
                'urlField' => 'channelUrl',
                'handleLabel' => 'Channel Name',
                'countLabel' => 'Members',
                'description' => 'Official WhatsApp channel and group updates.',
            ],
            'telegram' => [
                'label' => 'Telegram',
                'title' => 'Telegram Channel',
                'urlField' => 'channelUrl',
                'handleLabel' => 'Handle',
                'countLabel' => 'Subscribers',
                'description' => 'Official Telegram channel resources and updates.',
            ],
            'linkedin' => [
                'label' => 'LinkedIn',
                'title' => 'LinkedIn Page',
                'urlField' => 'companyUrl',
                'handleLabel' => 'Company Name',
                'countLabel' => 'Followers',
                'description' => 'Official LinkedIn company page and announcements.',
            ],
            'facebook' => [
                'label' => 'Facebook',
                'title' => 'Facebook Community',
                'urlField' => 'pageUrl',
                'handleLabel' => 'Community Name',
                'countLabel' => 'Members',
                'description' => 'Official Facebook community group and page.',
            ],
            'twitter' => [
                'label' => 'X (Twitter)',
                'title' => 'X (Twitter) Profile',
                'urlField' => 'profileUrl',
                'handleLabel' => 'Handle',
                'countLabel' => 'Followers',
                'description' => 'Official X (Twitter) profile and announcements.',
            ],
        ];

        $links = collect();
        $settingsData = SystemSetting::get('social_platform_links', null);

        if (is_array($settingsData)) {
            foreach ($platformCatalog as $key => $meta) {
                $entry = $settingsData[$key] ?? null;
                if (!is_array($entry)) {
                    continue;
                }

                $primaryUrl = $this->normalizeSafeHttpUrl($entry[$meta['urlField']] ?? null);
                $embedUrl = isset($meta['embedField'])
                    ? $this->normalizeSafeHttpUrl($entry[$meta['embedField']] ?? null)
                    : null;

                $effectiveUrl = $primaryUrl ?: $embedUrl;
                if (!$effectiveUrl) {
                    continue;
                }

                $handle = trim((string) ($entry['handle'] ?? ''));
                $followers = trim((string) ($entry['followers'] ?? ''));

                $links->push([
                    'id' => 'setting-' . $key,
                    'source' => 'platform_settings',
                    'platform' => $meta['label'],
                    'platform_key' => $key,
                    'title' => $meta['title'],
                    'description' => $meta['description'],
                    'url' => $effectiveUrl,
                    'embed_url' => ($embedUrl && $embedUrl !== $effectiveUrl) ? $embedUrl : null,
                    'handle' => $handle !== '' ? $handle : null,
                    'handle_label' => $meta['handleLabel'],
                    'followers' => $followers !== '' ? $followers : null,
                    'followers_label' => $meta['countLabel'],
                    'status' => 'active',
                ]);
            }
        }

        $tableLinks = BusinessLink::whereIn('status', ['active', 'published'])
            ->orderByDesc('id')
            ->get(['id', 'title', 'description', 'url', 'status', 'created_at', 'updated_at'])
            ->map(function ($item) {
                $safeUrl = $this->normalizeSafeHttpUrl($item->url);
                if (!$safeUrl) {
                    return null;
                }
                return [
                    'id' => $item->id,
                    'source' => 'business_links',
                    'platform' => null,
                    'platform_key' => null,
                    'title' => $item->title,
                    'description' => $item->description,
                    'url' => $safeUrl,
                    'embed_url' => null,
                    'handle' => null,
                    'handle_label' => null,
                    'followers' => null,
                    'followers_label' => null,
                    'status' => $item->status,
                    'created_at' => $item->created_at,
                    'updated_at' => $item->updated_at,
                ];
            })
            ->filter()
            ->values();

        return response()->json([
            'status' => 'success',
            'links' => $links->concat($tableLinks)->values(),
        ]);
    }

    /**
     * Enforce strict active Admin authentication for Admin endpoints.
     */
    private function verifyAdminAccess(Request $request): Admin|JsonResponse
    {
        $user = $request->user();

        if (!$user && $request->bearerToken()) {
            if (class_exists(PersonalAccessToken::class)) {
                $token = PersonalAccessToken::findToken($request->bearerToken());
                if ($token && $token->tokenable) {
                    $user = $token->tokenable;
                }
            }
        }

        if (!$user) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthenticated. Please log in with admin credentials.',
            ], 401);
        }

        if (!($user instanceof Admin) && (!is_object($user) || get_class($user) !== 'App\\Models\\Admin')) {
            return response()->json([
                'status' => 'error',
                'message' => 'Forbidden. Admin credentials required.',
            ], 403);
        }

        if ($user->status !== 'active') {
            return response()->json([
                'status' => 'error',
                'message' => 'Forbidden. Admin account is inactive.',
            ], 403);
        }

        return $user;
    }

    /**
     * List all user-submitted WhatsApp Business Groups for the Admin Panel table.
     */
    public function getAdminBusinessGroups(Request $request): JsonResponse
    {
        $admin = $this->verifyAdminAccess($request);
        if ($admin instanceof JsonResponse) {
            return $admin;
        }

        $query = BusinessGroup::with('user:id,name,email,user_code,phone')
            ->orderByDesc('id');

        $statusFilter = trim((string) $request->query('status', ''));
        if (in_array($statusFilter, ['active', 'inactive'], true)) {
            $query->where('status', $statusFilter);
        }

        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('group_name', 'like', "%{$search}%")
                    ->orWhereHas('user', function ($uq) use ($search) {
                        $uq->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%")
                            ->orWhere('user_code', 'like', "%{$search}%")
                            ->orWhere('phone', 'like', "%{$search}%");
                    });

                if (ctype_digit($search)) {
                    $q->orWhere('id', (int) $search);
                }
            });
        }

        $groups = $query->get();

        return response()->json([
            'status' => 'success',
            'groups' => $groups,
            'stats' => [
                'total_groups' => BusinessGroup::count(),
                'active_groups' => BusinessGroup::where('status', 'active')->count(),
                'inactive_groups' => BusinessGroup::where('status', 'inactive')->count(),
                'total_members' => (int) BusinessGroup::sum('member_count'),
            ],
        ]);
    }

    /**
     * Allow Admin to edit a user's WhatsApp Business Group record.
     */
    public function updateAdminBusinessGroup(Request $request, $id): JsonResponse
    {
        $admin = $this->verifyAdminAccess($request);
        if ($admin instanceof JsonResponse) {
            return $admin;
        }

        $group = BusinessGroup::find($id);
        if (!$group) {
            return response()->json([
                'status' => 'error',
                'message' => 'WhatsApp Group record not found.',
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'group_name' => 'required|string|min:2|max:180',
            'member_count' => 'required|integer|min:1|max:1000000',
            'status' => 'nullable|in:active,inactive',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed. Please check the fields below.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $group->group_name = trim((string) $request->input('group_name'));
        $group->member_count = (int) $request->input('member_count');
        if ($request->filled('status')) {
            $group->status = $request->input('status');
        }
        $group->save();
        $group->load('user:id,name,email,user_code,phone');

        return response()->json([
            'status' => 'success',
            'message' => 'WhatsApp Group updated successfully.',
            'group' => $group,
        ]);
    }
}
