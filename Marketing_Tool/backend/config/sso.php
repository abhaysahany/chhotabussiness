<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Shared Secret Key (must match Main Panel's SSO secret)
    |--------------------------------------------------------------------------
    */
    'shared_secret' => env('SSO_SHARED_SECRET', 'change-this-to-a-strong-64-char-secret-key'),

    /*
    |--------------------------------------------------------------------------
    | SSO Token Time-To-Live (in seconds)
    |--------------------------------------------------------------------------
    */
    'token_ttl' => (int) env('SSO_TOKEN_TTL', 60),

    /*
    |--------------------------------------------------------------------------
    | Main Panel URL & Optional Credential Verify Endpoint
    |--------------------------------------------------------------------------
    */
    'main_panel_url' => env('MAIN_PANEL_URL', 'http://localhost:5174'),
    'main_panel_api_url' => env('MAIN_PANEL_API_URL', 'http://127.0.0.1:8000/api'),
    'main_panel_verify_url' => env('MAIN_PANEL_VERIFY_URL', ''),
    'enable_dev_test' => (bool) env('SSO_ENABLE_DEV_TEST', false),

    /*
    |--------------------------------------------------------------------------
    | Marketing Tool Frontend URL
    |--------------------------------------------------------------------------
    */
    'frontend_url' => env('FRONTEND_URL', 'http://127.0.0.1:5176'),

    /*
    |--------------------------------------------------------------------------
    | Root Admin Identifiers (comma-separated in .env)
    |--------------------------------------------------------------------------
    */
    'root_admin_ids' => array_values(array_filter(array_map('trim', explode(',', (string) env('ROOT_ADMIN_IDS', 'VAN100001'))))),
    'root_admin_emails' => array_values(array_filter(array_map(
        fn ($email) => strtolower(trim($email)),
        explode(',', (string) env('ROOT_ADMIN_EMAILS', 'abhay@mainpanel.test,admin@mainpanel.test'))
    ))),
];
