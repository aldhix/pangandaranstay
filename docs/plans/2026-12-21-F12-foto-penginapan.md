# F12 Foto penginapan dan kamar — plan

Estimasi: Claude ±90 menit · Anda ±15 menit · kuota sedang · jalur fitur · PRD §4.2, §6.4–6.5, §7
Pengerjaan: subagen `frontend` (4a), `backend` + `frontend` paralel (4c)
UI disetujui: -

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
