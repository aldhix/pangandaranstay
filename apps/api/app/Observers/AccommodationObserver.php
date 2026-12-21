<?php

namespace App\Observers;

use App\Models\Accommodation;
use App\Services\PhotoStorage;
use Illuminate\Support\Facades\DB;
use WeakMap;

/** Foto penginapan + kamar ikut status publikasi; dibersihkan saat penginapan dihapus. */
class AccommodationObserver
{
    /** @var WeakMap<Accommodation, list<string>>|null foto yang dihapus setelah delete berhasil */
    private static ?WeakMap $pendingPurge = null;

    public function __construct(private PhotoStorage $photos) {}

    /** Sebelum disimpan: gagal pindah → exception, status tidak tersimpan. */
    public function updating(Accommodation $accommodation): void
    {
        if (! $accommodation->isDirty('status')) {
            return;
        }
        $was = $accommodation->getOriginal('status') === Accommodation::STATUS_PUBLISHED;
        $now = $accommodation->status === Accommodation::STATUS_PUBLISHED;
        if ($was === $now) {
            return;
        }

        $paths = $this->paths($accommodation);
        $now ? $this->photos->publish($paths) : $this->photos->unpublish($paths);
    }

    public function deleting(Accommodation $accommodation): void
    {
        self::$pendingPurge ??= new WeakMap;
        self::$pendingPurge[$accommodation] = $this->paths($accommodation);
    }

    /** Tipe kamar terhapus lewat cascade FK; fotonya dikumpulkan di deleting. Purge setelah commit. */
    public function deleted(Accommodation $accommodation): void
    {
        if (self::$pendingPurge === null || ! isset(self::$pendingPurge[$accommodation])) {
            return;
        }
        $paths = self::$pendingPurge[$accommodation];
        unset(self::$pendingPurge[$accommodation]);
        DB::afterCommit(fn () => $this->photos->purge($paths));
    }

    /** @return list<string> */
    private function paths(Accommodation $accommodation): array
    {
        $paths = (array) $accommodation->images;
        foreach ($accommodation->roomTypes()->get(['images']) as $room) {
            $paths = array_merge($paths, (array) $room->images);
        }

        return PhotoStorage::storagePaths($paths);
    }
}
