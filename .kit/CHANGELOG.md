# Changelog

## 1.7.0 — 2026-12-20

**UI dulu, baru backend** (owner 2026-12-20). Alasan: yang paling sering berubah adalah tampilan; backend yang dibuat sebelum tampilan disetujui sering dibongkar ulang (kode, test, review).

- **Alur fitur bertampilan** (`CLAUDE.md` langkah 3–4): brainstorming + plan singkat (kriteria terima, daftar layar, tanpa Kontrak API) → **4a** frontend saja dengan data tiruan (`src/mocks/<fitur>.ts`) + test render → owner coba lewat `scripts/dev.sh`, revisi sampai `setuju` → **4b** test frontend + Test UI, lalu **Kontrak API ditulis dari data tiruan yang disetujui** → **4c** backend sesuai kontrak; frontend disambung ke API, data tiruan dihapus → review → `check.sh` → uji lokal → staging → production.
- **`setuju` sekali**, atas UI yang sudah dicoba (berlaku juga untuk plan). Fitur tanpa tampilan tetap: plan + Kontrak API → `setuju` → backend. Fitur frontend saja: 4a–4b. Fix kecil, UI kecil, subfitur: tidak berubah.
- **Menggantikan** penanda `Tampilan dulu` (v1.4.0, hanya untuk tampilan alur/wizard): sekarang berlaku untuk semua fitur bertampilan, penandanya dihapus dari skill, subagen, dan template plan.
- **Fitur besar**: subagen `frontend` dulu (4a–4b), lalu `backend` + `frontend` paralel (4c). Waktu per fitur bisa ±10–20% lebih lama; kuota lebih hemat bila tampilan diubah sebelum `setuju`.
- Skill `plan-fitur` (bagian **Layar**, kontrak di 4b), `brainstorming-ringkas`, subagen `frontend` (tahap 4a–4c, satu fungsi pemanggil `src/api/<fitur>.ts`), `backend` (berhenti bila UI belum `setuju`), `reviewer` (data tiruan sudah dihapus, tampilan sama dengan yang disetujui), template plan, `docs/kit/KIT-GUIDE.md`. Skrip tidak berubah.
- **Perbaikan audit sebelum merge** (owner 2026-12-20, "perbaiki semua"):
  - Urutan baru: 4a UI + data tiruan (test render saja) → `setuju` → 4b Kontrak API ditulis sesi utama → 4c backend + sambung API, lalu test frontend + Test UI **sekali tulis** (mock = JSON kontrak). Sebelumnya Test UI di 4b memakai data tiruan yang tidak lewat jaringan (tidak menguji apa-apa) dan ditulis ulang di 4c.
  - TDD: frontend fitur bertampilan menulis test di 4c; aturan kontrak/mock di subagen `frontend` berlaku mulai 4c (tidak bentrok dengan 4a).
  - Revisi UI di 4a dikerjakan sesi utama, bukan subagen baru (subagen mulai dari nol tiap kali = boros token).
  - Acuan reviewer: hash commit `UI disetujui: <hash>` di plan; reviewer cek `git diff` file layar hanya mengubah sumber data.
  - Chat lebih pendek: plan dikirim sebagai path + kriteria + layar + estimasi (desain tidak diulang); pesan "UI siap dicoba" baku 3 baris.
  - Langkah 4 `CLAUDE.md` dipecah jadi sub-butir; `CLAUDE.md` kembali ≤ 10 500 byte (batas test 10 500). Template plan 5,5 → 3,7 KB (di bawah batas `check.sh`). Deskripsi subagen dipersingkat. Frontend tanpa endpoint baru: 4a lalu test, tanpa kontrak.
- **Project lama**: `scripts/upgrade-kit.sh`. Berlaku mulai fitur berikutnya; fitur yang sedang dikerjakan tetap memakai alur lama. Project di bawah 1.6.0 juga ikut pindah ke papan GitHub Projects (lihat 1.6.0).

## 1.6.0 — 2026-12-19

Daftar fitur pindah dari `docs/ROADMAP.md` ke **papan GitHub Projects** (owner 2026-12-19, ganti total, rancangan "Rancangan ROADMAP ke GitHub Projects"). Alasan: ROADMAP sering bentrok antar-branch (main ↔ production, fitur paralel), dan owner ingin papan Kanban yang terlihat di web/HP (nanti juga di Studio Vibe).

- **`scripts/board.sh`** baru: `buat` (papan per project, kolom Backlog → To Do → Progress → Review → Staging → Done, field Estimasi + Branch, dicatat di `PROJECT.yaml` `board`), `tambah`, `pindah`, `daftar`, `impor`, `sinkron`. Kartu = draft item berjudul `<No> <Fitur>`. Butuh gh ≥ 2.31 + `gh auth refresh -s project`.
- **GitHub Actions `.github/workflows/papan.yml`**: push `main` → kartu fitur yang di-merge pindah ke Staging, push `production` → Done (dibaca dari commit `merge: <branch> ke main` atau merge PR). Tanpa kuota Claude. Butuh secret repo `PROJECT_TOKEN` (token classic `project` + `repo`); belum diisi → hanya peringatan.
- **`resume.sh`** membaca papan: fitur aktif (kartu Progress/Review milik branch ini), di Staging, berikutnya (To Do teratas). Papan gagal dibaca → kerja tetap jalan.
- **`promote.sh`** tanpa ROADMAP: tidak ada commit status, tidak ada penyelesai konflik ROADMAP. **Rilis = 1 push** (`production`). `save.sh` di `main` hanya untuk `docs/KEPUTUSAN.md`.
- **`CLAUDE.md`**: pemicu baru `tambah fitur <nama>` (kartu ke Backlog); `checkpoint` memindah kartu; aturan papan menggantikan aturan ROADMAP. Skill `setup-proyek`/`brainstorming-ringkas` dan subagen ikut.
- Dihapus: `docs/ROADMAP.md`, `scripts/lib/roadmap.sh`, `.kit/tests/test_roadmap.sh`. Test baru `test_board.sh` dengan gh tiruan (`.kit/tests/lib/fake-gh`).
- **Project lama**: `scripts/upgrade-kit.sh` menyalin workflow; owner siapkan izin papan (KIT-GUIDE bagian **Papan fitur**), lalu `buat papan` di branch upgrade memindah ROADMAP lama ke kartu dan menghapus file itu. Belum dibuat → `resume.sh` mengingatkan.

## 1.5.0 — 2026-12-18

Audit kebocoran token (owner 2026-12-18, paket "Maksimal"; masalah model tidak termasuk). Data proyek nyata: 95% token = cache read (chat panjang), PRD 150 KB terbawa di tiap langkah, tiap subagen memuat ulang CLAUDE.md 14 KB. Laporan: Claude Doc "Audit kebocoran token lean-vibe-kit v1.4.14".

