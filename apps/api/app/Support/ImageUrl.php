<?php

namespace App\Support;

use App\Services\PhotoStorage;
use Illuminate\Support\Facades\Storage;

/** Path storage -> URL disk public; URL http(s) dibiarkan. */
class ImageUrl
{
    public static function resolve(mixed $value): ?string
    {
        if (! is_string($value) || $value === '') {
            return null;
        }

        return preg_match('#^https?://#i', $value) ? $value : Storage::disk(PhotoStorage::publicDisk())->url($value);
    }

    /** @return list<string> */
    public static function all(mixed $values): array
    {
        if (! is_array($values)) {
            return [];
        }

        return array_values(array_filter(array_map(self::resolve(...), $values)));
    }
}
