# F09 Kontak admin WhatsApp + halaman Tentang — plan

Estimasi: Claude ±30 menit · Anda ±10 menit · kuota ringan · jalur fitur
Pengerjaan: sesi utama (web saja, tanpa backend) · PRD: §4.1 Kontak admin
UI disetujui: e2d7425

## Layar
- Footer publik (Beranda, Detail, Daftar, Tentang): logo kecil, tautan "Tentang", "Hubungi admin" (WhatsApp), © tahun.
- `/tentang`: navbar publik, teks statis (tujuan, bukan reservasi, cara daftar, ubah data lewat WA admin, tarif informatif) + tombol utama "Hubungi admin via WhatsApp".

## Kriteria terima
- ☐ Footer tampil di Beranda, Detail, Daftar, dan Tentang; tautan "Tentang" membuka `/tentang`.
- ☐ "Hubungi admin" membuka `wa.me/<VITE_ADMIN_WHATSAPP>` dengan pesan bawaan, di tab baru.
- ☐ `VITE_ADMIN_WHATSAPP` kosong → tombol WhatsApp admin tidak tampil (tautan Tentang tetap).
- ☐ `/tentang` punya judul tab "Tentang · PangandaranStay" dan nyaman dibaca di HP.

## Contoh kasus
- Bila nomor ditulis `+62 812-3456-7890`, maka tautan menjadi `https://wa.me/6281234567890?text=…`.

## Kasus uji
- Unit: `linkWhatsAppAdmin` membersihkan non-angka; nomor kosong → null (tombol hilang).
- Render: Tentang menampilkan tombol bila nomor ada, tanpa tombol bila kosong.

## Test UI (Playwright)
- Buka `/` → footer → klik "Tentang" → `/tentang` tampil + tombol WA ber-`href` wa.me (screenshot HP).

## Task
1. sesi utama (4a): `config.ts` + `.env.example` + DEPLOYMENT.md, `components/FooterPublik.tsx`, `pages/Tentang.tsx`, rute `/tentang`, footer di 3 halaman, test render. Tunggu `setuju`.
2. sesi utama (4c): test unit + `e2e/tentang.spec.ts`, check.

## Kontrak API
Tidak ada (tanpa endpoint baru).

## Catatan review (SARAN, ditunda)
- Header publik tersalin 3× (Detail, Daftar, Tentang) → `components/KepalaPublik.tsx`; pola `useEffect` judul/deskripsi (Detail, Tentang) → hook `useMetaHalaman`.
