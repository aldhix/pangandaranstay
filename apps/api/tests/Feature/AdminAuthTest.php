<?php

namespace Tests\Feature;

use App\Models\Accommodation;
use App\Models\Location;
use App\Models\User;
use Database\Seeders\AdminSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminAuthTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        return User::factory()->create(['email' => 'admin@contoh.id', 'password' => 'rahasia123']);
    }

    private function login(string $email = 'admin@contoh.id', string $password = 'rahasia123')
    {
        return $this->postJson('/api/admin/login', ['email' => $email, 'password' => $password]);
    }

    public function test_login_benar_memberi_token_berlaku_7_hari(): void
    {
        $this->admin();
        $this->freezeTime();

        $res = $this->login('ADMIN@contoh.id ')->assertOk()->assertJsonStructure(['token', 'expires_at']);

        $this->assertSame(now()->addDays(7)->toIso8601ZuluString(), $res->json('expires_at'));
        $this->getJson('/api/admin/dashboard', ['Authorization' => 'Bearer '.$res->json('token')])->assertOk();
    }

    public function test_password_salah_dan_email_tak_terdaftar_pesannya_sama(): void
    {
        $this->admin();
        $pesan = ['message' => 'Email atau password salah.', 'errors' => ['email' => ['Email atau password salah.']]];

        $this->login(password: 'salah')->assertStatus(422)->assertExactJson($pesan);
        $this->login('lain@contoh.id')->assertStatus(422)->assertExactJson($pesan);
    }

    public function test_isian_kosong_422(): void
    {
        $this->postJson('/api/admin/login', [])->assertStatus(422)
            ->assertExactJson(['message' => 'Isi email dan password.', 'errors' => ['email' => ['Isi email dan password.']]]);
    }

    public function test_isian_berupa_array_atau_terlalu_panjang_422_bukan_500(): void
    {
        $pesan = ['message' => 'Isi email dan password.', 'errors' => ['email' => ['Isi email dan password.']]];
        $this->postJson('/api/admin/login', ['email' => ['a'], 'password' => 'x'])->assertStatus(422)->assertExactJson($pesan);
        $this->postJson('/api/admin/login', ['email' => 'a@b.id', 'password' => ['x']])->assertStatus(422)->assertExactJson($pesan);
        $this->postJson('/api/admin/login', ['email' => str_repeat('a', 256), 'password' => 'x'])->assertStatus(422)->assertExactJson($pesan);
    }

    public function test_login_gagal_lebih_dari_5_kali_per_menit_429(): void
    {
        $this->admin();
        foreach (range(1, 5) as $_) {
            $this->login(password: 'salah')->assertStatus(422);
        }
        $this->login()->assertStatus(429)->assertExactJson(['message' => 'Terlalu banyak percobaan. Coba lagi sebentar.']);
    }

    public function test_tanpa_token_dashboard_dan_logout_401(): void
    {
        $this->getJson('/api/admin/dashboard')->assertStatus(401)->assertExactJson(['message' => 'Unauthenticated.']);
        $this->postJson('/api/admin/logout')->assertStatus(401);
    }

    public function test_logout_mencabut_token(): void
    {
        $this->admin();
        $h = ['Authorization' => 'Bearer '.$this->login()->json('token')];

        $this->postJson('/api/admin/logout', [], $h)->assertNoContent();
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/admin/dashboard', $h)->assertStatus(401);
    }

    public function test_token_lebih_dari_7_hari_ditolak(): void
    {
        $this->admin();
        $h = ['Authorization' => 'Bearer '.$this->login()->json('token')];

        $this->travel(7)->days();
        $this->travel(1)->minutes();
        $this->getJson('/api/admin/dashboard', $h)->assertStatus(401);
    }

    public function test_dashboard_jumlah_per_status_dan_5_pengajuan_terbaru(): void
    {
        $kawasan = Location::factory()->create(['name' => 'Batu Karas']);
        Accommodation::factory()->count(2)->status(Accommodation::STATUS_PUBLISHED)->create();
        Accommodation::factory()->status(Accommodation::STATUS_DRAFT)->create();
        foreach (range(1, 6) as $i) {
            Accommodation::factory()->status(Accommodation::STATUS_PENDING)
                ->create(['name' => "Pengajuan $i", 'location_id' => $kawasan->id, 'created_at' => now()->subDays(10 - $i)]);
        }

        $res = $this->actingAs($this->admin(), 'sanctum')->getJson('/api/admin/dashboard')->assertOk();

        $this->assertSame([
            ['status' => 'pending', 'label' => 'Menunggu tinjauan', 'total' => 6],
            ['status' => 'published', 'label' => 'Terbit', 'total' => 2],
            ['status' => 'draft', 'label' => 'Draft', 'total' => 1],
            ['status' => 'rejected', 'label' => 'Ditolak', 'total' => 0],
        ], $res->json('data.counts'));
        $this->assertSame(['Pengajuan 6', 'Pengajuan 5', 'Pengajuan 4', 'Pengajuan 3', 'Pengajuan 2'], array_column($res->json('data.recent'), 'name'));
        $this->assertSame('Batu Karas', $res->json('data.recent.0.location'));
        $this->assertSame(['id', 'name', 'location', 'submitted_at'], array_keys($res->json('data.recent.0')));
    }

    public function test_seeder_admin_dari_env_tidak_menimpa_dan_dilewati_bila_kosong(): void
    {
        config(['admin.email' => '', 'admin.password' => '']);
        $this->seed(AdminSeeder::class);
        $this->assertDatabaseCount('users', 0);

        config(['admin.email' => 'admin@contoh.id', 'admin.password' => 'rahasia123']);
        $this->seed(AdminSeeder::class);
        config(['admin.password' => 'beda-lagi']);
        $this->seed(AdminSeeder::class);

        $this->assertDatabaseCount('users', 1);
        $this->assertTrue(Hash::check('rahasia123', User::first()->password));
    }
}
