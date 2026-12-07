<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BusinessGroup extends Model
{
    use HasFactory;

    protected $table = 'business_groups';

    public const OFFICIAL_WHATSAPP_NUMBER = '+91 9897282660';
    public const STATUS_PENDING = 'pending';
    public const STATUS_VERIFIED = 'verified';
    public const STATUS_REJECTED = 'rejected';

    protected $fillable = [
        'user_id',
        'group_name',
        'member_count',
        'number_confirmed',
        'confirmed_official_number',
        'number_confirmed_at',
        'status',
    ];

    protected $casts = [
        'member_count' => 'integer',
        'number_confirmed' => 'boolean',
        'number_confirmed_at' => 'datetime',
    ];

    /**
     * Member that submitted and owns this WhatsApp group record.
     */
    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
