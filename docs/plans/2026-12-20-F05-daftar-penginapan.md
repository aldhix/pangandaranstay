# F05 Daftarkan penginapan — plan

Estimasi: Claude ±100 menit · Anda ±20 menit · kuota berat · jalur fitur
Pengerjaan: subagen (fitur besar, web + api): frontend 4a, lalu backend + frontend paralel 4c · PRD: §3 Pemilik, §4.1 Daftarkan, §5, §7
UI disetujui: -

## Layar
- `/daftar` (tombol "Daftarkan penginapan" di navbar): wizard "Langkah X dari 6" + garis progres, Kembali/Lanjut, validasi per langkah, isian teks disimpan di browser (`localStorage`, foto tidak). 1 Kontak (nama penanggung jawab, WhatsApp) · 2 Penginapan (nama, kategori, kawasan, deskripsi) · 3 Lokasi (alamat, link Google Maps) · 4 Fasilitas (chip, opsional) + foto penginapan 1–8 (pratinjau, hapus, urutan pertama = utama) · 5 Tipe kamar 1–5 (nama, kapasitas, 3 tarif; fasilitas kamar + foto 0–3 di "Lainnya") · 6 Periksa: ringkasan + centang persetujuan + Turnstile + Kirim → layar sukses "Pengajuan terkirim, admin akan menghubungi lewat WhatsApp" + Kembali ke katalog.

## Kriteria terima
- ☐ Wizard 6 langkah; Lanjut ditolak dengan pesan di dekat isian bila wajib kosong/tidak valid; Kembali tidak menghapus isian; refresh tidak menghapus isian teks.
- ☐ Foto: hanya JPG/PNG/WebP ≤ 5 MB; maks. 8 foto penginapan, 5 tipe kamar, 3 foto per kamar.
- ☐ Kirim tanpa centang persetujuan / Turnstile gagal → ditolak dengan pesan jelas; tombol Kirim nonaktif + spinner saat mengirim.
- ☐ Kirim sukses → layar sukses, draf browser dihapus; data tersimpan status `pending` dan tidak muncul di katalog/detail/sitemap.
- ☐ Foto pengajuan tidak bisa diakses publik sebelum diterbitkan.

## Contoh kasus
- Bila pemohon mengirim `status: "published"`, maka diabaikan; tersimpan `pending`.
- Bila WhatsApp ditulis `0812…`, maka disimpan `62812…`; format lain yang tidak valid → 422.

## Kasus uji
- API: isian kosong/foto > 5 MB/tipe salah/> batas → 422 (tanpa data tersimpan, foto tidak tertinggal); token Turnstile salah → 422; slug unik bila nama sama; rate limit → 429.
- Web: klik Kirim dua kali cepat → 1 permintaan; galat server → pesan di dekat Kirim, isian tetap.

## Test UI (Playwright, mock = JSON kontrak; ditulis di 4c)
- HP: navbar → `/daftar` → isi 6 langkah → Kirim → layar sukses (screenshot HP).
- Lanjut dengan isian kosong → pesan; refresh di langkah 3 → isian langkah 1–2 masih ada.

## Task
1. frontend (4a): `pages/Daftar.tsx`, `components/wizard/*` (komponen form bersama), `api/pengajuan.ts` data tiruan, rute + tombol navbar; test render. Tunggu `setuju`.
2. sesi utama (4b): Kontrak API di bawah.
3. backend (4c): `POST /api/submissions` (multipart) — FormRequest, verifikasi Turnstile lewat `config()`, simpan foto di disk privat, transaksi + Feature test.
4. frontend (4c, paralel): sambung API + widget Turnstile (`config.ts`), hapus data tiruan, test + `e2e/daftar.spec.ts`.

## Kontrak API (ditulis setelah UI disetujui)
