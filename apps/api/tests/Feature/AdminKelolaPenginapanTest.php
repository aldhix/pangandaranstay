<?php

namespace Tests\Feature;

use App\Models\Accommodation;
use App\Models\Category;
use App\Models\Location;
use App\Models\RoomType;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminKelolaPenginapanTest extends TestCase
{
    use RefreshDatabase;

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

    private function body(array $over = []): array
    {
        return $over + [
            'name' => 'Hotel Pasir Putih',
            'category_id' => Category::factory()->create()->id,
            'location_id' => Location::factory()->create()->id,
            'description' => null,
            'address' => null,
            'maps_url' => null,
            'contact_name' => null,
            'whatsapp_number' => null,
            'facilities' => ['wifi'],
            'room_types' => [['id' => null, 'name' => 'Deluxe', 'capacity' => null, 'price_weekday' => null,
                'price_weekend' => null, 'price_holiday' => null, 'facilities' => ['ac']]],
        ];
    }

    private function acc(string $status = Accommodation::STATUS_PENDING, array $attr = []): Accommodation
    {
        $disk = $status === Accommodation::STATUS_PUBLISHED ? 'public' : 'local';
        Storage::disk($disk)->put('submissions/a.jpg', 'a');
        Storage::disk($disk)->put('submissions/k.jpg', 'k');
        $a = Accommodation::factory()->status($status)->create($attr + [
            'images' => ['submissions/a.jpg'],
            'maps_url' => 'https://maps.app.goo.gl/abc',
            'published_at' => $status === Accommodation::STATUS_PUBLISHED ? now() : null,
        ]);
        RoomType::factory()->for($a)->create(['images' => ['submissions/k.jpg']]);

        return $a;
    }

    private function bodyDari(Accommodation $a, array $over = []): array
    {
        $a->load('roomTypes');

        return $over + [
            'name' => $a->name, 'category_id' => $a->category_id, 'location_id' => $a->location_id,
            'maps_url' => $a->maps_url, 'description' => $a->description, 'address' => $a->address,
            'contact_name' => $a->contact_name, 'whatsapp_number' => $a->whatsapp_number,
            'room_types' => $a->roomTypes->map(fn ($r) => ['id' => $r->id, 'name' => $r->name, 'capacity' => $r->capacity,
                'price_weekday' => $r->price_weekday, 'price_weekend' => $r->price_weekend,
                'price_holiday' => $r->price_holiday, 'facilities' => []])->all(),
        ];
    }

    public function test_tanpa_token_401(): void
    {
        $a = $this->acc();
        $this->postJson('/api/admin/accommodations', [])->assertStatus(401)->assertExactJson(['message' => 'Unauthenticated.']);
        $this->putJson("/api/admin/accommodations/{$a->id}", [])->assertStatus(401);
        $this->deleteJson("/api/admin/accommodations/{$a->id}")->assertStatus(401);
    }

    public function test_tambah_draft_dengan_maps_dan_tarif_kosong(): void
    {
        $this->masuk();
        $res = $this->postJson('/api/admin/accommodations', $this->body())->assertStatus(201);
        $res->assertJsonPath('data.status', 'draft')->assertJsonPath('data.slug', 'hotel-pasir-putih')
            ->assertJsonPath('data.maps_url', null)
            ->assertJsonPath('data.room_types.0.capacity', null)
            ->assertJsonPath('data.room_types.0.prices.weekday', null);
        $this->assertDatabaseCount('room_types', 1);
        $this->assertContains('Tautan Google Maps', $res->json('data.missing'));
    }

    public function test_slug_unik_bila_nama_sama(): void
    {
        $this->masuk();
        $this->postJson('/api/admin/accommodations', $this->body())->assertStatus(201);
        $res = $this->postJson('/api/admin/accommodations', $this->body())->assertStatus(201);
        $this->assertNotSame('hotel-pasir-putih', $res->json('data.slug'));
        $this->assertDatabaseCount('accommodations', 2);
    }

    public function test_wa_dinormalkan_dan_string_kosong_jadi_null(): void
    {
        $this->masuk();
        $this->postJson('/api/admin/accommodations', $this->body(['whatsapp_number' => '0812-3456-7890', 'description' => '  ', 'address' => '']))
            ->assertStatus(201)->assertJsonPath('data.whatsapp_number', '6281234567890')
            ->assertJsonPath('data.description', null)->assertJsonPath('data.address', null);
    }

    public function test_maps_bukan_google_maps_422(): void
    {
        $this->masuk();
        $this->postJson('/api/admin/accommodations', $this->body(['maps_url' => 'https://contoh.com/x']))
            ->assertStatus(422)->assertJsonPath('errors.maps_url.0', 'Link Google Maps tidak valid.')
            ->assertJsonPath('message', 'Link Google Maps tidak valid.');
    }

    public function test_kapasitas_nol_dan_harga_kecil_422(): void
    {
        $this->masuk();
        $b = $this->body();
        $b['room_types'][0]['capacity'] = 0;
        $b['room_types'][0]['price_weekday'] = 9999;
        $this->postJson('/api/admin/accommodations', $b)->assertStatus(422)
            ->assertJsonValidationErrors([
                'room_types.0.capacity' => 'Kapasitas 1 sampai 20 orang.',
                'room_types.0.price_weekday' => 'Tarif minimal Rp10.000.',
            ]);
    }

    public function test_tanpa_kamar_422(): void
    {
        $this->masuk();
        $this->postJson('/api/admin/accommodations', $this->body(['room_types' => []]))->assertStatus(422)
            ->assertJsonValidationErrors('room_types');
    }

    public function test_put_id_tak_ada_404_sebelum_422(): void
    {
        $this->masuk();
        $this->putJson('/api/admin/accommodations/9999', [])->assertStatus(404)
            ->assertExactJson(['message' => 'Penginapan tidak ditemukan.']);
        $this->deleteJson('/api/admin/accommodations/9999')->assertStatus(404)
            ->assertExactJson(['message' => 'Penginapan tidak ditemukan.']);
    }

    public function test_put_pending_tetap_pending_dan_slug_tetap(): void
    {
        $this->masuk();
        $a = $this->acc(Accommodation::STATUS_PENDING, ['slug' => 'slug-lama']);
        $this->putJson("/api/admin/accommodations/{$a->id}", $this->bodyDari($a, ['name' => 'Nama Baru']))
            ->assertOk()->assertJsonPath('data.status', 'pending')->assertJsonPath('data.slug', 'slug-lama')
            ->assertJsonPath('data.name', 'Nama Baru');
    }

    public function test_kamar_ditambah_diubah_dan_dihapus_sesuai_id(): void
    {
        $this->masuk();
        $a = $this->acc(Accommodation::STATUS_DRAFT);
        $dihapus = RoomType::factory()->for($a)->create(['images' => ['submissions/k2.jpg']]);
        Storage::disk('local')->put('submissions/k2.jpg', 'k2');
        $ubah = $a->roomTypes()->orderBy('id')->first();

        $b = $this->bodyDari($a);
        $b['room_types'] = [
            ['id' => $ubah->id, 'name' => 'Diubah', 'capacity' => 4, 'price_weekday' => 100000, 'price_weekend' => 110000, 'price_holiday' => 120000],
            ['id' => null, 'name' => 'Baru', 'capacity' => null],
        ];
        $res = $this->putJson("/api/admin/accommodations/{$a->id}", $b)->assertOk();

        $this->assertSame(['Diubah', 'Baru'], array_column($res->json('data.room_types'), 'name'));
        $this->assertSame($ubah->id, $res->json('data.room_types.0.id'));
        $this->assertSame(4, $res->json('data.room_types.0.capacity'));
        $this->assertDatabaseMissing('room_types', ['id' => $dihapus->id]);
        Storage::disk('local')->assertMissing('submissions/k2.jpg');
        Storage::disk('local')->assertExists('submissions/k.jpg');
    }

    public function test_id_kamar_milik_penginapan_lain_422(): void
    {
        $this->masuk();
        $a = $this->acc(Accommodation::STATUS_DRAFT);
        $lain = $this->acc(Accommodation::STATUS_DRAFT);
        $b = $this->bodyDari($a);
        $b['room_types'][0]['id'] = $lain->roomTypes()->first()->id;
        $this->putJson("/api/admin/accommodations/{$a->id}", $b)->assertStatus(422)
            ->assertJsonValidationErrors('room_types.0.id');
        $this->assertDatabaseCount('room_types', 2);
    }

    public function test_put_terbit_jadi_tidak_lengkap_422_data_lama_tetap(): void
    {
        $this->masuk();
        $a = $this->acc(Accommodation::STATUS_PUBLISHED, ['name' => 'Nama Lama']);
        $b = $this->bodyDari($a, ['name' => 'Nama Baru', 'maps_url' => null]);
        $this->putJson("/api/admin/accommodations/{$a->id}", $b)->assertStatus(422)
            ->assertExactJson([
                'message' => 'Belum lengkap: Tautan Google Maps. Lengkapi dulu atau tarik ke draft.',
                'errors' => ['missing' => ['Tautan Google Maps']],
            ]);
        $this->assertSame('Nama Lama', $a->fresh()->name);
        $this->assertSame('published', $a->fresh()->status);
    }

    public function test_put_terbit_kamar_dikosongkan_tarif_ditolak_dan_kamar_dihapus_dibatalkan(): void
    {
        $this->masuk();
        $a = $this->acc(Accommodation::STATUS_PUBLISHED);
        $b = $this->bodyDari($a);
        $b['room_types'] = [['id' => null, 'name' => 'Baru', 'capacity' => 2]];
        $this->putJson("/api/admin/accommodations/{$a->id}", $b)->assertStatus(422);
        $this->assertSame(1, $a->roomTypes()->count());
        Storage::disk('public')->assertExists('submissions/k.jpg');
    }

    public function test_put_terbit_lengkap_berhasil(): void
    {
        $this->masuk();
        $a = $this->acc(Accommodation::STATUS_PUBLISHED);
        $this->putJson("/api/admin/accommodations/{$a->id}", $this->bodyDari($a, ['name' => 'Nama Baru']))
            ->assertOk()->assertJsonPath('data.status', 'published')->assertJsonPath('data.name', 'Nama Baru');
    }

    public function test_publikasi_dengan_satu_kamar_tak_lengkap_422(): void
    {
        $this->masuk();
        $a = $this->acc(Accommodation::STATUS_DRAFT);
        RoomType::factory()->for($a)->create(['price_holiday' => null]);
        $this->postJson("/api/admin/accommodations/{$a->id}/publish")->assertStatus(422)
            ->assertJsonPath('errors.missing.0', 'Setiap tipe kamar lengkap (kapasitas + 3 tarif)');
        $this->assertSame('draft', $a->fresh()->status);
    }

    public function test_hapus_204_kamar_dan_foto_hilang(): void
    {
        $this->masuk();
        $a = $this->acc(Accommodation::STATUS_PUBLISHED);
        $this->deleteJson("/api/admin/accommodations/{$a->id}")->assertNoContent();
        $this->assertDatabaseCount('accommodations', 0);
        $this->assertDatabaseCount('room_types', 0);
        Storage::disk('public')->assertMissing('submissions/a.jpg');
        Storage::disk('public')->assertMissing('submissions/k.jpg');
    }

    public function test_hapus_draft_membersihkan_disk_privat(): void
    {
        $this->masuk();
        $a = $this->acc(Accommodation::STATUS_DRAFT);
        $this->deleteJson("/api/admin/accommodations/{$a->id}")->assertNoContent();
        Storage::disk('local')->assertMissing('submissions/a.jpg');
        Storage::disk('local')->assertMissing('submissions/k.jpg');
    }
}
