# F10 Kelola kategori dan kawasan — plan

Estimasi: Claude ±60 menit · Anda ±15 menit · kuota sedang · jalur fitur · PRD §4.2, §6.2–6.3, §7
Pengerjaan: sesi utama · UI disetujui: -

## Layar
- `/admin/kategori-kawasan`: menu sidebar baru, tab Kategori | Kawasan; cari, + Tambah, tabel Nama · Dipakai · Ubah/Hapus; dialog Nama; dialog konfirmasi hapus.

## Kriteria terima
- ☐ Tambah dan ubah lewat dialog; nama kosong/kembar → pesan di bawah isian; daftar langsung diperbarui.
- ☐ Hapus (konfirmasi) bila tidak dipakai; dipakai → tombol nonaktif + tooltip "Masih dipakai N penginapan".
- ☐ Kotak cari menyaring per tab (di API); skeleton saat memuat; "Belum ada data" bila kosong.
- ☐ Perubahan langsung terlihat di pilihan filter katalog publik.

## Contoh kasus · Kasus uji
- Bila "Villa" dipakai 1 penginapan (status apa pun), maka hapus → API 409, data tetap.
- Nama "  villa " saat "Villa" ada → 422 (trim + unik tanpa beda huruf besar).
- 401 tanpa token; id tak ada → 404 (sebelum 422); klik ganda Simpan → 1 permintaan.

Test UI: `e2e/kategori-kawasan.spec.ts` (tambah, ubah, hapus nonaktif + tooltip, skeleton + kosong).

## Task
1. sesi utama (4a): `pages/admin/KategoriKawasan.tsx` + data tiruan lewat `src/api/kategoriKawasan.ts`, menu di `LayoutAdmin`, test render. Tunggu `setuju`.
2. sesi utama (4b): Kontrak API di bawah.
3. sesi utama (4c): `Admin/CategoryController` + `Admin/LocationController` (index/store/update/destroy), Request, Feature test.
4. sesi utama (4c): sambung API, hapus data tiruan, test + e2e.

## Kontrak API (ditulis setelah UI disetujui)
