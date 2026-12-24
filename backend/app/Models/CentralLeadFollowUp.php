<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CentralLeadFollowUp extends Model
{
    use HasFactory;

    protected $table = 'central_lead_follow_ups';

    protected $fillable = [
        'lead_id',
        'admin_id',
        'admin_name',
        'channel',
        'summary',
        'notes',
        'next_follow_up_date',
        'next_follow_up_time',
        'visible_to_marketing',
    ];

    protected $casts = [
        'next_follow_up_date' => 'date:Y-m-d',
        'visible_to_marketing' => 'boolean',
    ];

    public function lead(): BelongsTo
    {
        return $this->belongsTo(CentralLead::class, 'lead_id');
    }
}
