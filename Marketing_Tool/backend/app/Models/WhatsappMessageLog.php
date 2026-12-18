<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WhatsappMessageLog extends Model
{
    protected $table = 'mt_whatsapp_message_logs';

    protected $fillable = [
        'user_id',
        'contact_id',
        'recipient_phone',
        'message_text',
        'media_path',
        'status',
        'gateway_message_id',
        'error_message',
        'sent_at',
    ];

    protected $casts = [
        'sent_at' => 'datetime',
    ];
}
