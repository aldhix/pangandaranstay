<?php

/** Satu sumber opsi katalog: dipakai /api/catalog/options dan validasi filter. */
return [
    'facilities' => [
        'accommodation' => [
            ['key' => 'wifi', 'label' => 'Wi-Fi'],
            ['key' => 'parking', 'label' => 'Parkir'],
            ['key' => 'pool', 'label' => 'Kolam renang'],
            ['key' => 'restaurant', 'label' => 'Restoran'],
            ['key' => 'beach_access', 'label' => 'Akses pantai'],
        ],
        'room' => [
            ['key' => 'ac', 'label' => 'AC'],
            ['key' => 'tv', 'label' => 'TV'],
            ['key' => 'private_bathroom', 'label' => 'Kamar mandi dalam'],
            ['key' => 'hot_water', 'label' => 'Air panas'],
            ['key' => 'bed', 'label' => 'Tempat tidur'],
        ],
    ],

    // min inklusif, max eksklusif; null = tanpa batas.
    'price_ranges' => [
        ['key' => 'lt300', 'label' => '< 300rb', 'min' => null, 'max' => 300000],
        ['key' => '300_500', 'label' => '300–500rb', 'min' => 300000, 'max' => 500000],
        ['key' => '500_1000', 'label' => '500rb–1jt', 'min' => 500000, 'max' => 1000000],
        ['key' => 'gt1000', 'label' => '≥ 1jt', 'min' => 1000000, 'max' => null],
    ],

    'day_types' => [
        ['key' => 'weekday', 'label' => 'Weekday'],
        ['key' => 'weekend', 'label' => 'Weekend'],
        ['key' => 'holiday', 'label' => 'Libur'],
    ],
];
