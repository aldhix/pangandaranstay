<?php

namespace Database\Seeders;

use App\Models\Accommodation;
use App\Models\Category;
use App\Models\Location;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class CatalogSeeder extends Seeder
{
    private const CATEGORIES = ['Hotel', 'Villa', 'Homestay', 'Resort', 'Guest House'];

    private const LOCATIONS = ['Pantai Pangandaran', 'Batu Karas', 'Madasari', 'Green Canyon', 'Cikembulan'];

    private const PHOTOS = [1011, 1015, 1016, 1018, 1039, 1043, 1044, 1050, 1053, 128, 142, 164, 188, 211, 28, 37, 47, 49, 54, 58];

    /** [nama, kategori, kawasan, tarif weekday, status] */
    private const ITEMS = [
        ['Hotel Surya Pantai', 'Hotel', 'Pantai Pangandaran', 450000],
        ['Hotel Mutiara Laut', 'Hotel', 'Pantai Pangandaran', 380000],
        ['Hotel Karang Nirwana', 'Hotel', 'Pantai Pangandaran', 520000],
        ['Villa Senja Batu Karas', 'Villa', 'Batu Karas', 750000],
        ['Villa Ombak Biru', 'Villa', 'Batu Karas', 680000],
        ['Villa Cikembulan Asri', 'Villa', 'Cikembulan', 600000],
        ['Homestay Bu Ratna', 'Homestay', 'Pantai Pangandaran', 250000],
        ['Homestay Pak Dedi', 'Homestay', 'Batu Karas', 220000],
        ['Homestay Teduh Madasari', 'Homestay', 'Madasari', 200000],
        ['Homestay Canyon Indah', 'Homestay', 'Green Canyon', 230000],
        ['Resort Pelangi Pangandaran', 'Resort', 'Pantai Pangandaran', 950000],
        ['Resort Tirta Samudra', 'Resort', 'Madasari', 880000],
        ['Resort Karang Tengah', 'Resort', 'Batu Karas', 820000],
        ['Guest House Mawar', 'Guest House', 'Pantai Pangandaran', 300000],
        ['Guest House Cempaka', 'Guest House', 'Green Canyon', 270000],
        ['Guest House Pasir Putih', 'Guest House', 'Madasari', 260000],
        ['Hotel Citra Batu Karas', 'Hotel', 'Batu Karas', 410000],
        ['Villa Bukit Madasari', 'Villa', 'Madasari', 700000],
        ['Homestay Sawah Cikembulan', 'Homestay', 'Cikembulan', 210000],
        ['Guest House Sungai Cijulang', 'Guest House', 'Green Canyon', 280000],
    ];

    public function run(): void
    {
        $categories = [];
        foreach (self::CATEGORIES as $name) {
            $categories[$name] = Category::firstOrCreate(['name' => $name]);
        }
        $locations = [];
        foreach (self::LOCATIONS as $name) {
            $locations[$name] = Location::firstOrCreate(['name' => $name]);
        }

        foreach (self::ITEMS as $i => [$name, $category, $location, $base]) {
            $this->seedAccommodation($name, $categories[$category], $locations[$location], $base, $i, Accommodation::STATUS_PUBLISHED);
        }

        $this->seedAccommodation('Villa Draft Contoh', $categories['Villa'], $locations['Batu Karas'], 500000, 3, Accommodation::STATUS_DRAFT);
        $this->seedAccommodation('Hotel Menunggu Contoh', $categories['Hotel'], $locations['Madasari'], 400000, 5, Accommodation::STATUS_PENDING);
    }

    private function seedAccommodation(string $name, Category $category, Location $location, int $base, int $i, string $status): void
    {
        $slug = Str::slug($name);
        $photo = fn (int $k) => 'https://picsum.photos/id/'.self::PHOTOS[($i + $k) % count(self::PHOTOS)].'/800/600';

        $accommodation = Accommodation::firstOrCreate(['slug' => $slug], [
            'category_id' => $category->id,
            'location_id' => $location->id,
            'name' => $name,
            'description' => "$name menawarkan kamar nyaman dekat objek wisata di {$location->name}, cocok untuk liburan keluarga.",
            'address' => "Jl. Raya {$location->name} No. ".($i + 1).', Pangandaran, Jawa Barat',
            'maps_url' => 'https://maps.google.com/?q='.urlencode("$name {$location->name}"),
            'facilities' => array_slice(['wifi', 'parking', 'restaurant', 'pool', 'beach_access'], 0, 2 + ($i % 4)),
            'images' => [$photo(0), $photo(1), $photo(2)],
            'contact_name' => 'Pengelola '.$name,
            'whatsapp_number' => '62812345'.str_pad((string) (1000 + $i), 5, '0', STR_PAD_LEFT),
            'status' => $status,
            'published_at' => $status === Accommodation::STATUS_PUBLISHED ? now() : null,
        ]);

        $tipe = [
            ['Standard', 2, $base, 1.2, 1.5],
            ['Deluxe', 3, $base * 1.4, 1.2, 1.5],
            ['Family', 5, $base * 2, 1.2, 1.5],
        ];
        foreach (array_slice($tipe, 0, 1 + ($i % 3)) as [$roomName, $capacity, $weekday, $weekendX, $holidayX]) {
            $accommodation->roomTypes()->firstOrCreate(['name' => $roomName], [
                'capacity' => $capacity,
                'price_weekday' => (int) $weekday,
                'price_weekend' => (int) round($weekday * $weekendX, -3),
                'price_holiday' => (int) round($weekday * $holidayX, -3),
                'facilities' => array_slice(['ac', 'private_bathroom', 'tv', 'hot_water', 'bed'], 0, 2 + ($i % 4)),
                'images' => [],
            ]);
        }
    }
}
