# F11 Kelola penginapan + tipe kamar + fasilitas, draft — plan

Estimasi: Claude ±120 menit · Anda ±20 menit · kuota berat · jalur fitur · PRD §4.2, §5, §6.4–6.5, §7
Pengerjaan: subagen `frontend` (4a), `backend` + `frontend` paralel (4c) · Tahap 1 = 4a · Tahap 2 = 4b–4c + review · UI disetujui: 842a0c8

## Layar
- `/admin/penginapan/baru` + `/:id/ubah`: wizard 5 langkah (Info dasar · Lokasi & kontak · Fasilitas · Tipe kamar · Periksa & simpan), komponen `components/wizard` dipakai ulang, tanpa foto/Turnstile; mode ubah: langkah bisa dipilih bebas.
- `/admin/penginapan`: tombol "+ Tambah penginapan"; `/admin/penginapan/:id`: tombol "Ubah" + menu ⋮ "Hapus" (dialog konfirmasi).

## Kriteria terima
- ☐ Tambah → tersimpan sebagai Draft, lalu terbuka di halaman tinjau; isian salah → pesan di langkahnya.
- ☐ Ubah semua status: data tampil terisi, status tidak berubah; tipe kamar bisa ditambah/dihapus (min. 1).
- ☐ Terbit + jadi tidak lengkap → simpan ditolak "Belum lengkap: … Lengkapi dulu atau tarik ke draft."; data lama tetap.
- ☐ Publikasikan mensyaratkan **setiap** tipe kamar lengkap (kapasitas + 3 tarif); draft boleh belum lengkap.
- ☐ Hapus (konfirmasi) → penginapan, tipe kamar, dan fotonya hilang; kembali ke daftar.

## Contoh kasus · Kasus uji
- Draft tanpa Maps dan tarif kosong → simpan OK; Publikasikan → 422 "Belum lengkap".
- WA `0812…` → disimpan `62812…`; Maps bukan URL → 422; kapasitas 0/tarif negatif → 422.
- 401 tanpa token; id tak ada → 404 (sebelum 422); klik ganda Simpan → 1 permintaan; pindah langkah tidak menghapus isian.

Test UI: `e2e/kelola-penginapan.spec.ts` (tambah draft, ubah terbit ditolak, hapus, skeleton mode ubah).

## Task
1. frontend (4a): `pages/admin/FormPenginapan.tsx` + data tiruan lewat `src/api/admin.ts`, tombol Tambah/Ubah/Hapus, route, test render. Tunggu `setuju`.
2. sesi utama (4b): Kontrak API di bawah, dari data tiruan.
3. backend (4c): store/update/destroy di `Admin/AccommodationController`, `SaveAccommodationRequest`, sinkron tipe kamar, syarat publish setiap kamar lengkap, hapus foto storage, Feature test.
4. frontend (4c, paralel): sambung API, hapus data tiruan, tipe di `types/api.ts`, test + e2e.

## Catatan review (SARAN, belum dikerjakan)
- Tipe `TipeKamar`/`TarifHari` boleh null juga di katalog publik → pisahkan `TipeKamarAdmin` saat disentuh.
- Test Daftar "422 dari server" sesekali timeout 5 dtk (lulus saat diulang).

## Kontrak API
Prefix `/api/admin`, Bearer Sanctum; 401 `{ "message": "Unauthenticated." }`; 404 `{ "message": "Penginapan tidak ditemukan." }` (sebelum 422).
Isi form = `GET /accommodations/{id}` (F08, tanpa endpoint baru); `room_types[].capacity` dan `prices.*` boleh `null` (draft).
`POST /accommodations` → 201 · `PUT /accommodations/{id}` → 200; keduanya mengembalikan detail F08 `{ "data": { … } }`.
Body: `{ "name": "Hotel Pasir Putih", "category_id": 1, "location_id": 1, "description": "…" | null, "address": "…" | null, "maps_url": "https://maps.app.goo.gl/abc" | null, "contact_name": "Bu Rina" | null, "whatsapp_number": "081234567890" | null, "facilities": ["wifi"], "room_types": [ { "id": 7 | null, "name": "Deluxe", "capacity": 2 | null, "price_weekday": 450000 | null, "price_weekend": 600000 | null, "price_holiday": 750000 | null, "facilities": ["ac"] } ] }`
Aturan: name 3–150; category/location ada; description ≤ 1000; address ≤ 300; maps_url Google Maps; contact_name ≤ 100; WA dinormalkan `628…` (aturan F06); fasilitas dari `config('catalog.facilities')`; room_types 1–5, name 2–100, capacity 1–20, harga ≥ 10000. String kosong = `null`.
POST → status `draft`, slug dari nama (unik). PUT → status + slug tetap; kamar dengan `id` milik penginapan ini diubah, tanpa `id` ditambah, yang tidak dikirim dihapus (fotonya dibersihkan); `id` milik penginapan lain → 422.
`published` + hasil tidak lengkap (`PublishRules`) → transaksi batal, 422 `{ "message": "Belum lengkap: Tautan Google Maps. Lengkapi dulu atau tarik ke draft.", "errors": { "missing": ["Tautan Google Maps"] } }`.
`PublishRules`: butir kamar jadi "Setiap tipe kamar lengkap (kapasitas + 3 tarif)" (min. 1 kamar dan semua lengkap); berlaku juga untuk Publikasikan.
422 isian: `{ "message": "Link Google Maps tidak valid.", "errors": { "maps_url": ["Link Google Maps tidak valid."], "room_types.0.price_weekday": ["Tarif minimal Rp10.000."] } }` → web memetakan ke isian di langkahnya.
`DELETE /accommodations/{id}` → 204 tanpa isi; tipe kamar ikut terhapus, semua foto (privat + publik) dibersihkan.
Migrasi: `room_types.capacity` + 3 harga jadi nullable.