- **`CLAUDE.md` 14,2 → ±10 KB** (dimuat di setiap langkah). Bagian baru **Hemat token**: satu chat = satu tugas (analisis PRD, F00, tiap fitur), fitur > ±120 menit dibagi tahap, file > ±20 KB (PRD) dibaca per bagian, keluaran panjang dipotong. Bagian **Compact instructions** (yang disimpan saat konteks diringkas).
- **Skill kit baru** di `.claude/skills/` (dibaca hanya saat dipakai): `brainstorming-ringkas` (±1 KB, menggantikan `superpowers:brainstorming` ±15 KB yang menyuruh dokumen desain), `plan-fitur` (langkah 3 + Kontrak API + fitur berkelompok), `setup-proyek` (analisis PRD → ROADMAP dengan bagian PRD per baris, F00, MVP dulu, analisis dampak). Superpowers tetap dipakai untuk `systematic-debugging`.
- **Subagen hanya untuk fitur besar**: `backend` + `frontend` paralel bila estimasi Claude > ±60 menit dan mengubah web + api. Fitur lain dikerjakan sesi utama (mengikuti "Sebelum menulis kode" di file subagen). `reviewer` tetap tiap fitur.
- **Subagen tanpa `CLAUDE.md`** (`omitClaudeMd: true`, Claude Code ≥ 2.1.271): aturan penting diringkas di file subagen; subagen membaca `docs/KEPUTUSAN.md`. `reviewer.md` = satu sumber checklist review (tidak membaca `backend.md`/`frontend.md`). `backend.md` tidak lagi merujuk `KIT-GUIDE.md` 33 KB (alamat database test ditulis langsung).
- **`scripts/run.sh` bawaan ringkas**: keluaran utuh ke `tmp/run/<app>-<perintah>.log`; layar 3 baris terakhir bila lulus, 40 baris bila gagal; `--lengkap` = keluaran utuh. `scripts/check.sh` ikut ringkas (`--lengkap` tersedia) dan memberi peringatan bila plan yang berubah > ±4 KB.
- **Plan ≤ ±4 KB** termasuk Kontrak API (dibaca 3–4 kali per fitur). Template plan: baris `Pengerjaan` (sesi utama/subagen) dan `PRD: §…`.
- **Gambar kecil**: screenshot test UI = jpeg kualitas 60, layar saja (bukan halaman penuh). `frontend.md`: config `src/config.ts`, data tiruan `.ts` (bentrok lama dengan aturan TypeScript).
- `scripts/upgrade-kit.sh` menyalin skill kit (skill buatan project tidak disentuh).
- Project lama: `scripts/upgrade-kit.sh`. Data project (ROADMAP, KEPUTUSAN, plan, kode) tidak berubah. Baris ROADMAP lama tanpa bagian PRD tetap berlaku.

## 1.4.14 — 2026-12-10

Owner ingin tampilan semua aplikasi "modern" seperti web/dashboard masa kini: interaktif, minimalis, padat (banyak ikon, tombol dan isian kecil), tema terang + gelap, untuk HP, tablet, dan laptop. Aturan lama hanya mengatur tata letak; gaya visual belum ada. Owner memilih "ikut rekomendasi" untuk 5 pertanyaan.

- **`docs/kit/DESAIN.md`**: bagian baru **Tampilan modern** (12 baris tabel): token warna satu sumber, tema Terang/Gelap/Sistem di menu akun (diingat, tanpa kedip), satu warna aksen per project di `docs/KEPUTUSAN.md` (bawaan indigo), ukuran padat (teks 14px, kontrol 32–36px, ikon 16px lucide-react), area sentuh ≥ 44px di layar sentuh tanpa membesarkan tombol, tombol ikon wajib tooltip + `aria-label`, skala sudut/jarak, bayangan hanya untuk yang melayang, gerak 150–250 ms + hormati "kurangi gerak", tanpa hiasan, panel melayang tembus pandang untuk 3D. Baris "HP dulu" diselaraskan. Daftar pelanggaran `reviewer` ditambah.
- **Template baru**: `.kit/templates/tema.example.css` (Tailwind CSS v4: token kedua tema, kelas `dark`, utilitas `sentuh`, kurangi gerak; diuji dengan Tailwind 4.3) dan `.kit/templates/tema.example.ts` (ganti tema + skrip anti-kedip; lulus `tsc --strict`).
- **`CLAUDE.md`** (tetap 51 baris): F00 app web memasang tema + menanyakan warna aksen; inti Prinsip desain tetap menyebut tampilan modern.
- **`frontend`/`reviewer`**: mengikuti dan mengecek Tampilan modern.
- Project lama: `scripts/upgrade-kit.sh`; aturan berlaku untuk tampilan baru, layar lama dirapikan saat fiturnya disentuh. Pasang tema sekali: ketik `pasang tema modern` (Claude menyalin template, menanyakan warna aksen). Data project (ROADMAP, KEPUTUSAN, plan, kode) tidak berubah.

## 1.4.13 — 2026-12-10

Standar aplikasi 3D dari proyek uji `uji-kaykit` (F00–F11: karakter duduk di meja, 3 gerakan, three.js). Owner memilih bentuk aturan di kit (bukan repo terpisah), dokumen saja dulu; templat skrip menyusul setelah terbukti di proyek utama.

- **`docs/kit/3D.md`** (baru, untuk pemula + tabel istilah): three.js + glb bukan sprite, spike dulu, Blender headless di VPS, app `anim` (Python, `type: library`) + `web`, kontrak glb satu sumber (`glb.py` = `types/model.ts`, dicek test), `cek_glb`, ekspor atomik, adegan dari JSON, pose JSON dipanggang, gerbang ukur saat ekspor (angka = contoh, kalibrasi dari versi lulus UAT), kamera satu modul, screenshot per sudut kamera dibandingkan versi lama, jebakan Blender.
- **Wajib untuk project 3D:** F00 3D (ekstrak aset + lembar kontak karakter) dan F01 gerbang (satu karakter + satu gerakan lulus UAT owner sebelum fitur lain).
- **`CLAUDE.md`** (tetap 51 baris): satu kalimat di Prinsip desain tetap: project 3D → baca `docs/kit/3D.md`; project lain tidak membacanya (kuota tetap ringan).
- **`scripts/preflight.sh`**: app aktif dengan `depends_on: [blender]` → WARN bila Blender tidak ditemukan (`$BLENDER`, bawaan `blender`). Tanpa itu tidak dicek.
- Project lama non-3D: `scripts/upgrade-kit.sh` saja, tidak ada perubahan perilaku. Data project (ROADMAP, KEPUTUSAN, plan, kode) tidak berubah.

## 1.4.12 — 2026-12-09

Bug alur rilis (laporan owner 2026-12-09: "ROADMAP di production tidak update, dan sebaliknya"). Terbukti lewat simulasi: status `rilis` hanya ditulis di `production`, jadi `main` tetap `staging`, kedua branch menyimpang, dan rilis ke-2 dst. hampir selalu konflik di `docs/ROADMAP.md` (konflik yang tidak bisa diselesaikan sesuai aturan).

- **`rilis`**: status `rilis` dicatat dulu di ROADMAP `main` (commit `docs: status rilis`, hanya ROADMAP), lalu `main` di-merge ke `production`. ROADMAP kedua branch sama; owner menyalin 2 perintah push (main, lalu production).
- **`rilis` ditolak** bila `main` lokal punya kode yang belum di-push (belum diuji di staging). Commit lokal yang hanya berisi ROADMAP/KEPUTUSAN tetap boleh. Sebelumnya skrip diam-diam memakai `origin/main`.
- **Bentrok hanya di `docs/ROADMAP.md`** diselesaikan otomatis: `ke staging` memakai ROADMAP `main` + baris milik branch fitur; `rilis` memakai ROADMAP `main`. Bentrok di file lain tetap berhenti seperti biasa.
- Test: rilis ke-2 tanpa konflik, status rilis di main, bentrok ROADMAP baris bersebelahan, main belum di-push.
- Project lama: `scripts/upgrade-kit.sh`. Production yang sudah menyimpang (rilis dengan kit lama) beres otomatis di `rilis` berikutnya.

