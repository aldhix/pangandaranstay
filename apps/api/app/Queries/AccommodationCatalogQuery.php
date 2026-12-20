<?php

namespace App\Queries;

use App\Models\Accommodation;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

class AccommodationCatalogQuery
{
    public const SORT_TERBARU = 'terbaru';

    public const SORT_HARGA_ASC = 'harga_asc';

    public const SORT_HARGA_DESC = 'harga_desc';

    public const SORTS = [self::SORT_TERBARU, self::SORT_HARGA_ASC, self::SORT_HARGA_DESC];

    public const DEFAULT_PER_PAGE = 12;

    public const MAX_PER_PAGE = 50;

    /**
     * @param  array{q?: ?string, category_id?: ?int, location_id?: ?int, sort?: ?string, per_page?: ?int}  $filters
     */
    public function paginate(array $filters): LengthAwarePaginator
    {
        $priceFrom = '(SELECT MIN(CASE
                WHEN rt.price_weekday <= rt.price_weekend AND rt.price_weekday <= rt.price_holiday THEN rt.price_weekday
                WHEN rt.price_weekend <= rt.price_holiday THEN rt.price_weekend
                ELSE rt.price_holiday END)
            FROM room_types rt WHERE rt.accommodation_id = accommodations.id)';

        $query = Accommodation::query()
            ->select('accommodations.*')
            ->selectRaw("$priceFrom AS price_from")
            ->with(['category:id,name', 'location:id,name'])
            ->where('status', Accommodation::STATUS_PUBLISHED)
            ->whereExists(fn ($sub) => $sub->select(DB::raw(1))
                ->from('room_types')
                ->whereColumn('room_types.accommodation_id', 'accommodations.id'));

        if (filled($filters['q'] ?? null)) {
            // Escape '!' agar % dan _ dicocokkan harfiah di SQLite dan MySQL.
            $term = str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $filters['q']);
            $query->whereRaw("accommodations.name LIKE ? ESCAPE '!'", ["%{$term}%"]);
        }
        if (! empty($filters['category_id'])) {
            $query->where('category_id', $filters['category_id']);
        }
        if (! empty($filters['location_id'])) {
            $query->where('location_id', $filters['location_id']);
        }

        $this->applySort($query, $filters['sort'] ?? self::SORT_TERBARU);

        return $query->paginate($filters['per_page'] ?? self::DEFAULT_PER_PAGE);
    }

    private function applySort(Builder $query, string $sort): void
    {
        match ($sort) {
            self::SORT_HARGA_ASC => $query->orderBy('price_from')->orderByDesc('accommodations.id'),
            self::SORT_HARGA_DESC => $query->orderByDesc('price_from')->orderByDesc('accommodations.id'),
            default => $query->orderByDesc('accommodations.updated_at')->orderByDesc('accommodations.id'),
        };
    }
}
