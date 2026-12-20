<?php

namespace App\Http\Requests;

use App\Queries\AccommodationCatalogQuery;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ListAccommodationsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'q' => ['nullable', 'string', 'max:100'],
            'category_id' => ['nullable', 'integer', 'min:1'],
            'location_id' => ['nullable', 'integer', 'min:1'],
            'day_type' => ['nullable', Rule::in(array_column(config('catalog.day_types'), 'key'))],
            'price_range' => ['nullable', Rule::in(array_column(config('catalog.price_ranges'), 'key'))],
            'guests' => ['nullable', 'integer', 'min:1', 'max:20'],
            'facilities' => ['bail', 'nullable', 'string', function (string $attribute, mixed $value, \Closure $fail) {
                $valid = AccommodationCatalogQuery::facilityKeys();
                foreach (self::splitFacilities($value) as $key) {
                    if (! in_array($key, $valid, true)) {
                        $fail('Fasilitas tidak dikenal.');

                        return;
                    }
                }
            }],
            'sort' => ['nullable', Rule::in(AccommodationCatalogQuery::SORTS)],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:'.AccommodationCatalogQuery::MAX_PER_PAGE],
        ];
    }

    /** @return list<string> */
    public static function splitFacilities(string $value): array
    {
        return array_values(array_unique(array_filter(array_map('trim', explode(',', $value)), fn ($k) => $k !== '')));
    }

    /** Hasil validasi: `facilities` jadi daftar kunci. */
    public function validated($key = null, $default = null)
    {
        $data = parent::validated();
        if (isset($data['facilities'])) {
            $data['facilities'] = self::splitFacilities($data['facilities']);
        }

        return $key === null ? $data : data_get($data, $key, $default);
    }

    public function messages(): array
    {
        return [
            'q.string' => 'Kata kunci tidak valid.',
            'q.max' => 'Kata kunci maksimal 100 karakter.',
            'category_id.integer' => 'Kategori tidak valid.',
            'category_id.min' => 'Kategori tidak valid.',
            'location_id.integer' => 'Kawasan tidak valid.',
            'location_id.min' => 'Kawasan tidak valid.',
            'day_type.in' => 'Jenis hari tidak valid.',
            'price_range.in' => 'Rentang harga tidak valid.',
            'guests.integer' => 'Jumlah tamu 1 sampai 20.',
            'guests.min' => 'Jumlah tamu 1 sampai 20.',
            'guests.max' => 'Jumlah tamu 1 sampai 20.',
            'facilities.string' => 'Fasilitas tidak dikenal.',
            'sort.in' => 'Urutan tidak valid.',
            'page.integer' => 'Halaman tidak valid.',
            'page.min' => 'Halaman tidak valid.',
            'per_page.integer' => 'Jumlah per halaman tidak valid.',
            'per_page.min' => 'Jumlah per halaman minimal 1.',
            'per_page.max' => 'Jumlah per halaman maksimal 50.',
        ];
    }
}
