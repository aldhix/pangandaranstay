<?php

namespace App\Exceptions;

use Illuminate\Http\JsonResponse;
use RuntimeException;

/** Foto gagal dipindah antar disk; status penginapan tidak jadi berubah. */
class PhotoMoveException extends RuntimeException
{
    public function render(): JsonResponse
    {
        return response()->json(['message' => 'Foto gagal dipindahkan, coba lagi.'], 500);
    }
}
