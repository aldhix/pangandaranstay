---
name: setup-proyek
description: Lean Vibe Kit. Dipakai saat analisis PRD/ide menjadi kartu papan fitur, saat F00 setup project, saat fitur dibatalkan, atau saat perubahan mengenai 2 kartu atau lebih (analisis dampak).
---
# Setup proyek, papan fitur, dan analisis dampak (Lean Vibe Kit)

## Analisis PRD/ide → papan fitur
- PRD besar (> ±20 KB): baca per bagian (`grep -n '^#' <PRD>` lalu baca bagian demi bagian), jangan sekaligus.
- Papan belum ada (`scripts/resume.sh` → `Papan  : belum dibuat`) → owner siapkan izin (docs/kit/KIT-GUIDE.md, bagian Papan fitur), lalu `scripts/board.sh buat`.
- Tiap fitur jadi satu kartu, urut prioritas: `scripts/board.sh tambah <No> "<Fitur>" "<Estimasi>" "To Do"` (ide lain → Backlog). Nama fitur menyebut bagian PRD sumbernya, mis. `MVP: Absensi harian (PRD §3.2)`, agar sesi fitur hanya membaca bagian itu.
- Fitur > ±120 menit → pecah jadi 2 kartu sejak awal.
- Daftar fitur tidak boleh hanya di chat. Papan gagal dibaca → tulis daftar di `docs/plans/daftar-fitur.md` (sementara), tambahkan ke papan begitu bisa.
- Selesai → minta owner buka **chat baru** untuk F00 (ketik `lanjut`). PRD yang sudah dibaca tidak ikut terbawa.

## Urutan
- Kartu pertama selalu `F00` setup project. Urutan **MVP dulu**: setelah F00, fitur alur utama (nama fitur diawali `MVP:`) memakai **data contoh** dari seeder (tetap ada, termasuk akun login contoh), tanpa layar kelola; lalu fitur `Kelola:` (master data, CRUD admin, pengaturan, kelola akun), dimulai setelah owner ketik `MVP oke`.

## F00 setup project (diproses seperti fitur baru, tetap butuh `setuju`)
- Hal yang perlu dipilih owner (kerangka API, topologi, warna aksen, pengguna) → beri rekomendasi untuk semuanya dalam satu daftar, `ok` = pakai semua; pertanyaan tetap maks. 1.
- Daftar aplikasi di `PROJECT.yaml` (**bahasa: TypeScript** untuk React dan backend Node, mis. Hono; Laravel tetap PHP; Axum = Rust).
- (app `api`) PRD/owner belum menyebut kerangka API → rekomendasikan satu: **Laravel** + MySQL (paling lengkap: login, admin, antrean), **Hono** + Firestore (TypeScript, ringan), atau **Axum** + PostgreSQL (Rust: paling cepat dan hemat memori, tapi menulis kode dan build lebih lama). Axum → ikuti `docs/kit/AXUM.md` bagian 1 (kerangka `.kit/templates/axum`).
- Paragraf aplikasi di `README.md` (ganti baris _Diisi Claude_ saja; baris kredit kit tetap).
- (web + API terpisah) keputusan topologi deploy (`docs/kit/STAGING.md` Langkah 0).
- (app web) test UI Playwright: `commands.e2e` + contoh `.kit/templates/playwright.config.example.ts`, dan tema Tailwind `.kit/templates/tema.example.css` + `tema.example.ts` (warna aksen direkomendasikan, pilihan owner dicatat di KEPUTUSAN).
- Project 3D → F00 3D + F01 gerbang (`docs/kit/3D.md`).
- F00 hanya kerangka (tanpa fitur aplikasi); > ±90 menit → bagi jadi tahap, tiap tahap `save.sh` + chat baru.

## Analisis dampak
Fitur dibatalkan, atau perubahan mengenai ≥ 2 kartu → **analisis dampak** dulu di `docs/AUDIT-<tanggal>.md` (modul, data, menu, dan kartu terdampak + usulan), owner `setuju`, perbarui kartu (batal → `scripts/board.sh pindah <No> Done`, alasannya di AUDIT), baru fitur berikutnya. Perubahan satu fitur saja → revisi (langkah 1) atau subfitur, tanpa AUDIT.
