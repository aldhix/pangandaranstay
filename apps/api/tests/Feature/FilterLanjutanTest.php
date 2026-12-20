<?php

namespace Tests\Feature;

use App\Models\Accommodation;
use App\Models\RoomType;
use Database\Seeders\CatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FilterLanjutanTest extends TestCase
{
    use RefreshDatabase;

    /** @param list<array<string,mixed>> $kamar */
    private function hotel(string $name, array $kamar, array $attrs = []): Accommodation
    {
        $a = Accommodation::factory()->create(['name' => $name] + $attrs);
        foreach ($kamar as $k) {
            RoomType::factory()->create($k + ['accommodation_id' => $a->id]);
        }

        return $a;
    }

    private function ids(string $qs): array
    {
        return collect($this->getJson("/api/accommodations?$qs")->assertOk()->json('data'))->pluck('name')->all();
    }

    public function test_options_memuat_kunci_baru(): void
    {
        $res = $this->getJson('/api/catalog/options')->assertOk();
        $this->assertSame(['categories', 'locations', 'facilities', 'price_ranges', 'day_types'], array_keys($res->json()));
        $res->assertJsonPath('facilities.accommodation.0', ['key' => 'wifi', 'label' => 'Wi-Fi']);
        $res->assertJsonPath('price_ranges.0', ['key' => 'lt300', 'label' => '< 300rb', 'min' => null, 'max' => 300000]);
        $res->assertJsonPath('day_types.2.key', 'holiday');
        $this->assertSame(['ac', 'tv', 'private_bathroom', 'hot_water', 'bed'], array_column($res->json('facilities.room'), 'key'));
        $this->assertSame(['lt300', '300_500', '500_1000', 'gt1000'], array_column($res->json('price_ranges'), 'key'));
    }

    public function test_contoh_kasus_tamu_dan_harga_harus_di_kamar_sama(): void
    {
        $this->hotel('Hotel A', [
            ['name' => 'Standard', 'capacity' => 2, 'price_weekday' => 300000, 'price_weekend' => 300000, 'price_holiday' => 300000],
            ['name' => 'Family', 'capacity' => 5, 'price_weekday' => 800000, 'price_weekend' => 800000, 'price_holiday' => 800000],
        ]);

        $this->assertSame([], $this->ids('guests=4&price_range=lt300'));
        $this->assertSame(['Hotel A'], $this->ids('guests=4'));
        $this->assertSame(['Hotel A'], $this->ids('guests=2&price_range=300_500'));
    }

    public function test_price_from_adalah_tarif_terendah_kamar_yang_cocok(): void
    {
        $this->hotel('Hotel A', [
            ['capacity' => 2, 'price_weekday' => 300000, 'price_weekend' => 350000, 'price_holiday' => 400000],
            ['capacity' => 5, 'price_weekday' => 800000, 'price_weekend' => 900000, 'price_holiday' => 1000000],
        ]);

        $this->assertSame(800000, $this->getJson('/api/accommodations?guests=4')->json('data.0.price_from'));
        $this->assertSame(300000, $this->getJson('/api/accommodations')->json('data.0.price_from'));
    }

    public function test_day_type_dipakai_untuk_harga_filter_dan_label(): void
    {
        $this->hotel('Hotel A', [['price_weekday' => 200000, 'price_weekend' => 350000, 'price_holiday' => 600000]]);

        // tanpa day_type: tarif terendah (200rb) -> bukan 300_500
        $this->assertSame([], $this->ids('price_range=300_500'));
        $res = $this->getJson('/api/accommodations?day_type=weekend&price_range=300_500')->assertOk();
        $res->assertJsonPath('data.0.price_from', 350000);
        $res->assertJsonPath('data.0.day_type', ['key' => 'weekend', 'label' => 'Weekend']);
        $this->assertSame([], $this->ids('day_type=holiday&price_range=300_500'));
        $this->assertSame(['Hotel A'], $this->ids('day_type=holiday&price_range=500_1000'));
        $this->assertNull($this->getJson('/api/accommodations')->json('data.0.day_type'));
        $this->assertSame('Libur', $this->getJson('/api/accommodations?day_type=holiday')->json('data.0.day_type.label'));
    }

    public function test_batas_rentang_harga_min_inklusif_max_eksklusif(): void
    {
        $this->hotel('Tepat300', [['price_weekday' => 300000, 'price_weekend' => 300000, 'price_holiday' => 300000]]);
        $this->hotel('Tepat1jt', [['price_weekday' => 1000000, 'price_weekend' => 1000000, 'price_holiday' => 1000000]]);

        $this->assertSame([], $this->ids('price_range=lt300'));
        $this->assertSame(['Tepat300'], $this->ids('price_range=300_500'));
        $this->assertSame([], $this->ids('price_range=500_1000'));
        $this->assertSame(['Tepat1jt'], $this->ids('price_range=gt1000'));
    }

    public function test_urutan_harga_memakai_tarif_day_type(): void
    {
        $this->hotel('Murah Weekday', [['price_weekday' => 100000, 'price_weekend' => 900000, 'price_holiday' => 900000]]);
        $this->hotel('Murah Weekend', [['price_weekday' => 500000, 'price_weekend' => 200000, 'price_holiday' => 500000]]);

        $this->assertSame(['Murah Weekday', 'Murah Weekend'], $this->ids('sort=harga_asc'));
        $this->assertSame(['Murah Weekend', 'Murah Weekday'], $this->ids('sort=harga_asc&day_type=weekend'));
        $this->assertSame(['Murah Weekday', 'Murah Weekend'], $this->ids('sort=harga_desc&day_type=weekend'));
    }

    public function test_fasilitas_kamar_harus_di_kamar_yang_sama(): void
    {
        $this->hotel('Terpisah', [
            ['capacity' => 2, 'facilities' => ['ac']],
            ['capacity' => 6, 'facilities' => ['tv']],
        ]);
        $this->hotel('Sama', [['capacity' => 6, 'facilities' => ['ac', 'tv']]]);

        $this->assertSame(['Sama'], $this->ids('facilities=ac,tv'));
        $this->assertSame(['Sama'], $this->ids('facilities=ac&guests=6'));
        $this->assertEqualsCanonicalizing(['Sama', 'Terpisah'], $this->ids('facilities=ac'));
    }

    public function test_fasilitas_penginapan_dicek_di_penginapan(): void
    {
        $this->hotel('Ada', [['facilities' => []]], ['facilities' => ['wifi', 'pool']]);
        $this->hotel('Tidak', [['facilities' => ['ac']]], ['facilities' => ['wifi']]);

        $this->assertSame(['Ada'], $this->ids('facilities=wifi,pool'));
        $this->assertSame([], $this->ids('facilities=pool,ac'));
        $this->assertEqualsCanonicalizing(['Ada', 'Tidak'], $this->ids('facilities=wifi'));
    }

    public function test_bersama_filter_f01_dan_paginasi_total_benar(): void
    {
        $this->hotel('Ok', [['capacity' => 4]], ['facilities' => ['wifi']]);
        $this->hotel('Ok Dua', [['capacity' => 4]], ['facilities' => ['wifi']]);
        $this->hotel('Lain', [['capacity' => 1]], ['facilities' => ['wifi']]);

        $res = $this->getJson('/api/accommodations?q=Ok&guests=3&facilities=wifi&per_page=1')->assertOk();
        $res->assertJsonPath('meta.total', 2)->assertJsonCount(1, 'data');
    }

    public function test_validasi_422_dengan_pesan_kontrak(): void
    {
        $kasus = [
            ['facilities=terbang', 'facilities', 'Fasilitas tidak dikenal.'],
            ['facilities=wifi,terbang', 'facilities', 'Fasilitas tidak dikenal.'],
            ['facilities[]=wifi', 'facilities', 'Fasilitas tidak dikenal.'],
            ['guests=0', 'guests', 'Jumlah tamu 1 sampai 20.'],
            ['guests=21', 'guests', 'Jumlah tamu 1 sampai 20.'],
            ['guests=abc', 'guests', 'Jumlah tamu 1 sampai 20.'],
            ['day_type=acak', 'day_type', 'Jenis hari tidak valid.'],
            ['price_range=acak', 'price_range', 'Rentang harga tidak valid.'],
        ];
        foreach ($kasus as [$qs, $field, $pesan]) {
            $this->getJson("/api/accommodations?$qs")->assertStatus(422)
                ->assertExactJson(['message' => $pesan, 'errors' => [$field => [$pesan]]]);
        }
        $this->getJson('/api/accommodations?guests=1&facilities=wifi&day_type=weekday&price_range=gt1000')->assertOk();
        $this->getJson('/api/accommodations?guests=20')->assertOk();
    }

    public function test_seeder_memakai_kunci_fasilitas_valid(): void
    {
        $this->seed(CatalogSeeder::class);
        $valid = [...array_column(config('catalog.facilities.accommodation'), 'key')];
        $validRoom = array_column(config('catalog.facilities.room'), 'key');
        foreach (Accommodation::all() as $a) {
            $this->assertNotEmpty($a->facilities);
            $this->assertSame([], array_diff($a->facilities, $valid));
        }
        foreach (RoomType::all() as $r) {
            $this->assertNotEmpty($r->facilities);
            $this->assertSame([], array_diff($r->facilities, $validRoom));
        }
        $this->assertNotEmpty($this->ids('facilities=wifi,ac'));
    }
}
