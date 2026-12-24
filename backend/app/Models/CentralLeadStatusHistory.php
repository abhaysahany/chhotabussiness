<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CentralLeadStatusHistory extends Model
{
    use HasFactory;

    protected $table = 'central_lead_status_histories';

    public $timestamps = false;

    protected $fillable = [
        'lead_id',
        'previous_status',
        'new_status',
        'action_type',
        'reason',
        'updated_by_type',
        'updated_by_id',
        'updated_by_name',
        'created_at',
    ];

    protected $casts = [
        'created_at' => 'datetime',
    ];

    public function lead(): BelongsTo
    {
        return $this->belongsTo(CentralLead::class, 'lead_id');
    }
}
