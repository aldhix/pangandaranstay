# PRD — PangandaranStay

**Versi:** 1.0 — Revisi MVP 1  
**Status:** Kesepakatan kebutuhan MVP 1  
**Platform:** Web responsif (desktop dan mobile)  
**Tagline:** Temukan penginapan terbaik untuk liburanmu.

## 1. Deskripsi dan Tujuan

PangandaranStay adalah katalog penginapan wisata di Kabupaten Pangandaran yang membantu wisatawan menemukan hotel, villa, homestay, resort, dan penginapan lainnya sesuai lokasi, kebutuhan, serta anggaran.

Wisatawan melihat informasi dan menghubungi pengelola melalui WhatsApp. PangandaranStay bukan platform reservasi, pembayaran, atau pengelolaan ketersediaan kamar.

Tujuan MVP 1:

- Mempermudah wisatawan menemukan dan membandingkan penginapan.
- Membantu pengelola penginapan lokal mempromosikan usahanya.
- Memungkinkan pengajuan penginapan tanpa akun.
- Mempertahankan fitur dan beban administrasi yang sederhana.

## 2. Pengguna dan Hak Akses

| Pengguna | Hak akses |
|---|---|
| Wisatawan | Melihat katalog, melakukan pencarian dan filter, membuka detail, serta menghubungi pengelola tanpa login. |
| Pemilik/pengelola | Mengajukan penginapan baru melalui formulir tanpa akun. Meminta perubahan data yang telah terbit melalui WhatsApp admin. |
| Admin | Login, mengelola data, memverifikasi pengajuan, menerbitkan atau menolak penginapan. |

Tidak ada pendaftaran akun publik maupun dashboard khusus pemilik.

## 3. Alur Pengguna

### Wisatawan
1. Membuka katalog.
2. Mencari dan memfilter penginapan.
3. Melihat detail, tipe kamar, tarif, fasilitas, dan foto.
4. Menghubungi pengelola melalui WhatsApp untuk mengonfirmasi tarif dan ketersediaan.
5. Membuka Google Maps bila membutuhkan petunjuk lokasi.

### Pemilik/pengelola
1. Membuka formulir Daftarkan Penginapan.
2. Mengisi informasi penginapan, tipe kamar, tarif, fasilitas, foto, serta kontak.
3. Mengirim pengajuan.
4. Pengajuan masuk dengan status pending.
5. Admin memeriksa data dan menghubungi penanggung jawab bila diperlukan.
6. Admin menyetujui dan memublikasikan atau menolak pengajuan.
7. Untuk perubahan data setelah publikasi, pemilik menghubungi admin melalui WhatsApp.

## 4. Ruang Lingkup MVP 1

### 4.1 Halaman publik

**Beranda dan katalog**

- Daftar penginapan dalam bentuk card (List View); tidak ada Map View.
- Card menampilkan foto utama, nama, kategori, kawasan, dan harga mulai per malam.
- Pencarian berdasarkan nama.
- Filter kategori, kawasan, rentang harga, kapasitas tamu, fasilitas, dan jenis hari (weekday, weekend, hari libur/high season).
- Urutkan berdasarkan harga terendah, harga tertinggi, atau terakhir diperbarui.
- Pagination dan kondisi hasil kosong.

**Detail penginapan**

- Nama, kategori, deskripsi, kawasan, alamat lengkap, dan galeri foto penginapan.
- Fasilitas penginapan.
- Daftar tipe kamar/unit: nama, kapasitas, foto, fasilitas, dan ketiga tarif per malam.
- Tanggal terakhir informasi diperbarui.
- Tombol WhatsApp pengelola dan tombol Google Maps.
- Keterangan bahwa tarif bersifat informatif dan harus dikonfirmasi langsung; aplikasi tidak menjamin ketersediaan kamar.

**Daftarkan penginapan**

