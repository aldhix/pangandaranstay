<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\LoginRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    private const MASA_TOKEN_HARI = 7;

    public function login(LoginRequest $request): JsonResponse
    {
        $user = User::where('email', $request->emailBersih())->first();
        // Hash tetap dicek walau email tak terdaftar: lama respons tidak membocorkan email admin.
        $cocok = Hash::check($request->string('password')->value(), $user?->password ?? self::hashTiruan());
        if (! $user || ! $cocok) {
            throw ValidationException::withMessages(['email' => 'Email atau password salah.']);
        }

        $kedaluwarsa = now()->addDays(self::MASA_TOKEN_HARI);
        $token = $user->createToken('admin', ['*'], $kedaluwarsa);

        return response()->json([
            'token' => $token->plainTextToken,
            'expires_at' => $kedaluwarsa->toIso8601ZuluString(),
        ]);
    }

    private static function hashTiruan(): string
    {
        static $hash = null;

        return $hash ??= Hash::make('tiruan-pembanding-waktu');
    }

    public function logout(Request $request): Response
    {
        $request->user()->currentAccessToken()->delete();

        return response()->noContent();
    }
}
