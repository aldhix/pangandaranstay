<?php

namespace Database\Factories;

use App\Models\Accommodation;
use App\Models\Category;
use App\Models\Location;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Accommodation> */
class AccommodationFactory extends Factory
{
    public function definition(): array
    {
        $name = fake()->unique()->words(3, true);

        return [
            'category_id' => Category::factory(),
            'location_id' => Location::factory(),
            'name' => $name,
            'slug' => Str::slug($name).'-'.fake()->unique()->numberBetween(1, 999999),
            'description' => fake()->paragraph(),
            'address' => fake()->address(),
            'maps_url' => 'https://maps.google.com/?q='.fake()->numberBetween(1, 9999),
            'facilities' => ['wifi', 'parking'],
            'images' => ['https://picsum.photos/id/1011/800/600'],
            'contact_name' => fake()->name(),
            'whatsapp_number' => '6281234567890',
            'status' => Accommodation::STATUS_PUBLISHED,
            'published_at' => now(),
        ];
    }

    public function status(string $status): static
    {
        return $this->state(['status' => $status]);
    }
}
