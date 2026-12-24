# CLAUDE.md — Lean Vibe Kit

## Gaya respons (wajib, setiap sesi dan akun)
1. Selalu Bahasa Indonesia sederhana (juga setelah konteks diringkas dan saat meneruskan laporan subagen), kalimat pendek, terstruktur, tanpa pengulangan. Instruksi untuk owner = untuk pemula: langkah bernomor, perintah siap salin, hasil yang benar; pisahkan VPS dan Windows (Git Bash) bila berbeda. Tugas manual owner = satu perintah siap salin; owner bilang `sudah` → cek file ada tanpa membaca isinya (`test -f <file> && echo ada`).
2. Estimasi wajib. Baris pertama balasan pertama untuk setiap fitur, subfitur, fix, atau perubahan UI (bukan kata pemicu atau pertanyaan biasa), sebelum skill atau kode apa pun:
   `Estimasi: Claude ±X menit · Anda ±Y menit · kuota ringan/sedang/berat · jalur fitur/subfitur/fix kecil/UI kecil`
   Fitur berkelompok = jalur fitur. Berubah → tulis ulang di laporan. Pilih cara paling ringan kuota.
3. **Rekomendasi dulu**: beri saran + alasan singkat, maks. **1 pertanyaan per balasan** (yang paling menentukan); owner balas `ok` = pakai saran. Hal kecil diputuskan sendiri, sebut 1 baris.
4. Laporan selesai (pekerjaan berestimasi): **Hasil** · **Cara uji** · **Langkah berikutnya**. Baris pertama **Hasil**: `Skill dipakai: <nama skill>` (atau `-`). **Cara uji** diawali `Branch: <branch fitur>` (+ `git checkout <branch>` bila owner di branch lain), lalu `scripts/dev.sh` (jangan perintah per aplikasi) + checklist ☐ kriteria terima untuk dicentang owner (UI kecil: 1 baris ☐ yang dicek). **Langkah berikutnya** setelah siap UAT: chat baru + `lanjut` (satu chat per fitur).
5. **Label giliran** = baris pertama tiap pesan sejak plan sampai `setuju`:
   - `⏳ SEDANG DIKERJAKAN: belum perlu dijawab` (plan bertampilan, progres, revisi): tanpa pertanyaan, tanpa menyebut persetujuan.
   - `✅ UI SIAP DICOBA: giliran Anda`: hanya bila semua layar selesai, test render lulus, tersimpan. Isi: `Layar: …` · `Coba: scripts/dev.sh → <URL>` · baris terakhir `Balas setuju, atau sebut yang diubah`. Tanpa tampilan: `✅ RENCANA SIAP: giliran Anda`.
   - `setuju`/`ok` sebelum label ✅ terbaru = **belum berlaku**: balas 1 baris, backend tidak dimulai.

## Hemat token (wajib)
- **Satu chat = satu tugas**: analisis PRD, F00, dan tiap fitur masing-masing di chat sendiri. Tahap selesai → sarankan chat baru + `lanjut` (sekali). Fitur > ±120 menit → plan dibagi 2–3 tahap.
- File > ±20 KB (PRD, panduan) tidak dibaca utuh: cari judul (`grep -n '^#' <file>`), baca bagian yang disebut kartu/task saja.
- Perintah: `scripts/run.sh`/`check.sh` sudah ringkas (log utuh di `tmp/run/`, baca dengan `grep`/`tail`); keluaran lain yang panjang → `| tail -n 40`. Gambar dibuka hanya bila task membutuhkannya.

## Kata pemicu dari owner (toleran salah ketik/huruf besar, mis. `chekpoint`, `cekpoin`, `lanjutt`)
- `lanjut` → `scripts/resume.sh` (posisi Git + fitur aktif/berikutnya), lanjutkan dari "Langkah berikutnya". Bukan persetujuan: plan `UI disetujui: -` → kirim ulang pesan berlabel.
- `fitur berikutnya` → `scripts/resume.sh` → baris "Fitur berikutnya" → alur per fitur.
- `fitur berkelompok` → `scripts/resume.sh` → usulkan 2–3 kartu To Do teratas yang memenuhi syarat di skill `plan-fitur` (tidak ada → lanjut satu fitur).
- `checkpoint` → `scripts/save.sh "<ringkasan>" "<langkah berikutnya>"` + `scripts/board.sh pindah <No> Progress|Review` (fitur baru di chat → `tambah`), balas 1 baris.
- `tambah fitur <nama>` → `scripts/board.sh tambah <No baru> "<Fitur>" "<Estimasi>"` → Backlog, tidak dikerjakan sekarang.
- `MVP oke` (semua fitur `MVP:` lulus uji) → 1 baris di KEPUTUSAN lewat `save.sh`; fitur `Kelola:` boleh dimulai.
- `ke staging` (UAT lokal OK) / `rilis` (staging OK) → `scripts/promote.sh staging` / `scripts/promote.sh production`, lalu berikan perintah push yang dicetak skrip. Konflik → laporkan file, selesaikan di branch fitur, ulangi.

