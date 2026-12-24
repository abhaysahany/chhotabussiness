<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CentralLead extends Model
{
    use HasFactory;

    protected $table = 'central_leads';

    protected $fillable = [
        'lead_code',
        'lead_category',
        'marketing_user_id',
        'marketing_user_code',
        'marketing_user_name',
        'marketing_user_email',
        'company_name',
        'contact_person_name',
        'designation',
        'website',
        'industry',
        'company_address',
        'full_name',
        'email',
        'contact_number',
        'alternate_contact_number',
        'city',
        'state',
        'country',
        'requirement_details',
        'estimated_budget',
        'quotation_amount',
        'project_amount',
        'deal_value',
        'payment_status',
        'payment_notes',
        'interest_level',
        'lead_source',
        'additional_notes',
        'approval_status',
        'lead_status',
        'rejection_reason',
        'cancellation_reason',
        'admin_public_remark',
        'internal_admin_note',
        'closure_summary',
        'assigned_to_admin_id',
        'assigned_to_admin_name',
        'approved_by_admin_id',
        'approved_by_admin_name',
        'approved_at',
        'rejected_by_admin_id',
        'rejected_by_admin_name',
        'rejected_at',
        'closed_at',
        'next_follow_up_date',
        'next_follow_up_time',
        'duplicate_hash',
    ];

    protected $casts = [
        'estimated_budget' => 'decimal:2',
        'quotation_amount' => 'decimal:2',
        'project_amount' => 'decimal:2',
        'deal_value' => 'decimal:2',
        'approved_at' => 'datetime',
        'rejected_at' => 'datetime',
        'closed_at' => 'datetime',
        'next_follow_up_date' => 'date:Y-m-d',
    ];

    public const STATUSES = [
        'New',
        'Following Up',
        'Success',
        'Cancelled',
        'Hold',
    ];

    public const PAYMENT_STATUSES = [
        'Unpaid',
        'Advance Paid',
        'Partially Paid',
        'Paid',
    ];

    public const INTEREST_LEVELS = [
        'Hot',
        'Warm',
        'Cold',
    ];

    public const SOURCES = [
        'LinkedIn',
        'WhatsApp',
        'Facebook',
        'Instagram',
        'Google Search / Maps',
        'Google Ads',
        'Meta Ads',
        'Cold Email',
        'Cold Call',
        'Referral',
        'Website Form',
        'Walk-in / Event',
        'Other',
    ];

    public function followUps(): HasMany
    {
        return $this->hasMany(CentralLeadFollowUp::class, 'lead_id')->latest();
    }

    public function publicFollowUps(): HasMany
    {
        return $this->hasMany(CentralLeadFollowUp::class, 'lead_id')
            ->where('visible_to_marketing', true)
            ->latest();
    }

    public function statusHistories(): HasMany
    {
        return $this->hasMany(CentralLeadStatusHistory::class, 'lead_id')->orderByDesc('created_at')->orderByDesc('id');
    }

    /**
     * Strictly sanitized payload for Marketing Panel.
     * Hides ALL financial info, internal admin notes, client conversations/follow-ups,
     * and non-status audit events.
     */
    public function toMarketingArray(): array
    {
        $data = $this->toArray();

        $restricted = [
            'estimated_budget',
            'quotation_amount',
            'project_amount',
            'deal_value',
            'payment_status',
            'payment_notes',
            'interest_level',
            'internal_admin_note',
            'closure_summary',
            'duplicate_hash',
            'follow_ups',
            'public_follow_ups',
            'next_follow_up_date',
            'next_follow_up_time',
            'assigned_to_admin_id',
            'assigned_to_admin_name',
        ];

        foreach ($restricted as $key) {
            unset($data[$key]);
        }

        if (isset($data['status_histories']) && is_array($data['status_histories'])) {
            $data['status_histories'] = array_values(array_filter(
                $data['status_histories'],
                fn ($h) => in_array($h['action_type'] ?? '', ['created', 'approved', 'rejected', 'status_changed'], true)
            ));
        }

        return $data;
    }

    public static function generateLeadCode(): string
    {
        $year = now()->format('Y');
        $prefix = "LD-{$year}-";
        $latest = static::where('lead_code', 'like', "{$prefix}%")
            ->orderByDesc('id')
            ->value('lead_code');

        $next = 1;
        if ($latest && preg_match('/(\d+)$/', $latest, $m)) {
            $next = ((int) $m[1]) + 1;
        }

        return $prefix . str_pad((string) $next, 4, '0', STR_PAD_LEFT);
    }
}