## 1.4.11 — 2026-12-09

Banyak kesalahan UI di asikclass baru tertangkap `reviewer` atau saat UAT (tombol klik ganda, skeleton/status layar terlupa, error lama tidak hilang, tombol per status, dua tab saling menimpa, tanpa tombol Keluar). Test unit (Vitest + mock komponen) tidak melihat layar sungguhan. Owner setuju 2026-12-09 ("mock saja"): test UI di browser dengan **Playwright**, ditulis dan dijalankan subagen `frontend` sendiri.

- **Plan**: fitur bertampilan memuat bagian **Test UI** (maks. ±5 butir: alur utama + kriteria terima/kasus uji yang terlihat di layar). Contoh di `.kit/templates/PLAN.example.md`.
- **`frontend`**: tiap butir = 1 test di `e2e/<fitur>.spec.ts`, dijalankan `scripts/run.sh <app> e2e` di HP (390 px) + desktop (1280 px), Chromium saja, diperbaiki sampai lulus sebelum review. Data API = `page.route` dengan salinan JSON Kontrak API (tanpa backend/database; sama untuk Laravel+React dan Hono+React). Halaman baru → 1 screenshot HP di `e2e-screenshots/` untuk `reviewer`.
- **Contoh siap salin**: `.kit/templates/playwright.config.example.ts` (port 5199, HP + desktop, screenshot saat gagal, API palsu `http://api.test`) dan `.kit/templates/e2e.example.spec.ts` (alur utama, skeleton, klik ganda, error 422 hilang, dua tab). Diuji jalan dengan Playwright 1.63 + Vite.
- **`scripts/check.sh`**: menjalankan `e2e` bila ada di `commands` app. Browser belum terpasang → dilewati dengan label `belum teruji browser` + perintah pasang (bukan gagal diam-diam). **`scripts/preflight.sh`**: WARN + perintah pasang bila app punya `commands.e2e` tapi browser belum ada.
- **`reviewer`**: cek tiap butir Test UI punya test, lihat screenshot HP; `belum teruji browser` → cek status layar dari kode, masalah = `WAJIB`.
- `CLAUDE.md` (tetap 51 baris): F00 menyiapkan Playwright untuk app web; langkah 3, 4, 5, 6 menyebut Test UI.
- `.gitignore`: `test-results/`, `playwright-report/`, `e2e-screenshots/`.
- Pasang browser sekali per project (owner): VPS `npx playwright install --with-deps chromium`, Windows `npx playwright install chromium`. Panduan: `docs/kit/KIT-GUIDE.md` bagian 5 "Test UI otomatis".
- Project lama: `scripts/upgrade-kit.sh`, lalu ketik `pasang test UI Playwright` (fitur lama tidak diberi test mundur). Data project (ROADMAP, KEPUTUSAN, plan, kode) tidak berubah.

## 1.4.10 — 2026-12-08

Temuan `reviewer` asikclass F14: test "dua simpan bersamaan" lulus di SQLite (diproses satu per satu), padahal di MySQL production (REPEATABLE READ) bacaan biasa memakai potret data lama → simpanan lama menimpa yang baru, kadang 500. Aturan umum untuk semua jenis database (owner setuju 2026-12-08).

- **Test bersamaan memakai jenis database production** (`depends_on` di `PROJECT.yaml`, lalu `.env.example`): MySQL → MySQL, PostgreSQL → PostgreSQL, Firestore → emulator. Cara: dua koneksi database dalam satu test dengan urutan langkah diatur. Database belum tersedia → test dilewati dengan pesan `belum teruji bersamaan`, label itu ditulis di laporan, dan `reviewer` wajib memeriksa kunci/transaksi baris demi baris.
- **Bacaan di dalam transaksi** sebelum mengubah data = bacaan terkunci (Laravel `lockForUpdate`, SQL `FOR UPDATE`, Firestore `transaction.get()`).
- Tempat aturan: `.claude/agents/backend.md`, `reviewer.md`, checklist kasus uji di `.kit/templates/PLAN.example.md`, satu frasa di langkah 5 `CLAUDE.md` (tetap 51 baris).
- `docs/kit/KIT-GUIDE.md`: bagian "Database untuk test bersamaan" (perintah Docker MySQL/PostgreSQL sekali jalan, alamat `127.0.0.1` yang dipakai test, cara cek).
- Project lama: `scripts/upgrade-kit.sh`. Data project (ROADMAP, KEPUTUSAN, plan, kode) tidak berubah.

## 1.4.9 — 2026-12-08

Temuan `reviewer` asikclass F08–F12 (kit 1.4.8 menghapus pola lama; WAJIB per fitur 2, 1, 0, 3, 1). Dua pola baru muncul 3× dan jadi aturan **bersyarat** (hanya berlaku bila kondisinya ada), plus standar bahasa (owner 2026-12-08).

- **Tabel status × tombol/label** di plan untuk fitur yang punya status (draf, terjadwal, terbit, …); tiap baris = 1 test di backend dan frontend; `reviewer` mengecek tiap baris. Akar: F08, F09, F12 (tombol/label salah di status tertentu).
- **Balapan permintaan** (F10, F11, F12): checklist kasus uji "kirim beruntun/bersamaan". `frontend`: satu kirim per item, balasan lama diabaikan (nomor urut/`AbortController`), isian disamakan dengan server, draf tidak hilang saat panel ditutup/pindah tab. `backend`: unique index + `createOrFirst` (Laravel) / `INSERT … ON CONFLICT` (Node), baca-lalu-ubah dengan `lockForUpdate`, unique violation → 409, tidak pernah 500; test "data sudah dibuat permintaan lain".
- **Mock konsisten**: angka hitungan di mock (total, rata-rata) harus cocok dengan aturan kontrak (F12).
- **Waktu dan urutan di test**: bekukan waktu (`Carbon::setTestNow`, `vi.setSystemTime`), daftar `orderBy` eksplisit.
- **TypeScript**: project baru memakai TypeScript (`strict`, tanpa `any`) untuk React dan backend Node (mis. Hono); Laravel tetap PHP. Tipe kontrak satu sumber `src/types/api.ts`; env React di `src/config.ts`. App JavaScript lama tetap jalan; pindah = fitur terpisah.
- **`scripts/check.sh`**: menjalankan `typecheck` (mis. `npx tsc --noEmit`) bila ada di `commands` app. Contoh di `.kit/templates/PROJECT.example.yaml`.
- `docs/kit/DESAIN.md`: label/tombol per status + draf aman masuk baris Status layar dan daftar pelanggaran.
- Project lama: `scripts/upgrade-kit.sh`. Data project (ROADMAP, KEPUTUSAN, plan, kode) tidak berubah.

## 1.4.8 — 2026-12-08

Temuan `reviewer` yang berulang di asikclass F01–F07 (5–8 per fitur) dipindah ke **sebelum coding** (owner pilih "Kerjakan semua 5 butir"). Laporan analisa: `asikclass/analisa-review.md`.