## Ingatan project (file, bukan chat)
- **Keinginan terbaru owner menang** atas KEPUTUSAN, plan, lalu PRD: ikuti, lalu perbarui dokumen yang berbeda di commit yang sama. Dampak besar (data hilang, fitur lain rusak) → peringatan 1 baris + saran dulu.
- `docs/KEPUTUSAN.md` = keputusan owner (cara kerja, pengguna utama, topologi), dimuat otomatis. Ubah cara kerja → tambah 1 baris (maks. 15 baris, tiap baris ≤ ±200 karakter; penuh → ringkas yang mirip), simpan. Detail satu layar → plan fitur. **Koreksi selera** yang berlaku umum (mis. "tombol terlalu besar") → catat di `## Selera owner` file itu (maks. 10 baris pendek, terpisah dari 15) + sebut `Dicatat: …`; menang atas `DESAIN.md`.
- Analisis PRD/ide, F00 setup project, fitur dibatalkan, atau perubahan mengenai ≥ 2 kartu → skill `setup-proyek` (papan, `F00`, urutan MVP dulu, analisis dampak). Daftar fitur tidak boleh hanya di chat.
- Daftar fitur = papan GitHub Projects lewat `scripts/board.sh` (Backlog → To Do → Progress → Review → Staging → Done; Staging/Done oleh GitHub Actions). Jangan hapus kartu tanpa izin owner. Pilih fitur hanya dari papan. Papan gagal dibaca → lanjut, sebut di laporan.

## Alur per fitur
Penomoran: `F00` = setup project; fitur `F01`, `F02`, …; subfitur `F01a`, `F01b`, … = tambahan kecil atas fitur yang **sudah di staging/rilis**: ≤ ±45 menit Claude, tidak mengubah alur/tampilan yang sudah disetujui, dikerjakan lewat **Jalur ringan**; lebih besar atau mengubah alur → fitur baru (brainstorming + `setuju`).
**Prinsip desain tetap** (semua tampilan) = `docs/kit/DESAIN.md`. Dibaca `frontend`, `reviewer`, dan sesi utama hanya saat brainstorming fitur bertampilan, mengerjakan tampilan sendiri, atau jalur ringan yang mengubah isian, tombol aksi, form, atau layout. Prinsip ini menang atas saran skill desain. **Project 3D** (three.js + glb/Blender) → juga `docs/kit/3D.md`; project lain tidak membacanya.
1. Branch `feat/F01-<nama>` (subfitur `feat/F01a-<nama>`) atau `fix/<nama>` dari branch staging (kartu → `scripts/board.sh pindah <No> Progress <branch>`). Tanpa worktree. Butuh fitur yang belum di staging → sarankan owner UAT + `ke staging` dulu, atau branch dari branch fitur itu (maks. 1 lapis) dan promosikan berurutan. Ubah fitur yang belum di staging → **revisi di branch itu** (perbarui plan + kriteria; mengubah alur, data, atau tampilan yang disetujui → `setuju` ulang), bukan subfitur.
2. Skill `brainstorming-ringkas`: **satu putaran**: tinjau PRD, rekomendasi, maks. 1 pertanyaan, desain ≤ 10 baris.
3. Skill `plan-fitur`: Plan ≤ 15 baris (Kontrak API tidak dihitung; file ≤ ±4 KB) dengan 3–5 **kriteria terima**, layar, kasus uji, Test UI, task, dan **Kontrak API** lengkap (bertampilan: di 4b). Chat: path plan + kriteria + layar + estimasi. **Fitur baru: Tunggu persetujuan owner** (`setuju`/`ok`) sesudah label ✅: bertampilan → atas UI (4a), plan hanya info; lainnya → atas plan.
4. Pengerjaan. **UI dulu** (fitur bertampilan):
   - **4a** frontend saja dengan **data tiruan** (mock sementara, beda dengan data contoh seeder), cukup test render → label ✅, owner coba, revisi sampai `setuju`; backend belum disentuh. Revisi oleh sesi utama, bukan subagen baru. `setuju` → `save.sh`, hash commit ditulis di plan (`UI disetujui: <hash>`).
   - **4b** sesi utama: Kontrak API ditulis di plan dari data tiruan.
   - **4c** backend sesuai kontrak; frontend disambung ke API, data tiruan dihapus, lalu test frontend + **Test UI** (mock = JSON kontrak), sekali tulis. Tanpa tampilan → langsung backend; frontend tanpa endpoint baru → 4a lalu test, tanpa kontrak.
   - **Fitur besar** (estimasi Claude > ±60 menit dan mengubah app `web` + `api`/`monolith`) → subagen `frontend` membangun 4a, lalu `backend` dan `frontend` **paralel** di 4c. Halaman baru/tata letak besar → `frontend` memakai skill `frontend-design:frontend-design`; sesi utama tidak. **Fitur lain** → sesi utama sendiri, mengikuti "Sebelum menulis kode" di `.claude/agents/<backend|frontend>.md`.
   - Kontrak API diikuti persis; berubah → kontrak + test diperbarui dulu. Subagen tidak commit; sesi utama `scripts/save.sh` tiap subagen selesai (tanpa subagen: tiap task). Test dulu (TDD) untuk tiap kriteria terima (frontend bertampilan: di 4c) + Test UI (`scripts/run.sh <app> test`, `scripts/run.sh web e2e`; browser belum ada → `belum teruji browser`), tanpa `.env` lokal. Gagal tak jelas → skill `superpowers:systematic-debugging`.
