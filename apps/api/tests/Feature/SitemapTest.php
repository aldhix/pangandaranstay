<?php

namespace Tests\Feature;

use App\Models\Accommodation;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SitemapTest extends TestCase
{
    use RefreshDatabase;

    public function test_hanya_published_urut_id_dengan_updated_at(): void
    {
        $b = Accommodation::factory()->create(['slug' => 'villa-b']);
        foreach ([Accommodation::STATUS_DRAFT, Accommodation::STATUS_PENDING, Accommodation::STATUS_REJECTED] as $st) {
            Accommodation::factory()->create(['slug' => "s-$st", 'status' => $st]);
        }
        $c = Accommodation::factory()->create(['slug' => 'hotel-c']);

        $this->getJson('/api/sitemap')->assertOk()->assertExactJson(['data' => [
            ['slug' => 'villa-b', 'updated_at' => $b->updated_at->toJSON()],
            ['slug' => 'hotel-c', 'updated_at' => $c->updated_at->toJSON()],
        ]]);
    }

    public function test_kosong(): void
    {
        $this->getJson('/api/sitemap')->assertOk()->assertExactJson(['data' => []]);
    }
}
