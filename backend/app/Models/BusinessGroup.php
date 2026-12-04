<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BusinessGroup extends Model
{
    use HasFactory;

    protected $table = 'business_groups';

    protected $fillable = [
        'user_id',
        'group_name',
        'member_count',
        'status',
    ];

    protected $casts = [
        'member_count' => 'integer',
    ];

    /**
     * Member that submitted and owns this WhatsApp group record.
     */
    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
