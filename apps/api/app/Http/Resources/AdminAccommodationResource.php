<?php

namespace App\Http\Resources;

use App\Models\Accommodation;
use App\Support\ImageUrl;
use App\Support\PublishRules;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\URL;

/** @mixin Accommodation */
class AdminAccommodationResource extends JsonResource
{
    public function __construct($resource, private bool $detail = false)
    {
        parent::__construct($resource);
    }

    public function toArray(Request $request): array
    {
        $item = [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'status' => $this->status,
            'status_label' => Accommodation::STATUS_LABELS[$this->status] ?? $this->status,
            'category' => $this->category ? ['id' => $this->category->id, 'name' => $this->category->name] : null,
            'location' => $this->location ? ['id' => $this->location->id, 'name' => $this->location->name] : null,
            'submitted_at' => $this->created_at?->toIso8601ZuluString(),
            'published_at' => $this->published_at?->toIso8601ZuluString(),
        ];
        if (! $this->detail) {
            return $item;
        }

        $terbit = $this->status === Accommodation::STATUS_PUBLISHED;
        $rooms = $this->roomTypes->sortBy('id');

        return $item + [
            'description' => $this->description,
            'address' => $this->address,
            'maps_url' => $this->maps_url,
            'contact_name' => $this->contact_name,
            'whatsapp_number' => $this->whatsapp_number,
            'facilities' => AccommodationDetailResource::facilities($this->facilities, 'accommodation'),
            'images' => self::images($this->images, 'accommodation', $this->id, $terbit),
            'photos' => self::photos($this->images, 'accommodation', $this->id, $terbit),
            'room_types' => $rooms->map(fn ($r) => [
                'id' => $r->id,
                'name' => $r->name,
                'capacity' => $r->capacity,
                'facilities' => AccommodationDetailResource::facilities($r->facilities, 'room'),
                'images' => self::images($r->images, 'room', $r->id, $terbit),
                'photos' => self::photos($r->images, 'room', $r->id, $terbit),
                'prices' => [
                    'weekday' => $r->price_weekday,
                    'weekend' => $r->price_weekend,
                    'holiday' => $r->price_holiday,
                ],
            ])->values()->all(),
            'rejection_reason' => $this->rejection_reason,
            'missing' => PublishRules::missing($this->resource),
        ];
    }

    /** @return list<string> */
    private static function images(mixed $paths, string $type, int $id, bool $terbit): array
    {
        return array_column(self::photos($paths, $type, $id, $terbit), 'url');
    }

    /** Kunci stabil foto: 12 hex pertama sha1(path). */
    public static function photoKey(string $path): string
    {
        return substr(sha1($path), 0, 12);
    }

    /** @return list<array{key: string, url: string}> urutan pertama = utama */
    public static function photos(mixed $paths, string $type, int $id, bool $terbit): array
    {
        if (! is_array($paths)) {
            return [];
        }
        $out = [];
        foreach (array_values($paths) as $n => $path) {
            if (! is_string($path) || $path === '') {
                continue;
            }
            $isUrl = (bool) preg_match('#^https?://#i', $path);
            $url = match (true) {
                $isUrl => $path,
                $terbit => ImageUrl::resolve($path),
                default => URL::temporarySignedRoute('admin.photo', now()->addMinutes(60), ['type' => $type, 'id' => $id, 'n' => $n, 'k' => self::photoKey($path)]),
            };
            if ($url !== null) {
                $out[] = ['key' => self::photoKey($path), 'url' => $url];
            }
        }

        return $out;
    }
}
