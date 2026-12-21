<?php

namespace App\Http\Requests\Admin;

use App\Http\Controllers\Admin\AccommodationController;
use Illuminate\Foundation\Http\FormRequest;

class RejectRequest extends FormRequest
{
    /** 404 lalu 409 dicek sebelum validasi isian. */
    public function authorize(): bool
    {
        AccommodationController::guard((int) $this->route('id'), AccommodationController::FROM['reject']);

        return true;
    }

    public function rules(): array
    {
        return ['reason' => ['nullable', 'string', 'max:500']];
    }

    public function messages(): array
    {
        return ['reason.*' => 'Alasan maksimal 500 karakter.'];
    }
}
