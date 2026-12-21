<?php

namespace App\Http\Requests\Admin;

use App\Http\Controllers\Admin\ReferenceController;
use Closure;
use Illuminate\Foundation\Http\FormRequest;

/** Nama kategori/kawasan: wajib, ≤ 100, unik tanpa beda huruf besar (spasi tepi dibuang oleh TrimStrings). */
class SaveReferenceRequest extends FormRequest
{
    /** 404 dicek sebelum validasi isian. */
    public function authorize(): bool
    {
        if ($this->route('id') !== null) {
            ReferenceController::find($this->route('type'), (int) $this->route('id'));
        }

        return true;
    }

    public function rules(): array
    {
        return ['name' => ['bail', 'required', 'string', 'max:100', function (string $attr, mixed $value, Closure $fail) {
            if (ReferenceController::nameTaken($this->route('type'), (string) $value, $this->route('id') !== null ? (int) $this->route('id') : null)) {
                $fail(ReferenceController::NAMA_DIPAKAI);
            }
        }]];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Nama wajib diisi.',
            'name.string' => 'Nama wajib diisi.',
            'name.max' => 'Nama maksimal 100 karakter.',
        ];
    }
}
