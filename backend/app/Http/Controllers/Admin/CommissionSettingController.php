<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\CommissionSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Validator;

class CommissionSettingController extends Controller
{
    /**
     * Verify caller is an authenticated, active Administrator.
     */
    protected function verifyAdminAccess(Request $request): ?JsonResponse
    {
        $user = $request->user();

        if (!$user || !($user instanceof Admin)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized. Active administrator credentials are required.',
            ], 403);
        }

        if ($user->status !== 'active') {
            return response()->json([
                'status' => 'error',
                'message' => 'Your administrator account is inactive.',
            ], 403);
        }

        return null;
    }

    private function emptyPayloadForKey(string $settingKey, array $levelColumns): array
    {
        return [
            'id' => null,
            'setting_key' => $settingKey,
            'direct_percent' => null,
            'reward_level_1_percent' => null,
            'reward_level_2_percent' => null,
            'reward_total_percent' => 0.0,
            'reward_percent' => 0.0,
            'diamond_conversion_rate' => (float) config('mlm.diamond_conversion_rate', 100.00),
            'level_total_percent' => 0.0,
            'total_percent' => 0.0,
            'levels' => array_map(fn ($col) => [
                'level' => $col['level'],
                'key' => $col['key'],
                'label' => $col['label'],
                'percent' => null,
            ], $levelColumns),
            'level_percents_map' => [],
            'updated_by_admin_id' => null,
            'updated_by_admin_name' => null,
            'updated_by_admin_email' => null,
            'updated_at' => null,
        ];
    }

    /**
     * Fetch Commission Settings for Normal ('global') and Advertiser ('advertiser') profiles.
     *
     * GET /api/admin/commission-settings?profile=normal|advertiser
     */
    public function index(Request $request): JsonResponse
    {
        if ($unauthorized = $this->verifyAdminAccess($request)) {
            return $unauthorized;
        }

        $levelColumns = CommissionSetting::getLevelColumns();
        $requestedKey = CommissionSetting::normalizeProfileKey($request->query('profile', 'normal'));
        $requestedProfile = $requestedKey === CommissionSetting::ADVERTISER_SETTING_KEY ? 'advertiser' : 'normal';

        $normalRecord = CommissionSetting::getRecordByKey(CommissionSetting::GLOBAL_SETTING_KEY);
        $advertiserRecord = CommissionSetting::getRecordByKey(CommissionSetting::ADVERTISER_SETTING_KEY);

        $profiles = [
            'normal' => [
                'exists' => (bool) $normalRecord,
                'data' => $normalRecord
                    ? $normalRecord->toNormalizedArray($levelColumns)
                    : $this->emptyPayloadForKey(CommissionSetting::GLOBAL_SETTING_KEY, $levelColumns),
            ],
            'advertiser' => [
                'exists' => (bool) $advertiserRecord,
                'data' => $advertiserRecord
                    ? $advertiserRecord->toNormalizedArray($levelColumns)
                    : $this->emptyPayloadForKey(CommissionSetting::ADVERTISER_SETTING_KEY, $levelColumns),
            ],
        ];

        $activeEntry = $profiles[$requestedProfile];

        return response()->json([
            'status' => 'success',
            'profile' => $requestedProfile,
            'exists' => $activeEntry['exists'],
            'message' => $activeEntry['exists']
                ? null
                : "No {$requestedProfile} Commission Settings record has been saved yet.",
            'data' => $activeEntry['data'],
            'profiles' => $profiles,
        ]);
    }

    /**
     * Validate and build save payload for a single commission profile ('global' | 'advertiser').
     * Individual percentages must be 0..100 and combined sum must be <= 100% (partial allocation allowed).
     */
    private function validateAndBuildProfilePayload(
        array $input,
        array $levelColumns,
        Admin $admin,
        string $targetSettingKey,
        array $schemaColumns,
        string $errorPrefix = ''
    ): array {
        $rules = [
            'direct_percent' => ['required', 'numeric', 'min:0', 'max:100'],
            'reward_level_1_percent' => ['required', 'numeric', 'min:0', 'max:100'],
            'reward_level_2_percent' => ['required', 'numeric', 'min:0', 'max:100'],
        ];

        $messages = [
            'direct_percent.required' => 'Direct Income (%) is required.',
            'direct_percent.numeric' => 'Direct Income (%) must be a valid number.',
            'direct_percent.min' => 'Direct Income (%) cannot be negative.',
            'direct_percent.max' => 'Direct Income (%) cannot exceed 100%.',
            'reward_level_1_percent.required' => 'Reward Level 1 – Direct Sponsor (%) is required.',
            'reward_level_1_percent.numeric' => 'Reward Level 1 – Direct Sponsor (%) must be a valid number.',
            'reward_level_1_percent.min' => 'Reward Level 1 – Direct Sponsor (%) cannot be negative.',
            'reward_level_1_percent.max' => 'Reward Level 1 – Direct Sponsor (%) cannot exceed 100%.',
            'reward_level_2_percent.required' => 'Reward Level 2 – Sponsor\'s Sponsor (%) is required.',
            'reward_level_2_percent.numeric' => 'Reward Level 2 – Sponsor\'s Sponsor (%) must be a valid number.',
            'reward_level_2_percent.min' => 'Reward Level 2 – Sponsor\'s Sponsor (%) cannot be negative.',
            'reward_level_2_percent.max' => 'Reward Level 2 – Sponsor\'s Sponsor (%) cannot exceed 100%.',
        ];

        foreach ($levelColumns as $col) {
            $key = $col['key'];
            $label = $col['label'];
            $rules[$key] = ['required', 'numeric', 'min:0', 'max:100'];
            $messages["{$key}.required"] = "{$label} Income (%) is required.";
            $messages["{$key}.numeric"] = "{$label} Income (%) must be a valid number.";
            $messages["{$key}.min"] = "{$label} Income (%) cannot be negative.";
            $messages["{$key}.max"] = "{$label} Income (%) cannot exceed 100%.";
        }

        $validator = Validator::make($input, $rules, $messages);
        if ($validator->fails()) {
            $prefixedErrors = [];
            foreach ($validator->errors()->toArray() as $field => $msgs) {
                $prefixedErrors[$errorPrefix . $field] = $msgs;
            }
            return ['errors' => $prefixedErrors, 'message' => 'Validation failed for Commission Settings percentages.'];
        }

        $directPercent = round((float) $input['direct_percent'], 2);
        $rewardL1Percent = round((float) $input['reward_level_1_percent'], 2);
        $rewardL2Percent = round((float) $input['reward_level_2_percent'], 2);
        $rewardTotalPercent = round(($rewardL1Percent + $rewardL2Percent), 2);

        $savePayload = [
            'setting_key' => $targetSettingKey,
            'direct_percent' => $directPercent,
            'reward_level_1_percent' => $rewardL1Percent,
            'reward_level_2_percent' => $rewardL2Percent,
            'reward_percent' => $rewardTotalPercent,
            'updated_by_admin_id' => $admin->id,
        ];

        $totalBasisPoints = (int) round($directPercent * 100)
            + (int) round($rewardL1Percent * 100)
            + (int) round($rewardL2Percent * 100);
        foreach ($levelColumns as $col) {
            $key = $col['key'];
            $lvlPct = round((float) $input[$key], 2);
            $savePayload[$key] = $lvlPct;
            $totalBasisPoints += (int) round($lvlPct * 100);
        }

        // Keep legacy inactive level columns zeroed in DB
        $activeLevelKeys = array_column($levelColumns, 'key');
        foreach ($schemaColumns as $schemaCol) {
            if (preg_match('/^level_\d+_percent$/', $schemaCol) && !in_array($schemaCol, $activeLevelKeys, true)) {
                $savePayload[$schemaCol] = 0.00;
            }
        }

        if ($totalBasisPoints > 10000) {
            $calculatedTotal = round($totalBasisPoints / 100, 2);
            $excess = round(($totalBasisPoints - 10000) / 100, 2);
            $profileLabel = $targetSettingKey === CommissionSetting::ADVERTISER_SETTING_KEY ? 'Advertiser' : 'Associate';
            $msg = "{$profileLabel}: Total distribution cannot exceed 100%. Current total is {$calculatedTotal}% (exceeds by {$excess}%).";
            return [
                'errors' => [$errorPrefix . 'total_percent' => [$msg]],
                'message' => $msg,
                'total_percent' => $calculatedTotal,
            ];
        }

        return ['payload' => $savePayload];
    }

    /**
     * Save or update Commission Settings for Normal User ('global') and/or Advertiser ('advertiser').
     * Supports saving both profiles together via `profiles: { normal, advertiser }` or a single profile payload.
     * Validates individual percentages (0..100) and requires combined total <= 100.00%.
     *
     * POST/PUT /api/admin/commission-settings
     */
    public function save(Request $request): JsonResponse
    {
        if ($unauthorized = $this->verifyAdminAccess($request)) {
            return $unauthorized;
        }

        /** @var Admin $admin */
        $admin = $request->user();
        $levelColumns = CommissionSetting::getLevelColumns();

        if (empty($levelColumns)) {
            return response()->json([
                'status' => 'error',
                'message' => 'No Level Income percentage columns were found in the commission_settings table.',
            ], 500);
        }

        $schemaColumns = Schema::connection((new CommissionSetting())->getConnectionName())->getColumnListing('commission_settings');
        $payloadsToSave = [];

        if ($request->has('profiles') && is_array($request->input('profiles'))) {
            $profilesInput = $request->input('profiles');
            $allErrors = [];
            $firstMessage = null;

            foreach (['normal' => CommissionSetting::GLOBAL_SETTING_KEY, 'advertiser' => CommissionSetting::ADVERTISER_SETTING_KEY] as $profileName => $settingKey) {
                if (!isset($profilesInput[$profileName]) || !is_array($profilesInput[$profileName])) {
                    continue;
                }
                $res = $this->validateAndBuildProfilePayload(
                    $profilesInput[$profileName],
                    $levelColumns,
                    $admin,
                    $settingKey,
                    $schemaColumns,
                    $profileName . '.'
                );
                if (!empty($res['errors'])) {
                    $allErrors = array_merge($allErrors, $res['errors']);
                    $firstMessage ??= $res['message'];
                } else {
                    $payloadsToSave[$settingKey] = $res['payload'];
                }
            }

            if (!empty($allErrors)) {
                return response()->json([
                    'status' => 'error',
                    'message' => $firstMessage ?: 'Validation failed for Commission Settings percentages.',
                    'errors' => $allErrors,
                ], 422);
            }

            if (empty($payloadsToSave)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Please enter commission percentages for at least Associate or Advertiser.',
                ], 422);
            }
        } else {
            $targetSettingKey = CommissionSetting::normalizeProfileKey(
                $request->input('profile', $request->query('profile', 'normal'))
            );
            $res = $this->validateAndBuildProfilePayload(
                $request->all(),
                $levelColumns,
                $admin,
                $targetSettingKey,
                $schemaColumns,
                ''
            );
            if (!empty($res['errors'])) {
                return response()->json([
                    'status' => 'error',
                    'message' => $res['message'],
                    'errors' => $res['errors'],
                ], 422);
            }
            $payloadsToSave[$targetSettingKey] = $res['payload'];
        }

        try {
            $savedModels = DB::transaction(function () use ($payloadsToSave) {
                $results = [];
                foreach ($payloadsToSave as $settingKey => $savePayload) {
                    $existing = CommissionSetting::where('setting_key', $settingKey)
                        ->lockForUpdate()
                        ->first();

                    if ($existing) {
                        $existing->update($savePayload);
                        $results[$settingKey] = $existing->fresh(['updatedByAdmin']);
                    } else {
                        $created = CommissionSetting::create($savePayload);
                        $results[$settingKey] = $created->fresh(['updatedByAdmin']);
                    }
                }
                return $results;
            });

            $normalRecord = CommissionSetting::getRecordByKey(CommissionSetting::GLOBAL_SETTING_KEY);
            $advertiserRecord = CommissionSetting::getRecordByKey(CommissionSetting::ADVERTISER_SETTING_KEY);

            $primaryModel = $savedModels[CommissionSetting::GLOBAL_SETTING_KEY]
                ?? reset($savedModels);
            $primaryProfile = ($primaryModel && $primaryModel->setting_key === CommissionSetting::ADVERTISER_SETTING_KEY)
                ? 'advertiser'
                : 'normal';

            $message = count($savedModels) > 1
                ? 'Associate & Advertiser Commission Settings updated successfully!'
                : (($primaryProfile === 'advertiser' ? 'Advertiser' : 'Associate') . ' Commission Settings updated successfully!');

            return response()->json([
                'status' => 'success',
                'profile' => $primaryProfile,
                'message' => $message,
                'data' => $primaryModel->toNormalizedArray($levelColumns),
                'profiles' => [
                    'normal' => [
                        'exists' => (bool) $normalRecord,
                        'data' => $normalRecord
                            ? $normalRecord->toNormalizedArray($levelColumns)
                            : $this->emptyPayloadForKey(CommissionSetting::GLOBAL_SETTING_KEY, $levelColumns),
                    ],
                    'advertiser' => [
                        'exists' => (bool) $advertiserRecord,
                        'data' => $advertiserRecord
                            ? $advertiserRecord->toNormalizedArray($levelColumns)
                            : $this->emptyPayloadForKey(CommissionSetting::ADVERTISER_SETTING_KEY, $levelColumns),
                    ],
                ],
            ]);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error('Failed to save Commission Settings: ' . $e->getMessage(), ['trace' => $e->getTraceAsString()]);
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to save Commission Settings. Please try again shortly.',
            ], 500);
        }
    }
}
