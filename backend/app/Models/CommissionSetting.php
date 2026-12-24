<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Schema;
use InvalidArgumentException;

class CommissionSetting extends Model
{
    use HasFactory;

    public const GLOBAL_SETTING_KEY = 'global';
    public const ADVERTISER_SETTING_KEY = 'advertiser';
    public const ACTIVE_LEVEL_NUMBERS = [2, 3, 4, 5];
    public const STAFF_ONLY_LEVEL_NUMBERS = [3, 4, 5];

    protected $table = 'commission_settings';

    protected $guarded = ['id'];

    /**
     * Discover active Level Income percentage columns from the database schema.
     * Level 1 uses Direct Income; Level 2 applies to all eligible users; Levels 3, 4, and 5 apply only to users with staff_status = 1.
     *
     * @return array<int, array{level: int, key: string, label: string}>
     */
    public static function getLevelColumns(): array
    {
        $instance = new static();
        $columns = Schema::connection($instance->getConnectionName())->getColumnListing($instance->getTable());

        $levels = [];
        foreach ($columns as $column) {
            if (preg_match('/^level_(\d+)_percent$/', $column, $matches)) {
                $levelNum = (int) $matches[1];
                if (!in_array($levelNum, self::ACTIVE_LEVEL_NUMBERS, true)) {
                    continue;
                }
                $levels[] = [
                    'level' => $levelNum,
                    'key' => $column,
                    'label' => "Level {$levelNum}",
                ];
            }
        }

        usort($levels, fn ($a, $b) => $a['level'] <=> $b['level']);

        return $levels;
    }

    /**
     * Dynamically include percentage casts for all level columns in schema.
     */
    public function getCasts(): array
    {
        $casts = array_merge(parent::getCasts(), [
            'direct_percent' => 'float',
            'reward_percent' => 'float',
            'reward_level_1_percent' => 'float',
            'reward_level_2_percent' => 'float',
            'updated_by_admin_id' => 'integer',
        ]);

        $columns = Schema::connection($this->getConnectionName())->getColumnListing($this->getTable());
        foreach ($columns as $column) {
            if (preg_match('/^level_\d+_percent$/', $column)) {
                $casts[$column] = 'float';
            }
        }

        return $casts;
    }

    /**
     * Administrator who last updated this global configuration.
     */
    public function updatedByAdmin()
    {
        return $this->belongsTo(Admin::class, 'updated_by_admin_id');
    }

    /**
     * Return allowed Level Income tiers for a user based on staff_status.
     * Level 2 is always visible/active; Levels 3, 4, and 5 are strictly for staff_status = 1.
     *
     * @return int[]
     */
    public static function getAllowedLevelsForUser(?User $user): array
    {
        return ($user && (int) ($user->staff_status ?? 0) === 1)
            ? self::ACTIVE_LEVEL_NUMBERS
            : [2];
    }

    /**
     * Return the active commission plan percentages (Associate vs Advertiser) for a user,
     * with Levels 3..5 gated strictly by staff_status = 1.
     */
    public static function getUserPlanSummary(?User $user): array
    {
        $userType = ($user && strtolower(trim((string) $user->user_type)) === 'advertiser')
            ? 'Advertiser'
            : 'Associate';
        $isStaff = $user && (int) ($user->staff_status ?? 0) === 1;
        $allowedLevels = self::getAllowedLevelsForUser($user);

        $settingKey = self::resolveSettingKey($userType);
        $record = self::getRecordByKey($settingKey) ?: self::getGlobalRecord();

        if (!$record) {
            return [
                'plan_name' => $userType,
                'staff_status' => $isStaff ? 1 : 0,
                'allowed_levels' => $allowedLevels,
                'direct_percent' => 0.0,
                'level_2_percent' => 0.0,
                'level_total_percent' => 0.0,
                'reward_level_1_percent' => 0.0,
                'reward_level_2_percent' => 0.0,
                'levels' => [],
                'level_percents_map' => [],
            ];
        }

        $normalized = $record->toNormalizedArray(self::getLevelColumns());
        $visibleLevels = array_values(array_filter(
            $normalized['levels'],
            fn ($lvl) => in_array((int) $lvl['level'], $allowedLevels, true)
        ));

        $visibleLevelMap = [];
        $visibleLevelTotal = 0.0;
        foreach ($visibleLevels as $lvl) {
            $lvlNum = (int) $lvl['level'];
            $pct = (float) $lvl['percent'];
            $visibleLevelMap[$lvlNum] = $pct;
            $visibleLevelTotal += $pct;
        }

        return [
            'plan_name' => $userType,
            'staff_status' => $isStaff ? 1 : 0,
            'allowed_levels' => $allowedLevels,
            'direct_percent' => (float) $normalized['direct_percent'],
            'level_2_percent' => (float) ($visibleLevelMap[2] ?? 0.0),
            'level_total_percent' => round($visibleLevelTotal, 2),
            'reward_level_1_percent' => (float) ($normalized['reward_level_1_percent'] ?? 0.0),
            'reward_level_2_percent' => (float) ($normalized['reward_level_2_percent'] ?? 0.0),
            'levels' => $visibleLevels,
            'level_percents_map' => $visibleLevelMap,
        ];
    }

