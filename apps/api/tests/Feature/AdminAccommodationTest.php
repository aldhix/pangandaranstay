<?php

namespace Tests\Feature;

use App\Http\Resources\AdminAccommodationResource;
use App\Models\Accommodation;
use App\Models\Category;
use App\Models\Location;
use App\Models\RoomType;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminAccommodationTest extends TestCase
{
    use RefreshDatabase;

    private const KONFLIK = ['message' => 'Status penginapan sudah berubah. Muat ulang halaman.'];

    protected function setUp(): void
    {
        parent::setUp();
        config(['filesystems.submissions_disk' => 'local', 'filesystems.photos_public_disk' => 'public']);
        Storage::fake('local');
        Storage::fake('public');
        $this->freezeTime();
    }

    private function masuk(): void
    {
        Sanctum::actingAs(User::factory()->create());
    }

    /** Penginapan lengkap dengan foto di disk privat (kecuali status terbit). */
    private function acc(string $status = Accommodation::STATUS_PENDING, array $attr = [], bool $kamar = true): Accommodation
    {
        $disk = $status === Accommodation::STATUS_PUBLISHED ? 'public' : 'local';
        Storage::disk($disk)->put('submissions/a.jpg', 'foto-a');
        Storage::disk($disk)->put('submissions/k.jpg', 'foto-k');
        $a = Accommodation::factory()->status($status)->create($attr + [
            'images' => ['submissions/a.jpg'],
            'published_at' => $status === Accommodation::STATUS_PUBLISHED ? now() : null,
        ]);
        if ($kamar) {
            RoomType::factory()->for($a)->create(['images' => ['submissions/k.jpg']]);
        }

        return $a;
    }

    public function test_tanpa_token_401_semua_endpoint(): void
    {
        $a = $this->acc();
        $this->getJson('/api/admin/accommodations')->assertStatus(401)->assertExactJson(['message' => 'Unauthenticated.']);
        $this->getJson("/api/admin/accommodations/{$a->id}")->assertStatus(401);
        foreach (['publish', 'reject', 'draft'] as $aksi) {
            $this->postJson("/api/admin/accommodations/{$a->id}/$aksi")->assertStatus(401);
        }
    }

    public function test_daftar_bawaan_pending_urut_terbaru_dan_bentuk_item(): void
    {
        $this->masuk();
        $lama = $this->acc(attr: ['name' => 'Lama', 'created_at' => now()->subDay()]);
        $baru = $this->acc(attr: ['name' => 'Baru']);
        $this->acc(Accommodation::STATUS_DRAFT);

        $res = $this->getJson('/api/admin/accommodations')->assertOk();
        $this->assertSame([$baru->id, $lama->id], array_column($res->json('data'), 'id'));
        $res->assertJsonPath('meta', ['current_page' => 1, 'last_page' => 1, 'per_page' => 15, 'total' => 2]);
        $item = $res->json('data.0');
        $this->assertSame('Menunggu tinjauan', $item['status_label']);
        $this->assertSame(now()->toIso8601ZuluString(), $item['submitted_at']);
        $this->assertNull($item['published_at']);
        $this->assertSame(['id', 'name', 'slug', 'status', 'status_label', 'category', 'location', 'submitted_at', 'published_at'], array_keys($item));
    }

    public function test_filter_status_cari_kategori_kawasan_dan_pagination(): void
    {
        $this->masuk();
        $kat = Category::factory()->create();
        $kaw = Location::factory()->create();
        $cocok = $this->acc(Accommodation::STATUS_DRAFT, ['name' => 'Pondok Bambu', 'category_id' => $kat->id, 'location_id' => $kaw->id]);
        $this->acc(Accommodation::STATUS_DRAFT, ['name' => 'Pondok Lain']);
        $this->acc(Accommodation::STATUS_PUBLISHED, ['name' => 'Pondok Bambu 2', 'category_id' => $kat->id, 'location_id' => $kaw->id]);

        $ids = fn (string $q) => array_column($this->getJson("/api/admin/accommodations?$q")->assertOk()->json('data'), 'id');
        $this->assertSame([$cocok->id], $ids("status=draft&search=Bambu&category={$kat->id}&location={$kaw->id}"));
        $this->assertCount(3, $ids('status=all'));
        $this->assertCount(2, $ids('status=draft'));
        $this->assertSame([], $ids('status=rejected'));

        foreach (range(1, 16) as $i) {
            $this->acc(Accommodation::STATUS_REJECTED);
        }
        $p2 = $this->getJson('/api/admin/accommodations?status=rejected&page=2')->assertOk();
        $this->assertCount(1, $p2->json('data'));
        $p2->assertJsonPath('meta', ['current_page' => 2, 'last_page' => 2, 'per_page' => 15, 'total' => 16]);
    }

    public function test_query_tidak_valid_422(): void
    {
        $this->masuk();
        $this->getJson('/api/admin/accommodations?status=aneh')->assertStatus(422)
            ->assertExactJson(['message' => 'Status tidak dikenal.', 'errors' => ['status' => ['Status tidak dikenal.']]]);
        $this->getJson('/api/admin/accommodations?page=0')->assertStatus(422);
        $this->getJson('/api/admin/accommodations?search='.str_repeat('a', 101))->assertStatus(422);
    }

    public function test_detail_lengkap_dengan_foto_bertanda_tangan_dan_missing(): void
    {
        $this->masuk();
        $a = $this->acc(attr: ['maps_url' => null, 'contact_name' => 'Pak Ujang', 'facilities' => ['wifi']]);

        $d = $this->getJson("/api/admin/accommodations/{$a->id}")->assertOk()->json('data');
        $this->assertSame('Pak Ujang', $d['contact_name']);
        $this->assertSame('6281234567890', $d['whatsapp_number']);
        $this->assertSame([['key' => 'wifi', 'label' => 'Wi-Fi']], $d['facilities']);
        $this->assertNull($d['rejection_reason']);
        $this->assertSame(['Tautan Google Maps'], $d['missing']);
        $this->assertStringContainsString("/api/admin/photos/accommodation/{$a->id}/0?", $d['images'][0]);
        $this->assertStringStartsWith('http', $d['images'][0]);
        $this->assertStringContainsString('/api/admin/photos/room/', $d['room_types'][0]['images'][0]);
        $this->assertSame(['weekday' => 300000, 'weekend' => 400000, 'holiday' => 500000], $d['room_types'][0]['prices']);
        $this->assertSame(2, $d['room_types'][0]['capacity']);
    }

    public function test_missing_urutan_tetap(): void
    {
        $this->masuk();
        $a = $this->acc(attr: ['description' => '', 'address' => ' ', 'whatsapp_number' => '123', 'maps_url' => 'http://evil.com/x', 'images' => []], kamar: false);
        RoomType::factory()->for($a)->create(['price_holiday' => 0]);

        $this->getJson("/api/admin/accommodations/{$a->id}")->assertOk()->assertJsonPath('data.missing', [
            'Deskripsi', 'Alamat', 'Nomor WhatsApp', 'Tautan Google Maps',
            'Minimal 1 foto penginapan', 'Setiap tipe kamar lengkap (kapasitas + 3 tarif)',
        ]);
    }

    public function test_id_tidak_ada_404_semua_endpoint(): void
    {
        $this->masuk();
        $pesan = ['message' => 'Penginapan tidak ditemukan.'];
        $this->getJson('/api/admin/accommodations/999')->assertStatus(404)->assertExactJson($pesan);
        foreach (['publish', 'reject', 'draft'] as $aksi) {
            $this->postJson("/api/admin/accommodations/999/$aksi")->assertStatus(404)->assertExactJson($pesan);
        }
    }

    public function test_publish_lengkap_terbit_dan_muncul_di_katalog_publik(): void
    {
        $this->masuk();
        $a = $this->acc();

        $res = $this->postJson("/api/admin/accommodations/{$a->id}/publish")->assertOk();
        $res->assertJsonPath('data.status', 'published')->assertJsonPath('data.status_label', 'Terbit')
            ->assertJsonPath('data.published_at', now()->toIso8601ZuluString())->assertJsonPath('data.missing', []);
        Storage::disk('public')->assertExists('submissions/a.jpg');
        Storage::disk('local')->assertMissing('submissions/a.jpg');

        $slugs = array_column($this->getJson('/api/accommodations')->json('data'), 'slug');
        $this->assertContains($a->slug, $slugs);
        $this->getJson("/api/accommodations/{$a->slug}")->assertOk()
            ->assertJsonMissingPath('data.contact_name')->assertJsonMissingPath('data.rejection_reason');
    }

    public function test_publish_dari_draft_boleh(): void
    {
        $this->masuk();
        $a = $this->acc(Accommodation::STATUS_DRAFT);
        $this->postJson("/api/admin/accommodations/{$a->id}/publish")->assertOk()->assertJsonPath('data.status', 'published');
    }

    public function test_publish_tidak_lengkap_422_status_tetap(): void
    {
        $this->masuk();
        $a = $this->acc(attr: ['maps_url' => null]);

        $this->postJson("/api/admin/accommodations/{$a->id}/publish")->assertStatus(422)->assertExactJson([
            'message' => 'Belum lengkap: Tautan Google Maps', 'errors' => ['missing' => ['Tautan Google Maps']],
        ]);
        $this->assertSame('pending', $a->fresh()->status);
    }

    public function test_aksi_tak_sesuai_status_409_sebelum_validasi(): void
    {
        $this->masuk();
        $terbit = $this->acc(Accommodation::STATUS_PUBLISHED);
        $ditolak = $this->acc(Accommodation::STATUS_REJECTED);
        $pending = $this->acc();
        $draft = $this->acc(Accommodation::STATUS_DRAFT);

        $this->postJson("/api/admin/accommodations/{$terbit->id}/publish")->assertStatus(409)->assertExactJson(self::KONFLIK);
        $this->postJson("/api/admin/accommodations/{$terbit->id}/reject", ['reason' => str_repeat('x', 501)])->assertStatus(409)->assertExactJson(self::KONFLIK);
        $this->postJson("/api/admin/accommodations/{$ditolak->id}/publish")->assertStatus(409);
        $this->postJson("/api/admin/accommodations/{$ditolak->id}/reject")->assertStatus(409);
        $this->postJson("/api/admin/accommodations/{$draft->id}/reject")->assertStatus(409);
        $this->postJson("/api/admin/accommodations/{$pending->id}/draft")->assertStatus(409);
        $this->postJson("/api/admin/accommodations/{$draft->id}/draft")->assertStatus(409);
    }

    public function test_tolak_dengan_dan_tanpa_alasan(): void
    {
        $this->masuk();
        $a = $this->acc();
        $this->postJson("/api/admin/accommodations/{$a->id}/reject", ['reason' => 'Foto buram'])->assertOk()
            ->assertJsonPath('data.status', 'rejected')->assertJsonPath('data.status_label', 'Ditolak')
            ->assertJsonPath('data.rejection_reason', 'Foto buram')->assertJsonPath('data.published_at', null);

        $b = $this->acc();
        $this->postJson("/api/admin/accommodations/{$b->id}/reject", ['reason' => null])->assertOk()->assertJsonPath('data.rejection_reason', null);
    }

    public function test_alasan_501_karakter_422(): void
    {
        $this->masuk();
        $a = $this->acc();
        $this->postJson("/api/admin/accommodations/{$a->id}/reject", ['reason' => str_repeat('x', 501)])->assertStatus(422)
            ->assertExactJson(['message' => 'Alasan maksimal 500 karakter.', 'errors' => ['reason' => ['Alasan maksimal 500 karakter.']]]);
        $this->assertSame('pending', $a->fresh()->status);
        $this->postJson("/api/admin/accommodations/{$a->id}/reject", ['reason' => str_repeat('x', 500)])->assertOk();
    }

    public function test_tarik_ke_draft_memindah_foto_ke_privat_dan_publik_404(): void
    {
        $this->masuk();
        $a = $this->acc(Accommodation::STATUS_PUBLISHED);
        $this->getJson("/api/accommodations/{$a->slug}")->assertOk();

        $this->postJson("/api/admin/accommodations/{$a->id}/draft")->assertOk()
            ->assertJsonPath('data.status', 'draft')->assertJsonPath('data.published_at', null);
        Storage::disk('local')->assertExists('submissions/a.jpg');
        Storage::disk('public')->assertMissing('submissions/a.jpg');
        $this->getJson("/api/accommodations/{$a->slug}")->assertStatus(404);
    }

    public function test_draft_dari_ditolak_menyimpan_alasan(): void
    {
        $this->masuk();
        $a = $this->acc();
        $this->postJson("/api/admin/accommodations/{$a->id}/reject", ['reason' => 'Kurang foto'])->assertOk();
        $this->postJson("/api/admin/accommodations/{$a->id}/draft")->assertOk()
            ->assertJsonPath('data.status', 'draft')->assertJsonPath('data.rejection_reason', 'Kurang foto');
    }

    public function test_foto_gagal_pindah_500_status_tetap(): void
    {
        $this->masuk();
        $a = $this->acc();
        Storage::disk('local')->delete('submissions/a.jpg'); // file hilang

        $this->postJson("/api/admin/accommodations/{$a->id}/publish")->assertStatus(500)
            ->assertExactJson(['message' => 'Foto gagal dipindahkan, coba lagi.']);
        $this->assertSame('pending', $a->fresh()->status);
    }

    public function test_url_foto_privat_memuat_key_dan_key_lama_404(): void
    {
        $a = $this->acc();
        $path = array_values((array) $a->images)[0];
        $benar = URL::temporarySignedRoute('admin.photo', now()->addMinutes(60), ['type' => 'accommodation', 'id' => $a->id, 'n' => 0, 'k' => AdminAccommodationResource::photoKey($path)]);
        $salah = URL::temporarySignedRoute('admin.photo', now()->addMinutes(60), ['type' => 'accommodation', 'id' => $a->id, 'n' => 0, 'k' => 'k-lama']);

        $this->get($benar)->assertOk();
        $this->get($salah)->assertNotFound();
        $this->masuk();
        $this->assertStringContainsString('k='.AdminAccommodationResource::photoKey($path), $this->getJson("/api/admin/accommodations/{$a->id}")->json('data.images.0'));
    }

    public function test_url_foto_bertanda_tangan_200_tanpa_bearer_dan_rusak_403(): void
    {
        $a = $this->acc();
        $room = $a->roomTypes()->first();
        $urlA = URL::temporarySignedRoute('admin.photo', now()->addMinutes(60), ['type' => 'accommodation', 'id' => $a->id, 'n' => 0]);
        $urlK = URL::temporarySignedRoute('admin.photo', now()->addMinutes(60), ['type' => 'room', 'id' => $room->id, 'n' => 0]);

        $this->get($urlA)->assertOk();
        $this->assertSame('foto-a', $this->get($urlA)->streamedContent());
        $this->assertSame('foto-k', $this->get($urlK)->streamedContent());
        $this->get($urlA.'x')->assertStatus(403);
        $this->get("/api/admin/photos/accommodation/{$a->id}/0")->assertStatus(403);

        $this->travel(61)->minutes();
        $this->get($urlA)->assertStatus(403);
    }

    public function test_url_foto_terbit_adalah_url_publik_dan_indeks_tak_ada_404(): void
    {
        $this->masuk();
        $a = $this->acc(Accommodation::STATUS_PUBLISHED);
        $img = $this->getJson("/api/admin/accommodations/{$a->id}")->json('data.images.0');
        $this->assertStringNotContainsString('/api/admin/photos', $img);
        $this->assertStringContainsString('submissions/a.jpg', $img);

        $url = URL::temporarySignedRoute('admin.photo', now()->addMinutes(5), ['type' => 'accommodation', 'id' => $a->id, 'n' => 5]);
        $this->get($url)->assertStatus(404);
    }

    public function test_dua_publish_beruntun_kedua_409(): void
    {
        $this->masuk();
        $a = $this->acc();
        $this->postJson("/api/admin/accommodations/{$a->id}/publish")->assertOk();
        $this->postJson("/api/admin/accommodations/{$a->id}/publish")->assertStatus(409);
    }
}
