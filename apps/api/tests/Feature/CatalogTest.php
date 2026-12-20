<?php

namespace Tests\Feature;

use App\Models\Accommodation;
use App\Models\Category;
use App\Models\Location;
use App\Models\RoomType;
use App\Models\User;
use Carbon\Carbon;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CatalogTest extends TestCase
{
    use RefreshDatabase;

    private function penginapan(array $attrs = [], array $tarif = [300000, 400000, 500000]): Accommodation
    {
        $a = Accommodation::factory()->create($attrs);
        RoomType::factory()->create([
            'accommodation_id' => $a->id,
            'price_weekday' => $tarif[0],
            'price_weekend' => $tarif[1],
            'price_holiday' => $tarif[2],
        ]);

        return $a;
    }

    public function test_hanya_published_dengan_tipe_kamar_dan_tanpa_field_rahasia(): void
    {
        $ok = $this->penginapan();
        foreach ([Accommodation::STATUS_DRAFT, Accommodation::STATUS_PENDING, Accommodation::STATUS_REJECTED] as $st) {
            $this->penginapan(['status' => $st]);
        }
        Accommodation::factory()->create(); // published tanpa tipe kamar

        $res = $this->getJson('/api/accommodations')->assertOk();
        $res->assertJsonPath('meta.total', 1)->assertJsonCount(1, 'data');
        $res->assertJsonPath('data.0.id', $ok->id);
        $res->assertJsonStructure(['data' => [['id', 'slug', 'name', 'category' => ['id', 'name'], 'location' => ['id', 'name'], 'image', 'price_from', 'updated_at', 'day_type']], 'meta' => ['current_page', 'last_page', 'per_page', 'total']]);
        $item = $res->json('data.0');
        $this->assertSame(['id', 'slug', 'name', 'category', 'location', 'image', 'price_from', 'updated_at', 'day_type'], array_keys($item));
        $this->assertStringNotContainsString('contact_name', $res->getContent());
        $this->assertStringNotContainsString('whatsapp_number', $res->getContent());
        $this->assertStringNotContainsString('rejection_reason', $res->getContent());
        $this->assertSame('https://picsum.photos/id/1011/800/600', $item['image']);
    }

    public function test_image_null_dan_path_relatif(): void
    {
        $a = $this->penginapan(['images' => []]);
        $b = $this->penginapan(['images' => ['accommodations/a.jpg']]);

        $data = collect($this->getJson('/api/accommodations')->json('data'))->keyBy('id');
        $this->assertNull($data[$a->id]['image']);
        $this->assertStringEndsWith('/storage/accommodations/a.jpg', $data[$b->id]['image']);
    }

    public function test_filter_q_kategori_kawasan_bersamaan(): void
    {
        $cat = Category::factory()->create();
        $loc = Location::factory()->create();
        $cocok = $this->penginapan(['name' => 'Hotel Surya', 'category_id' => $cat->id, 'location_id' => $loc->id]);
        $this->penginapan(['name' => 'Hotel Surya', 'category_id' => $cat->id]);
        $this->penginapan(['name' => 'Hotel Surya', 'location_id' => $loc->id]);
        $this->penginapan(['name' => 'Villa Lain', 'category_id' => $cat->id, 'location_id' => $loc->id]);

        $res = $this->getJson("/api/accommodations?q=surya&category_id={$cat->id}&location_id={$loc->id}")->assertOk();
        $res->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.id', $cocok->id);
    }

    public function test_id_tak_ada_data_kosong(): void
    {
        $this->penginapan();
        $this->getJson('/api/accommodations?category_id=99')->assertOk()->assertJsonPath('data', [])->assertJsonPath('meta.total', 0);
    }

    public function test_price_from_tarif_terendah_lintas_tipe_kamar_dan_sort_harga(): void
    {
        $murah = $this->penginapan([], [250000, 300000, 400000]);
        RoomType::factory()->create(['accommodation_id' => $murah->id, 'price_weekday' => 900000, 'price_weekend' => 200000, 'price_holiday' => 950000]);
        $tengah = $this->penginapan([], [500000, 450000, 700000]);
        $mahal = $this->penginapan([], [800000, 900000, 1000000]);

        $asc = $this->getJson('/api/accommodations?sort=harga_asc')->assertOk();
        $this->assertSame([$murah->id, $tengah->id, $mahal->id], array_column($asc->json('data'), 'id'));
        $this->assertSame([200000, 450000, 800000], array_column($asc->json('data'), 'price_from'));

        $desc = $this->getJson('/api/accommodations?sort=harga_desc')->assertOk();
        $this->assertSame([$mahal->id, $tengah->id, $murah->id], array_column($desc->json('data'), 'id'));
    }

    public function test_sort_terbaru_bawaan_updated_at_turun_lalu_id_turun(): void
    {
        Carbon::setTestNow('2026-12-01 10:00:00');
        $lama = $this->penginapan();
        Carbon::setTestNow('2026-12-10 10:00:00');
        $baru1 = $this->penginapan();
        $baru2 = $this->penginapan();
        Carbon::setTestNow('2026-12-20 10:00:00');
        $lama->forceFill(['name' => 'Diubah'])->save();
        Carbon::setTestNow();

        foreach (['/api/accommodations', '/api/accommodations?sort=terbaru'] as $url) {
            $ids = array_column($this->getJson($url)->json('data'), 'id');
            $this->assertSame([$lama->id, $baru2->id, $baru1->id], $ids);
        }
    }

    public function test_paginasi_bawaan_12_dan_meta(): void
    {
        for ($i = 0; $i < 14; $i++) {
            $this->penginapan();
        }

        $res = $this->getJson('/api/accommodations')->assertOk();
        $res->assertJsonCount(12, 'data')->assertJson(['meta' => ['current_page' => 1, 'last_page' => 2, 'per_page' => 12, 'total' => 14]]);
        $this->getJson('/api/accommodations?page=2')->assertJsonCount(2, 'data');
        $this->getJson('/api/accommodations?per_page=5')->assertJsonCount(5, 'data')->assertJsonPath('meta.last_page', 3);
    }

    public function test_validasi_422_pesan_kontrak(): void
    {
        $this->getJson('/api/accommodations?per_page=500')->assertStatus(422)
            ->assertExactJson(['message' => 'Jumlah per halaman maksimal 50.', 'errors' => ['per_page' => ['Jumlah per halaman maksimal 50.']]]);
        $this->getJson('/api/accommodations?sort=acak')->assertStatus(422)
            ->assertExactJson(['message' => 'Urutan tidak valid.', 'errors' => ['sort' => ['Urutan tidak valid.']]]);
        $this->getJson('/api/accommodations?per_page=0')->assertStatus(422)->assertJsonValidationErrors('per_page');
        $this->getJson('/api/accommodations?page=0')->assertStatus(422)->assertJsonValidationErrors('page');
        $this->getJson('/api/accommodations?category_id=0')->assertStatus(422)->assertJsonValidationErrors('category_id');
        $this->getJson('/api/accommodations?q='.str_repeat('a', 101))->assertStatus(422)->assertJsonValidationErrors('q');
    }

    public function test_options_terurut_nama(): void
    {
        Category::factory()->create(['name' => 'Villa']);
        Category::factory()->create(['name' => 'Hotel']);
        Location::factory()->create(['name' => 'Madasari']);
        Location::factory()->create(['name' => 'Batu Karas']);

        $this->getJson('/api/catalog/options')->assertOk()->assertExactJson([
            'categories' => [['id' => 2, 'name' => 'Hotel'], ['id' => 1, 'name' => 'Villa']],
            'locations' => [['id' => 2, 'name' => 'Batu Karas'], ['id' => 1, 'name' => 'Madasari']],
            'facilities' => config('catalog.facilities'),
            'price_ranges' => config('catalog.price_ranges'),
            'day_types' => config('catalog.day_types'),
        ]);
    }

    public function test_seeder_dua_kali_tidak_menggandakan_dan_katalog_terisi(): void
    {
        $this->seed();
        $hitung = fn () => [Category::count(), Location::count(), Accommodation::count(), RoomType::count()];
        $pertama = $hitung();
        $this->seed();

        $this->assertSame($pertama, $hitung());
        $this->assertSame(5, $pertama[0]);
        $this->assertSame(5, $pertama[1]);
        $this->assertSame(22, $pertama[2]);
        $this->assertSame(20, Accommodation::where('status', Accommodation::STATUS_PUBLISHED)->count());
        $this->getJson('/api/accommodations?per_page=50')->assertJsonPath('meta.total', 20);
        foreach (RoomType::all() as $r) {
            $this->assertTrue($r->price_weekday < $r->price_weekend && $r->price_weekend < $r->price_holiday);
        }
    }

    public function test_seeder_di_production_tidak_menanam_data_contoh(): void
    {
        $this->app['env'] = 'production';
        $this->app->make(DatabaseSeeder::class)->setContainer($this->app)->run();

        $this->assertSame(0, Accommodation::count());
        $this->assertSame(0, User::count());
    }

    public function test_cari_dengan_garis_bawah_dan_persen_dicocokkan_harfiah(): void
    {
        $cocok = $this->penginapan(['name' => 'Villa a_b']);
        $this->penginapan(['name' => 'Villa axb']);

        $this->getJson('/api/accommodations?q=a_b')->assertOk()
            ->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.id', $cocok->id);
        $this->getJson('/api/accommodations?q=%25')->assertOk()->assertJsonPath('meta.total', 0);
    }
}
