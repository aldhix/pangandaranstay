<?php

namespace App\Http\Requests;

use App\Services\TurnstileVerifier;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreSubmissionRequest extends FormRequest
{
    public const MAX_IMAGES = 8;

    public const MAX_ROOM_TYPES = 5;

    public const MAX_ROOM_IMAGES = 2;

    public const MAX_IMAGE_KB = 5120;

    public const MIN_PRICE = 10000;

    public function authorize(): bool
    {
        return true;
    }

    /** 08…, 628…, +628… (spasi/strip boleh) → 628…; selain itu dibiarkan agar gagal di rules. */
    protected function prepareForValidation(): void
    {
        $wa = $this->input('whatsapp_number');
        if (is_string($wa)) {
            $this->merge(['whatsapp_number' => self::normalizeWhatsapp($wa)]);
        }
    }

    public static function normalizeWhatsapp(string $wa): string
    {
        $clean = preg_replace('/[\s-]+/', '', $wa);
        if (preg_match('/^(?:\+62|62|0)(8\d+)$/', $clean, $m)) {
            $clean = '62'.$m[1];
        }

        return $clean;
    }

    public function rules(): array
    {
        $image = ['file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:'.self::MAX_IMAGE_KB];

        return [
            'contact_name' => ['required', 'string', 'min:2', 'max:100'],
            'whatsapp_number' => ['required', 'string', 'regex:/^628\d{7,12}$/'],
            'name' => ['required', 'string', 'min:3', 'max:150'],
            'description' => ['required', 'string', 'min:20', 'max:1000'],
            'address' => ['required', 'string', 'min:5', 'max:300'],
            'category_id' => ['required', 'integer', Rule::exists('categories', 'id')],
            'location_id' => ['required', 'integer', Rule::exists('locations', 'id')],
            'maps_url' => ['required', 'string', 'max:500', function (string $attribute, mixed $value, \Closure $fail) {
                if (! self::isGoogleMapsUrl($value)) {
                    $fail('Link Google Maps tidak valid.');
                }
            }],
            'facilities' => ['nullable', 'array'],
            'facilities.*' => ['string', Rule::in(array_column(config('catalog.facilities.accommodation'), 'key'))],
            'images' => ['required', 'array', 'min:1', 'max:'.self::MAX_IMAGES],
            'images.*' => ['required', ...$image],
            'room_types' => ['required', 'array', 'min:1', 'max:'.self::MAX_ROOM_TYPES],
            'room_types.*.name' => ['required', 'string', 'min:2', 'max:100'],
            'room_types.*.capacity' => ['required', 'integer', 'min:1', 'max:20'],
            'room_types.*.price_weekday' => ['required', 'integer', 'min:'.self::MIN_PRICE],
            'room_types.*.price_weekend' => ['required', 'integer', 'min:'.self::MIN_PRICE],
            'room_types.*.price_holiday' => ['required', 'integer', 'min:'.self::MIN_PRICE],
            'room_types.*.facilities' => ['nullable', 'array'],
            'room_types.*.facilities.*' => ['string', Rule::in(array_column(config('catalog.facilities.room'), 'key'))],
            'room_types.*.images' => ['nullable', 'array', 'max:'.self::MAX_ROOM_IMAGES],
            'room_types.*.images.*' => ['required', ...$image],
            'consent' => ['required', 'accepted'],
            'turnstile_token' => ['required', 'string', 'max:2048'],
        ];
    }

    /** Turnstile dicek terakhir, hanya bila isian lain sudah valid. */
    public function after(): array
    {
        return [function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }
            if (! app(TurnstileVerifier::class)->verify((string) $this->input('turnstile_token'), $this->ip())) {
                $validator->errors()->add('turnstile_token', 'Verifikasi anti-spam gagal, coba lagi.');
            }
        }];
    }

    public static function isGoogleMapsUrl(mixed $value): bool
    {
        if (! is_string($value)) {
            return false;
        }
        $parts = parse_url($value);
        if (! $parts || strtolower($parts['scheme'] ?? '') !== 'https' || empty($parts['host'])) {
            return false;
        }
        $host = strtolower($parts['host']);

        return (bool) preg_match('/(^|\.)(google\.(com|co\.id|[a-z]{2,3})|goo\.gl)$/', $host);
    }

    public function messages(): array
    {
        return [
            'required' => 'Isian ini wajib diisi.',
            'contact_name.min' => 'Nama penanggung jawab minimal 2 karakter.',
            'contact_name.max' => 'Nama penanggung jawab maksimal 100 karakter.',
            'whatsapp_number.required' => 'Nomor WhatsApp wajib diisi.',
            'whatsapp_number.regex' => 'Nomor WhatsApp tidak valid.',
            'whatsapp_number.string' => 'Nomor WhatsApp tidak valid.',
            'name.min' => 'Nama penginapan minimal 3 karakter.',
            'name.max' => 'Nama penginapan maksimal 150 karakter.',
            'description.min' => 'Deskripsi minimal 20 karakter.',
            'description.max' => 'Deskripsi maksimal 1000 karakter.',
            'address.min' => 'Alamat minimal 5 karakter.',
            'address.max' => 'Alamat maksimal 300 karakter.',
            'category_id.*' => 'Kategori tidak valid.',
            'location_id.*' => 'Kawasan tidak valid.',
            'maps_url.max' => 'Link Google Maps terlalu panjang.',
            'facilities.*' => 'Fasilitas tidak dikenal.',
            'images.required' => 'Unggah minimal 1 foto penginapan.',
            'images.min' => 'Unggah minimal 1 foto penginapan.',
            'images.max' => 'Foto penginapan maksimal '.self::MAX_IMAGES.'.',
            'images.array' => 'Foto penginapan tidak valid.',
            'images.*.file' => 'Foto tidak valid.',
            'images.*.image' => 'Foto harus berformat JPG, PNG, atau WebP.',
            'images.*.mimes' => 'Foto harus berformat JPG, PNG, atau WebP.',
            'images.*.max' => 'Ukuran foto maksimal 5 MB.',
            'images.*.uploaded' => 'Foto gagal diunggah, coba lagi.',
            'room_types.required' => 'Tambahkan minimal 1 tipe kamar.',
            'room_types.min' => 'Tambahkan minimal 1 tipe kamar.',
            'room_types.max' => 'Tipe kamar maksimal '.self::MAX_ROOM_TYPES.'.',
            'room_types.array' => 'Tipe kamar tidak valid.',
            'room_types.*.name.min' => 'Nama tipe kamar minimal 2 karakter.',
            'room_types.*.name.max' => 'Nama tipe kamar maksimal 100 karakter.',
            'room_types.*.capacity.*' => 'Kapasitas 1 sampai 20 orang.',
            'room_types.*.price_weekday.*' => 'Tarif minimal Rp 10.000.',
            'room_types.*.price_weekend.*' => 'Tarif minimal Rp 10.000.',
            'room_types.*.price_holiday.*' => 'Tarif minimal Rp 10.000.',
            'room_types.*.facilities.*' => 'Fasilitas kamar tidak dikenal.',
            'room_types.*.images.max' => 'Foto per tipe kamar maksimal '.self::MAX_ROOM_IMAGES.'.',
            'room_types.*.images.*.image' => 'Foto harus berformat JPG, PNG, atau WebP.',
            'room_types.*.images.*.mimes' => 'Foto harus berformat JPG, PNG, atau WebP.',
            'room_types.*.images.*.max' => 'Ukuran foto maksimal 5 MB.',
            'room_types.*.images.*.file' => 'Foto tidak valid.',
            'room_types.*.images.*.uploaded' => 'Foto gagal diunggah, coba lagi.',
            'consent.required' => 'Anda harus menyetujui pernyataan.',
            'consent.accepted' => 'Anda harus menyetujui pernyataan.',
            'turnstile_token.required' => 'Verifikasi anti-spam gagal, coba lagi.',
            'turnstile_token.*' => 'Verifikasi anti-spam gagal, coba lagi.',
        ];
    }
}
