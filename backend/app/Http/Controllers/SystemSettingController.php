<?php

namespace App\Http\Controllers;

use App\Models\Admin;
use App\Models\SystemSetting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Validator;

class SystemSettingController extends Controller
{
    /**
     * Resolve public branding asset URL with filemtime cache-busting when available.
     */
    private function resolveBrandingUrl(?string $storedPath, string $defaultFilename, ?int $fallbackVersion = null): string
    {
        $path = !empty($storedPath) ? $storedPath : $defaultFilename;

        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            return $path;
        }

        $diskPath = public_path($path);
        if (!File::exists($diskPath) && $path !== $defaultFilename) {
            $path = $defaultFilename;
            $diskPath = public_path($path);
        }

        $version = File::exists($diskPath) ? filemtime($diskPath) : $fallbackVersion;

        return url($path) . ($version ? '?v=' . $version : '');
    }

    /**
     * Delete a previously uploaded custom asset under uploads/branding/.
     */
    private function deleteUploadedBrandingAsset(?string $storedPath): void
    {
        if (!$storedPath || !str_starts_with($storedPath, 'uploads/branding/')) {
            return;
        }

        $oldPath = public_path($storedPath);
        if (File::exists($oldPath)) {
            @File::delete($oldPath);
        }

        $rootOldPath = base_path('../' . $storedPath);
        if (File::exists($rootOldPath)) {
            @File::delete($rootOldPath);
        }
    }

    /**
     * Synchronize a branding image file to static fallback targets for panels & builds.
     *
     * @param list<string> $targetNames
     */
    private function syncBrandingFallbacks(string $sourcePath, array $targetNames, bool $includeEmailLogo = false): void
    {
        if (!File::exists($sourcePath)) {
            return;
        }

        foreach ($targetNames as $targetName) {
            @File::copy($sourcePath, public_path($targetName));
            @File::copy($sourcePath, base_path('../' . $targetName));

            foreach (['admin', 'entity'] as $panelDir) {
                $panelPath = public_path($panelDir);
                if (File::isDirectory($panelPath)) {
                    @File::copy($sourcePath, $panelPath . '/' . $targetName);
                }
            }

            foreach (['../user/public', '../user/public/logo', '../admin/public', '../admin/public/logo', '../user/dist', '../admin/dist', '../entity/dist'] as $distRel) {
                $distPath = base_path($distRel);
                if (File::isDirectory($distPath)) {
                    @File::copy($sourcePath, $distPath . '/' . $targetName);
                }
            }
        }

        if ($includeEmailLogo) {
            @File::copy($sourcePath, public_path('images/logo-email.png'));
            @File::copy($sourcePath, base_path('../images/logo-email.png'));
        }
    }

    /**
     * Public endpoint to get application branding configuration
     */
    public function getBranding()
    {
        $appName = config('app.name', 'Vyapar AdNET') ?: 'Vyapar AdNET';
        $companyLogo = null;
        $companyLogoUrl = $this->resolveBrandingUrl(null, 'logo.png');
        $companyFavicon = null;
        $faviconUrl = $this->resolveBrandingUrl(null, 'favicon.ico');

        try {
            $dbAppName = SystemSetting::get('app_name');
            if (!empty($dbAppName)) {
                $appName = $dbAppName;
            }

            $dbLogo = SystemSetting::get('company_logo');
            if (!empty($dbLogo)) {
                $companyLogo = $dbLogo;
                $companyLogoUrl = $this->resolveBrandingUrl($companyLogo, 'logo.png');
            }

            $dbFavicon = SystemSetting::get('company_favicon');
            if (!empty($dbFavicon)) {
                $companyFavicon = $dbFavicon;
                $faviconUrl = $this->resolveBrandingUrl($companyFavicon, 'favicon.ico');
            }
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning('SystemSetting::getBranding database fallback used: ' . $e->getMessage());
        }

        return response()->json([
            'status' => 'success',
            'app_name' => $appName,
            'company_name' => $appName,
            'company_logo' => $companyLogo,
            'company_logo_url' => $companyLogoUrl,
            'logo_url' => $companyLogoUrl,
            'company_favicon' => $companyFavicon,
            'favicon_url' => $faviconUrl,
            'branding' => [
                'app_name' => $appName,
                'company_name' => $appName,
                'company_logo' => $companyLogo,
                'company_logo_url' => $companyLogoUrl,
                'logo_url' => $companyLogoUrl,
                'company_favicon' => $companyFavicon,
                'favicon_url' => $faviconUrl,
            ],
        ], 200);
    }

    /**
     * Protected Admin endpoint to save/update application branding configuration
     */
    public function saveBranding(Request $request)
    {
        $user = $request->user();

        // 1. Verify Active Administrator Access
        if (!$user || !($user instanceof Admin)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized. Active administrator credentials are required.',
            ], 403);
        }

        if ($user->status !== 'active') {
            return response()->json([
                'status' => 'error',
                'message' => 'Your administrator account is inactive.',
            ], 403);
        }

        // 2. Validate Application Name, Logo, and Favicon
        $hasName = $request->has('app_name') || $request->has('company_name');
        $hasReset = $request->has('reset_logo') && filter_var($request->input('reset_logo'), FILTER_VALIDATE_BOOLEAN);
        $hasResetFavicon = $request->has('reset_favicon') && filter_var($request->input('reset_favicon'), FILTER_VALIDATE_BOOLEAN);

        // If app_name is explicitly passed, validate strictly
        if ($request->has('app_name')) {
            $validator = Validator::make($request->all(), [
                'app_name' => 'required|string|min:2|max:50',
            ], [
                'app_name.required' => 'The application name is required.',
                'app_name.string' => 'The application name must be a valid text string.',
                'app_name.min' => 'The application name must be at least 2 characters.',
                'app_name.max' => 'The application name must not exceed 50 characters.',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => 'error',
                    'message' => $validator->errors()->first(),
                    'errors' => $validator->errors(),
                ], 422);
            }

            $trimmedName = trim($request->input('app_name'));
            if (empty($trimmedName)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'The application name cannot be empty or whitespace only.',
                    'errors' => [
                        'app_name' => ['The application name cannot be empty.'],
                    ],
                ], 422);
            }
        } elseif ($request->has('company_name')) {
            $validator = Validator::make($request->all(), [
                'company_name' => 'required|string|min:2|max:50',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => 'error',
                    'message' => $validator->errors()->first(),
                    'errors' => $validator->errors(),
                ], 422);
            }
        }

        // Validate logo file if uploaded
        $logoKey = $request->hasFile('company_logo') ? 'company_logo' : ($request->hasFile('logo') ? 'logo' : null);
        if ($logoKey) {
            $fileValidator = Validator::make($request->all(), [
                $logoKey => 'required|image|mimes:jpeg,png,jpg,svg,webp|max:2048',
            ], [
                "{$logoKey}.image" => 'The company logo must be a valid image file.',
                "{$logoKey}.mimes" => 'Supported logo formats: JPEG, PNG, JPG, SVG, WEBP.',
                "{$logoKey}.max" => 'The company logo size must not exceed 2MB.',
            ]);

            if ($fileValidator->fails()) {
                return response()->json([
                    'status' => 'error',
                    'message' => $fileValidator->errors()->first(),
                    'errors' => $fileValidator->errors(),
                ], 422);
            }
        }

        // Validate favicon file if uploaded ('file' rule used so .ico and .svg are accepted cleanly)
        $faviconKey = $request->hasFile('company_favicon') ? 'company_favicon' : ($request->hasFile('favicon') ? 'favicon' : null);
        if ($faviconKey) {
            $faviconValidator = Validator::make($request->all(), [
                $faviconKey => 'required|file|mimes:ico,png,svg,jpg,jpeg,webp|max:2048',
            ], [
                "{$faviconKey}.file" => 'The favicon must be a valid uploaded file.',
                "{$faviconKey}.mimes" => 'Supported favicon formats: ICO, PNG, SVG, JPG, JPEG, WEBP.',
                "{$faviconKey}.max" => 'The favicon size must not exceed 2MB.',
            ]);

            if ($faviconValidator->fails()) {
                return response()->json([
                    'status' => 'error',
                    'message' => $faviconValidator->errors()->first(),
                    'errors' => $faviconValidator->errors(),
                ], 422);
            }
        }

        $uploadDir = public_path('uploads/branding');
        $rootUploadDir = base_path('../uploads/branding');

        // 3. Handle Logo Storage / Reset
        if ($hasReset) {
            $this->deleteUploadedBrandingAsset(SystemSetting::get('company_logo'));
            SystemSetting::where('key', 'company_logo')->delete();

            // Restore master default logo across standard static fallback locations
            $this->syncBrandingFallbacks(public_path('logo/logo.png'), ['logo.png'], true);
        } elseif ($logoKey) {
            $file = $request->file($logoKey);

            if (!File::isDirectory($uploadDir)) {
                File::makeDirectory($uploadDir, 0755, true, true);
            }
            if (!File::isDirectory($rootUploadDir)) {
                @File::makeDirectory($rootUploadDir, 0755, true, true);
            }

            $this->deleteUploadedBrandingAsset(SystemSetting::get('company_logo'));

            $ext = strtolower($file->getClientOriginalExtension()) ?: 'png';
            $fileName = 'company_logo_' . time() . '_' . substr(uniqid(), 0, 6) . '.' . $ext;
            $file->move($uploadDir, $fileName);
            $newUploadedPath = $uploadDir . '/' . $fileName;

            if (File::exists($newUploadedPath)) {
                @File::copy($newUploadedPath, $rootUploadDir . '/' . $fileName);
                $this->syncBrandingFallbacks($newUploadedPath, ['logo.png'], true);
            }

            SystemSetting::set('company_logo', 'uploads/branding/' . $fileName, 'branding');
        }

        // 4. Handle Favicon Storage / Reset
        if ($hasResetFavicon) {
            $this->deleteUploadedBrandingAsset(SystemSetting::get('company_favicon'));
            SystemSetting::where('key', 'company_favicon')->delete();

            // Restore master default favicons across static fallback locations
            $this->syncBrandingFallbacks(public_path('logo/favicon.ico'), ['favicon.ico']);
            $this->syncBrandingFallbacks(public_path('logo/favicon.png'), ['favicon.png']);
        } elseif ($faviconKey) {
            $favFile = $request->file($faviconKey);

            if (!File::isDirectory($uploadDir)) {
                File::makeDirectory($uploadDir, 0755, true, true);
            }
            if (!File::isDirectory($rootUploadDir)) {
                @File::makeDirectory($rootUploadDir, 0755, true, true);
            }

            $this->deleteUploadedBrandingAsset(SystemSetting::get('company_favicon'));

            $favExt = strtolower($favFile->getClientOriginalExtension()) ?: 'ico';
            $favFileName = 'company_favicon_' . time() . '_' . substr(uniqid(), 0, 6) . '.' . $favExt;
            $favFile->move($uploadDir, $favFileName);
            $newFavPath = $uploadDir . '/' . $favFileName;

            if (File::exists($newFavPath)) {
                @File::copy($newFavPath, $rootUploadDir . '/' . $favFileName);
                if (in_array($favExt, ['ico', 'png'], true)) {
                    $this->syncBrandingFallbacks($newFavPath, ['favicon.' . $favExt]);
                }
            }

            SystemSetting::set('company_favicon', 'uploads/branding/' . $favFileName, 'branding');
        }

        // 5. Handle Application Name
        if ($hasName) {
            $appName = trim($request->input('app_name', $request->input('company_name')));
            SystemSetting::set('app_name', $appName, 'branding');
        }

        // Fetch current values with fresh cache-busting timestamps
        $now = time();
        $currentName = SystemSetting::get('app_name', config('app.name', 'AddNet')) ?: 'AddNet';
        $currentLogo = SystemSetting::get('company_logo');
        $currentLogoUrl = $this->resolveBrandingUrl($currentLogo, 'logo.png', $now);
        $currentFavicon = SystemSetting::get('company_favicon');
        $currentFaviconUrl = $this->resolveBrandingUrl($currentFavicon, 'favicon.ico', $now);

        return response()->json([
            'status' => 'success',
            'message' => 'Application branding updated successfully!',
            'app_name' => $currentName,
            'company_name' => $currentName,
            'company_logo' => $currentLogo,
            'company_logo_url' => $currentLogoUrl,
            'logo_url' => $currentLogoUrl,
            'company_favicon' => $currentFavicon,
            'favicon_url' => $currentFaviconUrl,
            'branding' => [
                'app_name' => $currentName,
                'company_name' => $currentName,
                'company_logo' => $currentLogo,
                'company_logo_url' => $currentLogoUrl,
                'logo_url' => $currentLogoUrl,
                'company_favicon' => $currentFavicon,
                'favicon_url' => $currentFaviconUrl,
            ],
        ], 200);
    }

    /**
     * Get all system settings or grouped settings
     */
    public function getSettings(Request $request)
    {
        $group = $request->query('group');
        $query = SystemSetting::query();
        if ($group) {
            $query->where('group', $group);
        }
        $settings = $query->get()->mapWithKeys(function ($item) {
            $decoded = json_decode($item->value, true);
            return [$item->key => (json_last_error() === JSON_ERROR_NONE ? $decoded : $item->value)];
        });

        return response()->json([
            'status' => 'success',
            'settings' => $settings,
        ]);
    }

    /**
     * Save or update settings in MySQL Database
     */
    public function saveSettings(Request $request)
    {
        $group = $request->input('group', 'general');

        if ($group === 'mlm') {
            $validator = Validator::make($request->all(), [
                'settings' => 'required|array',
                'settings.bpValueInRupees' => 'required|numeric|min:0.01',
                'settings.defaultReferralPercent' => 'required|numeric|min:0|max:100',
                'settings.defaultTeamPercent' => 'required|numeric|min:0|max:100',
                'settings.teamLevelsCount' => 'required|integer|min:1|max:50',
                'settings.defaultBpPercent' => 'required|numeric|min:0|max:100',
                'settings.bpLevelsCount' => 'required|integer|min:1|max:50',
                'settings.minWithdrawalAmount' => 'required|numeric|min:0',
            ], [
                'settings.bpValueInRupees.min' => 'BP value in Rupees must be greater than 0.',
                'settings.defaultReferralPercent.min' => 'Referral Commission cannot be negative.',
                'settings.defaultReferralPercent.max' => 'Referral Commission cannot exceed 100%.',
                'settings.defaultTeamPercent.min' => 'Team Commission cannot be negative.',
                'settings.defaultTeamPercent.max' => 'Team Commission cannot exceed 100%.',
                'settings.defaultBpPercent.min' => 'Business Points Allocation cannot be negative.',
                'settings.defaultBpPercent.max' => 'Business Points Allocation cannot exceed 100%.',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => 'error',
                    'message' => $validator->errors()->first(),
                    'errors' => $validator->errors(),
                ], 422);
            }

            $settings = $request->input('settings', []);
            $ref = (float)($settings['defaultReferralPercent'] ?? 0);
            $team = (float)($settings['defaultTeamPercent'] ?? 0);
            $bp = (float)($settings['defaultBpPercent'] ?? 0);
            if (($ref + $team + $bp) > 100) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'The total sum of Referral Commission, Team Commission, and BP Allocation cannot exceed 100%.',
                    'errors' => [
                        'settings.total' => ['The total sum of Referral Commission, Team Commission, and BP Allocation cannot exceed 100%.'],
                    ],
                ], 422);
            }
        } else {
            $validator = Validator::make($request->all(), [
                'settings' => 'required|array',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => 'error',
                    'message' => $validator->errors()->first(),
                    'errors' => $validator->errors(),
                ], 422);
            }
        }

        $settings = $request->input('settings', []);
        foreach ($settings as $key => $value) {
            SystemSetting::set($key, $value, $group);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Settings saved successfully to database.',
        ]);
    }

    /**
     * Public endpoint for Social Platform Links
     */
    public function getSocialLinks()
    {
        $links = SystemSetting::get('social_platform_links', null);
        return response()->json([
            'status' => 'success',
            'socialLinks' => $links,
        ]);
    }

    /**
     * Save Social Platform Links
     */
    public function saveSocialLinks(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'social_links' => 'required|array',
            'social_links.*.channelUrl' => 'nullable|url',
            'social_links.*.profileUrl' => 'nullable|url',
            'social_links.*.companyUrl' => 'nullable|url',
            'social_links.*.pageUrl' => 'nullable|url',
            'social_links.*.embedVideoUrl' => 'nullable|url',
        ], [
            'social_links.*.*.url' => 'Please provide valid URL addresses for social links.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $links = $request->input('social_links', []);
        SystemSetting::set('social_platform_links', $links, 'social');

        return response()->json([
            'status' => 'success',
            'message' => 'Social platform links saved to database.',
            'socialLinks' => $links,
        ]);
    }
}