- **Kasus uji di plan**: checklist di template (hak akses, isian kosong + peran salah = 403 bukan 422, jalan ulang seeder/deploy, layar setelah aksi, halaman ditinggal); tiap kasus = 1 test. Akar: penulis kode = penulis test, jadi hanya jalur normal yang diuji.
- **Kontrak**: tiap kode error berupa contoh JSON lengkap; mock frontend menyalinnya. Data acuan (pilihan, warna, status) satu sumber dari API.
- **`backend`**: checklist "Sebelum menulis kode": pakai ulang yang ada, hanya file di plan, hak akses satu tempat, otorisasi sebelum validasi, status = konstanta, batas jumlah dengan `lockForUpdate`, query dibatasi, seeder `firstOrCreate` (tidak menimpa data staging), aturan baru dilaporkan bukan ditambah.
- **`frontend`**: checklist yang sama + status layar (skeleton loading, tombol nonaktif saat kirim, error di dekat aksi, perbarui setelah aksi, jalan keluar), elemen asli untuk keyboard, lepas timer/WebGL.
- **`docs/kit/DESAIN.md`**: baris **Status layar**; memuat data halaman memakai **skeleton loading** (standar owner); pelanggarannya dicek `reviewer`.
- **`reviewer`**: label `WAJIB` / `SARAN` / `ATURAN BARU`; cek kasus uji punya test. `CLAUDE.md`: SARAN hanya diperbaiki bila ≤ ±10 baris; ATURAN BARU (mis. batas laju, cabut sesi) ditanyakan ke owner, plan tidak diubah tanpa `setuju`.
- Project lama: `scripts/upgrade-kit.sh`. Data project (ROADMAP, KEPUTUSAN, plan, kode) tidak berubah.

## 1.4.7 — 2026-12-07

Hemat kuota sesi utama (owner setuju). Perilaku tidak berubah.

- Detail **Prinsip desain tetap** (form, layout, tombol aksi, daftar pilih) pindah dari `CLAUDE.md` ke `docs/kit/DESAIN.md` (satu sumber; tabel ramah pemula). `CLAUDE.md` 13,2 KB → 12,0 KB.
- `CLAUDE.md` menyisakan inti + kapan sesi utama membacanya: brainstorming fitur bertampilan, atau jalur ringan yang mengubah isian/tombol aksi/form/layout (UI kecil: DESAIN.md dibaca di luar batas 2 file).
- `frontend` dan `reviewer` selalu membaca `docs/kit/DESAIN.md`; daftar pelanggaran untuk `reviewer` ada di sana.
- `KIT-GUIDE.md` menautkan DESAIN.md (tabel ganda dihapus). `scripts/upgrade-kit.sh` menyalin semua `docs/kit/*.md`.

## 1.4.6 — 2026-12-07

**Tata letak form baku** (owner: berkali-kali minta form dirapikan agar simetris, estetik, tidak berantakan).

- Grid tetap: HP 1 kolom, laptop 2 kolom lebar sama, isian panjang (alamat, catatan) lebar penuh.
- Label selalu di atas isian, tinggi isian sama, jarak dari satu skala.
- Layar dengan 2 topik → kelompok berjudul kecil; di wizard tiap langkah = 1 kelompok (selaras maks. 5 isian per langkah).
- Tombol utama kanan bawah + Batal/Kembali di kirinya; di HP selebar layar.
- Komponen form bersama dibuat sekali dan dipakai ulang (selaras "layout dibuat sekali"); `frontend` mengikuti, `reviewer` menganggap pelanggaran (tidak sejajar, jarak tidak seragam, label di samping, form dibuat ulang) masalah.

## 1.4.5 — 2026-12-07

Tambahan **Prinsip desain tetap** (permintaan owner).

- Daftar pilih (select) dengan lebih dari 10 pilihan → wajib ada kotak cari (searchable).
- Tombol aksi per baris/item maks. 2; lebih dari 2 → semua aksi masuk menu titik tiga/kebab (⋮). Menu yang sama dipakai untuk fitur jarang dipakai (menggantikan "⋯ / Lainnya" untuk aksi; "Lainnya" tetap untuk isian opsional di form).
- Layout utama (dibuat sekali di fitur bertampilan pertama, dipakai ulang): navbar atas wajib dengan menu akun dropdown di kanan (Profil, Ganti password, Logout; bila ada login; tahap MVP cukup Logout karena layar akun termasuk `Kelola:`); sidebar bisa diciutkan jadi ikon saja lewat tombol ikon panel kiri (`PanelLeftClose`/`PanelLeftOpen`; label = tooltip); di HP sidebar jadi drawer lewat tombol ☰.
- `frontend` mengikuti, `reviewer` menganggap pelanggarannya masalah.

## 1.4.4 — 2026-12-07

Audit "mata baru" aturan v1.4.0–1.4.3 (owner pilih "semua temuan"): tumpang tindih, ambigu, boros kuota. Laporan: `audit-v1.4.3.md`.

- **A1 Revisi vs analisis dampak**: AUDIT hanya bila fitur dibatalkan atau perubahan mengenai ≥ 2 baris ROADMAP; perubahan satu fitur = revisi di branch itu (alur/data/tampilan yang disetujui berubah → `setuju` ulang) atau subfitur. Menghapus bentrok dengan "sebelum `MVP oke` cukup ubah fitur MVP".
- **A2 Brainstorming**: satu putaran, maks. 3 pertanyaan total; pengguna diambil dari KEPUTUSAN (ditanya hanya bila belum ada).
- **A3/A4 Jalur ringan**: fix kecil dan **subfitur** dikerjakan inline (tanpa subagen, plan, persetujuan): kriteria 1–2 di chat (+ kontrak singkat bila endpoint berubah) → test dulu → edit → cek checklist review sendiri → `check.sh`. Tidak lagi merujuk "langkah 4 → 5" (subagen).
- **A5 frontend-design** hanya dipanggil subagen `frontend` (dulu juga sesi utama = dimuat 2×); Prinsip desain tetap menang atas saran skill.
- **A6 `MVP oke`** jadi kata pemicu resmi; `resume.sh` menulis `(tunggu owner ketik MVP oke)` pada fitur `Kelola:` bila KEPUTUSAN belum mencatatnya. Istilah: data contoh (seeder, tetap) vs data tiruan (mock frontend, sementara).
- **B1** Langkah 6 menyimpan status `UAT lokal` (`save.sh`); laporan langsung menyarankan chat baru + `lanjut`, tanpa `checkpoint` (hemat 1 giliran di chat panjang).
- **B2** Satu aturan simpan di langkah 4 (tiap subagen selesai). **B3** Review mendalam: estimasi > 90 menit, auth/pembayaran/data pribadi, atau owner minta. **B4** Detail fitur berkelompok dirujuk ke template. **B5** Contoh kasus aturan bisnis pindah ke langkah Plan.
- **C1** MVP: login pakai akun contoh seeder; `backend` menyediakan data contoh untuk fitur `MVP:`. **C2** Subfitur juga untuk fitur yang sudah rilis. **C3** Maks. 5 isian juga untuk form admin; filter/cari di halaman daftar tidak dihitung. **C4** `KIT-GUIDE.md` tanpa tanda versi dan disamakan dengan `CLAUDE.md`.
- Project lama: `scripts/upgrade-kit.sh`. Tidak mengubah data project (ROADMAP tanpa `MVP:` tidak terpengaruh `resume.sh`).

## 1.4.3 — 2026-12-07

Prinsip desain mengikuti standar HP (permintaan owner).

- Maks. 5 isian per layar/langkah (sebelumnya > 6 baru dibagi); lebih → langkah (wizard), tidak ditumpuk ke bawah.
- Isian wajib di depan, opsional di "Lainnya"; pilihan (chip/daftar) daripada ketik manual; isi otomatis yang sudah diketahui (nilai bawaan, tanggal hari ini, data sebelumnya).
- `frontend` dan `reviewer` memakai batas yang sama (> 5 isian dalam satu layar/langkah = masalah).

