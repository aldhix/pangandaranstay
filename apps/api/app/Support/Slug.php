<?php

namespace App\Support;

use App\Models\Accommodation;
use Illuminate\Support\Str;

class Slug
{
    /** Slug dari nama; percobaan pertama polos bila bebas, selanjutnya dengan akhiran acak. */
    public static function unique(string $name, int $attempt = 0): string
    {
        $base = Str::limit(Str::slug($name), 150, '') ?: 'penginapan';
        if ($attempt === 0 && ! Accommodation::query()->where('slug', $base)->exists()) {
            return $base;
        }

        return $base.'-'.Str::lower(Str::random(6));
    }
}
