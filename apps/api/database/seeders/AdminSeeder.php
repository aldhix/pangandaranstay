<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

/** Membuat akun admin dari ADMIN_EMAIL + ADMIN_PASSWORD. Aman dijalankan ulang: akun yang sudah ada tidak ditimpa. */
class AdminSeeder extends Seeder
{
    public function run(): void
    {
        $email = strtolower(trim((string) config('admin.email')));
        $password = (string) config('admin.password');

        if ($email === '' || $password === '') {
            $this->command?->warn('ADMIN_EMAIL / ADMIN_PASSWORD kosong: akun admin tidak dibuat.');

            return;
        }

        User::firstOrCreate(['email' => $email], ['name' => 'Admin', 'password' => $password]);
    }
}
