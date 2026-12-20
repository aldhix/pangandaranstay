# Daftar fitur PangandaranStay (sementara, sampai papan GitHub dibuat)

Sumber: `docs/PRD.md` (baca hanya bagian § yang disebut kartu). Urutan = prioritas.
Fitur `MVP:` memakai data contoh dari seeder. Fitur `Kelola:` dimulai setelah owner ketik `MVP oke`.

| No | Fitur | Estimasi Claude | Kolom |
|---|---|---|---|
| F00 | Setup project: Laravel API + React/Vite/Tailwind, MySQL, Sanctum, Playwright, tema (PRD §9) | ±75 mnt | To Do |
| F01 | MVP: Skema 5 tabel + data contoh + katalog dasar: card, cari nama, filter kategori/kawasan, urut, pagination, hasil kosong (PRD §4.1 Beranda, §6) | ±110 mnt | To Do |
| F02 | MVP: Filter lanjutan katalog: harga, kapasitas, fasilitas, jenis hari; harga mulai sesuai tipe kamar cocok (PRD §4.1, §5) | ±80 mnt | To Do |
| F03 | MVP: Detail penginapan: galeri, tipe kamar + 3 tarif, fasilitas, WhatsApp, Google Maps, catatan tarif (PRD §4.1 Detail) | ±90 mnt | To Do |
| F04 | MVP: SEO halaman detail: URL slug, judul/deskripsi meta terindeks (PRD §8) | ±60 mnt | To Do |
| F05 | MVP: Daftarkan penginapan: formulir publik + tipe kamar + Turnstile, status pending (PRD §4.1, §7) | ±100 mnt | To Do |
| F06 | MVP: Foto pengajuan + penyimpanan foto ikut status publikasi (lokal / R2) (PRD §7, §9) | ±90 mnt | To Do |
| F07 | MVP: Login/logout admin + dashboard jumlah per status (PRD §4.2 Autentikasi) | ±60 mnt | To Do |
| F08 | MVP: Daftar penginapan admin + tinjau pengajuan: publikasikan, tolak (alasan), tarik ke draft (PRD §4.2, §7) | ±100 mnt | To Do |
| F09 | MVP: Kontak admin (WhatsApp) + halaman Tentang (PRD §4.1 Kontak) | ±30 mnt | To Do |
| F10 | Kelola: Kategori dan kawasan (CRUD, tolak hapus bila dipakai) (PRD §4.2) | ±60 mnt | To Do |
| F11 | Kelola: Tambah/ubah/hapus penginapan + tipe kamar + fasilitas, simpan draft (PRD §4.2, §5, §7) | ±120 mnt | To Do |
| F12 | Kelola: Foto penginapan dan kamar: upload, preview, urutkan, foto utama, hapus + bersihkan storage (PRD §4.2, §7) | ±90 mnt | To Do |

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

## Asumsi (owner boleh ubah)
- Maks. foto: 10 per penginapan, 5 per tipe kamar; 5 MB/foto; JPG/PNG/WebP.
- WhatsApp disimpan format `62xxxxxxxxxx` (input `08…`/`+62…` dinormalkan).
- Seeder awal: kategori Hotel, Villa, Homestay, Resort, Guest House; kawasan Pantai Pangandaran, Batu Karas, Madasari, Batu Hiu, Karapyak, Green Canyon.
- Pagination katalog 12 per halaman.
