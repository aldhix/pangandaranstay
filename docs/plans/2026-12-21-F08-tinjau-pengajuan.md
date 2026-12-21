# F08 Daftar penginapan admin + tinjau pengajuan — plan

Estimasi: Claude ±100 menit · Anda ±20 menit · kuota berat · jalur fitur
Pengerjaan: fitur besar (web + api) → subagen `frontend` (4a), `backend` + `frontend` paralel (4c) · PRD: §4.2 Pengelolaan penginapan, §6.4–6.5, §7
UI disetujui: -

## Layar
- `/admin/penginapan`: tab status (Menunggu tinjauan [bawaan] · Terbit · Draft · Ditolak · Semua) + cari nama + filter kategori/kawasan + tabel (nama, kategori, kawasan, status, tanggal) + pagination; menu sidebar "Penginapan".
- `/admin/penginapan/:id`: status + tanggal, info, kontak (nama, WA bisa diklik), Maps, foto (privat via API admin), fasilitas, tipe kamar + 3 tarif, alasan tolak; aksi di bawah; "Belum lengkap: …" bila syarat terbit kurang.

## Kriteria terima
- ☐ Daftar membuka tab "Menunggu tinjauan"; cari, filter, tab, dan pagination bekerja bersamaan (dijalankan di API).
- ☐ Halaman tinjau menampilkan semua data pengajuan termasuk foto privat dan kontak.
- ☐ Publikasikan → status Terbit, tampil di katalog publik; nonaktif + daftar "Belum lengkap" bila syarat §7 kurang.
- ☐ Tolak (alasan opsional) → Ditolak; Tarik/Pindah ke draft (konfirmasi) → Draft; keduanya hilang dari katalog publik.
- ☐ Kartu dan pengajuan terbaru di dashboard bisa diklik ke daftar/tinjau.

## Contoh kasus
- Bila pengajuan tanpa tautan Maps, maka tombol Publikasikan nonaktif + "Belum lengkap: Tautan Google Maps"; API publish → 422.
- Bila penginapan Terbit ditarik ke draft, maka fotonya pindah ke disk privat dan `/penginapan/:slug` → 404.
- Bila penginapan ditolak lalu dipindah ke draft, maka alasan tolak tetap tersimpan (internal).

## Status × tombol
| Status | Label | Tombol utama | Tombol kedua |
|---|---|---|---|
| pending | Menunggu tinjauan (kuning) | Publikasikan | Tolak |
| published | Terbit (hijau) | - | Tarik ke draft |
| draft | Draft (abu-abu) | Publikasikan | - |
| rejected | Ditolak (merah) | - | Pindah ke draft |

## Kasus uji
- Tanpa token → 401 semua endpoint; aksi tak sesuai status (mis. tolak yang Terbit) → 409; id tak ada → 404.
- Publish tidak lengkap → 422 berisi daftar kurang; publish dua kali cepat → 1 permintaan (tombol nonaktif), kedua → 409.
- Foto privat via API admin hanya dengan token; katalog publik tidak memuat draft/rejected.

## Test UI (Playwright, mock = JSON kontrak; ditulis di 4c)
- Alur utama: dashboard → daftar (tab Menunggu) → tinjau → Publikasikan → status Terbit (screenshot HP).
- Tolak dengan alasan → label Ditolak + alasan tampil; Belum lengkap → Publikasikan nonaktif.
- Daftar: skeleton saat memuat; "Belum ada penginapan." bila kosong.

## Task
1. frontend (4a): `pages/admin/Penginapan.tsx`, `pages/admin/Tinjau.tsx`, menu sidebar, tautan dashboard, `api/admin.ts` + `mocks/penginapanAdmin.ts`, test render. Tunggu `setuju`.
2. sesi utama (4b): Kontrak API di bawah.
3. backend (4c): `Admin\AccommodationController` (index, show, photo, publish, reject, draft), `PublishRules` (syarat §7) + Feature test.
4. frontend (4c, paralel): sambung API, hapus mock, test + `e2e/tinjau.spec.ts`.

## Kontrak API (ditulis setelah UI disetujui)
