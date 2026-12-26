<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MtSavedContent extends Model
{
    protected $table = 'mt_saved_contents';

    protected $fillable = [
        'user_id',
        'source_content_id',
        'category_id',
        'subcategory_id',
        'content_type',
        'title',
        'text_body',
        'image_path',
        'meta',
    ];

    protected function casts(): array
    {
        return [
            'meta' => 'array',
        ];
    }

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

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(MtCategory::class, 'category_id');
    }

    public function subcategory(): BelongsTo
    {
        return $this->belongsTo(MtSubcategory::class, 'subcategory_id');
    }
}
