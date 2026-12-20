<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;

/** Verifikasi token Cloudflare Turnstile (siteverify). Secret hanya dari config(). */
class TurnstileVerifier
{
    public function verify(string $token, ?string $ip = null): bool
    {
        $secret = config('services.turnstile.secret');
        if (! is_string($secret) || $secret === '') {
            return false; // tanpa secret: tolak, jangan loloskan
        }

        try {
            $response = Http::asForm()
                ->timeout(config('services.turnstile.timeout'))
                ->post(config('services.turnstile.verify_url'), array_filter([
                    'secret' => $secret,
                    'response' => $token,
                    'remoteip' => $ip,
                ]));
        } catch (\Throwable) {
            return false;
        }

        return $response->successful() && $response->json('success') === true;
    }
}
