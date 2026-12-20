<?php

namespace Tests\Feature;

use App\Models\Accommodation;
use App\Models\RoomType;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DetailTest extends TestCase
{
    use RefreshDatabase;

    public function test_published_200_bentuk_lengkap_tanpa_field_rahasia(): void
    {
        $a = Accommodation::factory()->create(['slug' => 'hotel-x']);
        RoomType::factory()->create(['accommodation_id' => $a->id, 'price_weekday' => 450000, 'price_weekend' => 550000, 'price_holiday' => 700000]);

        $res = $this->getJson('/api/accommodations/hotel-x')->assertOk();
        $res->assertJsonStructure(['data' => [
            'id', 'slug', 'name', 'description', 'address', 'maps_url', 'whatsapp_number',
            'category' => ['id', 'name'], 'location' => ['id', 'name'], 'facilities', 'images',
            'room_types' => [['id', 'name', 'capacity', 'facilities', 'images', 'prices' => ['weekday', 'weekend', 'holiday']]],
            'price_from', 'updated_at',
        ]]);
        $d = $res->json('data');
        $this->assertSame(['whatsapp_number' => '6281234567890'], ['whatsapp_number' => $d['whatsapp_number']]);
        foreach (['contact_name', 'rejection_reason', 'status', 'published_at'] as $k) {
            $this->assertArrayNotHasKey($k, $d);
        }
        $this->assertSame(['weekday' => 450000, 'weekend' => 550000, 'holiday' => 700000], $d['room_types'][0]['prices']);
        $this->assertSame(450000, $d['price_from']);
        $this->assertSame($a->updated_at->toJSON(), $d['updated_at']);
    }

    public function test_tidak_terbit_atau_tidak_ada_404(): void
    {
        foreach ([Accommodation::STATUS_DRAFT, Accommodation::STATUS_PENDING, Accommodation::STATUS_REJECTED] as $st) {
            Accommodation::factory()->create(['slug' => "s-$st", 'status' => $st]);
            $this->getJson("/api/accommodations/s-$st")->assertNotFound()
                ->assertExactJson(['message' => 'Penginapan tidak ditemukan.']);
        }
        $this->getJson('/api/accommodations/tidak-ada')->assertNotFound()
            ->assertExactJson(['message' => 'Penginapan tidak ditemukan.']);
    }

    public function test_kamar_urut_harga_weekday_lalu_id_dan_price_from_terendah_semua_tarif(): void
    {
        $a = Accommodation::factory()->create(['slug' => 'urut']);
        $b = RoomType::factory()->create(['accommodation_id' => $a->id, 'name' => 'B', 'price_weekday' => 500000, 'price_weekend' => 600000, 'price_holiday' => 700000]);
        $c = RoomType::factory()->create(['accommodation_id' => $a->id, 'name' => 'C', 'price_weekday' => 300000, 'price_weekend' => 250000, 'price_holiday' => 400000]);
        $d = RoomType::factory()->create(['accommodation_id' => $a->id, 'name' => 'D', 'price_weekday' => 300000, 'price_weekend' => 350000, 'price_holiday' => 400000]);

        $d1 = $this->getJson('/api/accommodations/urut')->assertOk()->json('data');
        $this->assertSame([$c->id, $d->id, $b->id], array_column($d1['room_types'], 'id'));
        $this->assertSame(250000, $d1['price_from']);
    }

    public function test_fasilitas_berlabel_dan_key_tak_dikenal_dilewati(): void
    {
        $a = Accommodation::factory()->create(['slug' => 'fas', 'facilities' => ['pool', 'xxx', 'wifi']]);
        RoomType::factory()->create(['accommodation_id' => $a->id, 'facilities' => ['ac', 'yyy', 'tv']]);

        $d = $this->getJson('/api/accommodations/fas')->assertOk()->json('data');
        $this->assertSame([['key' => 'pool', 'label' => 'Kolam renang'], ['key' => 'wifi', 'label' => 'Wi-Fi']], $d['facilities']);
        $this->assertSame([['key' => 'ac', 'label' => 'AC'], ['key' => 'tv', 'label' => 'TV']], $d['room_types'][0]['facilities']);
    }

    public function test_gambar_url_penuh_dan_http_dibiarkan_urutan_tetap(): void
    {
        $a = Accommodation::factory()->create(['slug' => 'img', 'images' => ['accommodations/a.jpg', 'https://x.test/b.jpg']]);
        RoomType::factory()->create(['accommodation_id' => $a->id, 'images' => ['rooms/k.jpg']]);

        $d = $this->getJson('/api/accommodations/img')->assertOk()->json('data');
        $this->assertSame(['/storage/accommodations/a.jpg', 'https://x.test/b.jpg'], array_map(
            fn ($u) => str_starts_with($u, 'http') && str_contains($u, '/storage/') ? parse_url($u, PHP_URL_PATH) : $u,
            $d['images']
        ));
        $this->assertStringEndsWith('/storage/rooms/k.jpg', $d['room_types'][0]['images'][0]);
    }

    public function test_tanpa_n_plus_1(): void
    {
        $a = Accommodation::factory()->create(['slug' => 'q']);
        RoomType::factory()->count(5)->create(['accommodation_id' => $a->id]);
        \DB::enableQueryLog();
        $this->getJson('/api/accommodations/q')->assertOk();
        $this->assertLessThanOrEqual(4, count(\DB::getQueryLog()));
    }
}
