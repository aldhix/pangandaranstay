<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Form daftar publik: 5 percobaan/menit per IP.
        RateLimiter::for('submissions', fn (Request $request) => Limit::perMinute(5)->by($request->ip())
            ->response(fn () => response()->json(['message' => 'Terlalu banyak percobaan. Coba lagi sebentar.'], 429)));
        RateLimiter::for('admin-login', fn (Request $request) => Limit::perMinute(5)
            ->by(strtolower(trim(is_string($e = $request->input('email')) ? $e : '')).'|'.$request->ip())
            ->response(fn () => response()->json(['message' => 'Terlalu banyak percobaan. Coba lagi sebentar.'], 429)));
    }
}