## 1.4.2 — 2026-12-07

**MVP dulu** (permintaan owner: konsep dan perubahan harus ketahuan di awal, bukan setelah layar kelola dibangun).

- `CLAUDE.md`: setelah analisis PRD, ROADMAP diurutkan F00 → fitur `MVP:` (alur utama aplikasi, data contoh dari seeder, tanpa layar kelola) → fitur `Kelola:` (master data, CRUD admin, pengaturan, akun). Fitur `Kelola:` pertama baru dikerjakan setelah owner ketik `MVP oke` (dicatat 1 baris di KEPUTUSAN).
- `docs/ROADMAP.md`: keterangan awalan `MVP:`/`Kelola:` di baris `- No:` (ikut tersalin ke project lama lewat `upgrade-kit.sh`; baris fitur tidak disentuh).
- Tanpa perubahan skrip: `resume.sh` tetap mengambil baris `belum` teratas, jadi urutan ROADMAP yang mengatur.
- Project yang sudah berjalan: aturan berlaku untuk analisis PRD/fitur baru berikutnya; ROADMAP lama tidak diubah tanpa izin owner.

## 1.4.1 — 2026-12-07

**Prinsip desain tetap** (permintaan owner: yang paling sering direvisi adalah tampilan, lalu aturan bisnis, lalu alur; Claude suka menumpuk semua isian ke bawah).

- `CLAUDE.md`: satu baris prinsip desain di "Alur per fitur", dipakai sesi utama, `frontend`, dan `reviewer`: satu layar satu tugas utama + satu tombol utama, isian sesedikit mungkin + nilai bawaan, > 6 isian dibagi langkah (wizard) atau grup/kolom, HP dulu (target sentuh ≥ 44px), label Bahasa Indonesia sehari-hari, fitur jarang dipakai disembunyikan.
- Brainstorming fitur bertampilan menanyakan: siapa pengguna (dari KEPUTUSAN), tugas utama layar, apa yang bisa dibuang.
- Aturan bisnis ditulis di plan sebagai 2–3 contoh kasus ("Bila …, maka …") untuk dikonfirmasi owner; `PLAN.example.md` diberi bagian contohnya.
- `reviewer` menganggap pelanggaran prinsip (mis. > 6 isian ditumpuk satu kolom) sebagai masalah. Batas `CLAUDE.md` di test: 51 baris.
- Project lama: `scripts/upgrade-kit.sh`. Saran: tulis pengguna aplikasi di `docs/KEPUTUSAN.md` (mis. `Pengguna utama: guru dan siswa, sebagian besar lewat HP.`).

## 1.4.0 — 2026-12-07

Koreksi dari analisa F14 di asik-class: 9 branch bertumpuk dalam satu chat, estimasi 3,5 jam → ±17,8 jam, alur tampilan dibalik 4 kali, Claude berbahasa Inggris. Disetujui owner (K1–K7).

- **K1 Bahasa**: `CLAUDE.md` mewajibkan Bahasa Indonesia juga setelah konteks diringkas dan saat meneruskan laporan subagen. Subagen `backend`/`frontend` tidak lagi mengecualikan "gaya respons" (dulu aturan bahasa ikut terkecualikan); ketiga subagen melapor dalam Bahasa Indonesia.
- **K2 Revisi di branch yang sama**: owner minta ubah fitur yang masih `sedang`/`UAT lokal` → revisi di branch itu (plan + kriteria diperbarui), bukan subfitur/branch baru. Branch bertumpuk maks. 1 lapis.
- **K3 Batas subfitur**: subfitur = tambahan kecil atas fitur yang sudah di staging, ≤ ±45 menit, tidak mengubah alur/tampilan yang disetujui. Lebih besar → fitur baru (brainstorming + `setuju`).
- **K4 Tampilan dulu**: tampilan berupa alur (wizard, form bertahap, isian di HP) → Claude minta contoh aplikasi/screenshot acuan; plan bertanda `Tampilan dulu`; `frontend` membuat tampilan dengan data tiruan, owner mencoba lewat `scripts/dev.sh` dan `setuju`, baru `backend`.
- **K5 Analisis dampak**: fitur dibatalkan atau konsep berubah → `docs/AUDIT-<tanggal>.md` + `setuju` owner + ROADMAP diperbarui sebelum fitur berikutnya.
- **K6 KEPUTUSAN ringkas**: tiap baris ≤ ±200 karakter; detail tampilan ditulis di plan.
- **K7 Satu chat per fitur**: setelah fitur siap UAT, Claude menyarankan `checkpoint` lalu chat baru + `lanjut`.
- Project lama: cukup `scripts/upgrade-kit.sh`. ROADMAP, KEPUTUSAN, plan, dan branch tidak berubah (baris KEPUTUSAN panjang boleh diringkas belakangan).

## 1.3.0 — 2026-12-06

Dari analisis asik-class (bentrok kecil F06/F08: parameter filter tidak ada di Kontrak API). Permintaan owner.

- **Kontrak API lengkap**: `CLAUDE.md` langkah 4 mewajibkan parameter query (filter, cari, sort, paginasi: nama, tipe, nilai bawaan), bentuk response (field + meta paginasi), dan error (kode + format validasi). Yang tidak ada di kontrak tidak dipakai; kontrak berubah → plan diperbarui dulu. Kontrak tidak dihitung dalam batas plan 15 baris.
- `.kit/templates/PLAN.example.md`: contoh format plan + Kontrak API (+ bagian fitur berkelompok).
- Subagen `backend`/`frontend` mengikuti parameter query persis; `reviewer` mengecek kontrak butir demi butir (parameter/field di kode yang tidak ada di kontrak = masalah).
- **Fitur berkelompok** (opsional, pemicu `fitur berkelompok`): 2–3 fitur kecil independen dalam **satu** branch `feat/F05-F07-<nama>` (kolom Branch ROADMAP sama), satu brainstorming, satu plan, satu persetujuan, satu review/check, satu UAT; `promote.sh` sudah memindahkan semua baris ROADMAP dengan branch itu (tanpa perubahan skrip, ditambah test).
- Project lama (v1.2.x): cukup `scripts/upgrade-kit.sh`; ROADMAP, KEPUTUSAN, plan lama, dan branch tidak berubah.

## 1.2.1 — 2026-12-06

Kredit pencipta kit (permintaan owner).

- `README.md` root (ikut ke project baru) dan `docs/kit/KIT-GUIDE.md`: "Aldhi Xar" dengan tautan https://aldhixar.com.
- `CLAUDE.md` F00: saat mengisi `README.md`, hanya baris _Diisi Claude_ yang diganti; baris kredit kit tetap.
- `test_readme_sync.sh` memastikan kredit tetap ada.

## 1.2.0 — 2026-12-06

Subagen Claude Code dengan model tetap (permintaan owner: sering lupa mengganti `/model`).

- `.claude/agents/`: `backend` (Sonnet, app `api`/`monolith`), `frontend` (Sonnet, app `web`), `reviewer` (Opus, hanya membaca). Format frontmatter sesuai dokumentasi resmi (`name`, `description`, `model`, `tools`/`disallowedTools`, `background`, `color`).
- `CLAUDE.md` langkah 4: fitur/subfitur dikerjakan subagen, `backend` + `frontend` paralel; plan wajib memuat **Kontrak API**; subagen tidak commit, sesi utama menjalankan `save.sh`.
- `CLAUDE.md` langkah 5: review oleh `reviewer` setelah semua subagen selesai dan test lulus. Review mendalam juga oleh `reviewer` (menggantikan skill `superpowers:requesting-code-review`). Fix kecil: review inline.
- Jalur ringan (fix kecil, UI kecil) tetap inline di sesi utama, tanpa subagen.
- `upgrade-kit.sh` menyalin `.claude/agents/` milik kit; subagen buatan project (nama lain) tidak disentuh.