- Formulir publik tanpa login.
- Nama penanggung jawab, nomor WhatsApp, informasi penginapan, tipe kamar/unit, tarif, fasilitas, foto, dan tautan Google Maps.
- Persetujuan bahwa kontak pengelola dan informasi penginapan dapat ditampilkan kepada publik setelah verifikasi.
- Pesan sukses setelah pengajuan tersimpan, tanpa langsung menerbitkan data.
- Validasi server dan perlindungan spam (Cloudflare Turnstile).

**Kontak admin**

- Informasi atau tombol WhatsApp admin untuk pertanyaan dan permintaan perubahan data, tanpa formulir perubahan terpisah.
- Halaman Tentang dapat berupa informasi statis sederhana.

### 4.2 Dashboard admin

**Autentikasi**

- Login dan logout admin.
- Tidak ada registrasi publik; akun admin dibuat secara internal.
- Semua operasi pengelolaan dilindungi autentikasi.

**Pengelolaan kategori dan kawasan**

- Tambah, lihat, ubah, dan hapus kategori serta kawasan.
- Kategori dan kawasan tidak dapat dihapus selama masih dipakai penginapan.
- Pencarian dan pagination bila diperlukan.

**Pengelolaan penginapan**

- Tambah, lihat, ubah, hapus, cari, filter status/kategori/kawasan, dan pagination.
- Kelola informasi penginapan dan tipe kamar dalam satu alur.
- Upload, preview, urutkan, pilih foto utama, dan hapus foto.
- Kelola daftar fasilitas dengan pilihan standar sederhana, tanpa menu master fasilitas.
- Lihat pengajuan pending, verifikasi kontak dan isi, perbaiki bila diperlukan, publikasikan atau tolak.
- Penginapan dapat disimpan sebagai draft dan dapat ditarik dari publikasi ke draft.
- Perubahan data dari pemilik diproses admin berdasarkan komunikasi WhatsApp.
- Dashboard cukup menampilkan jumlah penginapan per status dan pengajuan yang perlu ditinjau; tidak ada pelacakan statistik kunjungan atau klik.

## 5. Informasi Tarif, Kamar, dan Fasilitas

### 5.1 Tipe kamar atau unit

Setiap penginapan memiliki minimal satu tipe kamar/unit. Hotel dapat memiliki Standard, Deluxe, Family Room, dan seterusnya. Villa yang disewakan utuh cukup menggunakan satu tipe unit, misalnya Entire Villa.

Setiap tipe menyimpan kapasitas tamu dan tarif:

| Jenis tarif | Contoh |
|---|---:|
| Weekday | Rp250.000 |
| Weekend | Rp350.000 |
| Hari libur / high season | Rp500.000 |

Ketiga tarif merupakan harga per malam untuk satu kamar/unit, bukan harga per orang. Hari yang termasuk dalam masing-masing kategori ditentukan pengelola; aplikasi tidak mengelola kalender tarif atau ketersediaan.

Katalog menggunakan tarif terendah dari tipe kamar yang sesuai filter; jika jenis hari dipilih, harga dan pengurutan menggunakan tarif jenis hari tersebut. Jika tidak dipilih, harga mulai dari tarif terendah seluruh jenis hari. Pada rentang harga dan kapasitas yang difilter bersamaan, keduanya harus cocok pada tipe kamar yang sama.

### 5.2 Fasilitas

- Fasilitas penginapan: Wi-Fi, parkir, kolam renang, restoran, akses pantai.
- Fasilitas kamar: AC, TV, kamar mandi pribadi, air panas, tempat tidur.

Pilihan fasilitas sederhana ditetapkan dalam aplikasi dan disimpan sebagai array JSON dengan nilai yang konsisten. Tidak ada tabel master atau tabel relasi fasilitas. Filter fasilitas penginapan memeriksa penginapan, sedangkan filter fasilitas kamar memeriksa tipe kamar yang juga memenuhi filter tipe kamar lainnya.

