# F03 Detail penginapan — plan

Estimasi: Claude ±90 menit · Anda ±15 menit · kuota sedang · jalur fitur
Pengerjaan: subagen (fitur besar, web + api): frontend 4a, lalu backend + frontend paralel 4c · PRD: §4.1 Detail, §5, §7
UI disetujui: -

## Layar
- `/penginapan/:slug` (card katalog jadi tautan, `?hari=` dibawa): galeri geser lebar penuh + "1/5" (ketuk → layar penuh) · nama, kategori, kawasan, alamat · deskripsi · chip fasilitas · daftar tipe kamar (foto, kapasitas, fasilitas, 3 tarif; tarif `hari` disorot) · "Diperbarui …" · catatan tarif informatif · bar lengket bawah HP: "WhatsApp" (utama, pesan terisi) + ikon Maps; desktop: kotak kanan lengket. Skeleton saat memuat; 404 → "Penginapan tidak ditemukan" + Kembali ke katalog.

## Kriteria terima
- ☐ Klik card katalog → halaman detail berisi semua data PRD §4.1 Detail; tombol Kembali ke katalog mempertahankan filter.
- ☐ Galeri bisa digeser dengan penanda posisi; ketuk foto → layar penuh, bisa ditutup.
- ☐ Tiap tipe kamar menampilkan Weekday/Weekend/Libur; datang dari filter jenis hari → tarif itu disorot.
- ☐ WhatsApp membuka `wa.me` dengan pesan berisi nama penginapan; Maps membuka `maps_url` di tab baru.
- ☐ Slug tidak ada / penginapan belum terbit → layar "tidak ditemukan" (API 404, tanpa data internal).

## Contoh kasus
- Bila penginapan berstatus pending/draft/rejected, maka `GET /api/accommodations/{slug}` → 404 (sama dengan slug tidak ada).
- Bila tipe kamar tanpa foto, maka card kamar tampil tanpa gambar (bukan gambar rusak).

## Kasus uji
- API: published → 200 tanpa `contact_name`, `rejection_reason`, `status`; draft/pending/rejected/tidak ada → 404.
- Web: pindah cepat antar-detail → hanya respons slug terakhir yang tampil.

## Test UI (Playwright, mock = JSON kontrak; ditulis di 4c)
- HP: katalog → klik card → detail tampil, bar WhatsApp lengket, tautan `wa.me` berisi nama (screenshot HP).
- Geser galeri → "2/n"; ketuk → layar penuh → tutup. Slug 404 → pesan + Kembali.

## Task
1. frontend (4a): `react-router` + `App.tsx` rute, `pages/Detail.tsx`, `components/Galeri.tsx`, `KartuKamar.tsx`, `KartuPenginapan` jadi tautan, data tiruan lewat `api/detail.ts`; test render. Tunggu `setuju`.
2. sesi utama (4b): Kontrak API di bawah.
3. backend (4c): `GET /api/accommodations/{slug}` + Feature test. frontend (4c, paralel): sambung API, hapus tiruan, test + `e2e/detail.spec.ts`.

## Kontrak API (ditulis setelah UI disetujui)
