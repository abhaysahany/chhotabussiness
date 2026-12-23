<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AdvertiserRequest extends Model
{
    use HasFactory;

    protected $table = 'advertiser_requests';

    protected $fillable = [
        'user_id',
        'user_code',
        'business_name',
        'contact_name',
        'email',
        'phone',
        'website_or_social',
        'business_category',
        'ad_budget',
        'message',
        'status',
        'admin_note',
        'reviewed_by_admin_id',
        'reviewed_at',
    ];

    protected $casts = [
        'reviewed_at' => 'datetime',
    ];

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
