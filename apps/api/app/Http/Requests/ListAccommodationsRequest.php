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
            'sort' => ['nullable', Rule::in(AccommodationCatalogQuery::SORTS)],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:'.AccommodationCatalogQuery::MAX_PER_PAGE],
        ];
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
            'sort.in' => 'Urutan tidak valid.',
            'page.integer' => 'Halaman tidak valid.',
            'page.min' => 'Halaman tidak valid.',
            'per_page.integer' => 'Jumlah per halaman tidak valid.',
            'per_page.min' => 'Jumlah per halaman minimal 1.',
            'per_page.max' => 'Jumlah per halaman maksimal 50.',
        ];
    }
}
