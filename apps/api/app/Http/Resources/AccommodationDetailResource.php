<?php

namespace App\Http\Resources;

use App\Models\Accommodation;
use App\Support\ImageUrl;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Accommodation */
class AccommodationDetailResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $rooms = $this->roomTypes;
        $prices = $rooms->flatMap(fn ($r) => [$r->price_weekday, $r->price_weekend, $r->price_holiday]);

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'description' => $this->description,
            'address' => $this->address,
            'maps_url' => $this->maps_url,
            'whatsapp_number' => $this->whatsapp_number,
            'category' => ['id' => $this->category->id, 'name' => $this->category->name],
            'location' => ['id' => $this->location->id, 'name' => $this->location->name],
            'facilities' => self::facilities($this->facilities, 'accommodation'),
            'images' => ImageUrl::all($this->images),
            'room_types' => $rooms->map(fn ($r) => [
                'id' => $r->id,
                'name' => $r->name,
                'capacity' => $r->capacity,
                'facilities' => self::facilities($r->facilities, 'room'),
                'images' => ImageUrl::all($r->images),
                'prices' => [
                    'weekday' => $r->price_weekday,
                    'weekend' => $r->price_weekend,
                    'holiday' => $r->price_holiday,
                ],
            ])->values()->all(),
            'price_from' => (int) $prices->min(),
            'updated_at' => $this->updated_at?->toJSON(),
        ];
    }

    /** @return list<array{key: string, label: string}> */
    private static function facilities(mixed $keys, string $group): array
    {
        $labels = collect(config("catalog.facilities.$group"))->pluck('label', 'key');

        return collect(is_array($keys) ? $keys : [])
            ->filter(fn ($k) => is_string($k) && $labels->has($k))
            ->map(fn ($k) => ['key' => $k, 'label' => $labels[$k]])
            ->values()
            ->all();
    }
}
