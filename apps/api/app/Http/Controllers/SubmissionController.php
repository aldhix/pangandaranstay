<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreSubmissionRequest;
use App\Models\Accommodation;
use App\Models\RoomType;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class SubmissionController extends Controller
{
    /** Disk privat: foto pengajuan tidak bisa diakses publik sebelum diterbitkan. */
    /** Disk privat foto pengajuan (env SUBMISSIONS_DISK, bawaan local). */
    public static function disk(): string
    {
        return (string) config('filesystems.submissions_disk', 'local');
    }

    private const SLUG_ATTEMPTS = 3;

    public function store(StoreSubmissionRequest $request): JsonResponse
    {
        $data = $request->validated();
        $stored = [];

        try {
            for ($attempt = 0; ; $attempt++) {
                try {
                    $accommodation = DB::transaction(
                        function () use ($data, $attempt, &$stored) {
                            return $this->create($data, $this->uniqueSlug($data['name'], $attempt), $stored);
                        }
                    );
                    break;
                } catch (UniqueConstraintViolationException $e) {
                    // slug direbut permintaan lain: bersihkan foto percobaan ini, coba lagi dengan akhiran acak
                    Storage::disk(self::disk())->delete($stored);
                    $stored = [];
                    if ($attempt + 1 >= self::SLUG_ATTEMPTS) {
                        throw $e;
                    }
                }
            }
        } catch (\Throwable $e) {
            Storage::disk(self::disk())->delete($stored);
            throw $e;
        }

        return response()->json(['data' => ['id' => $accommodation->id]], 201);
    }

    /**
     * @param  array<string, mixed>  $data
     * @param  list<string>  $stored  path foto yang sudah tersimpan (untuk dibersihkan bila gagal)
     */
    private function create(array $data, string $slug, array &$stored): Accommodation
    {
        $accommodation = Accommodation::query()->create([
            'category_id' => $data['category_id'],
            'location_id' => $data['location_id'],
            'name' => $data['name'],
            'slug' => $slug,
            'description' => $data['description'],
            'address' => $data['address'],
            'maps_url' => $data['maps_url'],
            'facilities' => array_values(array_unique($data['facilities'] ?? [])),
            'images' => $this->storeImages($data['images'], $stored),
            'contact_name' => $data['contact_name'],
            'whatsapp_number' => $data['whatsapp_number'],
            'status' => Accommodation::STATUS_PENDING,
        ]);

        foreach (array_values($data['room_types']) as $room) {
            RoomType::query()->create([
                'accommodation_id' => $accommodation->id,
                'name' => $room['name'],
                'capacity' => $room['capacity'],
                'price_weekday' => $room['price_weekday'],
                'price_weekend' => $room['price_weekend'],
                'price_holiday' => $room['price_holiday'],
                'facilities' => array_values(array_unique($room['facilities'] ?? [])),
                'images' => $this->storeImages($room['images'] ?? [], $stored),
            ]);
        }

        return $accommodation;
    }

    /**
     * @param  list<UploadedFile>  $files
     * @param  list<string>  $stored
     * @return list<string>
     */
    private function storeImages(array $files, array &$stored): array
    {
        $paths = [];
        foreach (array_values($files) as $file) {
            $path = $file->store('submissions', self::disk());
            if ($path === false) {
                throw new \RuntimeException('Gagal menyimpan foto.');
            }
            $stored[] = $path;
            $paths[] = $path;
        }

        return $paths;
    }

    private function uniqueSlug(string $name, int $attempt): string
    {
        $base = Str::limit(Str::slug($name), 150, '') ?: 'penginapan';
        if ($attempt === 0 && ! Accommodation::query()->where('slug', $base)->exists()) {
            return $base;
        }

        return $base.'-'.Str::lower(Str::random(6));
    }
}
