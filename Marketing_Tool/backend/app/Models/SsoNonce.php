<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SsoNonce extends Model
{
    protected $table = 'mt_sso_nonces';

    protected $fillable = [
        'nonce',
        'expires_at',
    ];

    protected function casts(): array
    {
        return [
            'expires_at' => 'datetime',
        ];
    }
}
