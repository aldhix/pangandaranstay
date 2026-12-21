<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ListAccommodationsRequest;
use App\Http\Requests\Admin\RejectRequest;
use App\Http\Requests\Admin\SaveAccommodationRequest;
use App\Http\Resources\AdminAccommodationResource;
use App\Models\Accommodation;
use App\Models\RoomType;
use App\Services\AccommodationSaver;
use App\Services\PhotoStorage;
use App\Support\PublishRules;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

class AccommodationController extends Controller
{
    private const PER_PAGE = 15;

    /** Status asal yang diizinkan per aksi. */
    public const FROM = [
        'publish' => [Accommodation::STATUS_PENDING, Accommodation::STATUS_DRAFT],
        'reject' => [Accommodation::STATUS_PENDING],
        'draft' => [Accommodation::STATUS_PUBLISHED, Accommodation::STATUS_REJECTED],
    ];

    public function index(ListAccommodationsRequest $request): JsonResponse
    {
        $status = $request->validated('status') ?? Accommodation::STATUS_PENDING;
        $search = trim((string) $request->validated('search'));

        $page = Accommodation::query()
            ->with(['category:id,name', 'location:id,name'])
            ->when($status !== 'all', fn ($q) => $q->where('status', $status))
            ->when($search !== '', fn ($q) => $q->where('name', 'like', '%'.addcslashes($search, '\\%_').'%'))
            ->when($request->validated('category'), fn ($q, $id) => $q->where('category_id', $id))
            ->when($request->validated('location'), fn ($q, $id) => $q->where('location_id', $id))
            ->orderByDesc('created_at')->orderByDesc('id')
            ->paginate(self::PER_PAGE);

        return response()->json([
            'data' => AdminAccommodationResource::collection($page->items())->resolve(),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
            ],
        ]);
    }

    public function show(int $id): JsonResponse
    {
        return $this->detail(self::find($id));
    }

    public function store(SaveAccommodationRequest $request, AccommodationSaver $saver): JsonResponse
    {
        return $this->detail($saver->create($request->validated()))->setStatusCode(201);
    }

    public function update(SaveAccommodationRequest $request, AccommodationSaver $saver, int $id): JsonResponse
    {
        return $this->detail($saver->update($id, $request->validated()));
    }

    public function destroy(AccommodationSaver $saver, int $id): Response
    {
        $saver->delete($id);

        return response()->noContent();
    }

    public function publish(int $id): JsonResponse
    {
        return $this->transition($id, self::FROM['publish'], function (Accommodation $a) {
            $missing = PublishRules::missing($a);
            if ($missing !== []) {
                $pesan = 'Belum lengkap: '.implode(', ', $missing);
                throw new HttpResponseException(response()->json(['message' => $pesan, 'errors' => ['missing' => $missing]], 422));
            }
            $a->status = Accommodation::STATUS_PUBLISHED;
            $a->published_at = now();
        });
    }

    public function reject(RejectRequest $request, int $id): JsonResponse
    {
        $reason = $request->validated('reason');
        $reason = is_string($reason) && trim($reason) !== '' ? trim($reason) : null;

        return $this->transition($id, self::FROM['reject'], function (Accommodation $a) use ($reason) {
            $a->status = Accommodation::STATUS_REJECTED;
            $a->published_at = null;
            $a->rejection_reason = $reason;
        });
    }

    public function draft(int $id): JsonResponse
    {
        return $this->transition($id, self::FROM['draft'], function (Accommodation $a) {
            $a->status = Accommodation::STATUS_DRAFT;
            $a->published_at = null;
        });
    }

    /** Foto privat lewat URL bertanda tangan (middleware `signed`). */
    public function photo(string $type, int $id, int $n): Response
    {
        if ($type === 'room') {
            $owner = RoomType::query()->with('accommodation:id,status')->find($id);
            $status = $owner?->accommodation?->status;
        } else {
            $owner = Accommodation::query()->find($id, ['id', 'status', 'images']);
            $status = $owner?->status;
        }
        $path = $owner ? array_values((array) $owner->images)[$n] ?? null : null;
        if (! is_string($path) || $path === '' || preg_match('#^https?://#i', $path)) {
            abort(404);
        }
        // URL lama setelah urut/hapus menunjuk foto lain → tolak (k = key foto saat URL dibuat).
        $k = request()->query('k');
        if ($k !== null && $k !== AdminAccommodationResource::photoKey($path)) {
            abort(404);
        }
        $disk = $status === Accommodation::STATUS_PUBLISHED ? PhotoStorage::publicDisk() : PhotoStorage::privateDisk();
        if (! Storage::disk($disk)->exists($path)) {
            abort(404);
        }

        return Storage::disk($disk)->response($path, null, ['Cache-Control' => 'private, max-age=300']);
    }

    /** 404 lalu 409 (dipakai juga oleh FormRequest sebelum validasi). */
    public static function guard(int $id, array $from): Accommodation
    {
        $a = self::find($id);
        if (! in_array($a->status, $from, true)) {
            self::konflik();
        }

        return $a;
    }

    public static function find(int $id): Accommodation
    {
        $a = Accommodation::query()->find($id);
        if (! $a) {
            throw new HttpResponseException(response()->json(['message' => 'Penginapan tidak ditemukan.'], 404));
        }

        return $a;
    }

    private static function konflik(): never
    {
        throw new HttpResponseException(response()->json(['message' => 'Status penginapan sudah berubah. Muat ulang halaman.'], 409));
    }

    /** @param list<string> $from */
    private function transition(int $id, array $from, \Closure $apply): JsonResponse
    {
        self::guard($id, $from);

        // Baca ulang terkunci: dua permintaan bersamaan → yang kedua 409.
        DB::transaction(function () use ($id, $from, $apply) {
            $a = Accommodation::query()->whereKey($id)->lockForUpdate()->first();
            if (! $a) {
                throw new HttpResponseException(response()->json(['message' => 'Penginapan tidak ditemukan.'], 404));
            }
            if (! in_array($a->status, $from, true)) {
                self::konflik();
            }
            $apply($a);
            $a->save();
        });

        return $this->detail(self::find($id));
    }

    private function detail(Accommodation $a): JsonResponse
    {
        $a->load(['category:id,name', 'location:id,name', 'roomTypes']);

        return response()->json(['data' => (new AdminAccommodationResource($a, true))->resolve()]);
    }
}
