<?php

namespace App\Http\Requests\Admin;

use App\Services\PhotoManager;
use Illuminate\Foundation\Http\FormRequest;

class OrderPhotosRequest extends FormRequest
{
    /** 404 sebelum validasi. */
    public function authorize(): bool
    {
        PhotoManager::ensureExists((int) $this->route('id'), $this->route('roomId') === null ? null : (int) $this->route('roomId'));

        return true;
    }

    public function rules(): array
    {
        return ['keys' => ['required', 'array', 'max:'.PhotoManager::MAX_PHOTOS], 'keys.*' => ['required', 'string']];
    }

    public function messages(): array
    {
        return ['keys.*' => 'Urutan foto tidak sesuai.'];
    }
}
