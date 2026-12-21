<?php

namespace App\Services;

use App\Exceptions\PhotoMoveException;
use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Support\Facades\Storage;
use Throwable;

/**
 * Foto ikut status publikasi (PRD §7): hanya penginapan published yang fotonya
 * ada di disk publik; selain itu di disk privat. Path di DB tidak berubah.
 */
class PhotoStorage
{
    public static function privateDisk(): string
    {
        return (string) config('filesystems.submissions_disk', 'local');
    }

    public static function publicDisk(): string
    {
        return (string) config('filesystems.photos_public_disk', 'public');
    }

    /** @param iterable<mixed> $paths */
    public function publish(iterable $paths): void
    {
        $this->move($paths, self::privateDisk(), self::publicDisk());
    }

    /** @param iterable<mixed> $paths */
    public function unpublish(iterable $paths): void
    {
        $this->move($paths, self::publicDisk(), self::privateDisk());
    }

    /** @param iterable<mixed> $paths */
    public function purge(iterable $paths): void
    {
        $paths = self::storagePaths($paths);
        if ($paths === []) {
            return;
        }
        Storage::disk(self::privateDisk())->delete($paths);
        Storage::disk(self::publicDisk())->delete($paths);
    }

    /**
     * Salin semua dulu; satu gagal → salinan baru dihapus + exception (asal utuh).
     * Semua berhasil → hapus asal.
     *
     * @param  iterable<mixed>  $paths
     */
    private function move(iterable $paths, string $fromName, string $toName): void
    {
        if ($fromName === $toName) {
            throw new PhotoMoveException('SUBMISSIONS_DISK dan PHOTOS_PUBLIC_DISK tidak boleh sama.');
        }
        $from = Storage::disk($fromName);
        $to = Storage::disk($toName);
        $copied = [];

        try {
            foreach (self::storagePaths($paths) as $path) {
                if (! $from->exists($path)) {
                    if ($to->exists($path)) {
                        continue; // sudah di tujuan (mis. percobaan sebelumnya)
                    }
                    throw new PhotoMoveException("Foto tidak ditemukan: {$path}");
                }
                $this->copy($from, $to, $path);
                $copied[] = $path;
            }
        } catch (Throwable $e) {
            if ($copied !== []) {
                $to->delete($copied);
            }
            throw $e instanceof PhotoMoveException ? $e : new PhotoMoveException($e->getMessage(), 0, $e);
        }

        if ($copied !== []) {
            $from->delete($copied);
        }
    }

    private function copy(Filesystem $from, Filesystem $to, string $path): void
    {
        $stream = $from->readStream($path);
        if ($stream === null || $stream === false) {
            throw new PhotoMoveException("Foto tidak bisa dibaca: {$path}");
        }
        try {
            if (! $to->writeStream($path, $stream)) {
                throw new PhotoMoveException("Foto tidak bisa ditulis: {$path}");
            }
        } finally {
            if (is_resource($stream)) {
                fclose($stream);
            }
        }
    }

    /**
     * Path storage saja (URL http(s) data contoh dilewati), unik.
     *
     * @param  iterable<mixed>  $paths
     * @return list<string>
     */
    public static function storagePaths(iterable $paths): array
    {
        $out = [];
        foreach ($paths as $p) {
            if (is_string($p) && $p !== '' && ! preg_match('#^https?://#i', $p)) {
                $out[$p] = true;
            }
        }

        return array_keys($out);
    }
}
