<?php

namespace Tests\Feature;

use App\Models\Accommodation;
use App\Models\Category;
use App\Models\Location;
use App\Models\RoomType;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Testing\TestResponse;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class SubmissionTest extends TestCase
{
    use RefreshDatabase;

    private Category $category;

    private Location $location;

    private int $turnstileStatus = 200;

    /** @var array<string, mixed> */
    private array $turnstileBody = ['success' => true];

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
        Storage::fake('public');
        config(['services.turnstile.secret' => 'rahasia-uji']);
        Http::fake(['challenges.cloudflare.com/*' => fn () => Http::response($this->turnstileBody, $this->turnstileStatus)]);
        $this->withoutMiddleware(ThrottleRequests::class);
        $this->category = Category::factory()->create();
        $this->location = Location::factory()->create();
    }

    /** @param array<string, mixed> $override */
    private function payload(array $override = []): array
    {
        return array_replace([
            'contact_name' => 'Budi Santoso',
            'whatsapp_number' => '0812-3456-7890',
            'name' => 'Villa Pantai Indah',
            'description' => 'Villa nyaman dekat pantai dengan pemandangan laut.',
            'address' => 'Jl. Pantai Barat No. 1',
            'category_id' => $this->category->id,
            'location_id' => $this->location->id,
            'maps_url' => 'https://maps.app.goo.gl/abc123',
            'facilities' => ['wifi', 'pool'],
            'images' => [UploadedFile::fake()->image('a.jpg'), UploadedFile::fake()->image('b.png')],
            'room_types' => [[
                'name' => 'Deluxe', 'capacity' => 4,
                'price_weekday' => 300000, 'price_weekend' => 400000, 'price_holiday' => 500000,
                'facilities' => ['ac'],
                'images' => [UploadedFile::fake()->image('r.webp')],
            ]],
            'consent' => '1',
            'turnstile_token' => 'token-uji',
        ], $override);
    }

    private function kirim(array $override = []): TestResponse
    {
        return $this->postJson('/api/submissions', $this->payload($override));
    }

    private function assertNothingSaved(): void
    {
        $this->assertSame(0, Accommodation::count());
        $this->assertSame(0, RoomType::count());
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_sukses_201_tersimpan_pending_foto_privat(): void
    {
        $res = $this->kirim(['status' => 'published']);

        $res->assertCreated();
        $a = Accommodation::query()->firstOrFail();
        $res->assertExactJson(['data' => ['id' => $a->id]]);
        $this->assertSame(Accommodation::STATUS_PENDING, $a->status);
        $this->assertNull($a->published_at);
        $this->assertSame('6281234567890', $a->whatsapp_number);
        $this->assertSame(['wifi', 'pool'], $a->facilities);
        $this->assertSame('villa-pantai-indah', $a->slug);
        $this->assertCount(2, $a->images);
        foreach ($a->images as $path) {
            Storage::disk('local')->assertExists($path);
            Storage::disk('public')->assertMissing($path);
        }
        $room = $a->roomTypes()->firstOrFail();
        $this->assertSame(['ac'], $room->facilities);
        $this->assertSame(400000, $room->price_weekend);
        $this->assertCount(1, $room->images);
        Storage::disk('local')->assertExists($room->images[0]);
        Http::assertSent(fn ($r) => $r['secret'] === 'rahasia-uji' && $r['response'] === 'token-uji');
    }

    public function test_pending_tidak_muncul_di_katalog_detail_sitemap(): void
    {
        $this->kirim()->assertCreated();

        $this->getJson('/api/accommodations')->assertOk()->assertJsonPath('meta.total', 0);
        $this->getJson('/api/accommodations/villa-pantai-indah')->assertNotFound();
        $this->getJson('/api/sitemap')->assertExactJson(['data' => []]);
    }

    public function test_isian_kosong_422_tanpa_data(): void
    {
        $this->postJson('/api/submissions', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors([
                'contact_name', 'whatsapp_number', 'name', 'description', 'address', 'category_id',
                'location_id', 'maps_url', 'images', 'room_types', 'consent', 'turnstile_token',
            ]);
        $this->assertNothingSaved();
        Http::assertNothingSent();
    }

    public function test_whatsapp_tidak_valid_pesan_kontrak(): void
    {
        $this->kirim(['whatsapp_number' => '12345'])->assertStatus(422)->assertExactJson([
            'message' => 'Nomor WhatsApp tidak valid.',
            'errors' => ['whatsapp_number' => ['Nomor WhatsApp tidak valid.']],
        ]);
        $this->assertNothingSaved();
    }

    #[DataProvider('waProvider')]
    public function test_whatsapp_dinormalisasi(string $input): void
    {
        $this->kirim(['whatsapp_number' => $input])->assertCreated();
        $this->assertSame('628123456789', Accommodation::query()->firstOrFail()->whatsapp_number);
    }

    public static function waProvider(): array
    {
        return [['08123456789'], ['0812 3456 789'], ['+62 812-3456-789'], ['628123456789']];
    }

    public function test_foto_lebih_5mb_422_tanpa_file_tertinggal(): void
    {
        $this->kirim(['images' => [UploadedFile::fake()->image('ok.jpg'), UploadedFile::fake()->create('besar.jpg', 5121, 'image/jpeg')]])
            ->assertStatus(422)->assertJsonValidationErrors(['images.1']);
        $this->assertNothingSaved();
    }

    public function test_foto_tipe_salah_422(): void
    {
        $this->kirim(['images' => [UploadedFile::fake()->create('doc.pdf', 10, 'application/pdf')]])
            ->assertStatus(422)->assertJsonValidationErrors(['images.0']);
        $this->kirim(['images' => [UploadedFile::fake()->image('anim.gif')]])
            ->assertStatus(422)->assertJsonValidationErrors(['images.0']);
        $this->assertNothingSaved();
    }

    public function test_melebihi_batas_422(): void
    {
        $img = fn () => UploadedFile::fake()->image('x.jpg');
        $room = fn () => ['name' => 'Kamar', 'capacity' => 2, 'price_weekday' => 100000, 'price_weekend' => 100000, 'price_holiday' => 100000];

        $this->kirim(['images' => array_map($img, range(1, 9))])->assertStatus(422)->assertJsonValidationErrors(['images']);
        $this->kirim(['room_types' => array_map($room, range(1, 6))])->assertStatus(422)->assertJsonValidationErrors(['room_types']);
        $this->kirim(['room_types' => [$room() + ['images' => array_map($img, range(1, 4))]]])
            ->assertStatus(422)->assertJsonValidationErrors(['room_types.0.images']);
        $this->assertNothingSaved();
    }

    public function test_batas_tepat_diterima(): void
    {
        $img = fn () => UploadedFile::fake()->image('x.jpg');
        $room = fn () => ['name' => 'Kamar', 'capacity' => 20, 'price_weekday' => 10000, 'price_weekend' => 10000, 'price_holiday' => 10000, 'images' => array_map($img, range(1, 3))];

        $this->kirim(['images' => array_map($img, range(1, 8)), 'room_types' => array_map($room, range(1, 5))])->assertCreated();
        $this->assertSame(5, RoomType::count());
    }

    public function test_tarif_kapasitas_dan_fasilitas_tidak_valid(): void
    {
        $this->kirim(['room_types' => [['name' => 'K', 'capacity' => 21, 'price_weekday' => 9999, 'price_weekend' => 'abc', 'price_holiday' => 100000, 'facilities' => ['pool']]]])
            ->assertStatus(422)
            ->assertJsonValidationErrors([
                'room_types.0.name', 'room_types.0.capacity', 'room_types.0.price_weekday',
                'room_types.0.price_weekend', 'room_types.0.facilities.0',
            ]);
        $this->kirim(['facilities' => ['ac']])->assertStatus(422)->assertJsonValidationErrors(['facilities.0']);
        $this->assertNothingSaved();
    }

    public function test_kategori_kawasan_dan_maps_url(): void
    {
        $this->kirim(['category_id' => 9999, 'location_id' => 9999])->assertStatus(422)
            ->assertJsonValidationErrors(['category_id', 'location_id']);
        foreach (['http://maps.google.com/x', 'https://evil.com/google.com', 'https://google.evil.com/x', 'https://notgoogle.com', 'maps.google.com'] as $url) {
            $this->kirim(['maps_url' => $url])->assertStatus(422)->assertJsonValidationErrors(['maps_url']);
        }
        foreach (['https://www.google.com/maps/place/x', 'https://maps.google.co.id/?q=1', 'https://goo.gl/maps/abc'] as $url) {
            $this->kirim(['maps_url' => $url])->assertCreated();
        }
    }

    public function test_tanpa_persetujuan_ditolak(): void
    {
        $this->kirim(['consent' => '0'])->assertStatus(422)->assertJsonValidationErrors(['consent']);
        $this->assertNothingSaved();
    }

    public function test_turnstile_gagal_422_pesan_kontrak_tanpa_data(): void
    {
        $this->turnstileBody = ['success' => false, 'error-codes' => ['invalid-input-response']];

        $this->kirim()->assertStatus(422)->assertExactJson([
            'message' => 'Verifikasi anti-spam gagal, coba lagi.',
            'errors' => ['turnstile_token' => ['Verifikasi anti-spam gagal, coba lagi.']],
        ]);
        $this->assertNothingSaved();
    }

    public function test_turnstile_error_jaringan_atau_tanpa_secret_ditolak(): void
    {
        $this->turnstileStatus = 500;
        $this->kirim()->assertStatus(422)->assertJsonValidationErrors(['turnstile_token']);

        $this->turnstileStatus = 200;
        config(['services.turnstile.secret' => null]);
        $this->kirim()->assertStatus(422)->assertJsonValidationErrors(['turnstile_token']);
        $this->assertNothingSaved();
    }

    public function test_slug_unik_untuk_nama_sama(): void
    {
        $this->kirim()->assertCreated();
        $this->kirim()->assertCreated();
        $this->kirim()->assertCreated();

        $slugs = Accommodation::query()->orderBy('id')->pluck('slug')->all();
        $this->assertCount(3, array_unique($slugs));
        $this->assertSame('villa-pantai-indah', $slugs[0]);
        $this->assertStringStartsWith('villa-pantai-indah-', $slugs[1]);
    }

    public function test_gagal_simpan_membersihkan_foto_dan_data(): void
    {
        // tipe kamar kedua gagal disimpan (kapasitas melewati batas kolom? paksa lewat event)
        RoomType::creating(function (RoomType $r) {
            if ($r->name === 'Rusak') {
                throw new \RuntimeException('gagal');
            }
        });

        $room = fn (string $n) => ['name' => $n, 'capacity' => 2, 'price_weekday' => 100000, 'price_weekend' => 100000, 'price_holiday' => 100000, 'images' => [UploadedFile::fake()->image('r.jpg')]];
        $this->withoutExceptionHandling();
        try {
            $this->kirim(['room_types' => [$room('Baik'), $room('Rusak')]]);
            $this->fail('Harus gagal.');
        } catch (\RuntimeException) {
            $this->assertNothingSaved();
        }
    }

    public function test_status_dari_pemohon_diabaikan(): void
    {
        $this->kirim(['status' => 'published', 'published_at' => now()->toDateTimeString(), 'rejection_reason' => 'x'])->assertCreated();
        $a = Accommodation::query()->firstOrFail();
        $this->assertSame(Accommodation::STATUS_PENDING, $a->status);
        $this->assertNull($a->published_at);
        $this->assertNull($a->rejection_reason);
    }

    public function test_rate_limit_429_pesan_kontrak(): void
    {
        $this->withMiddleware(ThrottleRequests::class);
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/submissions', [])->assertStatus(422);
        }
        $this->postJson('/api/submissions', [])->assertStatus(429)
            ->assertExactJson(['message' => 'Terlalu banyak percobaan. Coba lagi sebentar.']);
    }
}
