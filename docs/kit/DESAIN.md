# Prinsip desain tetap (Lean Vibe Kit)

Berlaku untuk **semua tampilan**, tanpa perlu owner minta. Prinsip ini menang atas saran skill desain (mis. `frontend-design`); `## Selera owner` di `docs/KEPUTUSAN.md` menang atas prinsip ini.

Siapa membaca file ini:
- Subagen `frontend` (saat membuat tampilan) dan `reviewer` (saat mengecek UI): selalu.
- Sesi utama: hanya saat brainstorming fitur bertampilan, atau saat jalur ringan (fix kecil, subfitur, UI kecil) mengubah isian, tombol aksi, form, atau layout.

Preferensi tampilan khusus project (mis. pengguna utama, acuan gaya) ditulis di `docs/KEPUTUSAN.md`, bukan di sini. File ini diperbarui `scripts/upgrade-kit.sh`; jangan diedit.

| Prinsip | Aturan |
|---|---|
| Satu layar, satu tugas | Satu tugas utama dan satu tombol utama per layar. |
| Isian sedikit | Hanya yang perlu; sisanya diisi nilai bawaan. |
| Form pendek (standar HP) | **Maks. 5 isian per layar/langkah**, juga form admin (filter/cari di halaman daftar tidak dihitung). Lebih → dibagi jadi langkah (wizard), jangan ditumpuk ke bawah. Isian wajib di depan, yang opsional di bagian "Lainnya" (dilipat). |
| Pilih, bukan ketik | Pilihan (chip/daftar) daripada ketik manual. **Pilihan > 10 → daftar pilih dengan kotak cari** (searchable). Yang sudah diketahui diisi otomatis (nilai bawaan, tanggal hari ini, data sebelumnya). |
| HP dulu | Nyaman di layar HP; area sentuh ≥ 44px di layar sentuh (tampilan tetap ramping, lihat **Tampilan modern**). |
| Bahasa sehari-hari | Label Bahasa Indonesia sehari-hari, tanpa istilah teknis. |
| Tombol aksi ringkas | **Maks. 2 tombol aksi per baris/item** (mis. Ubah, Hapus). Lebih dari 2 (mis. Lihat, Ubah, Hapus) → **semua** masuk **menu titik tiga (⋮)**, disebut juga menu kebab. Fitur yang jarang dipakai juga ditaruh di menu ini. |
| Form rapi (baku) | Komponen form bersama dibuat sekali, dipakai semua halaman. HP 1 kolom; laptop 2 kolom lebar sama; isian panjang (alamat, catatan) lebar penuh. Label selalu di atas isian, tinggi isian sama, jarak dari satu skala. Satu layar berisi 2 topik → isian dikelompokkan dengan judul kecil (wizard: 1 langkah = 1 kelompok). Tombol utama kanan bawah, Batal/Kembali di kirinya; di HP tombol selebar layar. |
| Status layar | Memuat data halaman (daftar, kartu, tabel, detail) → **skeleton loading**: kerangka abu-abu berbentuk mirip isi asli, dari satu komponen bersama (bukan teks "Memuat…" atau spinner besar). Tombol kirim/simpan → nonaktif + spinner kecil selama mengirim (cegah klik ganda). Pesan error di dekat aksi penyebabnya, hilang saat isian diubah. Setelah aksi (simpan, hapus, gagal) tampilan langsung diperbarui. Selalu ada jalan keluar (Kembali/Keluar). Label dan tombol per status mengikuti tabel status di plan. Menutup panel atau pindah tab tidak menghilangkan isian yang belum disimpan. |
| Layout utama | Dibuat sekali di fitur bertampilan pertama, lalu dipakai ulang. Navbar atas wajib; di kanannya menu akun *dropdown*: Profil, Ganti password, Logout (bila ada login; tahap MVP cukup Logout, Profil dan Ganti password ikut fitur `Kelola:`). Sidebar (bila ada) bisa diciutkan jadi ikon saja lewat tombol ikon panel kiri (mis. `PanelLeftClose`/`PanelLeftOpen` di lucide-react); nama menu muncul sebagai *tooltip*. Di HP sidebar jadi *drawer* yang dibuka lewat tombol ☰. |

## Tampilan modern (gaya visual, v1.4.14)

Gaya bawaan semua aplikasi: **minimalis dan padat** seperti dashboard masa kini (banyak ikon, tombol dan isian kecil), **tema terang + gelap**, nyaman di HP, tablet, dan laptop. Alat: **Tailwind CSS** + ikon **lucide-react** (Laravel Blade juga Tailwind). Titik awal: `.kit/templates/tema.example.css` (token warna, kedua tema, area sentuh) dan `.kit/templates/tema.example.ts` (ganti tema), dipasang di F00.

