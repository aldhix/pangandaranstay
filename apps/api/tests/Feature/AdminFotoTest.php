<?php

namespace Tests\Feature;

use App\Http\Resources\AdminAccommodationResource as R;
use App\Models\Accommodation;
use App\Models\RoomType;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminFotoTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['filesystems.submissions_disk' => 'local', 'filesystems.photos_public_disk' => 'public']);
        Storage::fake('local');
        Storage::fake('public');
        Sanctum::actingAs(User::factory()->create());
    }

    private function acc(string $status = Accommodation::STATUS_DRAFT, array $images = []): Accommodation
    {
        $disk = $status === Accommodation::STATUS_PUBLISHED ? 'public' : 'local';
        foreach ($images as $p) {
            Storage::disk($disk)->put($p, 'x');
        }

        return Accommodation::factory()->status($status)->create(['images' => $images,
            'published_at' => $status === Accommodation::STATUS_PUBLISHED ? now() : null]);
    }

    private function room(Accommodation $a, array $images = []): RoomType
    {
        $disk = $a->status === Accommodation::STATUS_PUBLISHED ? 'public' : 'local';
        foreach ($images as $p) {
            Storage::disk($disk)->put($p, 'x');
        }

        return RoomType::factory()->for($a)->create(['images' => $images]);
    }

    private function img(string $name = 'a.jpg', int $kb = 10): UploadedFile
    {
        return UploadedFile::fake()->image($name, 20, 20)->size($kb);
    }

    public function test_tanpa_token_401(): void
    {
        $this->app['auth']->forgetGuards();
        $this->postJson('/api/admin/accommodations/1/photos')->assertStatus(401)->assertExactJson(['message' => 'Unauthenticated.']);
        $this->putJson('/api/admin/accommodations/1/photos/order')->assertStatus(401);
        $this->deleteJson('/api/admin/accommodations/1/rooms/1/photos/abc')->assertStatus(401);
    }

    public function test_404_sebelum_422(): void
    {
        $a = $this->acc();
        $b = $this->acc();
        $r = $this->room($b);
        $nf = ['message' => 'Data tidak ditemukan.'];
        $this->postJson('/api/admin/accommodations/9999/photos', [])->assertStatus(404)->assertExactJson($nf);
        $this->putJson('/api/admin/accommodations/9999/photos/order', [])->assertStatus(404);
        $this->deleteJson('/api/admin/accommodations/9999/photos/abc')->assertStatus(404);
        $this->postJson("/api/admin/accommodations/{$a->id}/rooms/{$r->id}/photos", [])->assertStatus(404)->assertExactJson($nf);
        $this->putJson("/api/admin/accommodations/{$a->id}/rooms/{$r->id}/photos/order", [])->assertStatus(404);
        $this->deleteJson("/api/admin/accommodations/{$a->id}/rooms/{$r->id}/photos/abc")->assertStatus(404);
        $this->deleteJson("/api/admin/accommodations/{$a->id}/photos/tidakada")->assertStatus(404)->assertExactJson($nf);
    }

    public function test_unggah_ke_draft_disk_privat_ditambah_di_akhir(): void
    {
        $a = $this->acc(Accommodation::STATUS_DRAFT, ['photos/lama.jpg']);
        $res = $this->postJson("/api/admin/accommodations/{$a->id}/photos", ['photo' => $this->img()])->assertStatus(201);
        $res->assertJsonCount(2, 'data')->assertJsonPath('data.0.key', R::photoKey('photos/lama.jpg'));
        $paths = $a->fresh()->images;
        $this->assertCount(2, $paths);
        Storage::disk('local')->assertExists($paths[1]);
        Storage::disk('public')->assertMissing($paths[1]);
    }

    public function test_unggah_ke_terbit_disk_publik(): void
    {
        $a = $this->acc(Accommodation::STATUS_PUBLISHED, ['photos/lama.jpg']);
        $res = $this->postJson("/api/admin/accommodations/{$a->id}/photos", ['photo' => $this->img()])->assertStatus(201);
        $path = $a->fresh()->images[1];
        Storage::disk('public')->assertExists($path);
        Storage::disk('local')->assertMissing($path);
        $this->assertStringContainsString($path, $res->json('data.1.url'));
    }

    public function test_unggah_foto_kamar(): void
    {
        $a = $this->acc();
        $r = $this->room($a);
        $this->postJson("/api/admin/accommodations/{$a->id}/rooms/{$r->id}/photos", ['photo' => $this->img()])
            ->assertStatus(201)->assertJsonCount(1, 'data');
        $this->assertCount(1, $r->fresh()->images);
        $this->assertSame([], (array) $a->fresh()->images);
    }

    public function test_validasi_file(): void
    {
        $a = $this->acc();
        $url = "/api/admin/accommodations/{$a->id}/photos";
        $fmt = 'Format harus JPG, PNG, atau WebP.';
        $this->postJson($url, [])->assertStatus(422)->assertJsonPath('errors.photo.0', 'Pilih foto dulu.')
            ->assertJsonPath('message', 'Pilih foto dulu.');
        $tmp = tempnam(sys_get_temp_dir(), 'pdf');
        file_put_contents($tmp, "%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF\n");
        $pdf = new UploadedFile($tmp, 'palsu.jpg', null, null, true);
        $this->postJson($url, ['photo' => $pdf])->assertStatus(422)->assertExactJson(['message' => $fmt, 'errors' => ['photo' => [$fmt]]]);
        $this->postJson($url, ['photo' => $this->img('besar.jpg', 5121)])->assertStatus(422)
            ->assertJsonPath('errors.photo.0', 'Ukuran maksimal 5 MB.');
        $this->assertSame([], (array) $a->fresh()->images);
    }

    public function test_maks_20_foto(): void
    {
        $a = $this->acc(Accommodation::STATUS_DRAFT, array_map(fn ($i) => "photos/f$i.jpg", range(1, 20)));
        $this->postJson("/api/admin/accommodations/{$a->id}/photos", ['photo' => $this->img()])
            ->assertStatus(422)->assertJsonPath('errors.photo.0', 'Maksimal 20 foto.');
        $this->assertCount(20, $a->fresh()->images);
        $this->assertCount(20, Storage::disk('local')->allFiles());
    }

    public function test_urutan_tersimpan_dan_muncul_di_detail(): void
    {
        $a = $this->acc(Accommodation::STATUS_DRAFT, ['photos/1.jpg', 'photos/2.jpg', 'photos/3.jpg']);
        [$k1, $k2, $k3] = array_map(R::photoKey(...), ['photos/1.jpg', 'photos/2.jpg', 'photos/3.jpg']);
        $this->putJson("/api/admin/accommodations/{$a->id}/photos/order", ['keys' => [$k3, $k1, $k2]])
            ->assertOk()->assertJsonPath('data.0.key', $k3)->assertJsonPath('data.2.key', $k2);
        $this->assertSame(['photos/3.jpg', 'photos/1.jpg', 'photos/2.jpg'], $a->fresh()->images);
        $this->getJson("/api/admin/accommodations/{$a->id}")->assertOk()
            ->assertJsonPath('data.photos.0.key', $k3)->assertJsonCount(3, 'data.images')->assertJsonCount(3, 'data.photos');
    }

    public function test_urutan_tidak_persis_422(): void
    {
        $a = $this->acc(Accommodation::STATUS_DRAFT, ['photos/1.jpg', 'photos/2.jpg']);
        [$k1, $k2] = array_map(R::photoKey(...), ['photos/1.jpg', 'photos/2.jpg']);
        $url = "/api/admin/accommodations/{$a->id}/photos/order";
        foreach ([[$k1], [$k1, $k1], [$k1, $k2, $k2], [$k1, 'asing'], []] as $keys) {
            $this->putJson($url, ['keys' => $keys])->assertStatus(422)->assertJsonPath('errors.keys.0', 'Urutan foto tidak sesuai.');
        }
        $this->putJson($url, [])->assertStatus(422)->assertJsonPath('errors.keys.0', 'Urutan foto tidak sesuai.');
        $this->assertSame(['photos/1.jpg', 'photos/2.jpg'], $a->fresh()->images);
    }

    public function test_hapus_utama_berikutnya_jadi_utama_dan_file_terhapus(): void
    {
        $a = $this->acc(Accommodation::STATUS_DRAFT, ['photos/1.jpg', 'photos/2.jpg']);
        $this->deleteJson("/api/admin/accommodations/{$a->id}/photos/".R::photoKey('photos/1.jpg'))
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.key', R::photoKey('photos/2.jpg'));
        $this->assertSame(['photos/2.jpg'], $a->fresh()->images);
        Storage::disk('local')->assertMissing('photos/1.jpg');
        Storage::disk('local')->assertExists('photos/2.jpg');
    }

    public function test_hapus_semua_foto_draft_boleh(): void
    {
        $a = $this->acc(Accommodation::STATUS_DRAFT, ['photos/1.jpg']);
        $this->deleteJson("/api/admin/accommodations/{$a->id}/photos/".R::photoKey('photos/1.jpg'))->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_hapus_terakhir_saat_terbit_ditolak_tapi_kamar_boleh(): void
    {
        $a = $this->acc(Accommodation::STATUS_PUBLISHED, ['photos/1.jpg']);
        $r = $this->room($a, ['photos/k.jpg']);
        $msg = 'Penginapan terbit wajib punya minimal 1 foto. Tarik ke draft dulu.';
        $this->deleteJson("/api/admin/accommodations/{$a->id}/photos/".R::photoKey('photos/1.jpg'))
            ->assertStatus(422)->assertExactJson(['message' => $msg, 'errors' => ['photo' => [$msg]]]);
        Storage::disk('public')->assertExists('photos/1.jpg');
        $this->deleteJson("/api/admin/accommodations/{$a->id}/rooms/{$r->id}/photos/".R::photoKey('photos/k.jpg'))->assertOk();
        Storage::disk('public')->assertMissing('photos/k.jpg');
    }

    public function test_foto_url_data_contoh_bisa_dihapus_dan_diurut(): void
    {
        $a = $this->acc(Accommodation::STATUS_DRAFT, ['https://x.test/a.jpg', 'https://x.test/b.jpg']);
        $kb = R::photoKey('https://x.test/b.jpg');
        $this->putJson("/api/admin/accommodations/{$a->id}/photos/order", ['keys' => [$kb, R::photoKey('https://x.test/a.jpg')]])->assertOk()
            ->assertJsonPath('data.0.url', 'https://x.test/b.jpg');
        $this->deleteJson("/api/admin/accommodations/{$a->id}/photos/$kb")->assertOk();
        $this->assertSame(['https://x.test/a.jpg'], $a->fresh()->images);
    }

    public function test_detail_admin_memuat_photos_penginapan_dan_kamar(): void
    {
        $a = $this->acc(Accommodation::STATUS_DRAFT, ['photos/1.jpg']);
        $this->room($a, ['photos/k.jpg']);
        $res = $this->getJson("/api/admin/accommodations/{$a->id}")->assertOk();
        $res->assertJsonPath('data.photos.0.key', R::photoKey('photos/1.jpg'))
            ->assertJsonPath('data.room_types.0.photos.0.key', R::photoKey('photos/k.jpg'));
        $this->assertSame($res->json('data.images.0'), $res->json('data.photos.0.url'));
        $this->assertSame($res->json('data.room_types.0.images.0'), $res->json('data.room_types.0.photos.0.url'));
    }
}
