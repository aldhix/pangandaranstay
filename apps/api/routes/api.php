<?php

use App\Http\Controllers\CatalogController;
use App\Http\Controllers\SubmissionController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['status' => 'ok']));

Route::get('/catalog/options', [CatalogController::class, 'options']);
Route::get('/sitemap', [CatalogController::class, 'sitemap']);
Route::get('/accommodations', [CatalogController::class, 'index']);
Route::get('/accommodations/{slug}', [CatalogController::class, 'show']);
Route::post('/submissions', [SubmissionController::class, 'store'])->middleware('throttle:submissions');
