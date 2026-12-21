<?php

namespace Tests\Unit;

use App\Exceptions\PhotoMoveException;
use App\Services\PhotoStorage;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class PhotoStorageTest extends TestCase
{
    private PhotoStorage $photos;

    protected function setUp(): void
    {
        parent::setUp();
        config(['filesystems.submissions_disk' => 'local', 'filesystems.photos_public_disk' => 'public']);
        Storage::fake('local');
        Storage::fake('public');
        $this->photos = new PhotoStorage;
    }

    public function test_publish_memindah_foto_dari_privat_ke_publik_dengan_path_sama(): void
    {
        Storage::disk('local')->put('submissions/a.jpg', 'A');

        $this->photos->publish(['submissions/a.jpg']);

        Storage::disk('local')->assertMissing('submissions/a.jpg');
        $this->assertSame('A', Storage::disk('public')->get('submissions/a.jpg'));
    }

    public function test_unpublish_memindah_foto_kembali_ke_privat(): void
    {
        Storage::disk('public')->put('submissions/a.jpg', 'A');

        $this->photos->unpublish(['submissions/a.jpg']);

        Storage::disk('public')->assertMissing('submissions/a.jpg');
        Storage::disk('local')->assertExists('submissions/a.jpg');
    }

    public function test_url_http_dilewati(): void
    {
        $this->photos->publish(['https://picsum.photos/id/1/800/600']);

        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_foto_yang_sudah_di_tujuan_tidak_dianggap_gagal(): void
    {
        Storage::disk('public')->put('submissions/a.jpg', 'A');

        $this->photos->publish(['submissions/a.jpg']);

        Storage::disk('public')->assertExists('submissions/a.jpg');
    }

    public function test_gagal_satu_foto_membatalkan_semua_salinan(): void
    {
        Storage::disk('local')->put('submissions/a.jpg', 'A');

        try {
            $this->photos->publish(['submissions/a.jpg', 'submissions/hilang.jpg']);
            $this->fail('Harus melempar PhotoMoveException.');
        } catch (PhotoMoveException) {
        }

        Storage::disk('local')->assertExists('submissions/a.jpg');
        Storage::disk('public')->assertMissing('submissions/a.jpg');
    }

    public function test_purge_menghapus_di_kedua_disk(): void
    {
        Storage::disk('local')->put('submissions/a.jpg', 'A');
        Storage::disk('public')->put('submissions/b.jpg', 'B');

        $this->photos->purge(['submissions/a.jpg', 'submissions/b.jpg', 'https://x.test/c.jpg']);

        Storage::disk('local')->assertMissing('submissions/a.jpg');
        Storage::disk('public')->assertMissing('submissions/b.jpg');
    }

    public function test_disk_privat_dan_publik_sama_ditolak_tanpa_menghapus_foto(): void
    {
        config(['filesystems.photos_public_disk' => 'local']);
        Storage::disk('local')->put('submissions/a.jpg', 'A');

        $this->expectException(PhotoMoveException::class);
        try {
            $this->photos->publish(['submissions/a.jpg']);
        } finally {
            Storage::disk('local')->assertExists('submissions/a.jpg');
        }
    }
}
