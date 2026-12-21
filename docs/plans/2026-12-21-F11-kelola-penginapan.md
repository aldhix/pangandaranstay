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

## Kontrak API (ditulis setelah UI disetujui)