    /**
     * Map a UI/API profile string ('normal' | 'global' | 'advertiser') to a setting_key.
     */
    public static function normalizeProfileKey(?string $profile): string
    {
        return strtolower(trim((string) $profile)) === self::ADVERTISER_SETTING_KEY
            ? self::ADVERTISER_SETTING_KEY
            : self::GLOBAL_SETTING_KEY;
    }

    /**
     * Resolve setting_key from a user's user_type ('Normal' | 'Advertiser').
     */
    public static function resolveSettingKey(?string $userType): string
    {
        return strtolower(trim((string) $userType)) === 'advertiser'
            ? self::ADVERTISER_SETTING_KEY
            : self::GLOBAL_SETTING_KEY;
    }

    /**
     * Retrieve a CommissionSetting row by setting_key.
     */
    public static function getRecordByKey(string $settingKey = self::GLOBAL_SETTING_KEY, bool $lockForUpdate = false): ?self
    {
        $query = self::with('updatedByAdmin')->where('setting_key', $settingKey);

        if ($lockForUpdate) {
            $query->lockForUpdate();
        }

        return $query->first();
    }

    /**
     * Retrieve the single global CommissionSetting row (Normal User defaults).
     */
    public static function getGlobalRecord(bool $lockForUpdate = false): ?self
    {
        return self::getRecordByKey(self::GLOBAL_SETTING_KEY, $lockForUpdate);
    }

    /**
     * Convert a CommissionSetting model into a normalized array payload.
     */
    public function toNormalizedArray(?array $levelColumns = null): array
    {
        $levelColumns = $levelColumns ?? self::getLevelColumns();
        $directPercent = round((float) $this->direct_percent, 2);
        $rewardL1Percent = round((float) ($this->reward_level_1_percent ?? 0.0), 2);
        $rewardL2Percent = round((float) ($this->reward_level_2_percent ?? 0.0), 2);
        $rewardTotalPercent = round(($rewardL1Percent + $rewardL2Percent), 2);

        $levels = [];
        $levelMap = [];
        $levelBasisPoints = 0;

        $payload = [
            'id' => $this->id,
            'setting_key' => $this->setting_key,
            'direct_percent' => $directPercent,
        ];

        foreach ($levelColumns as $col) {
            $key = $col['key'];
            $lvlNum = $col['level'];
            $pct = round((float) ($this->{$key} ?? 0.0), 2);
            $payload[$key] = $pct;
            $levelMap[$lvlNum] = $pct;
            $levelBasisPoints += (int) round($pct * 100);
            $levels[] = [
                'level' => $lvlNum,
                'key' => $key,
                'label' => $col['label'],
                'percent' => $pct,
            ];
        }

        $levelTotalPercent = round($levelBasisPoints / 100, 2);
        $rewardBasisPoints = (int) round($rewardL1Percent * 100) + (int) round($rewardL2Percent * 100);
        $totalBasisPoints = (int) round($directPercent * 100) + $levelBasisPoints + $rewardBasisPoints;
        $totalPercent = round($totalBasisPoints / 100, 2);

        $payload['levels'] = $levels;
        $payload['level_percents_map'] = $levelMap;
        $payload['level_total_percent'] = $levelTotalPercent;
        $payload['reward_level_1_percent'] = $rewardL1Percent;
        $payload['reward_level_2_percent'] = $rewardL2Percent;
        $payload['reward_total_percent'] = $rewardTotalPercent;
        $payload['reward_percent'] = $rewardTotalPercent;
        $payload['diamond_conversion_rate'] = (float) config('mlm.diamond_conversion_rate', 100.00);
        $payload['total_percent'] = $totalPercent;
        $payload['updated_by_admin_id'] = $this->updated_by_admin_id;
        $payload['updated_by_admin_name'] = $this->updatedByAdmin?->name;
        $payload['updated_by_admin_email'] = $this->updatedByAdmin?->email;
        $payload['updated_at'] = $this->updated_at?->toIso8601String();
        $payload['created_at'] = $this->created_at?->toIso8601String();

        return $payload;
    }

