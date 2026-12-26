<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MtContent extends Model
{
    protected $table = 'mt_contents';

    protected $fillable = [
        'category_id',
        'subcategory_id',
        'content_type',
        'title',
        'text_body',
        'image_path',
        'default_caption',
        'approval_status',
        'rejection_reason',
        'created_by',
        'submitted_by',
    ];

    public function getImagePathAttribute(?string $value): ?string
    {
        if (! $value) {
            return $value;
        }
        if (str_starts_with($value, '/storage/')) {
            return '/api/media/public/' . substr($value, strlen('/storage/'));
        }
        return $value;
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(MtCategory::class, 'category_id');
    }

    public function subcategory(): BelongsTo
    {
        return $this->belongsTo(MtSubcategory::class, 'subcategory_id');
    }

    public function submitter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'submitted_by');
    }
}
