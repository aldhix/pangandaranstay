# F06 Foto ikut status publikasi — plan

Estimasi: Claude ±90 menit · Anda ±15 menit · kuota sedang · jalur fitur
Pengerjaan: sesi utama (backend saja, tanpa tampilan) · PRD: §7 Foto, §9

## Kriteria terima
- ☐ Status jadi `published` → semua foto penginapan + kamar pindah dari disk privat ke disk publik; URL publik bisa dibuka.
- ☐ Status keluar dari `published` (draft/rejected/pending) → foto pindah kembali ke disk privat; URL publik lama 404.
- ☐ Penginapan dihapus → foto di kedua disk terhapus, tipe kamar ikut terhapus.
- ☐ Pemindahan gagal (file hilang/disk error) → status tidak berubah, tidak ada foto setengah pindah.
- ☐ Foto berupa URL `http(s)` (data contoh seeder) dilewati; disk publik diatur `PHOTOS_PUBLIC_DISK` (bawaan `public`).

## Contoh kasus
- Bila pending → published, maka `submissions/a.jpg` hilang dari disk privat dan ada di disk publik dengan path sama.
- Bila published → draft lalu published lagi, maka foto tetap lengkap dan path di DB tidak berubah.
- Bila hanya nama yang diubah (status tetap), maka foto tidak dipindah.

## Kasus uji
- Unit `PhotoStorage`: pindah privat→publik, publik→privat, lewati URL http, hapus di kedua disk, rollback salinan bila satu file gagal.
- Feature: ubah status lewat model (pending→published→draft→rejected), hapus penginapan, kirim pengajuan F05 tetap privat, detail publik menampilkan URL disk publik.

## Task
1. sesi utama: `config/filesystems.php` (`photos_public_disk`), `App\Services\PhotoStorage` (publish/unpublish/purge, salin dulu → hapus asal; gagal → hapus salinan + exception) + unit test.
2. sesi utama: `AccommodationObserver` (`updating` status ↔ published → PhotoStorage; `deleting` → purge kamar + penginapan) + Feature test; `ImageUrl` pakai disk dari config.
3. sesi utama: `composer require league/flysystem-aws-s3-v3`, `.env.example` + `docs/DEPLOYMENT.md` (bucket publik kedua Laravel Cloud, `PHOTOS_PUBLIC_DISK`).

## Catatan review (SARAN untuk F08)
- Foto dipindah di `updating` (sebelum UPDATE): jangan bungkus ubah status dalam transaksi panjang. Hapus penginapan wajib lewat model (bukan hapus massal).
- Upload foto/kamar baru ke penginapan `published` → langsung ke disk publik (sesuai status).

## Kontrak API
Tidak ada endpoint baru. Perubahan perilaku:
- `GET /api/accommodations` · `GET /api/accommodations/{slug}`: `image` (daftar) / `images[]` (detail) = URL disk publik (`PHOTOS_PUBLIC_DISK`); format JSON tidak berubah.
- `POST /api/submissions`: tetap menyimpan foto di disk privat (`SUBMISSIONS_DISK`), respons tidak berubah.
- Status diubah admin (F08) memicu pemindahan foto otomatis; gagal → 500 `{ "message": "Foto gagal dipindahkan, coba lagi." }` dan status tetap.