    /**
     * Load and strictly validate the active Commission Settings snapshot for a setting_key.
     * For 'advertiser', uses the 'advertiser' record when configured; falls back to 'global' if Admin hasn't saved Advertiser rates yet.
     *
     * @throws InvalidArgumentException
     */
    public static function getValidatedSnapshotByKey(string $settingKey = self::GLOBAL_SETTING_KEY, bool $lockForUpdate = false): array
    {
        $resolvedKey = $settingKey === self::ADVERTISER_SETTING_KEY
            ? self::ADVERTISER_SETTING_KEY
            : self::GLOBAL_SETTING_KEY;

        $setting = self::getRecordByKey($resolvedKey, $lockForUpdate);
        $usedProfile = $resolvedKey === self::ADVERTISER_SETTING_KEY ? 'advertiser' : 'normal';

        if (!$setting && $resolvedKey === self::ADVERTISER_SETTING_KEY) {
            $setting = self::getRecordByKey(self::GLOBAL_SETTING_KEY, $lockForUpdate);
            $usedProfile = 'normal';
        }

        if (!$setting) {
            throw new InvalidArgumentException(
                'Global Commission Settings configuration is missing. Please configure Commission Settings in the Admin Panel before distributing income.'
            );
        }

        $levelColumns = self::getLevelColumns();
        if (empty($levelColumns)) {
            throw new InvalidArgumentException(
                'Global Commission Settings schema has no Level Income percentage columns configured.'
            );
        }

        $normalized = $setting->toNormalizedArray($levelColumns);
        $normalized['setting_profile'] = $usedProfile;

        $fieldsToCheck = ['Direct Income' => $normalized['direct_percent']];
        foreach ($normalized['levels'] as $lvl) {
            $fieldsToCheck[$lvl['label']] = $lvl['percent'];
        }
        $fieldsToCheck['Reward Level 1 – Direct Sponsor'] = $normalized['reward_level_1_percent'];
        $fieldsToCheck['Reward Level 2 – Sponsor\'s Sponsor'] = $normalized['reward_level_2_percent'];

        $totalBasisPoints = 0;
        foreach ($fieldsToCheck as $label => $pct) {
            if (!is_numeric($pct) || $pct < 0 || $pct > 100) {
                throw new InvalidArgumentException(
                    "Invalid Commission Settings percentage for {$label}: {$pct}%. Each percentage must be between 0% and 100%."
                );
            }
            $totalBasisPoints += (int) round(((float) $pct) * 100);
        }

        if ($totalBasisPoints > 10000) {
            $actualTotal = round($totalBasisPoints / 100, 2);
            throw new InvalidArgumentException(
                "Invalid Commission Settings configuration ({$usedProfile}): total allocation is {$actualTotal}%, cannot exceed 100%."
            );
        }

        return $normalized;
    }

    /**
     * Load validated Commission Settings snapshot for a specific User based on user_type ('Normal' | 'Advertiser').
     *
     * @throws InvalidArgumentException
     */
    public static function getValidatedSnapshotForUser(?User $user, bool $lockForUpdate = false): array
    {
        $settingKey = self::resolveSettingKey($user?->user_type);
        return self::getValidatedSnapshotByKey($settingKey, $lockForUpdate);
    }

    /**
     * Load and strictly validate the active global Commission Settings snapshot.
     *
     * @throws InvalidArgumentException
     */
    public static function getValidatedGlobalSnapshot(bool $lockForUpdate = false): array
    {
        return self::getValidatedSnapshotByKey(self::GLOBAL_SETTING_KEY, $lockForUpdate);
    }
}
