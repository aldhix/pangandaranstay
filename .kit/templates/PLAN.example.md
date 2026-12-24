# F06 Daftar siswa — plan (contoh format; file utuh ≤ ±4 KB termasuk Kontrak API)

Estimasi: Claude ±30 menit · Anda ±10 menit · kuota sedang · jalur fitur
Pengerjaan: sesi utama (fitur besar > ±60 menit, web + api → subagen) · PRD: §3.2 Daftar siswa
UI disetujui: - (diisi hash commit saat owner `setuju` di 4a; acuan reviewer)

## Layar (fitur bertampilan; 1 baris per layar)
- `/students`: daftar siswa + filter jurusan + kotak cari + urutan nama.

## Kriteria terima
- ☐ Daftar siswa tampil 20 per halaman, bisa pindah halaman.
- ☐ Filter jurusan dan kotak cari nama bekerja bersamaan.
- ☐ Pesan jelas bila tidak ada data atau server error.

## Contoh kasus aturan bisnis (2–3, dikonfirmasi owner)
- Bila siswa berstatus keluar, maka tidak tampil di daftar dan tidak bisa login.

## Status × tombol/label (hanya fitur berstatus; tiap baris = 1 test)
| Status | Label | Tombol utama | Menu ⋮ |
|---|---|---|---|
| aktif | Aktif (hijau) | Ubah | Keluarkan |
| keluar | Keluar (abu-abu) | - | Aktifkan lagi |

## Kasus uji (pilih yang berlaku; tiap kasus = 1 test)
Checklist: hak akses (peran lain, data orang lain, akun nonaktif/arsip) · isian kosong + peran salah (403/404 dulu, bukan 422) · jalan ulang (seeder dua kali tidak menimpa) · layar setelah aksi · halaman ditinggal (timer, draf) · kirim beruntun/bersamaan (klik ganda, balasan lama, dua tab → tanpa 500/data ganda; test di jenis database production, bukan SQLite) · waktu dibekukan.
- Siswa membuka `GET /api/students` → 403; `per_page=500` → 422.
- Klik "Keluarkan" dua kali cepat → satu permintaan; data sudah dibuat permintaan lain → 409, bukan 500.

## Test UI (Playwright, maks. ±5, HP + desktop, mock = JSON Kontrak API; ditulis di 4c)
- Alur utama: buka `/students` → daftar tampil (screenshot HP untuk reviewer).
- Skeleton saat memuat; "Belum ada siswa." bila `data` kosong.
- Klik "Keluarkan" dua kali cepat → 1 permintaan, tombol nonaktif.

## Task (15–30 menit, file + test)
1. frontend (4a): `Students.tsx` + data tiruan `src/mocks/students.ts` lewat `src/api/students.ts`, test render. Kirim `✅ UI SIAP DICOBA`, tunggu `setuju`.
2. sesi utama (4b): Kontrak API di bawah, dari data tiruan yang disetujui.
3. backend (4c): `GET /api/students` — `StudentController`, `StudentIndexRequest`, `StudentService` + Feature test.
4. frontend (4c, paralel): sambung `src/api/students.ts`, hapus data tiruan, tipe di `src/types/api.ts`, test + `e2e/students.spec.ts`.

## Kontrak API (tidak dihitung dalam 15 baris; bertampilan: ditulis di 4b)
`GET /api/students` · auth: Sanctum, hanya guru/admin
| Query | Tipe | Bawaan | Keterangan |
|---|---|---|---|
| `search` | string ≤ 100 | - | cari di `name` |
| `major_codes` | string, dipisah koma | - | mis. `TKJ,RPL` |
| `sort` | `name` \| `-name` | `name` | `-` = menurun |
| `page` / `per_page` | int ≥ 1 / 1–100 | 1 / 20 | |
200: `{ "data": [ { "id": 1, "name": "Ani", "major_code": "TKJ" } ], "meta": { "current_page": 1, "last_page": 3, "per_page": 20, "total": 55 } }`
401 `{ "message": "Unauthenticated." }` · 403 `{ "message": "Tidak diizinkan." }` (dicek sebelum validasi)
422 `{ "message": "Jumlah per halaman maksimal 100.", "errors": { "per_page": ["Jumlah per halaman maksimal 100."] } }`
Mock test frontend menyalin JSON ini persis. Angka hitungan di mock (total, jumlah) cocok dengan data mock. Di luar tabel ini tidak dipakai; berubah → perbarui kontrak dulu.

## Fitur berkelompok (hanya bila plan memuat 2–3 fitur)
Ulangi Kriteria terima, Task, dan Kontrak API per fitur (`## F06 …`, `## F07 …`), lalu tabel file yang disentuh per fitur. File yang sama di dua fitur hanya tambahan baris kecil (route, menu); selebihnya → jangan dikelompokkan.
