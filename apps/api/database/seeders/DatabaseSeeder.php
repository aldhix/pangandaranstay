<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // Akun admin dari .env (semua lingkungan, termasuk production).
        $this->call(AdminSeeder::class);

        // Data contoh hanya untuk lokal/staging, tidak pernah di production.
        if (app()->environment('production')) {
            return;
        }

        $this->call(CatalogSeeder::class);
    }
}
