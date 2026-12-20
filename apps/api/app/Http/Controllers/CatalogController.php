<?php

namespace App\Http\Controllers;

use App\Http\Requests\ListAccommodationsRequest;
use App\Http\Resources\AccommodationResource;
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
}