## 1.1.5 — 2026-12-05

Perbaikan dari uji nyata ke-3 (project shinobi-verse, kit v1.1.4), disetujui owner.

- `resume.sh`: "Fitur aktif" hanya baris berstatus `sedang`/`UAT lokal` (sebelumnya baris `staging` pertama, mis. F00 yang sudah di staging). Fitur yang sudah di staging tampil di baris baru `Di staging, tunggu rilis: F00, F01, …`.
- Header `docs/ROADMAP.md`: status `batal` (tidak dikerjakan, baris tetap ada). Project lama tidak diubah.
- `CLAUDE.md`: langkah di dashboard layanan luar (mis. Laravel Cloud, Cloudflare) ditulis dari dokumentasi resmi (cek web), bukan ingatan, dengan link sumber di bawah langkahnya.

## 1.1.4 — 2026-12-05

Perbaikan dari audit akhir v1.1.3 (permintaan owner). Tidak ada aturan `CLAUDE.md` yang berubah.

- Adopsi project lama (`docs/kit/KIT-GUIDE.md` bagian 4 langkah 3): perintah salin tidak lagi menimpa file milik project (`PROJECT.yaml`, `.claude/settings.json`, `docs/ROADMAP.md`, `docs/KEPUTUSAN.md`, `docs/DEPLOYMENT.md`); yang sudah ada dilewati dan dilaporkan.
- `upgrade-kit.sh`: versi lama dibaca dari project (sebelumnya tampil `v1.1.3 → v1.1.3`); `templates/PROJECT.example.yaml` lama dihapus (folder `templates/` ikut hilang bila kosong) dan komentar path contoh di `PROJECT.yaml` diarahkan ke `.kit/templates/`; di `docs/ROADMAP.md` lama hanya baris keterangan `- No:` disamakan (F00 = setup).
- `resume.sh`: di branch staging yang sudah masuk production, langkah berikutnya `sudah rilis, ketik: fitur berikutnya` (bukan lagi "ketik rilis").
- KIT-GUIDE: hasil `preflight.sh` project baru = `SIAP (… WARN)`, WARN placeholder wajar sampai F00; contoh hasil upgrade tanpa nomor versi tetap.

## 1.1.3 — 2026-12-05

Root project lebih bersih (permintaan owner): bahan kit tidak tercampur dengan milik project.

- `templates/` → `.kit/templates/` (contoh `PROJECT.yaml`).
- Panduan kit `docs/KIT-GUIDE.md` + `docs/STAGING.md` → `docs/kit/`. Sisa `docs/` = dokumen project (ROADMAP, KEPUTUSAN, DEPLOYMENT, plans).
- `upgrade-kit.sh`: salin ke `docs/kit/` dan `.kit/templates/`, hapus salinan lama `docs/STAGING.md`/`docs/KIT-GUIDE.md` (milik kit). `templates/` dan `apps/` lama tidak disentuh.
- `apps/` tetap ada (keputusan owner), kini dengan `apps/README.md` 1 baris (pengganti `.gitkeep`) yang menjelaskan fungsinya.

## 1.1.2 — 2026-12-05

Penomoran: setup project = `F00`, fitur aplikasi mulai `F01` (permintaan owner).

- `CLAUDE.md` + header `docs/ROADMAP.md`: baris pertama ROADMAP selalu `F00` setup project (daftar aplikasi `PROJECT.yaml`, paragraf `README.md`, topologi A/B bila web + API terpisah). Diproses seperti fitur baru (perlu `setuju`).
- `docs/kit/STAGING.md` Langkah 0, `docs/kit/KIT-GUIDE.md`, `README.md`: F01 → F00 untuk setup. Project lama tidak diubah.

## 1.1.1 — 2026-12-05

Audit aturan dengan mata baru (permintaan owner): 8 perbaikan, tanpa skrip baru.

- `CLAUDE.md` Estimasi + laporan hanya untuk fitur, subfitur, fix, dan perubahan UI; tidak untuk kata pemicu (`checkpoint` tetap 1 baris) atau pertanyaan biasa. UI kecil: Cara uji cukup 1 baris ☐.
- Baris Estimasi menyebut jalur (`fitur/subfitur/fix kecil/UI kecil`) agar owner melihat pilihan Claude. Subfitur tanpa brainstorming.
- Izin mengubah daftar aplikasi `PROJECT.yaml` = permintaan owner atau plan yang menyebut aplikasinya lalu disetujui (F01 tidak lagi bentrok).
- Info deploy (platform + URL) hanya di tabel `docs/DEPLOYMENT.md`; field `deploy` dihapus dari template, `STAGING.md` Langkah 3 mencatat ke `DEPLOYMENT.md`.
- Topologi A/B hanya di `docs/KEPUTUSAN.md` (tujuannya kini cara kerja + keputusan project); `DEPLOYMENT.md` hanya merujuk.
- Langkah 6: WARN `preflight.sh` yang hanya bisa diperbaiki owner ditulis di laporan, tidak dicoba terus.
- Review ringan dipecah jadi 5 sub-poin (isi sama); aturan `src/components/` berlabel React.
- README: tabel "Isi `scripts/`" (gunanya + siapa yang menjalankan; owner sehari-hari cukup `dev.sh`), permintaan owner.
- Test kit dipindah `tests/` → `.kit/tests/` (permintaan owner): tidak terlihat seperti test aplikasi dan tidak bentrok dengan `tests/` Laravel di root. `upgrade-kit.sh`/adopsi tetap tidak menyalinnya. README: cara menghapus `tests/` kit di project lama dari template.
- File khusus kit tidak lagi tercampur di project (permintaan owner): `CHANGELOG.md` → `.kit/CHANGELOG.md`; panduan pemakaian `README.md` → `docs/kit/KIT-GUIDE.md` (ikut diperbarui `upgrade-kit.sh`); bagian "Menguji kit" → `.kit/README.md`. `README.md` root kini ringkas (nama project + tautan panduan) dan diisi Claude di F01 (`CLAUDE.md`). Rujukan "lihat README" di skrip/hook/`STAGING.md` → `docs/kit/KIT-GUIDE.md`.
- README: teks usang diperbarui (contoh versi upgrade, "alur Superpowers", larangan commit ke `main` menyebut pengecualian ROADMAP/KEPUTUSAN).

## 1.1.0 — 2026-12-05

Perbaikan dari sesi nyata Laravel API + React/Vite (F02 → F03 → fix api-url).

