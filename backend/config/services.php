<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'google' => [
        'client_id' => env('GOOGLE_CLIENT_ID'),
        'client_secret' => env('GOOGLE_CLIENT_SECRET'),
        'redirect_uri' => env('GOOGLE_REDIRECT_URI', 'http://localhost:5174'),
        'allowed_origins' => array_filter(array_map('trim', explode(',', env('GOOGLE_ALLOWED_ORIGINS', 'https://vyaparadnet.com,http://localhost:5174,http://127.0.0.1:5174')))),
    ],

    'marketing_tool' => [
        'url' => rtrim((string) env('MARKETING_TOOL_URL', 'http://127.0.0.1:5176'), '/'),
        'api_url' => rtrim((string) env('MARKETING_TOOL_API_URL', 'http://127.0.0.1:8001'), '/'),
        'sso_secret' => env('MARKETING_TOOL_SSO_SECRET', 'marketing-tool-dev-sso-secret-key-2026'),
        'sso_ttl' => (int) env('MARKETING_TOOL_SSO_TTL', 60),
    ],

];
