<?php

namespace Tests\Feature;

use Tests\TestCase;

class HealthTest extends TestCase
{
    public function test_health_mengembalikan_status_ok(): void
    {
        $this->getJson('/api/health')
            ->assertOk()
            ->assertExactJson(['status' => 'ok']);
    }

    public function test_cors_mengizinkan_origin_terdaftar(): void
    {
        config(['cors.allowed_origins' => ['http://localhost:5173']]);

        $this->getJson('/api/health', ['Origin' => 'http://localhost:5173'])
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5173');
    }

    public function test_cors_menolak_origin_lain(): void
    {
        config(['cors.allowed_origins' => ['http://localhost:5173']]);

        $header = $this->getJson('/api/health', ['Origin' => 'https://jahat.example'])
            ->headers->get('Access-Control-Allow-Origin');

        $this->assertNotSame('https://jahat.example', $header);
        $this->assertNotSame('*', $header);
    }
}