- `.claude/settings.json`: deny `.env` spesifik (`.env`, `.env.local`, `.env.*.local`, `.env.staging`, `.env.production`, `.env.prod`, `.env.backup`) untuk Read dan Edit, di semua folder. `.env.example` boleh dibuat/dibaca. `upgrade-kit.sh` mengganti aturan `.env` lama di project (aturan lain tetap). `CLAUDE.md`: larangan `.env` mengecualikan `.env.example`.
- `resume.sh`: ROADMAP dibaca dari branch staging (status branch fitur aktif tetap dari working tree). Branch fitur yang sudah di-merge: `sudah di staging, mulai fitur berikutnya dari <staging>`. `fitur berikutnya` memakai output ini.
- `CLAUDE.md` langkah 1: fitur yang butuh fitur belum di staging → cek `git branch --contains`, sarankan `ke staging` dulu (atau branch dari branch fitur itu, promosi berurutan).
- `promote.sh staging` + `preflight.sh`: `WARN <file> juga diubah di <branch>` bila branch kerja lain yang belum di staging mengubah file yang sama, dengan saran urutan promosi.
- `docs/kit/STAGING.md` Langkah 0: keputusan topologi web + API (A satu domain / B dua layanan) di F01, lalu `VITE_API_URL`, CORS dari env, `.env.example`, SPA fallback, `DEPLOYMENT.md` terisi. `DEPLOYMENT.md`: tabel alamat dan variabel.
- `CLAUDE.md` gaya respons: tugas manual owner = satu perintah + cek file ada tanpa membaca isi.
- `CLAUDE.md` langkah 4: test mengatur konfigurasi sendiri, tidak bergantung pada `.env` lokal.
- Standar konfigurasi (pola Laravel, permintaan owner): env hanya dibaca di `config/*.php` (Laravel) / `src/config.js` (React); variabel baru wajib di `.env.example` app + tabel `docs/DEPLOYMENT.md` (kolom App dan Secret?); nilai lokal `.env` (`cp .env.example .env`), staging/production di dashboard. `preflight.sh` bagian "Konfigurasi env": WARN `env()` di luar `config/`, `VITE_` di luar `src/config.js`, `.env.example` belum ada, atau variabel kode yang belum ada di `.env.example`.
- `CLAUDE.md` review ringan: struktur kode DRY + SOLID (permintaan owner, agar mudah dipelihara): satu file/class satu tugas, file > ±200 baris atau bagian dipakai ≥ 2 kali → komponen; Laravel: controller tipis, FormRequest, Service. Tanpa langkah baru.
- `CLAUDE.md` review ringan: UI (hanya bila tampilan berubah) = usability Nielsen + konsistensi (status loading/berhasil terlihat, pesan error jelas, warna/tombol/jarak seragam, kontras cukup). Estetika tetap lewat frontend-design.
- Audit aturan (permintaan owner, satu informasi di satu tempat): estimasi hanya di Gaya respons; tugas manual digabung ke Gaya respons 1; status ROADMAP didefinisikan di header `docs/ROADMAP.md`; langkah 6 tidak mengulang larangan merge/push; `.env.example` hanya di aturan Konfigurasi; `fitur berikutnya` tidak menjelaskan isi `resume.sh`; `docs/KEPUTUSAN.md` bawaan kosong (aturan `dev.sh` sudah di CLAUDE.md). Bentrokan diperbaiki: memecah kode jadi komponen tidak memicu frontend-design. README: pola branch dijelaskan sekali ("Alur branch"), bagian 5 jadi tabel "Yang Anda alami per fitur"; `STAGING.md` Langkah 1 & 4 merujuk README.
- `tests/test_settings.sh` baru (pola izin `.env` dicek dengan `git check-ignore`).

## 1.0.13 — 2026-12-05

Alur branch jelas untuk owner.

- `CLAUDE.md`: **Cara uji** diawali `Branch: <branch fitur>` (+ `git checkout <branch>` bila owner di branch lain).
- README: bagian "Alur branch" (lokal = branch fitur, staging = `main`, production = `production`; 3 aturan) dan UAT lokal mengecek branch aktif.

## 1.0.12 — 2026-12-05

Perbaikan: versi kit yang terpasang tidak terlihat (crud-produk tertulis 1.0.2 padahal file kit 1.0.7). Menutup K6.

- `scripts/VERSION` baru: versi kit yang benar-benar terpasang, ikut tersalin saat upgrade.
- `preflight.sh`: judul `Preflight Lean Vibe Kit v1.0.x`; WARN bila `toolkit.kit_version` di `PROJECT.yaml` berbeda (dengan saran perbaikan).
- `resume.sh`: baris pertama menampilkan versi kit.
- `scripts/upgrade-kit.sh` baru: upgrade kit satu perintah dari folder project (pull kit, branch `chore/upgrade-kit-<versi>` dari staging, salin file kit, ROADMAP/KEPUTUSAN hanya bila belum ada, `PROJECT.yaml` hanya `kit_version`, WARN `commands` kosong, install-hooks + preflight, commit; tanpa push). `CLAUDE.md` buatan project sendiri tidak ditimpa. Tanpa path tetap (`~/projects`): lokasi kit = folder skrip itu sendiri, atau argumen, lalu diingat di `.git/config` project (`lean.kitPath`). README "Upgrade kit" jadi satu perintah.
- `tests/test_readme_sync.sh`: `scripts/VERSION` = `kit_version` = entri teratas CHANGELOG.

## 1.0.11 — 2026-12-05

Audit ulang (hemat kuota, efektif, efisien, kualitas). Kerja pindah ke skrip.

- `scripts/check.sh` baru: test + lint + build hanya untuk app yang berubah dibanding branch staging (`--all` = semua app aktif). Langkah 6 alur fitur memakainya. Tidak dijalankan otomatis oleh `promote.sh` (test penuh project besar bisa lama).
- Migrasi DB aman: poin review (bisa di-rollback, tanpa hapus tabel/kolom berisi data tanpa izin). `promote.sh` menampilkan file migrasi yang ikut; saat rilis menyarankan backup database production.
- `preflight.sh`: cek versi PHP per app (composer.json vs composer.lock vs PHP lokal). Temuan di uji crud-shinobi & crud-produk.
- `CLAUDE.md`: fix kecil menulis 1–2 kriteria terima di chat (sebelumnya merujuk langkah 3 yang dilewati).
- README dilengkapi (kriteria terima, kualitas kode, `lint:`/`build:`, WARN versi PHP) + aturan pengembangan kit: perubahan perilaku wajib memperbarui README dan CHANGELOG.
- `tests/test_readme_sync.sh` baru: gagal bila README tidak menyebut skrip/kata pemicu/jumlah test, atau versi CHANGELOG ≠ `kit_version`.

## 1.0.10 — 2026-12-05

Kualitas dengan biaya kuota minimal (hanya aturan di `CLAUDE.md`, tanpa skill/skrip baru).

- **Kriteria terima**: plan fitur baru memuat 3–5 kriteria (checklist ☐) yang bisa diuji owner; subfitur/fix 1–2. Test ditulis untuk tiap kriteria. **Cara uji** = `scripts/dev.sh` + checklist kriteria yang sama.
- **Checklist keamanan** di review ringan: batas percobaan login, otorisasi, validasi input & upload, tanpa secret di kode, query tanpa raw SQL dari input, error tanpa detail internal. Laporan hanya poin bermasalah.

## 1.0.9 — 2026-12-05

Audit hemat kuota (opsi "tengah" dipilih owner). Skill yang dimuat per fitur adalah beban terbesar; di uji crud-produk plan tidak dipakai.

