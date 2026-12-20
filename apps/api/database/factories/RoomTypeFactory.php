<?php

namespace Database\Factories;

use App\Models\Accommodation;
use App\Models\RoomType;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<RoomType> */
class RoomTypeFactory extends Factory
{
    public function definition(): array
    {
        return [
            'accommodation_id' => Accommodation::factory(),
            'name' => fake()->randomElement(['Standard', 'Deluxe', 'Family']),
            'capacity' => 2,
            'price_weekday' => 300000,
            'price_weekend' => 400000,
            'price_holiday' => 500000,
            'facilities' => ['ac'],
            'images' => [],
        ];
    }
}
