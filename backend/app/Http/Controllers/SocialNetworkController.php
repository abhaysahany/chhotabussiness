<?php

namespace App\Http\Controllers;

use App\Models\BusinessGroup;
use App\Models\BusinessLink;
use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class SocialNetworkController extends Controller
{
    /**
     * Fetch the currently authenticated user's submitted business group.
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

        $businessGroup = BusinessGroup::where('user_id', $user->id)->first();

        return response()->json([
            'status' => 'success',
            'business_group' => $businessGroup,
        ]);
    }

    /**
     * Create or update the authenticated user's WhatsApp group submission.
     */
    public function saveBusinessGroup(Request $request)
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

        $wasExisting = BusinessGroup::where('user_id', $user->id)->exists();

        $businessGroup = BusinessGroup::updateOrCreate(
            ['user_id' => $user->id],
            [
                'group_name' => $input['group_name'],
                'member_count' => (int) $input['member_count'],
                'status' => 'active',
            ]
        );

        return response()->json([
            'status' => 'success',
            'message' => $wasExisting
                ? 'WhatsApp group details updated successfully!'
                : 'WhatsApp group submitted successfully!',
            'is_updated' => $wasExisting,
            'business_group' => $businessGroup,
        ], $wasExisting ? 200 : 201);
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
}