## 6. Rancangan Database

Terdapat **5 tabel aplikasi**, di luar tabel internal framework yang diperlukan. Galeri dan fasilitas disimpan sebagai JSON untuk menjaga jumlah tabel tetap kecil. Tarif disimpan pada tipe kamar, bukan diduplikasi pada penginapan.

### 6.1 `users`

Akun admin dengan field standar Laravel, termasuk identitas, email, password hash, dan timestamp.

### 6.2 `categories`

| Field | Keterangan |
|---|---|
| id | Primary key |
| name | Nama unik kategori |

### 6.3 `locations`

| Field | Keterangan |
|---|---|
| id | Primary key |
| name | Nama unik kawasan wisata |

Contoh: Pantai Pangandaran, Batu Karas, Madasari.

### 6.4 `accommodations`

| Field | Keterangan |
|---|---|
| id | Primary key |
| category_id | Foreign key kategori |
| location_id | Foreign key kawasan |
| name | Nama penginapan |
| slug | Identitas URL detail unik |
| description | Deskripsi |
| address | Alamat lengkap |
| maps_url | Tautan Google Maps |
| facilities | JSON daftar fasilitas |
| images | JSON daftar path foto; urutan pertama adalah foto utama |
| contact_name | Nama penanggung jawab, internal admin |
| whatsapp_number | Nomor kontak pengelola yang diizinkan tampil publik |
| status | draft / pending / published / rejected |
| rejection_reason | Catatan alasan penolakan opsional, internal admin |
| published_at | Waktu publikasi, nullable |

### 6.5 `room_types`

| Field | Keterangan |
|---|---|
| id | Primary key |
| accommodation_id | Foreign key penginapan |
| name | Nama tipe kamar/unit |
| capacity | Kapasitas tamu |
| price_weekday | Tarif weekday per malam (IDR) |
| price_weekend | Tarif weekend per malam (IDR) |
| price_holiday | Tarif hari libur/high season per malam (IDR) |
| facilities | JSON daftar fasilitas kamar |
| images | JSON daftar path foto kamar |

Tambahkan timestamp standar Laravel pada seluruh tabel aplikasi. Satu kategori dan satu kawasan masing-masing memiliki banyak penginapan. Satu penginapan memiliki satu atau lebih tipe kamar/unit ketika dipublikasikan.

## 7. Aturan Bisnis dan Validasi

- Nama kategori dan kawasan unik serta wajib diisi.
- Pengajuan publik selalu berstatus pending. Status tidak dapat dipilih pemohon.
- Admin dapat membuat draft; hanya admin yang dapat memublikasikan, menolak, atau menarik publikasi.
- Publikasi mensyaratkan nama, kategori, kawasan, deskripsi, alamat, WhatsApp, tautan Google Maps, minimal satu foto penginapan, serta minimal satu tipe kamar/unit yang lengkap.
- Kapasitas berupa bilangan bulat positif. Ketiga tarif wajib berupa bilangan rupiah positif pada setiap tipe kamar yang diterbitkan.
- Nomor WhatsApp tervalidasi dengan format internasional, dan tautan Google Maps harus valid.
- Admin memeriksa identitas kontak melalui komunikasi langsung, termasuk sebelum menyetujui perubahan nomor WhatsApp. Tidak ada pengunggahan KTP atau dokumen izin usaha.
- Foto menggunakan JPG, PNG, atau WebP dengan batas awal 5 MB per foto. Upload harus diperiksa di server.
- Foto draft, pending dan rejected tidak boleh diekspos melalui katalog/API publik. Penyimpanan dan akses foto harus mengikuti status publikasi.
- Foto yang dihapus atau milik data yang dihapus dibersihkan dari storage; penghapusan penginapan juga menghapus tipe kamar terkait.
- Jika foto utama dihapus, foto berikutnya menjadi foto utama. Jika syarat publikasi tidak lagi terpenuhi, perubahan tidak boleh membuat penginapan tidak lengkap tetap tayang; admin harus melengkapi data atau menariknya ke draft.
- Endpoint publik hanya mengembalikan data published dan tidak menyertakan nama penanggung jawab internal atau catatan penolakan.
- Pencarian, filter, dan pagination dijalankan melalui API.
- Tidak ada konfirmasi reservasi, pembayaran, atau ketersediaan di dalam aplikasi.

