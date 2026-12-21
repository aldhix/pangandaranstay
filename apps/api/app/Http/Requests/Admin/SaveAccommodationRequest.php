<?php

namespace App\Http\Requests\Admin;

use App\Http\Controllers\Admin\AccommodationController;
use App\Http\Requests\StoreSubmissionRequest;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Tambah (POST) dan ubah (PUT) penginapan oleh admin; isian boleh belum lengkap. */
class SaveAccommodationRequest extends FormRequest
{
    /** PUT: 404 dicek sebelum validasi. */
    public function authorize(): bool
    {
        if ($this->route('id') !== null) {
            AccommodationController::find((int) $this->route('id'));
        }

        return true;
    }

    /** String kosong → null; WA dinormalkan (aturan F06). */
    protected function prepareForValidation(): void
    {
        $blank = fn (mixed $v): mixed => is_string($v) && trim($v) === '' ? null : $v;
        $in = $this->all();
        foreach (['description', 'address', 'maps_url', 'contact_name', 'whatsapp_number'] as $k) {
            if (array_key_exists($k, $in)) {
                $in[$k] = $blank($in[$k]);
            }
        }
        if (is_string($in['whatsapp_number'] ?? null)) {
            $in['whatsapp_number'] = StoreSubmissionRequest::normalizeWhatsapp($in['whatsapp_number']);
        }
        if (is_array($in['room_types'] ?? null)) {
            foreach ($in['room_types'] as $i => $room) {
                if (is_array($room)) {
                    $in['room_types'][$i] = array_map($blank, $room);
                }
            }
        }
        $this->replace($in);
    }

    public function rules(): array
    {
        $id = (int) $this->route('id');

        return [
            'name' => ['required', 'string', 'min:3', 'max:150'],
            'category_id' => ['required', 'integer', Rule::exists('categories', 'id')],
            'location_id' => ['required', 'integer', Rule::exists('locations', 'id')],
            'description' => ['nullable', 'string', 'max:1000'],
            'address' => ['nullable', 'string', 'max:300'],
            'maps_url' => ['nullable', 'string', 'max:500', function (string $attribute, mixed $value, \Closure $fail) {
                if (! StoreSubmissionRequest::isGoogleMapsUrl($value)) {
                    $fail('Link Google Maps tidak valid.');
                }
            }],
            'contact_name' => ['nullable', 'string', 'max:100'],
            'whatsapp_number' => ['nullable', 'string', 'regex:/^628\d{7,12}$/'],
            'facilities' => ['nullable', 'array'],
            'facilities.*' => ['string', Rule::in(array_column(config('catalog.facilities.accommodation'), 'key'))],
            'room_types' => ['required', 'array', 'min:1', 'max:'.StoreSubmissionRequest::MAX_ROOM_TYPES],
            'room_types.*' => ['array'],
            'room_types.*.id' => ['nullable', 'integer', Rule::exists('room_types', 'id')->where('accommodation_id', $id)],
            'room_types.*.name' => ['required', 'string', 'min:2', 'max:100'],
            'room_types.*.capacity' => ['nullable', 'integer', 'min:1', 'max:20'],
            'room_types.*.price_weekday' => ['nullable', 'integer', 'min:'.StoreSubmissionRequest::MIN_PRICE],
            'room_types.*.price_weekend' => ['nullable', 'integer', 'min:'.StoreSubmissionRequest::MIN_PRICE],
            'room_types.*.price_holiday' => ['nullable', 'integer', 'min:'.StoreSubmissionRequest::MIN_PRICE],
            'room_types.*.facilities' => ['nullable', 'array'],
            'room_types.*.facilities.*' => ['string', Rule::in(array_column(config('catalog.facilities.room'), 'key'))],
        ];
    }

    public function messages(): array
    {
        return [
            'required' => 'Isian ini wajib diisi.',
            'name.min' => 'Nama penginapan minimal 3 karakter.',
            'name.max' => 'Nama penginapan maksimal 150 karakter.',
            'category_id.*' => 'Kategori tidak valid.',
            'location_id.*' => 'Kawasan tidak valid.',
            'description.*' => 'Deskripsi maksimal 1000 karakter.',
            'address.*' => 'Alamat maksimal 300 karakter.',
            'maps_url.max' => 'Link Google Maps terlalu panjang.',
            'maps_url.string' => 'Link Google Maps tidak valid.',
            'contact_name.*' => 'Nama penanggung jawab maksimal 100 karakter.',
            'whatsapp_number.*' => 'Nomor WhatsApp tidak valid.',
            'facilities.*' => 'Fasilitas tidak dikenal.',
            'room_types.required' => 'Tambahkan minimal 1 tipe kamar.',
            'room_types.min' => 'Tambahkan minimal 1 tipe kamar.',
            'room_types.max' => 'Tipe kamar maksimal '.StoreSubmissionRequest::MAX_ROOM_TYPES.'.',
            'room_types.array' => 'Tipe kamar tidak valid.',
            'room_types.*.array' => 'Tipe kamar tidak valid.',
            'room_types.*.id.*' => 'Tipe kamar tidak valid.',
            'room_types.*.name.min' => 'Nama tipe kamar minimal 2 karakter.',
            'room_types.*.name.max' => 'Nama tipe kamar maksimal 100 karakter.',
            'room_types.*.capacity.*' => 'Kapasitas 1 sampai 20 orang.',
            'room_types.*.price_weekday.*' => 'Tarif minimal Rp10.000.',
            'room_types.*.price_weekend.*' => 'Tarif minimal Rp10.000.',
            'room_types.*.price_holiday.*' => 'Tarif minimal Rp10.000.',
            'room_types.*.facilities.*' => 'Fasilitas kamar tidak dikenal.',
        ];
    }
}
