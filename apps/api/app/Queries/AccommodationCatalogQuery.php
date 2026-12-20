<?php

namespace App\Queries;

use App\Models\Accommodation;
use App\Models\RoomType;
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

    /** @return list<string> */
    public static function facilityKeys(): array
    {
        return [
            ...array_column(config('catalog.facilities.accommodation'), 'key'),
            ...array_column(config('catalog.facilities.room'), 'key'),
        ];
    }

    /**
     * @param  array{q?: ?string, category_id?: ?int, location_id?: ?int, sort?: ?string, per_page?: ?int, day_type?: ?string, price_range?: ?string, guests?: ?int, facilities?: ?list<string>}  $filters
     */
    public function paginate(array $filters): LengthAwarePaginator
    {
        $dayType = $filters['day_type'] ?? null;
        $rate = $dayType !== null
            ? 'room_types.price_'.$dayType // $dayType sudah divalidasi terhadap config
            : 'CASE
                WHEN room_types.price_weekday <= room_types.price_weekend AND room_types.price_weekday <= room_types.price_holiday THEN room_types.price_weekday
                WHEN room_types.price_weekend <= room_types.price_holiday THEN room_types.price_weekend
                ELSE room_types.price_holiday END';

        // Tipe kamar yang cocok: harga + tamu + fasilitas kamar harus pada baris yang sama.
        $rooms = RoomType::query()->toBase()
            ->from('room_types')
            ->whereColumn('room_types.accommodation_id', 'accommodations.id');

        $range = collect(config('catalog.price_ranges'))->firstWhere('key', $filters['price_range'] ?? null);
        if ($range !== null) {
            if ($range['min'] !== null) {
                $rooms->whereRaw("($rate) >= ?", [$range['min']]);
            }
            if ($range['max'] !== null) {
                $rooms->whereRaw("($rate) < ?", [$range['max']]);
            }
        }
        if (! empty($filters['guests'])) {
            $rooms->where('room_types.capacity', '>=', $filters['guests']);
        }

        $roomKeys = array_column(config('catalog.facilities.room'), 'key');
        $accommodationKeys = array_column(config('catalog.facilities.accommodation'), 'key');
        foreach ($filters['facilities'] ?? [] as $key) {
            if (in_array($key, $roomKeys, true)) {
                $rooms->whereJsonContains('room_types.facilities', $key);
            }
        }

        $priceFrom = (clone $rooms)->selectRaw("MIN($rate)");

        $query = Accommodation::query()
            ->select('accommodations.*')
            ->selectSub($priceFrom, 'price_from')
            ->with(['category:id,name', 'location:id,name'])
            ->where('status', Accommodation::STATUS_PUBLISHED)
            ->whereExists((clone $rooms)->select(DB::raw(1)));

        foreach ($filters['facilities'] ?? [] as $key) {
            if (in_array($key, $accommodationKeys, true)) {
                $query->whereJsonContains('accommodations.facilities', $key);
            }
        }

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

        $page = $query->paginate($filters['per_page'] ?? self::DEFAULT_PER_PAGE);

        $info = $dayType !== null
            ? collect(config('catalog.day_types'))->firstWhere('key', $dayType)
            : null;
        $page->getCollection()->each(fn (Accommodation $a) => $a->setAttribute('day_type_info', $info));

        return $page;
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
