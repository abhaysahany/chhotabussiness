<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AppSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class SettingsController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $settings = $this->normalizeBrandingUrls(AppSetting::getAllMap());
        $settings['main_panel_url'] = SsoController::resolveMainPanelUrl($request);

        return response()->json([
            'settings' => $settings,
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'project_name' => ['required', 'string', 'max:80'],
            'project_tagline' => ['nullable', 'string', 'max:220'],
            'support_email' => ['nullable', 'email', 'max:120'],
            'header_brand_mode' => ['nullable', 'in:logo,text,both'],
            'header_brand_text' => ['nullable', 'string', 'max:80'],
            'logo' => ['nullable', 'file', 'mimes:png,jpg,jpeg,webp,svg', 'max:4096'],
            'favicon' => ['nullable', 'file', 'mimes:png,jpg,jpeg,svg,ico,webp', 'max:2048'],
            'remove_logo' => ['nullable', 'boolean'],
            'remove_favicon' => ['nullable', 'boolean'],
        ]);

        $current = AppSetting::getAllMap();
        $updates = [
            'project_name' => trim($validated['project_name']),
            'project_tagline' => trim($validated['project_tagline'] ?? ''),
            'support_email' => trim($validated['support_email'] ?? ''),
            'header_brand_mode' => $validated['header_brand_mode'] ?? ($current['header_brand_mode'] ?? 'logo'),
            'header_brand_text' => trim($validated['header_brand_text'] ?? ($current['header_brand_text'] ?? '')),
        ];

        $disk = Storage::disk('public');
        if (! $disk->exists('branding')) {
            $disk->makeDirectory('branding');
        }

        if ($request->boolean('remove_logo')) {
            $this->deleteOldPublicFile($current['logo_url'] ?? '');
            $updates['logo_url'] = '';
        }

        if ($request->hasFile('logo')) {
            $this->deleteOldPublicFile($current['logo_url'] ?? '');
            $path = $request->file('logo')->store('branding', 'public');
            $updates['logo_url'] = '/api/media/branding/' . basename($path) . '?v=' . time();
        }

        if ($request->boolean('remove_favicon')) {
            $this->deleteOldPublicFile($current['favicon_url'] ?? '');
            $updates['favicon_url'] = '';
        }

        if ($request->hasFile('favicon')) {
            $this->deleteOldPublicFile($current['favicon_url'] ?? '');
            $path = $request->file('favicon')->store('branding', 'public');
            $updates['favicon_url'] = '/api/media/branding/' . basename($path) . '?v=' . time();
        }

        AppSetting::setMany($updates);

        $settings = $this->normalizeBrandingUrls(AppSetting::getAllMap());
        $settings['main_panel_url'] = SsoController::resolveMainPanelUrl($request);

        return response()->json([
            'message' => 'Project settings updated successfully.',
            'settings' => $settings,
        ]);
    }

    /**
     * Serve uploaded branding logo/favicon directly through Laravel API
     * so images always load even when public/storage symlink is missing on shared hosting.
     */
    public function serveBrandingMedia(string $filename): BinaryFileResponse
    {
        $safeName = basename($filename);
        $base = realpath(storage_path('app/public/branding'));
        $fullPath = $base ? realpath($base . DIRECTORY_SEPARATOR . $safeName) : false;

        abort_unless(
            $base && $fullPath && str_starts_with($fullPath, $base . DIRECTORY_SEPARATOR) && is_file($fullPath),
            404
        );

        return response()->file($fullPath, [
            'Cache-Control' => 'public, max-age=86400',
        ]);
    }

    /**
     * Serve ANY file from storage/app/public via Laravel API (/api/media/public/{path})
     * so templates, uploaded library media, and videos ALWAYS load online even without storage:link.
     */
    public function servePublicMedia(string $path): BinaryFileResponse
    {
        $relative = str_replace(['/', '\\'], DIRECTORY_SEPARATOR, ltrim($path, '/\\'));
        $base = realpath(storage_path('app/public'));
        $fullPath = $base ? realpath($base . DIRECTORY_SEPARATOR . $relative) : false;

        abort_unless(
            $base && $fullPath && str_starts_with($fullPath, $base . DIRECTORY_SEPARATOR) && is_file($fullPath),
            404
        );

        return response()->file($fullPath, [
            'Cache-Control' => 'public, max-age=86400',
            'Access-Control-Allow-Origin' => '*',
        ]);
    }

    private function normalizeBrandingUrls(array $settings): array
    {
        foreach (['logo_url', 'favicon_url'] as $key) {
            $url = (string) ($settings[$key] ?? '');
            if ($url === '') {
                continue;
            }
            $cleanPath = explode('?', $url, 2)[0];
            $query = str_contains($url, '?') ? '?' . explode('?', $url, 2)[1] : '';
            if (str_starts_with($cleanPath, '/storage/branding/')) {
                $settings[$key] = '/api/media/branding/' . basename($cleanPath) . $query;
            }
        }

        return $settings;
    }

    private function deleteOldPublicFile(string $url): void
    {
        $cleanPath = explode('?', $url, 2)[0];
        $relative = '';

        if (str_starts_with($cleanPath, '/storage/')) {
            $relative = substr($cleanPath, strlen('/storage/'));
        } elseif (str_starts_with($cleanPath, '/api/media/branding/')) {
            $relative = 'branding/' . basename($cleanPath);
        }

        if ($relative && Storage::disk('public')->exists($relative)) {
            Storage::disk('public')->delete($relative);
        }
    }
}
