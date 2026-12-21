<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    private const MASA_TOKEN_HARI = 7;

    public function login(Request $request): JsonResponse
    {
        $email = strtolower(trim((string) $request->input('email')));
        $password = (string) $request->input('password');

        if ($email === '' || $password === '') {
            throw ValidationException::withMessages(['email' => 'Isi email dan password.']);
        }

        $user = User::where('email', $email)->first();
        if (! $user || ! Hash::check($password, $user->password)) {
            throw ValidationException::withMessages(['email' => 'Email atau password salah.']);
        }

        $kedaluwarsa = now()->addDays(self::MASA_TOKEN_HARI);
        $token = $user->createToken('admin', ['*'], $kedaluwarsa);

        return response()->json([
            'token' => $token->plainTextToken,
            'expires_at' => $kedaluwarsa->toIso8601ZuluString(),
        ]);
    }

    public function logout(Request $request): Response
    {
        $request->user()->currentAccessToken()->delete();

        return response()->noContent();
    }
}
