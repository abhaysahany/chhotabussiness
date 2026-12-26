<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'email_verified_at',
        'phone',
        'password',
        'user_code',
        'sponsor_id',
        'downline',
        'sponsor_onboarding_status',
        'commission_balance',
        'bp_balance',
        'kyc_status',
        'kyc_rejection_reason',
        'pan_number',
        'aadhaar_number',
        'pan_card_image',
        'aadhaar_front_image',
        'aadhaar_back_image',
        'kyc_submitted_at',
        'kyc_verified_at',
        'bank_name',
        'account_number',
        'ifsc_code',
        'account_holder_name',
        'upi_id',
        'provider',
        'provider_id',
        'avatar',
        'dob',
        'gender',
        'address',
        'city',
        'state',
        'country',
        'zip_code',
        'bio',
        'rank',
        'status',
        'staff_status',
        'advertiser_status',
        'user_type',
        'location',
        'personal_pv',
        'group_pv',
        'team_biz',
    ];

    public function payouts()
    {
        return $this->hasMany(UserPayout::class, 'user_id');
    }

    public function rewardClaims()
    {
        return $this->hasMany(RewardClaim::class, 'user_id');
    }

    public function bankAccounts()
    {
        return $this->hasMany(UserBankAccount::class, 'user_id');
    }

    public function upiAccounts()
    {
        return $this->hasMany(UserUpiAccount::class, 'user_id');
    }

    public function directIncomes()
    {
        return $this->hasMany(DirectIncome::class, 'user_code', 'user_code');
    }

    public function directIncome()
    {
        return $this->hasOne(DirectIncome::class, 'user_code', 'user_code')->latestOfMany();
    }

    public function directIncomeOrderSummaries()
    {
        return $this->hasMany(DirectIncomeOrderSummary::class, 'user_id');
    }

    public function levelIncomes()
    {
        return $this->hasMany(LevelIncome::class, 'user_code', 'user_code');
    }

    public function diamondWallet()
    {
        return $this->hasOne(DiamondWallet::class, 'user_id');
    }

    public function diamondTransactions()
    {
        return $this->hasMany(DiamondTransaction::class, 'user_id');
    }

    public function totalLevelIncomes()
    {
        return $this->hasMany(TotalLevelIncome::class, 'user_code', 'user_code');
    }

    /**
     * Auto generate unique random MLM user_code on creation
     */
    protected static function boot()
    {
        parent::boot();

        static::creating(function ($user) {
            if (empty($user->user_code)) {
                $user->user_code = app(\App\Services\MemberIdGeneratorService::class)->generateUniqueCode();
            }
        });

        static::created(function (User $user) {
            $sponsorId = self::resolveSponsorUserId($user->sponsor_id, (int) $user->id);
            if ($sponsorId) {
                self::adjustDownlineCount($sponsorId, 1);
            }
        });

        static::updated(function (User $user) {
            if (!$user->wasChanged('sponsor_id')) {
                return;
            }

            $oldSponsorId = self::resolveSponsorUserId($user->getOriginal('sponsor_id'), (int) $user->id);
            $newSponsorId = self::resolveSponsorUserId($user->sponsor_id, (int) $user->id);

            if ($oldSponsorId === $newSponsorId) {
                return;
            }

            if ($oldSponsorId) {
                self::adjustDownlineCount($oldSponsorId, -1);
            }
            if ($newSponsorId) {
                self::adjustDownlineCount($newSponsorId, 1);
            }
        });

        static::deleted(function (User $user) {
            $sponsorId = self::resolveSponsorUserId($user->sponsor_id, (int) $user->id);
            if ($sponsorId) {
                self::adjustDownlineCount($sponsorId, -1);
            }
        });
    }

    /**
     * Resolve sponsor's primary user ID from a sponsor reference (user_code, numeric id, or email).
     */
    private static function resolveSponsorUserId(?string $sponsorKey, int $excludeUserId): ?int
    {
        $trimmed = trim((string) ($sponsorKey ?? ''));
        if ($trimmed === '' || strcasecmp($trimmed, 'root') === 0) {
            return null;
        }

        $lower = strtolower($trimmed);

        $sponsor = DB::table('users')
            ->select('id')
            ->where(function ($q) use ($trimmed, $lower) {
                $q->whereRaw('LOWER(user_code) = ?', [$lower])
                    ->orWhereRaw('LOWER(email) = ?', [$lower]);
                if (ctype_digit($trimmed)) {
                    $q->orWhere('id', (int) $trimmed);
                }
            })
            ->where('id', '!=', $excludeUserId)
            ->first();

        return $sponsor ? (int) $sponsor->id : null;
    }

    /**
     * Atomically adjust a sponsor's cached downline column without allowing underflow.
     */
    private static function adjustDownlineCount(int $sponsorUserId, int $delta): void
    {
        if ($delta === 0 || !Schema::hasColumn('users', 'downline')) {
            return;
        }

        if ($delta > 0) {
            DB::table('users')->where('id', $sponsorUserId)->increment('downline', $delta);
            return;
        }

        $absDelta = abs($delta);
        $updated = DB::table('users')
            ->where('id', $sponsorUserId)
            ->where('downline', '>=', $absDelta)
            ->decrement('downline', $absDelta);

        if ($updated === 0) {
            DB::table('users')
                ->where('id', $sponsorUserId)
                ->where('downline', '>', 0)
                ->update(['downline' => 0]);
        }
    }

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'kyc_submitted_at' => 'datetime',
            'kyc_verified_at' => 'datetime',
            'password' => 'hashed',
            'team_biz' => 'float',
            'commission_balance' => 'float',
            'bp_balance' => 'float',
            'personal_pv' => 'float',
            'group_pv' => 'float',
            'staff_status' => 'integer',
            'downline' => 'integer',
        ];
    }

    protected $appends = [
        'teamBiz',
        'has_pending_sponsor_onboarding',
        'avatar_url',
    ];

    public function getAvatarUrlAttribute(): ?string
    {
        $avatar = $this->attributes['avatar'] ?? null;
        if (empty($avatar)) {
            return null;
        }
        if (str_starts_with($avatar, 'http://') || str_starts_with($avatar, 'https://')) {
            return $avatar;
        }
        return url($avatar);
    }

    public function getTeamBizAttribute(): float
    {
        return (float) ($this->attributes['team_biz'] ?? 0);
    }

    public function getHasPendingSponsorOnboardingAttribute(): bool
    {
        return ($this->attributes['sponsor_onboarding_status'] ?? 'completed') === 'pending';
    }

    /**
     * Check if user is a new Google/social user who has not completed or skipped sponsor onboarding.
     */
    public function hasPendingSponsorOnboarding(): bool
    {
        return ($this->sponsor_onboarding_status ?? 'completed') === 'pending';
    }
}
