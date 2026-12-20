<?php

namespace App\Http\Controllers;

use App\Http\Requests\ListAccommodationsRequest;
use App\Http\Resources\AccommodationDetailResource;
use App\Http\Resources\AccommodationResource;
use App\Models\Accommodation;
use App\Models\Category;
use App\Models\Location;
use App\Queries\AccommodationCatalogQuery;
use Illuminate\Http\JsonResponse;

class CatalogController extends Controller
{
    public function options(): JsonResponse
    {
        return response()->json([
            'categories' => Category::query()->orderBy('name')->orderBy('id')->get(['id', 'name']),
            'locations' => Location::query()->orderBy('name')->orderBy('id')->get(['id', 'name']),
            'facilities' => config('catalog.facilities'),
            'price_ranges' => config('catalog.price_ranges'),
            'day_types' => config('catalog.day_types'),
        ]);
    }

    public function index(ListAccommodationsRequest $request, AccommodationCatalogQuery $query): JsonResponse
    {
        $page = $query->paginate($request->validated());

        return response()->json([
            'data' => AccommodationResource::collection($page->items())->resolve(),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
            ],
        ]);
    }

    public function show(string $slug): JsonResponse
    {
        $accommodation = Accommodation::query()
            ->where('status', Accommodation::STATUS_PUBLISHED)
            ->where('slug', $slug)
            ->with([
                'category:id,name',
                'location:id,name',
                'roomTypes' => fn ($q) => $q->orderBy('price_weekday')->orderBy('id'),
            ])
            ->first();

        if (! $accommodation) {
            return response()->json(['message' => 'Penginapan tidak ditemukan.'], 404);
        }

        return response()->json(['data' => (new AccommodationDetailResource($accommodation))->resolve()]);
    }

    public function sitemap(): JsonResponse
    {
        $items = Accommodation::query()
            ->where('status', Accommodation::STATUS_PUBLISHED)
            ->orderBy('id')
            ->get(['slug', 'updated_at'])
            ->map(fn (Accommodation $a) => ['slug' => $a->slug, 'updated_at' => $a->updated_at?->toJSON()]);

        return response()->json(['data' => $items]);
    }
}
