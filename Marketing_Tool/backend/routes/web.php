<?php

use App\Http\Controllers\Api\ShortUrlController;
use App\Http\Controllers\Api\SsoController;
use App\Http\Controllers\ShareController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

Route::get('/sso-test-redirect', [SsoController::class, 'testRedirect']);
Route::get('/share/template/{savedContent}', [ShareController::class, 'showTemplate']);
Route::get('/share/video/{content}', [ShareController::class, 'showVideo']);
Route::get('/s/{code}', [ShortUrlController::class, 'redirect']);

// Fallback media server when public/storage symlink is unavailable
Route::get('/storage/{path}', function (string $path) {
    $base = realpath(storage_path('app/public'));
    $fullPath = $base ? realpath($base . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, ltrim($path, '/'))) : false;
    abort_unless($base && $fullPath && str_starts_with($fullPath, $base . DIRECTORY_SEPARATOR) && is_file($fullPath), 404);

    return response()->file($fullPath);
})->where('path', '.*');
