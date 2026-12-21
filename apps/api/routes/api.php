<?php

use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\DashboardController;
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
    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/dashboard', DashboardController::class);
    });
});