## 8. UI/UX

- Desain modern, sederhana, responsif, dengan nuansa wisata pesisir; foto penginapan menjadi fokus utama.
- Tampilan publik mengutamakan card yang informatif, filter yang mudah digunakan, detail kamar, serta akses WhatsApp yang jelas.
- Admin menggunakan dashboard ringan, tabel data, formulir, preview foto dan konfirmasi penghapusan.
- Halaman detail memiliki URL yang jelas, metadata judul/deskripsi, dan dukungan SEO; metode rendering/pre-rendering ditetapkan saat implementasi agar isi halaman publik dapat diindeks.

## 9. Teknologi dan Deployment

| Komponen | Teknologi |
|---|---|
| Frontend | ReactJS + Vite + Tailwind CSS |
| Backend | Laravel REST API |
| Database | MySQL |
| Arsitektur | Decoupled frontend/backend dalam satu Git repository |
| Penyimpanan foto development | Laravel local storage |
| Penyimpanan foto staging/production | Cloudflare R2 |
| Hosting frontend | Cloudflare Pages |
| Hosting backend | Laravel Cloud |
| Pengujian penerimaan | UAT di lokal terlebih dahulu |

## 10. Kriteria Penerimaan MVP

- Wisatawan dapat mengakses katalog serta detail tanpa login.
- Pengajuan tanpa akun tersimpan sebagai pending dan tidak tampil di publik.
- Admin dapat memverifikasi, memublikasikan, menolak, mengubah, atau menarik penginapan.
- Penginapan belum dipublikasikan tidak dapat diakses melalui halaman/API publik.
- Admin dapat mengelola kategori, kawasan, data penginapan, tipe kamar, fasilitas, dan foto.
- Tipe kamar dapat memiliki kapasitas, foto, fasilitas dan tiga tarif berbeda.
- Harga katalog dan pengurutan sesuai pilihan jenis hari dan tipe kamar yang memenuhi filter.
- Pencarian, filter, dan pagination berfungsi bersamaan.
- Tombol WhatsApp dan Google Maps mengarah pada kontak dan alamat tujuan yang benar.
- Operasi admin tidak dapat dilakukan tanpa autentikasi.
- Tampilan nyaman digunakan di desktop dan mobile.
- Tidak ada penambahan fitur di luar ruang lingkup yang disepakati tanpa revisi PRD.

## 11. Backlog MVP 2 (Tidak Dibangun pada MVP 1)

- Formulir pengajuan perubahan data dan persetujuan perubahan.
- Peta interaktif (termasuk Map View katalog).
- Master fasilitas dan pengelolaan relasi fasilitas.
- Laporan pengunjung.
- Statistik kunjungan dan klik WhatsApp.
- Akun/dashboard pengelola penginapan.

Reservasi, pembayaran, kalender tarif dinamis, dan ketersediaan kamar real-time juga berada di luar MVP 1 dan memerlukan keputusan produk terpisah apabila kelak diperlukan.

## 12. Catatan Penyederhanaan

PRD ini menggantikan konsep AsikStay dengan PangandaranStay dan menyederhanakan rancangan 14 tabel menjadi 5 tabel aplikasi. Penyimpanan galeri dan fasilitas dalam JSON adalah kompromi untuk MVP awal; struktur tersebut dapat dipisah menjadi tabel relasional jika kebutuhan meningkat. Tidak ada perubahan pada file draft lama.
