# Rancangan teknis PangandaranStay

Sumber: `docs/PRD.md` (baca hanya bagian § yang disebut kartu). Urutan = prioritas.
Fitur `MVP:` memakai data contoh dari seeder. Fitur `Kelola:` dimulai setelah owner ketik `MVP oke`.

Daftar fitur dan urutannya: papan GitHub (`scripts/board.sh daftar`).

Backlog (PRD §11, tidak dibangun di MVP 1): formulir perubahan data, Map View, master fasilitas, statistik/laporan, akun pengelola.

## Rancangan teknis (hasil analisis PRD)
- Topologi: `apps/api` (Laravel, Laravel Cloud) + `apps/web` (React TS, Cloudflare Pages), domain terpisah → auth admin pakai Sanctum **token Bearer** (bukan cookie lintas domain).
- Fasilitas: daftar tetap di satu file config (`config/facilities.php`), dikirim ke web lewat API; disimpan array JSON kunci (`wifi`, `parkir`, …).
- Katalog: satu query dengan `EXISTS` tipe kamar yang cocok (harga+kapasitas+fasilitas kamar pada tipe yang sama) dan subquery `MIN(harga)` dari tipe kamar cocok; jenis hari menentukan kolom harga, tanpa jenis hari = `LEAST(3 tarif)`.
- Foto: disk privat; publik hanya lewat URL foto penginapan `published` (file dipindah ke disk publik saat terbit, kembali ke privat saat ditarik/ditolak). Admin melihat foto privat lewat endpoint ber-auth.
- Publikasi: validasi syarat §7 dijalankan saat publish **dan** saat ubah data penginapan yang sedang tayang.
- Endpoint publik memakai Resource khusus tanpa `contact_name`/`rejection_reason`.
- SEO: dipilih di F04 (usulan: Cloudflare Pages Function menyisipkan meta judul/deskripsi dari API untuk `/penginapan/:slug`).
- Spam: Turnstile + rate limit endpoint pengajuan + batas jumlah/ukuran foto.

## Asumsi (disetujui owner 2026-12-20)
- Maks. foto: 10 per penginapan, 5 per tipe kamar; 5 MB/foto; JPG/PNG/WebP.
- WhatsApp disimpan format `62xxxxxxxxxx` (input `08…`/`+62…` dinormalkan).
- Seeder awal: kategori Hotel, Villa, Homestay, Resort, Guest House; kawasan Pantai Pangandaran, Batu Karas, Madasari, Batu Hiu, Karapyak, Green Canyon.
- Pagination katalog 12 per halaman.
