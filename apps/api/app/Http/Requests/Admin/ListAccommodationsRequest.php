<?php

namespace App\Http\Requests\Admin;

use App\Models\Accommodation;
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
            'status' => ['nullable', 'string', Rule::in([...array_keys(Accommodation::STATUS_LABELS), 'all'])],
            'search' => ['nullable', 'string', 'max:100'],
            'category' => ['nullable', 'integer', 'min:1'],
            'location' => ['nullable', 'integer', 'min:1'],
            'page' => ['nullable', 'integer', 'min:1'],
        ];
    }

    public function messages(): array
    {
        return [
            'status.*' => 'Status tidak dikenal.',
            'search.*' => 'Kata cari maksimal 100 karakter.',
            'category.*' => 'Kategori tidak valid.',
            'location.*' => 'Kawasan tidak valid.',
            'page.*' => 'Halaman tidak valid.',
        ];
    }
}
