<?php

namespace App\Services;

use App\Http\Resources\AdminAccommodationResource;
use App\Models\Accommodation;
use App\Models\RoomType;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Throwable;

/** F12: kelola foto penginapan/kamar. Semua aksi mengunci baris penginapan agar tidak saling menimpa. */
class PhotoManager
{
    public const MAX_PHOTOS = 20;

    public const MSG_LAST = 'Penginapan terbit wajib punya minimal 1 foto. Tarik ke draft dulu.';

    /** 404 bila penginapan, atau kamar milik penginapan lain, tidak ada. */
    public static function ensureExists(int $id, ?int $roomId): void
    {
        $ok = Accommodation::query()->whereKey($id)->exists()
            && ($roomId === null || RoomType::query()->whereKey($roomId)->where('accommodation_id', $id)->exists());
        if (! $ok) {
            self::notFound();
        }
    }

    /** @return list<array{key: string, url: string}> */
    public function add(int $id, ?int $roomId, UploadedFile $file): array
    {
        $stored = null;
        $disk = null;
        try {
            return DB::transaction(function () use ($id, $roomId, $file, &$stored, &$disk) {
                [$acc, $target] = $this->lock($id, $roomId);
                $paths = array_values((array) $target->images);
                if (count($paths) >= self::MAX_PHOTOS) {
                    throw ValidationException::withMessages(['photo' => ['Maksimal 20 foto.']]);
                }
                $disk = $this->diskFor($acc);
                $stored = $file->store('photos', $disk);
                if ($stored === false) {
                    throw ValidationException::withMessages(['photo' => ['Foto gagal diunggah, coba lagi.']]);
                }
                $paths[] = $stored;
                $target->images = $paths;
                $target->save();

                return $this->list($acc, $target);
            });
        } catch (Throwable $e) {
            if (is_string($stored) && $disk !== null) {
                Storage::disk($disk)->delete($stored);
            }
            throw $e;
        }
    }

    /**
     * @param  list<mixed>  $keys
     * @return list<array{key: string, url: string}>
     */
    public function reorder(int $id, ?int $roomId, array $keys): array
    {
        return DB::transaction(function () use ($id, $roomId, $keys) {
            [$acc, $target] = $this->lock($id, $roomId);
            $paths = array_values((array) $target->images);
            $byKey = [];
            foreach ($paths as $p) {
                $byKey[AdminAccommodationResource::photoKey((string) $p)] = $p;
            }
            $keys = array_values($keys);
            if (count($keys) !== count($byKey) || count(array_unique($keys)) !== count($keys)
                || array_diff($keys, array_keys($byKey)) !== []) {
                throw ValidationException::withMessages(['keys' => ['Urutan foto tidak sesuai.']]);
            }
            $target->images = array_map(fn ($k) => $byKey[$k], $keys);
            $target->save();

            return $this->list($acc, $target);
        });
    }

    /** @return list<array{key: string, url: string}> */
    public function remove(int $id, ?int $roomId, string $key): array
    {
        $removed = null;
        $result = DB::transaction(function () use ($id, $roomId, $key, &$removed) {
            [$acc, $target] = $this->lock($id, $roomId);
            $paths = array_values((array) $target->images);
            $idx = null;
            foreach ($paths as $i => $p) {
                if (AdminAccommodationResource::photoKey((string) $p) === $key) {
                    $idx = $i;
                    break;
                }
            }
            if ($idx === null) {
                self::notFound();
            }
            if ($roomId === null && $acc->status === Accommodation::STATUS_PUBLISHED && count($paths) <= 1) {
                throw ValidationException::withMessages(['photo' => [self::MSG_LAST]]);
            }
            $removed = $paths[$idx];
            array_splice($paths, $idx, 1);
            $target->images = $paths;
            $target->save();

            return $this->list($acc, $target);
        });

        // File dihapus setelah commit; URL http(s) data contoh dilewati.
        app(PhotoStorage::class)->purge([$removed]);

        return $result;
    }

    /** @return array{0: Accommodation, 1: Accommodation|RoomType} */
    private function lock(int $id, ?int $roomId): array
    {
        $acc = Accommodation::query()->whereKey($id)->lockForUpdate()->first();
        if (! $acc) {
            self::notFound();
        }
        if ($roomId === null) {
            return [$acc, $acc];
        }
        $room = RoomType::query()->whereKey($roomId)->where('accommodation_id', $id)->lockForUpdate()->first();
        if (! $room) {
            self::notFound();
        }

        return [$acc, $room];
    }

    private function diskFor(Accommodation $acc): string
    {
        return $acc->status === Accommodation::STATUS_PUBLISHED ? PhotoStorage::publicDisk() : PhotoStorage::privateDisk();
    }

    /** @return list<array{key: string, url: string}> */
    private function list(Accommodation $acc, Accommodation|RoomType $target): array
    {
        return AdminAccommodationResource::photos(
            $target->images,
            $target instanceof RoomType ? 'room' : 'accommodation',
            $target->id,
            $acc->status === Accommodation::STATUS_PUBLISHED,
        );
    }

    private static function notFound(): never
    {
        throw new HttpResponseException(response()->json(['message' => 'Data tidak ditemukan.'], 404));
    }
}
