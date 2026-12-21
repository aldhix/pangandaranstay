<?php

namespace App\Http\Requests\Admin;

use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\ValidationException;

class LoginRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'max:255'],
            'password' => ['required', 'string', 'max:255'],
        ];
    }

    /** Semua kesalahan isian = satu pesan di `email` (kontrak F07). */
    protected function failedValidation(Validator $validator): never
    {
        throw ValidationException::withMessages(['email' => 'Isi email dan password.']);
    }

    public function emailBersih(): string
    {
        return strtolower(trim($this->string('email')->value()));
    }
}
