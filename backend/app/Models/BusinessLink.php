<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BusinessLink extends Model
{
    use HasFactory;

    protected $table = 'business_links';

    protected $fillable = [
        'title',
        'description',
        'url',
        'status',
    ];
}
