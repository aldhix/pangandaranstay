<?php

namespace App\Support;

use App\Http\Requests\StoreSubmissionRequest;
use App\Models\Accommodation;

/** Syarat terbit (PRD §7): daftar yang masih kurang, urutan tetap. */
class PublishRules
{
    /** @return list<string> */
    public static function missing(Accommodation $a): array
    {
        $a->loadMissing('roomTypes');
        $missing = [];
        $isi = fn (mixed $v): bool => is_string($v) && trim($v) !== '';

        if (! $isi($a->name)) {
            $missing[] = 'Nama';
        }
        if (! $a->category_id) {
            $missing[] = 'Kategori';
        }
        if (! $a->location_id) {
            $missing[] = 'Kawasan';
        }
        if (! $isi($a->description)) {
            $missing[] = 'Deskripsi';
        }
        if (! $isi($a->address)) {
            $missing[] = 'Alamat';
        }
        if (! is_string($a->whatsapp_number) || ! preg_match('/^628\d{7,12}$/', $a->whatsapp_number)) {
            $missing[] = 'Nomor WhatsApp';
        }
        if (! StoreSubmissionRequest::isGoogleMapsUrl($a->maps_url)) {
            $missing[] = 'Tautan Google Maps';
        }
        if (! is_array($a->images) || $a->images === []) {
            $missing[] = 'Minimal 1 foto penginapan';
        }
        $kamarLengkap = $a->roomTypes->isNotEmpty() && $a->roomTypes->every(fn ($r) => $r->capacity > 0
            && $r->price_weekday > 0 && $r->price_weekend > 0 && $r->price_holiday > 0);
        if (! $kamarLengkap) {
            $missing[] = 'Setiap tipe kamar lengkap (kapasitas + 3 tarif)';
        }

        return $missing;
    }
}
