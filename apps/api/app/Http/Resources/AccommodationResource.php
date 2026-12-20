<?php

namespace App\Http\Resources;

use App\Models\Accommodation;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

/** @mixin Accommodation */
class AccommodationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'category' => ['id' => $this->category->id, 'name' => $this->category->name],
            'location' => ['id' => $this->location->id, 'name' => $this->location->name],
            'image' => $this->imageUrl(),
            'price_from' => (int) $this->price_from,
            'updated_at' => $this->updated_at?->toJSON(),
            'day_type' => $this->resource->getAttribute('day_type_info'),
        ];
    }

    private function imageUrl(): ?string
    {
        $first = $this->images[0] ?? null;
        if (! is_string($first) || $first === '') {
            return null;
        }

        return preg_match('#^https?://#i', $first) ? $first : Storage::disk('public')->url($first);
    }
}