| Bagian | Aturan |
|---|---|
| Token satu sumber | Warna hanya dari token tema (`bg-bg`, `bg-surface`, `text-fg`, `text-muted`, `border-line`, `bg-accent`, `text-danger`, …) di satu file CSS. Kode tidak menulis warna langsung (`#4f46e5`, `bg-blue-600`, `style={{color}}`). Warna data acuan (status, kategori) tetap dari API. |
| Tema terang + gelap | Bawaan ikut perangkat. Tombol ganti **Terang / Gelap / Sistem** di menu akun; pilihan diingat (`localStorage`) dan dipasang sebelum halaman tampil (tanpa kedip). Kedua tema terbaca: kontras teks ≥ 4,5:1. |
| Warna aksen | Satu warna aksen per project, ditulis di `docs/KEPUTUSAN.md` (bawaan kit: indigo). Aksen hanya untuk tombol utama, tautan, menu aktif, dan cincin fokus. Merah/kuning/hijau hanya untuk status (bahaya, peringatan, berhasil). |
| Ukuran padat | Teks dasar 14px (`text-sm`), keterangan 12px (`text-xs`). Isian dan tombol tinggi 36px (`h-9`); tombol kecil/ikon 32px (`h-8`, `size-8`). Ikon 16px (`size-4`), semua dari lucide-react. Baris tabel 36–40px, kepala tabel lengket saat digulir. Angka di tabel `tabular-nums`. |
| Layar sentuh | HP/tablet: tampilan tetap ramping, tapi area sentuh diperluas jadi ≥ 44px lewat utilitas `sentuh` di template (aktif di `pointer: coarse`). Jangan membesarkan tombolnya. |
| Ikon | Tombol ikon saja → wajib *tooltip* + `aria-label` berisi nama aksinya. Tombol utama (Simpan, Kirim) = ikon + teks. Satu aksi = satu ikon yang sama di semua halaman. |
| Sudut, garis, bayangan | Isian/tombol `rounded-md` (6px); kartu/panel `rounded-lg`–`rounded-xl` (8–12px). Pemisah = garis tipis 1px `border-line`, bukan bayangan. Bayangan halus hanya untuk yang melayang: menu, dropdown, tooltip, dialog, panel 3D. |
| Jarak | Skala 4px saja (Tailwind `1, 2, 3, 4, 6, 8`). Isi kartu `p-4`, jarak antar-bagian `gap-6`. |
| Gerak halus | Arah kursor, tekan, buka menu/dialog, ganti tema: 150–250 ms (`duration-150`/`200`, `ease-out`). Tanpa animasi > 300 ms atau berulang (kecuali skeleton dan spinner). Pengaturan "kurangi gerak" di perangkat dihormati (sudah di template). |
| Umpan balik | Arah kursor → latar berubah halus; tekan → sedikit lebih gelap; fokus keyboard → cincin aksen (`focus-visible:ring-2`); nonaktif → redup (`opacity-50`) + kursor dilarang. |
| Minimalis | Tanpa hiasan: tanpa gradien besar, emoji di tombol, atau ilustrasi (kecuali layar kosong "Belum ada data"). Satu jenis huruf sans (huruf sistem atau Inter yang dipasang lewat npm, bukan CDN). |
| Panel melayang (3D) | Kontrol di atas adegan 3D = panel kecil melayang di tepi layar: latar tembus pandang + buram (`bg-surface/80 backdrop-blur`), `rounded-xl`, bayangan halus. Hanya kontrol penting; tengah adegan tidak tertutup. |

Project lama: aturan ini berlaku untuk tampilan baru; layar lama dirapikan saat disentuh fitur/subfitur (bukan sekaligus).

Pelanggaran yang dianggap masalah oleh `reviewer`: > 5 isian dalam satu layar/langkah, daftar pilih > 10 pilihan tanpa kotak cari, > 2 tombol aksi berjejer per baris/item, layout utama tanpa navbar/menu akun dropdown/sidebar yang bisa diciutkan, form yang tidak mengikuti tata letak baku (isian tidak sejajar, lebar/tinggi beda, jarak tidak seragam, label di samping, form dibuat ulang tanpa komponen bersama), memuat data halaman tanpa skeleton loading, tombol kirim yang bisa diklik dua kali, pesan error jauh dari aksinya atau tidak hilang, tombol/label yang tidak sesuai tabel status di plan, draf isian hilang saat panel ditutup/pindah tab, warna ditulis langsung (bukan token tema), salah satu tema tidak terbaca atau kontras rendah, tombol ikon tanpa tooltip/`aria-label`, area sentuh < 44px di layar sentuh, ukuran/sudut/jarak di luar skala, animasi > 300 ms atau tidak menghormati "kurangi gerak", bayangan atau hiasan berlebihan.