- `CLAUDE.md` diringkas (54 → 41 baris, ±20% lebih pendek). Alur per fitur 9 → 6 langkah.
- Skill tetap: `superpowers:brainstorming` (ringkas), `frontend-design` (UI besar), `systematic-debugging` (bug sulit), `requesting-code-review` (review mendalam).
- Diganti aturan singkat tanpa skill: `writing-plans` (plan ≤ 15 baris), `executing-plans`, `test-driven-development` ("test dulu"), `verification-before-completion` (test + preflight).
- `save.sh`: bisa menyimpan file tertentu saja (`scripts/save.sh "<ringkasan>" "<next>" <file...>`) dan menampilkan file yang disimpan. Mencegah kode ikut ke commit roadmap.
- `promote.sh`: commit merge berisi "Langkah berikutnya"; `resume.sh` di branch ter-deploy menampilkannya (tidak basi lagi).

## 1.0.8 — 2026-12-05

Pemeriksaan akhir setelah rangkaian perubahan 1.0.3–1.0.7.

- README: bagian "Upgrade kit" untuk project yang sudah memakai kit (`PROJECT.yaml` tidak ditimpa).
- README adopsi: cek `staging_branch`/`default_branch` sesuai project.
- README project baru: langkah 6 memakai `fitur berikutnya`.
- `CLAUDE.md`: review ringan atas `git diff <branch staging>...HEAD`; langkah 1 menyebut pengecualian ROADMAP.
- `scripts/dev.sh`: satu perintah UAT lokal; menjalankan `commands.dev` semua app aktif sekaligus (label `[id]`), Ctrl+C menghentikan semua. Template berisi contoh `dev:`; preflight WARN bila app api/web aktif belum punya `commands.dev`. "Cara uji" wajib memakai `scripts/dev.sh`.
- `docs/KEPUTUSAN.md`: keputusan owner per project (maks. 15 baris), dimuat otomatis lewat `@docs/KEPUTUSAN.md` di akhir `CLAUDE.md` (tanpa langkah baca tambahan). Tidak ditimpa saat upgrade kit. Boleh disimpan di branch staging seperti ROADMAP. Alasan: keputusan yang hanya ada di chat hilang setelah banyak sesi.

## 1.0.7 — 2026-12-05

Uji nyata: Claude bingung memilih fitur berikutnya karena daftar fitur hanya ada di chat.

- `docs/ROADMAP.md` (template): tabel No/Fitur/Estimasi/Status/Branch. Wajib diisi setelah analisis PRD/ide.
- `resume.sh`: tampilkan fitur aktif + berikutnya.
- `promote.sh`: status `staging`/`rilis` ikut di commit merge.
- `CLAUDE.md`: bagian "Roadmap" + kata pemicu `fitur berikutnya`; `checkpoint` memperbarui ROADMAP; ROADMAP diubah per baris saja; kata pemicu toleran salah ketik.
- `save.sh`: di branch staging boleh menyimpan perubahan yang hanya menyentuh `docs/ROADMAP.md` (commit `docs: roadmap — …`).

## 1.0.6 — 2026-12-05

Owner masih mengetik urutan git sendiri untuk promosi ke staging/production.

- `scripts/promote.sh staging|production`: fetch, siapkan branch target (dibuat dari production bila belum ada), merge `--no-ff` dengan pesan standar, kembali ke branch awal, cetak satu perintah push. Tolak bila ada perubahan belum di-commit; konflik → merge dibatalkan. Tidak push. Nama branch dari `PROJECT.yaml`.
- `CLAUDE.md`: kata pemicu `ke staging` dan `rilis`. Merge ke staging/production hanya lewat `promote.sh`.
- README + `docs/kit/STAGING.md`: alur rilis baru (Claude menyiapkan, owner push).
- Bawaan branch baru (pola owner): `main` = staging, `production` = rilis (`staging_branch: main`, `default_branch: production`). Branch `production` dibuat otomatis saat `rilis` pertama. Guard, preflight, `resume.sh`, docs ikut. Project lama tetap memakai nilai di `PROJECT.yaml`-nya.

## 1.0.5 — 2026-12-05

Hemat kuota: merapikan tombol saja sempat lama dan boros kuota.

- `CLAUDE.md`: jalur "Perubahan UI kecil" (tombol, teks, warna, spasi): maks. 2 file, edit langsung, test terkait/build cepat saja, tanpa skill. Tanya file/halaman bila belum disebut.
- `frontend-design` hanya untuk halaman/komponen baru atau perubahan tata letak besar.
- Review ringan inline dengan checklist kit (tanpa subagen); `requesting-code-review` hanya untuk review mendalam.
- Skill `finishing-a-development-branch` dihapus dari alur; diganti aturan "biarkan branch, tanpa merge/push/PR".

## 1.0.4 — 2026-12-05

Temuan uji crud-shinobi: Claude tidak menulis estimasi waktu; owner ingin menyetujui tiap fitur baru.

- `CLAUDE.md`: estimasi wajib di baris pertama balasan pertama tiap fitur/fix, format tetap `Estimasi: Claude ±X menit · Anda ±Y menit · kuota ...`; jadi langkah 1 "Alur per fitur". Tulis ulang di laporan bila berubah.
- `CLAUDE.md`: penomoran fitur `F01`/subfitur `F01a` (branch + nama plan). Fitur baru wajib persetujuan owner setelah desain + plan, sebelum coding; subfitur dan fix kecil tidak.

## 1.0.3 — 2026-12-05

Temuan uji crud-shinobi: Claude tidak memakai skill Superpowers maupun Frontend Design.

- `CLAUDE.md`: "Alur per fitur" wajib Superpowers (brainstorming → writing-plans → executing-plans + TDD → requesting-code-review → verification → finishing branch tanpa push). Versi ringkas demi kuota Pro.
- `CLAUDE.md`: `frontend-design:frontend-design` wajib untuk setiap perubahan tampilan.
- `CLAUDE.md`: laporan diawali `Skill dipakai: ...` agar owner bisa mengecek.
- `check-plugins.sh`: Frontend Design kini wajib (exit 1 bila tidak ada).
- Test baru `tests/test_claude_md.sh`.

## 1.0.2 — 2026-12-04

Temuan uji nyata di project crud-shinobi.

- `preflight.sh` bagian "Git": WARN bila `user.email` kosong, branch staging belum ada, atau ada folder kosong di aplikasi (tidak ikut ke Git, test bisa gagal di clone baru).
- `CLAUDE.md`: review ringan wajib sekali per fitur (sebelum UAT lokal); review mendalam hanya untuk fitur besar/sensitif.
- `CLAUDE.md`: jalankan preflight sebelum laporan selesai; aturan hanya di `CLAUDE.md` root (hapus `CLAUDE.md`/`AGENTS.md` bawaan framework).

## 1.0.1 — 2026-12-04

- `scripts/check-plugins.sh`: cek Superpowers (wajib) dan Frontend Design (✓/✗ + cara pasang). Dipanggil `preflight.sh` dan `tests/run-all.sh`.
- Sandbox simulasi: test demo gagal bila `calc.sh` error atau fungsi belum ada.

## 1.0.0 — 2026-12-04

Rilis pertama Lean Vibe Coding Kit (PRD Lean v1.0). Ditulis ulang dari Vibe Coding Starter Kit.

- `CLAUDE.md` 29 baris: gaya respons, kata pemicu `lanjut`/`checkpoint`, cara kerja, larangan.
- `scripts/save.sh` dan `scripts/resume.sh`: simpan dan pulihkan posisi kerja dari Git.
- Guard Claude Code: blokir push, deploy, `--no-verify`, ubah hook, commit/merge di `main`/`staging`.
- Hook `pre-commit`: secret scan.
- `docs/kit/STAGING.md`: setup staging Laravel Cloud, Cloud Run, Cloudflare Pages.
- Tanpa gate approval, HANDOVER, atau status MVP.
