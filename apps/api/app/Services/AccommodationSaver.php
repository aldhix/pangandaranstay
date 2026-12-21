<?php

namespace App\Services;

use App\Models\Accommodation;
use App\Models\RoomType;
use App\Support\PublishRules;
use App\Support\Slug;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;

/** Simpan/hapus penginapan oleh admin (F11). Foto dibersihkan hanya setelah commit. */
class AccommodationSaver
{
    private const SLUG_ATTEMPTS = 3;

    private const FIELDS = ['name', 'category_id', 'location_id', 'description', 'address', 'maps_url', 'contact_name', 'whatsapp_number'];

    public function __construct(private PhotoStorage $photos) {}

    /** @param array<string, mixed> $data */
    public function create(array $data): Accommodation
    {
        for ($attempt = 0; ; $attempt++) {
            try {
                return DB::transaction(function () use ($data, $attempt) {
                    $a = Accommodation::query()->create(
                        $this->attributes($data) + ['slug' => Slug::unique($data['name'], $attempt), 'status' => Accommodation::STATUS_DRAFT]
                    );
                    $this->syncRooms($a, $data['room_types']);

                    return $a;
                });
            } catch (UniqueConstraintViolationException $e) {
                if ($attempt + 1 >= self::SLUG_ATTEMPTS) {
                    throw $e;
                }
            }
        }
    }

    /** @param array<string, mixed> $data */
    public function update(int $id, array $data): Accommodation
    {
        $purge = [];
        $a = DB::transaction(function () use ($id, $data, &$purge) {
            $a = Accommodation::query()->whereKey($id)->lockForUpdate()->first();
            if (! $a) {
                throw new HttpResponseException(response()->json(['message' => 'Penginapan tidak ditemukan.'], 404));
            }
            $a->update($this->attributes($data));
            $purge = $this->syncRooms($a, $data['room_types']);

            if ($a->status === Accommodation::STATUS_PUBLISHED) {
                $a->unsetRelation('roomTypes');
                $missing = PublishRules::missing($a);
                if ($missing !== []) {
                    throw new HttpResponseException(response()->json([
                        'message' => 'Belum lengkap: '.implode(', ', $missing).'. Lengkapi dulu atau tarik ke draft.',
                        'errors' => ['missing' => $missing],
                    ], 422));
                }
            }

            return $a;
        });
        $this->photos->purge($purge);

        return $a;
    }

    public function delete(int $id): void
    {
        $paths = [];
        DB::transaction(function () use ($id, &$paths) {
            $a = Accommodation::query()->whereKey($id)->lockForUpdate()->first();
            if (! $a) {
                throw new HttpResponseException(response()->json(['message' => 'Penginapan tidak ditemukan.'], 404));
            }
            $rooms = RoomType::query()->where('accommodation_id', $id)->lockForUpdate()->get();
            $paths = (array) $a->images;
            foreach ($rooms as $r) {
                $paths = array_merge($paths, (array) $r->images);
            }
            RoomType::query()->where('accommodation_id', $id)->delete();
            $a->delete();
        });
        $this->photos->purge($paths);
    }

    /** @return array<string, mixed> */
    private function attributes(array $data): array
    {
        $out = [];
        foreach (self::FIELDS as $k) {
            $out[$k] = $data[$k] ?? null;
        }
        $out['facilities'] = array_values($data['facilities'] ?? []);

        return $out;
    }

    /**
     * Tambah/ubah/hapus tipe kamar sesuai daftar kiriman.
     *
     * @param  list<array<string, mixed>>  $rooms
     * @return list<string> path foto kamar yang dihapus (dibersihkan setelah commit)
     */
    private function syncRooms(Accommodation $a, array $rooms): array
    {
        $existing = RoomType::query()->where('accommodation_id', $a->id)->orderBy('id')->lockForUpdate()->get()->keyBy('id');
        $kept = [];
        foreach ($rooms as $r) {
            $attrs = [
                'name' => $r['name'],
                'capacity' => $r['capacity'] ?? null,
                'price_weekday' => $r['price_weekday'] ?? null,
                'price_weekend' => $r['price_weekend'] ?? null,
                'price_holiday' => $r['price_holiday'] ?? null,
                'facilities' => array_values($r['facilities'] ?? []),
            ];
            $id = $r['id'] ?? null;
            if ($id !== null && $existing->has($id) && ! isset($kept[$id])) {
                $existing[$id]->update($attrs);
                $kept[$id] = true;
            } else {
                $a->roomTypes()->create($attrs);
            }
        }
        $purge = [];
        foreach ($existing as $id => $room) {
            if (! isset($kept[$id])) {
                $purge = array_merge($purge, (array) $room->images);
                $room->delete();
            }
        }

        return $purge;
    }
}
