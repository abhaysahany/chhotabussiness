<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MtCategory;
use App\Models\MtContent;
use App\Models\MtSavedContent;
use App\Models\MtSubcategory;
use App\Services\VideoCompressionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class MarketingToolsController extends Controller
{
    public function __construct(private readonly VideoCompressionService $videoCompression) {}
    public function categories(): JsonResponse
    {
        $categories = MtCategory::with('subcategories')
            ->orderBy('name')
            ->get();

        return response()->json(['categories' => $categories]);
    }

    public function storeCategory(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'content_type' => ['required', 'in:both,image,text,video'],
            'status' => ['nullable', 'in:Active,Inactive'],
        ]);

        $slug = Str::slug($validated['name']);
        if (MtCategory::where('slug', $slug)->exists()) {
            $slug .= '-'.Str::lower(Str::random(4));
        }

        $category = MtCategory::create([
            'name' => $validated['name'],
            'slug' => $slug,
            'content_type' => $validated['content_type'],
            'status' => $validated['status'] ?? 'Active',
        ])->load('subcategories');

        return response()->json(['category' => $category], 201);
    }

    public function destroyCategory(MtCategory $category): JsonResponse
    {
        $category->delete();

        return response()->json(['message' => 'Category deleted.']);
    }

    public function storeSubcategory(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'category_id' => ['required', 'exists:mt_categories,id'],
            'name' => ['required', 'string', 'max:120'],
        ]);

        $subcategory = MtSubcategory::create([
            'category_id' => $validated['category_id'],
            'name' => $validated['name'],
            'slug' => Str::slug($validated['name']),
        ])->load('category:id,name');

        return response()->json(['subcategory' => $subcategory], 201);
    }

    public function destroySubcategory(MtSubcategory $subcategory): JsonResponse
    {
        $subcategory->delete();

        return response()->json(['message' => 'Subcategory deleted.']);
    }

    public function contents(Request $request): JsonResponse
    {
        $query = MtContent::with(['category:id,name', 'subcategory:id,name', 'submitter:id,name'])
            ->where('approval_status', 'approved')
            ->latest('id');

        if ($request->filled('content_type')) {
            $query->where('content_type', $request->string('content_type'));
        }
        if ($request->filled('category_id')) {
            $query->where('category_id', $request->integer('category_id'));
        }
        if ($request->filled('subcategory_id')) {
            $query->where('subcategory_id', $request->integer('subcategory_id'));
        }
        if ($request->filled('search')) {
            $s = '%'.$request->string('search').'%';
            $query->where(function ($q) use ($s) {
                $q->where('title', 'like', $s)
                    ->orWhere('text_body', 'like', $s)
                    ->orWhere('default_caption', 'like', $s);
            });
        }

        return response()->json(['contents' => $query->get()]);
    }

    public function storeContent(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'category_id' => ['required', 'exists:mt_categories,id'],
            'subcategory_id' => ['nullable', 'exists:mt_subcategories,id'],
            'content_type' => ['required', 'in:text,image,video'],
            'title' => ['required', 'string', 'max:180'],
            'text_body' => ['required_if:content_type,text', 'nullable', 'string'],
            'default_caption' => ['nullable', 'string', 'max:255'],
            'image' => ['required_if:content_type,image', 'nullable', 'image', 'max:20480'],
            'video' => ['nullable', 'file', 'mimetypes:video/mp4,video/webm,video/quicktime', 'max:51200'],
            'video_url' => ['nullable', 'url', 'max:500'],
        ]);

        if ($validated['content_type'] === 'video' && ! $request->hasFile('video') && empty($validated['video_url'])) {
            return response()->json([
                'message' => 'Please upload a video file or provide a YouTube video URL.',
            ], 422);
        }

        $mediaPath = null;
        $compression = null;
        if ($validated['content_type'] === 'image' && $request->hasFile('image')) {
            $stored = $request->file('image')->store('mt-contents', 'public');
            $mediaPath = '/storage/'.$stored;
        } elseif ($validated['content_type'] === 'video') {
            if ($request->hasFile('video')) {
                [$mediaPath, $compression] = $this->storeAndCompressVideo($request);
            } else {
                $mediaPath = $validated['video_url'];
            }
        }

        $isAdmin = (bool) $request->user()?->is_admin;

        $content = MtContent::create([
            'category_id' => $validated['category_id'],
            'subcategory_id' => $validated['subcategory_id'] ?? null,
            'content_type' => $validated['content_type'],
            'title' => $validated['title'],
            'text_body' => $validated['text_body'] ?? null,
            'image_path' => $mediaPath,
            'default_caption' => $validated['default_caption'] ?? null,
            'approval_status' => $isAdmin ? 'approved' : 'pending',
            'submitted_by' => $isAdmin ? null : $request->user()?->id,
            'created_by' => $request->user()?->id,
        ])->load(['category:id,name', 'subcategory:id,name']);

        return response()->json([
            'content' => $content,
            'compression' => $compression,
        ], 201);
    }

    public function mySubmissions(Request $request): JsonResponse
    {
        $items = MtContent::with(['category:id,name', 'subcategory:id,name'])
            ->where('submitted_by', $request->user()->id)
            ->latest('id')
            ->get();

        return response()->json(['submissions' => $items]);
    }

    public function submitContent(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'category_id' => ['required', 'exists:mt_categories,id'],
            'subcategory_id' => ['nullable', 'exists:mt_subcategories,id'],
            'content_type' => ['required', 'in:text,image,video'],
            'title' => ['required', 'string', 'max:180'],
            'text_body' => ['required_if:content_type,text', 'nullable', 'string'],
            'default_caption' => ['nullable', 'string', 'max:255'],
            'image' => ['required_if:content_type,image', 'nullable', 'image', 'max:20480'],
            'video' => ['nullable', 'file', 'mimetypes:video/mp4,video/webm,video/quicktime', 'max:51200'],
            'video_url' => ['nullable', 'url', 'max:500'],
        ]);

        if ($validated['content_type'] === 'video' && ! $request->hasFile('video') && empty($validated['video_url'])) {
            return response()->json([
                'message' => 'Please upload a video file or provide a YouTube video URL.',
            ], 422);
        }

        $mediaPath = null;
        $compression = null;
        if ($validated['content_type'] === 'image' && $request->hasFile('image')) {
            $stored = $request->file('image')->store('mt-contents', 'public');
            $mediaPath = '/storage/'.$stored;
        } elseif ($validated['content_type'] === 'video') {
            if ($request->hasFile('video')) {
                [$mediaPath, $compression] = $this->storeAndCompressVideo($request);
            } else {
                $mediaPath = $validated['video_url'];
            }
        }

        $content = MtContent::create([
            'category_id' => $validated['category_id'],
            'subcategory_id' => $validated['subcategory_id'] ?? null,
            'content_type' => $validated['content_type'],
            'title' => $validated['title'],
            'text_body' => $validated['text_body'] ?? null,
            'image_path' => $mediaPath,
            'default_caption' => $validated['default_caption'] ?? null,
            'approval_status' => $request->user()->is_admin ? 'approved' : 'pending',
            'submitted_by' => $request->user()->is_admin ? null : $request->user()->id,
            'created_by' => $request->user()->id,
        ])->load(['category:id,name', 'subcategory:id,name']);

        return response()->json([
            'submission' => $content,
            'compression' => $compression,
        ], 201);
    }

    /**
     * Store an uploaded video on the public disk and compress it via FFmpeg.
     *
     * @return array{0: string, 1: array{path: string, compressed: bool, original_size: int, compressed_size: int}}
     */
    private function storeAndCompressVideo(Request $request): array
    {
        $stored = $request->file('video')->store('mt-videos', 'public');
        $result = $this->videoCompression->compressPublicVideo($stored);

        return ['/storage/'.$result['path'], $result];
    }

    public function approvals(Request $request): JsonResponse
    {
        $statusFilter = $request->filled('status') ? (string) $request->string('status') : '';
        $typeFilter = $request->filled('content_type') ? (string) $request->string('content_type') : '';

        // 1. Submitted global content (mt_contents)
        $contentQuery = MtContent::with(['category:id,name', 'subcategory:id,name', 'submitter:id,name,email'])
            ->whereNotNull('submitted_by')
            ->whereHas('submitter', fn ($q) => $q->where('is_admin', false))
            ->latest('id');

        if ($statusFilter !== '') {
            $contentQuery->where('approval_status', $statusFilter);
        }
        if ($typeFilter !== '') {
            $contentQuery->where('content_type', $typeFilter);
        }

        $contentItems = $contentQuery->get()->map(function ($item) {
            $arr = $item->toArray();
            $arr['record_source'] = 'content';
            return $arr;
        });

        // 2. User-created/edited library designs (mt_saved_contents, excluding raw media assets)
        $savedQuery = MtSavedContent::with(['category:id,name', 'subcategory:id,name', 'user:id,name,email'])
            ->whereHas('user', fn ($q) => $q->where('is_admin', false))
            ->where(function ($q) {
                $q->whereNull('meta')
                    ->orWhereRaw("JSON_UNQUOTE(JSON_EXTRACT(meta, '$.kind')) IS NULL")
                    ->orWhereRaw("JSON_UNQUOTE(JSON_EXTRACT(meta, '$.kind')) != 'media_asset'");
            })
            ->latest('id');

        if ($typeFilter !== '') {
            $savedQuery->where('content_type', $typeFilter);
        }

        $savedItems = $savedQuery->get()->map(function ($item) {
            $meta = is_array($item->meta) ? $item->meta : [];
            $status = $meta['approval_status'] ?? 'approved';
            return [
                'id' => $item->id,
                'record_source' => 'saved',
                'category_id' => $item->category_id,
                'subcategory_id' => $item->subcategory_id,
                'category' => $item->category,
                'subcategory' => $item->subcategory,
                'content_type' => $item->content_type,
                'title' => $item->title,
                'text_body' => $item->text_body,
                'image_path' => $item->image_path,
                'approval_status' => $status,
                'rejection_reason' => $meta['rejection_reason'] ?? null,
                'submitter' => $item->user,
                'created_at' => $item->created_at,
                'updated_at' => $item->updated_at,
            ];
        })->filter(function ($item) use ($statusFilter) {
            return $statusFilter === '' || $item['approval_status'] === $statusFilter;
        })->values();

        $merged = $contentItems->concat($savedItems)
            ->sortByDesc('created_at')
            ->values();

        return response()->json(['approvals' => $merged]);
    }

    public function approveSavedContent(MtSavedContent $savedContent): JsonResponse
    {
        $meta = is_array($savedContent->meta) ? $savedContent->meta : [];
        $meta['approval_status'] = 'approved';
        $meta['rejection_reason'] = null;
        $savedContent->update(['meta' => $meta]);

        return response()->json([
            'item' => $savedContent->load(['category:id,name', 'subcategory:id,name', 'user:id,name,email']),
        ]);
    }

    public function rejectSavedContent(Request $request, MtSavedContent $savedContent): JsonResponse
    {
        $validated = $request->validate([
            'rejection_reason' => ['nullable', 'string', 'max:255'],
        ]);

        $meta = is_array($savedContent->meta) ? $savedContent->meta : [];
        $meta['approval_status'] = 'rejected';
        $meta['rejection_reason'] = $validated['rejection_reason'] ?? 'Rejected by Admin.';
        $savedContent->update(['meta' => $meta]);

        return response()->json([
            'item' => $savedContent->load(['category:id,name', 'subcategory:id,name', 'user:id,name,email']),
        ]);
    }

    public function approveContent(MtContent $content): JsonResponse
    {
        $content->update([
            'approval_status' => 'approved',
            'rejection_reason' => null,
        ]);

        return response()->json(['content' => $content->load(['category:id,name', 'subcategory:id,name', 'submitter:id,name,email'])]);
    }

    public function rejectContent(Request $request, MtContent $content): JsonResponse
    {
        $validated = $request->validate([
            'rejection_reason' => ['nullable', 'string', 'max:255'],
        ]);

        $content->update([
            'approval_status' => 'rejected',
            'rejection_reason' => $validated['rejection_reason'] ?? 'Rejected by Admin.',
        ]);

        return response()->json(['content' => $content->load(['category:id,name', 'subcategory:id,name', 'submitter:id,name,email'])]);
    }

    public function destroyContent(MtContent $content): JsonResponse
    {
        if ($content->image_path && str_starts_with($content->image_path, '/storage/')) {
            Storage::disk('public')->delete(substr($content->image_path, strlen('/storage/')));
        }
        $content->delete();

        return response()->json(['message' => 'Content deleted.']);
    }

    public function library(Request $request): JsonResponse
    {
        $query = MtSavedContent::with(['category:id,name', 'subcategory:id,name'])
            ->where('user_id', $request->user()->id)
            ->latest('id');

        if ($request->filled('content_type')) {
            $query->where('content_type', $request->string('content_type'));
        }
        // Exclude raw editor media uploads from Template Library & WhatsApp Marketing
        // unless the Image Editor explicitly asks for include_media=1.
        if (! $request->boolean('include_media')) {
            $query->where(function ($q) {
                $q->whereNull('meta')
                    ->orWhereRaw("JSON_UNQUOTE(JSON_EXTRACT(meta, '$.kind')) IS NULL")
                    ->orWhereRaw("JSON_UNQUOTE(JSON_EXTRACT(meta, '$.kind')) != 'media_asset'");
            });
        }
        if ($request->filled('category_id')) {
            $query->where('category_id', $request->integer('category_id'));
        }
        if ($request->filled('search')) {
            $s = '%'.$request->string('search').'%';
            $query->where(function ($q) use ($s) {
                $q->where('title', 'like', $s)
                    ->orWhere('text_body', 'like', $s);
            });
        }

        return response()->json(['items' => $query->get()]);
    }

    public function saveToLibrary(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'source_content_id' => ['nullable', 'exists:mt_contents,id'],
            'category_id' => ['nullable', 'exists:mt_categories,id'],
            'subcategory_id' => ['nullable', 'exists:mt_subcategories,id'],
            'content_type' => ['required', 'in:text,image'],
            'title' => ['required', 'string', 'max:180'],
            'text_body' => ['required_if:content_type,text', 'nullable', 'string'],
            'image_data' => ['nullable', 'string'],
            'image_path' => ['nullable', 'string', 'max:500'],
            'meta' => ['nullable', 'array'],
        ]);

        $imagePath = $validated['image_path'] ?? null;

        if ($validated['content_type'] === 'image' && ! empty($validated['image_data'])) {
            if (preg_match('/^data:image\/([a-zA-Z0-9+.-]+);base64,/', $validated['image_data'], $matches)) {
                $rawMime = strtolower($matches[1]);
                $ext = match ($rawMime) {
                    'jpeg' => 'jpg',
                    'svg+xml' => 'svg',
                    default => $rawMime,
                };
                $binary = base64_decode(substr($validated['image_data'], strpos($validated['image_data'], ',') + 1));
                if ($binary !== false) {
                    $disk = Storage::disk('public');
                    if (! $disk->exists('mt-saved')) {
                        $disk->makeDirectory('mt-saved');
                    }
                    $fileName = 'mt-saved/'.Str::uuid().'.'.$ext;
                    $disk->put($fileName, $binary);
                    $imagePath = '/api/media/public/'.$fileName;
                }
            }
        }

        $incomingMeta = is_array($validated['meta'] ?? null) ? $validated['meta'] : [];
        $isMediaAsset = ($incomingMeta['kind'] ?? null) === 'media_asset';
        $isAdmin = (bool) $request->user()?->is_admin;

        if (! $isMediaAsset) {
            $incomingMeta['approval_status'] = $isAdmin ? 'approved' : 'pending';
            $incomingMeta['rejection_reason'] = null;
        }

        $saved = MtSavedContent::create([
            'user_id' => $request->user()->id,
            'source_content_id' => $validated['source_content_id'] ?? null,
            'category_id' => $validated['category_id'] ?? null,
            'subcategory_id' => $validated['subcategory_id'] ?? null,
            'content_type' => $validated['content_type'],
            'title' => $validated['title'],
            'text_body' => $validated['text_body'] ?? null,
            'image_path' => $imagePath,
            'meta' => $incomingMeta,
        ])->load(['category:id,name', 'subcategory:id,name']);

        return response()->json(['item' => $saved], 201);
    }

    public function createShareLink(Request $request, MtSavedContent $savedContent): JsonResponse
    {
        if ($savedContent->user_id !== $request->user()->id && ! $request->user()->is_admin) {
            abort(403, 'Forbidden.');
        }

        $meta = is_array($savedContent->meta) ? $savedContent->meta : [];
        $approvalStatus = $meta['approval_status'] ?? 'approved';
        if (! $request->user()->is_admin && $approvalStatus !== 'approved') {
            return response()->json([
                'message' => 'This content must be approved by Admin before sharing anywhere.',
            ], 403);
        }

        $validated = $request->validate([
            'caption' => ['nullable', 'string'],
        ]);

        $meta = $savedContent->meta ?? [];
        $meta['share_caption'] = $validated['caption'] ?? $savedContent->text_body ?? $savedContent->title;
        $savedContent->update(['meta' => $meta]);

        return response()->json([
            'share_url' => url("/share/template/{$savedContent->id}"),
        ]);
    }

    public function destroyLibraryItem(Request $request, MtSavedContent $savedContent): JsonResponse
    {
        if ($savedContent->user_id !== $request->user()->id && ! $request->user()->is_admin) {
            abort(403, 'Forbidden.');
        }

        if ($savedContent->image_path) {
            $rawPath = (string) $savedContent->getRawOriginal('image_path');
            if (str_starts_with($rawPath, '/storage/')) {
                Storage::disk('public')->delete(substr($rawPath, strlen('/storage/')));
            } elseif (str_starts_with($rawPath, '/api/media/public/')) {
                Storage::disk('public')->delete(substr($rawPath, strlen('/api/media/public/')));
            }
        }
        $savedContent->delete();

        return response()->json(['message' => 'Saved item deleted.']);
    }
}
