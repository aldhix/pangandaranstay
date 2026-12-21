<?php

namespace App\Http\Requests\Admin;

use App\Services\PhotoManager;
use Illuminate\Foundation\Http\FormRequest;

class UploadPhotoRequest extends FormRequest
{
    /** 404 sebelum validasi. */
    public function authorize(): bool
    {
        PhotoManager::ensureExists((int) $this->route('id'), $this->route('roomId') === null ? null : (int) $this->route('roomId'));

        return true;
    }

    public function rules(): array
    {
        return ['photo' => ['required', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120']];
    }

    public function messages(): array
    {
        return [
            'photo.required' => 'Pilih foto dulu.',
            'photo.file' => 'Format harus JPG, PNG, atau WebP.',
            'photo.image' => 'Format harus JPG, PNG, atau WebP.',
            'photo.mimes' => 'Format harus JPG, PNG, atau WebP.',
            'photo.max' => 'Ukuran maksimal 5 MB.',
            'photo.uploaded' => 'Ukuran maksimal 5 MB.',
        ];
    }
}
