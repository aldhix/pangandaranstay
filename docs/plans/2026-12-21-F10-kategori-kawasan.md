# F10 Kelola kategori dan kawasan — plan

Estimasi: Claude ±60 menit · Anda ±15 menit · kuota sedang · jalur fitur · PRD §4.2, §6.2–6.3, §7
Pengerjaan: sesi utama · UI disetujui: b39c1c4

## Layar
- `/admin/kategori-kawasan`: menu sidebar baru, tab Kategori | Kawasan; cari, + Tambah, tabel Nama · Dipakai · Ubah/Hapus; dialog Nama; dialog konfirmasi hapus.

## Kriteria terima
- ☐ Tambah dan ubah lewat dialog; nama kosong/kembar → pesan di bawah isian; daftar langsung diperbarui.
- ☐ Hapus (konfirmasi) bila tidak dipakai; dipakai → tombol nonaktif + tooltip "Masih dipakai N penginapan".
- ☐ Kotak cari menyaring per tab (di API); skeleton saat memuat; "Belum ada data" bila kosong.
- ☐ Perubahan langsung terlihat di pilihan filter katalog publik.

## Contoh kasus · Kasus uji
- Bila "Villa" dipakai 1 penginapan (status apa pun), maka hapus → API 409, data tetap.
- Nama "  villa " saat "Villa" ada → 422 (trim + unik tanpa beda huruf besar).
- 401 tanpa token; id tak ada → 404 (sebelum 422); klik ganda Simpan → 1 permintaan.

Test UI: `e2e/kategori-kawasan.spec.ts` (tambah, ubah, hapus nonaktif + tooltip, skeleton + kosong).

## Task
1. sesi utama (4a): `pages/admin/KategoriKawasan.tsx` + data tiruan lewat `src/api/kategoriKawasan.ts`, menu di `LayoutAdmin`, test render. Tunggu `setuju`.
2. sesi utama (4b): Kontrak API di bawah.
3. sesi utama (4c): `Admin/ReferenceController` (index/store/update/destroy, `{type}`), `SaveReferenceRequest`, Feature test.
4. sesi utama (4c): sambung API, hapus data tiruan, test + e2e.

## Kontrak API
`{type}` = `categories` | `locations` · auth: Sanctum (401 `{ "message": "Unauthenticated." }`) · urut nama A–Z, tanpa paginasi
`GET /api/admin/{type}?search=` (string ≤ 100, cari di `name`)
200: `{ "data": [ { "id": 1, "name": "Hotel", "accommodations_count": 8 } ] }` (hitung semua status)
`POST /api/admin/{type}` · `PUT /api/admin/{type}/{id}` body `{ "name": "Glamping" }` (trim, wajib, ≤ 100, unik tanpa beda huruf besar)
201/200: `{ "data": { "id": 5, "name": "Glamping", "accommodations_count": 0 } }`
422 `{ "message": "Nama sudah dipakai.", "errors": { "name": ["Nama sudah dipakai."] } }` · kosong: `"Nama wajib diisi."` · > 100: `"Nama maksimal 100 karakter."`
`DELETE /api/admin/{type}/{id}` → 204 · 409 `{ "message": "Masih dipakai 8 penginapan." }`
404 (PUT/DELETE, sebelum 422) `{ "message": "Data tidak ditemukan." }`

## Catatan review (SARAN, belum dikerjakan)
- `find`/`nameTaken` static di controller dipakai FormRequest → pindah ke `ReferenceService` kecil.
- Kelas tombol (`tombolUtama`, …) dobel di `KategoriKawasan.tsx` dan `Tinjau.tsx` → satu file bersama `components/tombol.ts`.
- UAT MySQL: nama "Villa"/"villa" yang dikirim tepat bersamaan baru tertahan oleh collation `_ci` (SQLite tidak).
