<?php

namespace Tests\Feature;

use App\Exceptions\PhotoMoveException;
use App\Models\Accommodation;
use App\Models\RoomType;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class PhotoVisibilityTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['filesystems.submissions_disk' => 'local', 'filesystems.photos_public_disk' => 'public']);
        Storage::fake('local');
        Storage::fake('public');
    }

    /** Penginapan pending dengan 2 foto + 1 kamar berfoto, semua di disk privat. */
    private function pending(): Accommodation
    {
        foreach (['submissions/a.jpg', 'submissions/b.jpg', 'submissions/k.jpg'] as $p) {
            Storage::disk('local')->put($p, 'x');
        }
        $acc = Accommodation::factory()->status(Accommodation::STATUS_PENDING)
            ->create(['images' => ['submissions/a.jpg', 'submissions/b.jpg'], 'published_at' => null]);
        RoomType::factory()->for($acc)->create(['images' => ['submissions/k.jpg']]);

        return $acc->fresh();
    }

    private function assertDi(string $disk, string $lain): void
    {
        foreach (['submissions/a.jpg', 'submissions/b.jpg', 'submissions/k.jpg'] as $p) {
            Storage::disk($disk)->assertExists($p);
            Storage::disk($lain)->assertMissing($p);
        }
    }

    public function test_terbit_memindah_foto_penginapan_dan_kamar_ke_publik(): void
    {
        $acc = $this->pending();

        $acc->update(['status' => Accommodation::STATUS_PUBLISHED, 'published_at' => now()]);

        $this->assertDi('public', 'local');
        $this->assertSame(['submissions/a.jpg', 'submissions/b.jpg'], $acc->fresh()->images);
    }

    public function test_detail_publik_memakai_url_disk_publik(): void
    {
        $acc = $this->pending();
        $acc->update(['status' => Accommodation::STATUS_PUBLISHED, 'published_at' => now()]);

        $this->getJson('/api/accommodations/'.$acc->slug)->assertOk()
            ->assertJsonPath('data.images.0', Storage::disk('public')->url('submissions/a.jpg'));
    }

    public function test_tarik_ke_draft_lalu_terbit_lagi_foto_tetap_lengkap(): void
    {
        $acc = $this->pending();
        $acc->update(['status' => Accommodation::STATUS_PUBLISHED]);

        $acc->update(['status' => Accommodation::STATUS_DRAFT]);
        $this->assertDi('local', 'public');

        $acc->update(['status' => Accommodation::STATUS_PUBLISHED]);
        $this->assertDi('public', 'local');
    }

    public function test_ditolak_setelah_terbit_foto_kembali_privat(): void
    {
        $acc = $this->pending();
        $acc->update(['status' => Accommodation::STATUS_PUBLISHED]);

        $acc->update(['status' => Accommodation::STATUS_REJECTED]);

        $this->assertDi('local', 'public');
    }

    public function test_ubah_tanpa_ganti_status_tidak_memindah_foto(): void
    {
        $acc = $this->pending();

        $acc->update(['name' => 'Nama Baru']);
        $acc->update(['status' => Accommodation::STATUS_REJECTED]);

        $this->assertDi('local', 'public');
    }

    public function test_pemindahan_gagal_status_tidak_berubah(): void
    {
        $acc = $this->pending();
        Storage::disk('local')->delete('submissions/b.jpg');

        try {
            $acc->update(['status' => Accommodation::STATUS_PUBLISHED]);
            $this->fail('Harus melempar PhotoMoveException.');
        } catch (PhotoMoveException $e) {
            $this->assertSame(500, $e->render()->getStatusCode());
        }

        $this->assertSame(Accommodation::STATUS_PENDING, $acc->fresh()->status);
        Storage::disk('local')->assertExists('submissions/a.jpg');
        Storage::disk('public')->assertMissing('submissions/a.jpg');
    }

    public function test_hapus_penginapan_menghapus_foto_dan_kamar(): void
    {
        $acc = $this->pending();
        $acc->update(['status' => Accommodation::STATUS_PUBLISHED]);
        Storage::disk('local')->put('submissions/sisa.jpg', 'x');
        $acc->update(['images' => ['submissions/a.jpg', 'submissions/b.jpg', 'submissions/sisa.jpg']]);

        $acc->delete();

        $this->assertSame(0, RoomType::count());
        $this->assertSame([], Storage::disk('public')->allFiles());
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_hapus_dalam_transaksi_yang_dibatalkan_foto_tetap_ada(): void
    {
        $acc = $this->pending();

        try {
            DB::transaction(function () use ($acc) {
                $acc->delete();
                throw new \RuntimeException('batal');
            });
        } catch (\RuntimeException) {
        }

        $this->assertNotNull(Accommodation::find($acc->id));
        $this->assertDi('local', 'public');
    }
}