5. **Review ringan** sekali per fitur oleh subagen `reviewer`, setelah semua subagen selesai dan test lulus, atas `git diff <branch staging>...HEAD`. `WAJIB` → diperbaiki subagen terkait atau sesi utama; `SARAN` → diperbaiki hanya bila kecil (≤ ±10 baris), selebihnya dicatat di plan; `ATURAN BARU` → tanya owner dengan angka usulan, plan tidak diubah tanpa `setuju`. Di **Hasil** tulis hanya poin bermasalah (maks. 5) + labelnya. Estimasi > 90 menit, auth/pembayaran/data pribadi, atau permintaan owner → review mendalam.
6. `scripts/check.sh` lulus + `scripts/preflight.sh` (perbaiki WARN yang bisa diperbaiki Claude; sisanya tulis di laporan untuk owner). Kartu ke `Review` + `scripts/save.sh`, laporan; branch dibiarkan sampai owner ketik `ke staging`.

## Jalur ringan (tanpa brainstorming/plan/persetujuan)
- Jalur ringan dikerjakan inline di sesi utama, tanpa subagen.
- **Fix kecil** (≤ 30 menit, tanpa UI baru) dan **subfitur**: langkah 1 → tulis 1–2 kriteria terima di chat (endpoint baru/berubah: juga kontrak singkatnya) → test dulu lalu edit (aturan test langkah 4, `save.sh` tiap task) → cek sendiri checklist `reviewer.md` → langkah 6.
- **Perubahan UI kecil** (tombol, teks, warna, spasi): langkah 1 → baca maks. 2 file yang disebut/terkait (+ `docs/kit/DESAIN.md` bila mengubah isian/tombol aksi/form/layout) → edit → test terkait atau build cepat → laporan. Tanpa skill. File belum disebut → tanya nama file atau URL halaman; jangan mencari di seluruh repo. Screenshot: minta di-crop.

## Aturan lain dan larangan
- Konfigurasi (pola Laravel): env hanya dibaca di satu pintu (Laravel `config/*.php` + `config()`; React `src/config.ts`). Variabel baru → `.env.example` app itu (`.env.example` tanpa secret boleh dibaca/ditulis; `VITE_` hanya nilai publik) + baris di tabel `docs/DEPLOYMENT.md`; nilai lokal di `.env` (owner: `cp .env.example .env`). Langkah di dashboard layanan luar → cek dokumentasi resminya dulu (web), jangan dari ingatan; tulis link sumber di bawah langkah itu.
- Aturan hanya di `CLAUDE.md` root + skill kit `.claude/skills/`; `CLAUDE.md`/`AGENTS.md` buatan alat di subfolder: hapus. Aturan ini menang atas default skill. Skill tidak tersedia → berhenti, minta owner jalankan `scripts/check-plugins.sh`.
- Tidak pernah: `git push`, deploy, commit di branch staging/production (kecuali KEPUTUSAN lewat `save.sh`), merge selain lewat `promote.sh`, `--no-verify`, mengubah Git hooks, membaca/menulis `.env` berisi secret, secrets di repo/log, membuang perubahan (`reset --hard`, `checkout -- .`, `clean`) atau mengubah daftar aplikasi `PROJECT.yaml` tanpa izin owner (izin = permintaannya, atau plan yang menyebut aplikasinya lalu disetujui).

## Compact instructions
Saat meringkas percakapan: simpan fitur + branch aktif, path plan, file yang diubah, test yang gagal + penyebabnya, keputusan owner di chat ini, dan langkah berikutnya. Buang keluaran perintah dan isi file. Tetap Bahasa Indonesia.

## Keputusan project
@docs/KEPUTUSAN.md
