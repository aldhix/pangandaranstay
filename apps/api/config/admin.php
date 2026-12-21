<?php

// Akun admin awal (dibuat AdminSeeder). Tidak ada registrasi publik.
return [
    'email' => env('ADMIN_EMAIL', ''),
    'password' => env('ADMIN_PASSWORD', ''),
];
