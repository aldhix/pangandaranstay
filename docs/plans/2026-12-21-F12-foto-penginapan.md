# F12 Foto penginapan dan kamar — plan

Estimasi: Claude ±90 menit · Anda ±15 menit · kuota sedang · jalur fitur · PRD §4.2, §6.4–6.5, §7
Pengerjaan: subagen `frontend` (4a), `backend` + `frontend` paralel (4c)
UI disetujui: f7fe741

## Layar
- `/admin/penginapan/:id` (Tinjau): panel **Foto** = bagian "Foto penginapan" + satu bagian per tipe kamar; grid thumbnail, foto pertama berlabel "Utama", tiap foto: ← → · "Jadikan utama" · Hapus (dialog konfirmasi); "+ Tambah foto" (multi, JPG/PNG/WebP ≤ 5 MB) → preview langsung + status unggah per foto.

## Kriteria terima
- ☐ Pilih beberapa file → tiap foto tampil dengan status unggah, lalu tersimpan; file salah (format/>5 MB) → pesan di foto itu saja, yang lain tetap terunggah.
- ☐ ← → dan "Jadikan utama" mengubah urutan langsung dan tetap setelah muat ulang; foto pertama = utama di katalog.
- ☐ Hapus (konfirmasi) → foto hilang dari layar dan storage; hapus foto utama → foto berikutnya jadi utama.
- ☐ Penginapan terbit: menghapus foto penginapan terakhir ditolak "Penginapan terbit wajib punya minimal 1 foto. Tarik ke draft dulu."
- ☐ Foto kamar dikelola terpisah per tipe kamar; foto ikut status publikasi (privat/publik seperti F06).

## Contoh kasus · Kasus uji
- Bila penginapan draft, maka semua foto boleh dihapus; bila terbit, foto baru langsung di disk publik.
- 401 tanpa token; penginapan/foto/kamar milik lain → 404 (sebelum 422); file PDF berganti nama .jpg → 422 (cek isi di server).
- Klik ganda Hapus/→ → 1 permintaan; urutan dengan path yang tidak dimiliki → 422.

Test UI: `e2e/foto-penginapan.spec.ts` (unggah multi + 1 gagal, jadikan utama, hapus utama, tolak hapus terakhir saat terbit).

## Task
1. frontend (4a): `components/admin/PanelFoto.tsx` di `Tinjau.tsx`, data tiruan lewat `src/api/admin.ts`, test render. Tunggu `setuju`.
2. sesi utama (4b): Kontrak API di bawah, dari data tiruan.
3. backend (4c): endpoint unggah/urut/hapus foto penginapan + kamar, validasi file, disk sesuai status, Feature test.
4. frontend (4c, paralel): sambung API, hapus data tiruan, tipe di `types/api.ts`, test + e2e.

## Kontrak API (ditulis setelah UI disetujui)
Auth Sanctum Bearer. `{base}` = `/api/admin/accommodations/{id}` (foto penginapan) atau `/api/admin/accommodations/{id}/rooms/{roomId}` (foto kamar; kamar milik penginapan lain → 404).
Foto = `{ "key": "k1", "url": "https://…" }`; `key` = 12 hex pertama sha1(path), stabil; urutan pertama = utama. Detail admin `GET /api/admin/accommodations/{id}` menambah `photos` (penginapan) dan `room_types[].photos` di samping `images` (tetap).
- `POST {base}/photos` multipart `photo` (1 file; JPG/PNG/WebP isi diperiksa, ≤ 5 MB; maks. 20 foto per target) → 201, ditambah di akhir; disk sesuai status (terbit → publik).
- `PUT {base}/photos/order` `{ "keys": ["k2","k1"] }` (harus persis semua key milik target) → 200.
- `DELETE {base}/photos/{key}` → 200; file dihapus dari storage.
200/201: `{ "data": [ { "key": "k1", "url": "https://…/photo.jpg" } ] }` (daftar lengkap target setelah aksi)
401 `{ "message": "Unauthenticated." }` · 404 `{ "message": "Data tidak ditemukan." }` (penginapan/kamar/key; sebelum 422)
422 `{ "message": "Format harus JPG, PNG, atau WebP.", "errors": { "photo": ["Format harus JPG, PNG, atau WebP."] } }` · lain: "Ukuran maksimal 5 MB." · "Maksimal 20 foto." · "Pilih foto dulu." (`photo`); "Urutan foto tidak sesuai." (`keys`); "Penginapan terbit wajib punya minimal 1 foto. Tarik ke draft dulu." (`photo`, hapus foto penginapan terakhir saat terbit).

## Catatan review
- WAJIB diperbaiki: Tinjau memuat ulang detail setelah aksi foto; test klik ganda geser/hapus.
- SARAN diperbaiki: Tambah foto nonaktif saat urut/hapus berjalan; URL foto privat memuat `k` (key) → URL lama 404; query ganda di DELETE dihapus.
- Belum teruji bersamaan di MySQL (lockForUpdate ada di kode).
