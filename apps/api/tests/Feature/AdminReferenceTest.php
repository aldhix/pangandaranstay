<?php

namespace Tests\Feature;

use App\Models\Accommodation;
use App\Models\Category;
use App\Models\Location;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/** F10 kategori & kawasan (Kontrak: docs/plans/2026-12-21-F10-kategori-kawasan.md). */
class AdminReferenceTest extends TestCase
{
    use RefreshDatabase;

    public static function jenis(): array
    {
        return ['kategori' => ['categories', Category::class, 'category_id'], 'kawasan' => ['locations', Location::class, 'location_id']];
    }

    private function masuk(): void
    {
        Sanctum::actingAs(User::factory()->create());
    }

    #[DataProvider('jenis')]
    public function test_tanpa_token_401(string $type, string $model, string $fk): void
    {
        $this->getJson("/api/admin/$type")->assertUnauthorized()->assertExactJson(['message' => 'Unauthenticated.']);
        $this->postJson("/api/admin/$type", ['name' => 'X'])->assertUnauthorized();
        $this->deleteJson("/api/admin/$type/1")->assertUnauthorized();
    }

    #[DataProvider('jenis')]
    public function test_daftar_urut_nama_dengan_jumlah_semua_status_dan_cari(string $type, string $model, string $fk): void
    {
        $this->masuk();
        $b = $model::factory()->create(['name' => 'Batu']);
        $a = $model::factory()->create(['name' => 'Anyar']);
        Accommodation::factory()->status(Accommodation::STATUS_PUBLISHED)->create([$fk => $b->id]);
        Accommodation::factory()->status(Accommodation::STATUS_PENDING)->create([$fk => $b->id]);

        $res = $this->getJson("/api/admin/$type")->assertOk();
        $nama = collect($res->json('data'))->pluck('name')->all();
        $this->assertSame(['Anyar', 'Batu'], array_values(array_intersect($nama, ['Anyar', 'Batu'])));
        $baris = collect($res->json('data'))->firstWhere('id', $b->id);
        $this->assertSame(['id' => $b->id, 'name' => 'Batu', 'accommodations_count' => 2], $baris);

        $cari = $this->getJson("/api/admin/$type?search=nya")->assertOk()->json('data');
        $this->assertSame([['id' => $a->id, 'name' => 'Anyar', 'accommodations_count' => 0]], $cari);
        $this->getJson("/api/admin/$type?search=".str_repeat('a', 101))->assertUnprocessable();
    }

    #[DataProvider('jenis')]
    public function test_tambah_trim_lalu_tampil_di_opsi_katalog(string $type, string $model, string $fk): void
    {
        $this->masuk();
        $res = $this->postJson("/api/admin/$type", ['name' => '  Glamping  '])->assertCreated();
        $res->assertExactJson(['data' => ['id' => $res->json('data.id'), 'name' => 'Glamping', 'accommodations_count' => 0]]);
        $this->assertContains('Glamping', collect($this->getJson('/api/catalog/options')->json($type))->pluck('name'));
    }

    #[DataProvider('jenis')]
    public function test_nama_kosong_panjang_kembar_422(string $type, string $model, string $fk): void
    {
        $this->masuk();
        $model::factory()->create(['name' => 'Villa']);
        $this->postJson("/api/admin/$type", ['name' => '   '])->assertUnprocessable()
            ->assertExactJson(['message' => 'Nama wajib diisi.', 'errors' => ['name' => ['Nama wajib diisi.']]]);
        $this->postJson("/api/admin/$type", ['name' => str_repeat('a', 101)])->assertUnprocessable()
            ->assertJsonPath('errors.name.0', 'Nama maksimal 100 karakter.');
        $this->postJson("/api/admin/$type", ['name' => '  villa '])->assertUnprocessable()
            ->assertExactJson(['message' => 'Nama sudah dipakai.', 'errors' => ['name' => ['Nama sudah dipakai.']]]);
    }

    #[DataProvider('jenis')]
    public function test_ubah_nama_sendiri_boleh_beda_huruf_besar(string $type, string $model, string $fk): void
    {
        $this->masuk();
        $v = $model::factory()->create(['name' => 'Villa']);
        $model::factory()->create(['name' => 'Hotel']);
        $this->putJson("/api/admin/$type/{$v->id}", ['name' => 'VILLA'])->assertOk()->assertJsonPath('data.name', 'VILLA');
        $this->putJson("/api/admin/$type/{$v->id}", ['name' => 'hotel'])->assertUnprocessable()->assertJsonPath('message', 'Nama sudah dipakai.');
    }

    #[DataProvider('jenis')]
    public function test_id_tidak_ada_404_sebelum_validasi(string $type, string $model, string $fk): void
    {
        $this->masuk();
        $this->putJson("/api/admin/$type/999", ['name' => ''])->assertNotFound()->assertExactJson(['message' => 'Data tidak ditemukan.']);
        $this->deleteJson("/api/admin/$type/999")->assertNotFound()->assertExactJson(['message' => 'Data tidak ditemukan.']);
    }

    #[DataProvider('jenis')]
    public function test_hapus_bila_tidak_dipakai_409_bila_dipakai(string $type, string $model, string $fk): void
    {
        $this->masuk();
        $dipakai = $model::factory()->create(['name' => 'Dipakai']);
        Accommodation::factory()->status(Accommodation::STATUS_DRAFT)->create([$fk => $dipakai->id]);
        $this->deleteJson("/api/admin/$type/{$dipakai->id}")->assertStatus(409)->assertExactJson(['message' => 'Masih dipakai 1 penginapan.']);
        $this->assertModelExists($dipakai);

        $bebas = $model::factory()->create(['name' => 'Bebas']);
        $this->deleteJson("/api/admin/$type/{$bebas->id}")->assertNoContent();
        $this->assertModelMissing($bebas);
    }
}
