<?php

use App\Http\Controllers\Admin\AccommodationController;
use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\PhotoController;
use App\Http\Controllers\Admin\ReferenceController;
use App\Http\Controllers\CatalogController;
use App\Http\Controllers\SubmissionController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['status' => 'ok']));

Route::get('/catalog/options', [CatalogController::class, 'options']);
Route::get('/sitemap', [CatalogController::class, 'sitemap']);
Route::get('/accommodations', [CatalogController::class, 'index']);
Route::get('/accommodations/{slug}', [CatalogController::class, 'show']);
Route::post('/submissions', [SubmissionController::class, 'store'])->middleware('throttle:submissions');

// Admin (F07): token Bearer Sanctum, berlaku 7 hari.
Route::prefix('admin')->group(function () {
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:admin-login');
    // Foto privat: URL bertanda tangan 60 menit, tanpa Bearer (dipakai <img>).
    Route::get('/photos/{type}/{id}/{n}', [AccommodationController::class, 'photo'])
        ->whereIn('type', ['accommodation', 'room'])->whereNumber(['id', 'n'])
        ->middleware('signed')->name('admin.photo');
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/accommodations', [AccommodationController::class, 'index']);
        Route::get('/accommodations/{id}', [AccommodationController::class, 'show'])->whereNumber('id');
        Route::post('/accommodations', [AccommodationController::class, 'store']);
        Route::put('/accommodations/{id}', [AccommodationController::class, 'update'])->whereNumber('id');
        Route::delete('/accommodations/{id}', [AccommodationController::class, 'destroy'])->whereNumber('id');
        Route::post('/accommodations/{id}/publish', [AccommodationController::class, 'publish'])->whereNumber('id');
        Route::post('/accommodations/{id}/reject', [AccommodationController::class, 'reject'])->whereNumber('id');
        Route::post('/accommodations/{id}/draft', [AccommodationController::class, 'draft'])->whereNumber('id');
        // F12: foto penginapan dan kamar.
        foreach (['/accommodations/{id}', '/accommodations/{id}/rooms/{roomId}'] as $base) {
            Route::post($base.'/photos', [PhotoController::class, 'store'])->whereNumber(['id', 'roomId']);
            Route::put($base.'/photos/order', [PhotoController::class, 'order'])->whereNumber(['id', 'roomId']);
            Route::delete($base.'/photos/{key}', [PhotoController::class, 'destroy'])->whereNumber(['id', 'roomId'])->where('key', '[A-Za-z0-9]+');
        }
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/dashboard', DashboardController::class);
        // F10: kategori dan kawasan.
        Route::whereIn('type', ['categories', 'locations'])->group(function () {
            Route::get('/{type}', [ReferenceController::class, 'index']);
            Route::post('/{type}', [ReferenceController::class, 'store']);
            Route::put('/{type}/{id}', [ReferenceController::class, 'update'])->whereNumber('id');
            Route::delete('/{type}/{id}', [ReferenceController::class, 'destroy'])->whereNumber('id');
        });
    });
});
