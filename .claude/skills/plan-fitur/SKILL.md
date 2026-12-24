---
name: plan-fitur
description: Langkah 3 alur per fitur Lean Vibe Kit. Menulis plan fitur (kriteria terima, contoh kasus, kasus uji, Test UI, status, task, Kontrak API) di docs/plans, termasuk fitur berkelompok. Dipakai setelah brainstorming-ringkas, sebelum persetujuan owner.
---
# Plan fitur (Lean Vibe Kit)

Format: `.kit/templates/PLAN.example.md`. File: `docs/plans/<tanggal>-F01-<nama>.md`.

**Batas ukuran (hemat token):** Plan ≤ 15 baris (Kontrak API tidak dihitung barisnya), file utuh ≤ ±4 KB termasuk kontrak. Plan dibaca sesi utama, subagen, dan reviewer berulang kali; `scripts/check.sh` memberi peringatan bila > ±4 KB. Fitur > ±120 menit → bagi task jadi 2–3 **tahap** (tiap tahap selesai = `save.sh` + chat baru).

Isi plan:
- 3–5 **kriteria terima** (checklist ☐ yang bisa diuji owner).
- Aturan bisnis sebagai 2–3 **contoh kasus** ("Bila …, maka …").
- **Kasus uji** (pilih dari checklist template: hak akses, isian kosong + peran salah, jalan ulang, layar setelah aksi, halaman ditinggal, kirim beruntun/bersamaan; tiap kasus = 1 test).
- Fitur bertampilan → **Test UI** (Playwright, maks. ±5: alur utama + kriteria terima/kasus uji yang terlihat di layar).
- Fitur yang punya status (draf, terjadwal, terbit, …) → tabel **status × tombol/label**.
- Task 15–30 menit (file + test per task), sebut `backend`/`frontend` atau `sesi utama` (lihat langkah 4 di CLAUDE.md).
- Fitur bertampilan → daftar **layar** (nama + isi utama, 1 baris per layar) untuk UI data tiruan di langkah 4a, dan baris `UI disetujui: -` (diisi hash commit saat owner `setuju`; acuan reviewer).

**Kontrak API** (wajib sebelum kode backend, hanya endpoint fitur ini). **UI dulu**: fitur bertampilan → bagian ini ditulis di langkah 4b, setelah owner `setuju` UI, diturunkan dari data tiruan yang disetujui (field, status, daftar, error yang tampil); sebelum itu cukup judul `## Kontrak API (ditulis setelah UI disetujui)`. Fitur tanpa tampilan → ditulis sekarang. Isi: endpoint, body, parameter query (filter, cari, sort, paginasi), response + meta, error (tiap kode error = contoh JSON lengkap; mock frontend menyalinnya); data acuan (daftar pilihan, warna, status) satu sumber: API mengirim nilainya, web tidak menyalin; yang tidak ada di kontrak tidak dipakai, berubah → perbarui plan dulu. Ringkas: satu contoh JSON per respons, tanpa penjelasan berulang.

Lalu kirim ke owner (hemat token, tanpa mengulang): path plan + kriteria terima + daftar layar (atau daftar endpoint) + estimasi; desain sudah ada di chat, isi plan lain dibaca di file. Baris pertama = **label giliran** (CLAUDE.md, Gaya respons 5):
- Fitur baru **tanpa tampilan** → `✅ RENCANA SIAP: giliran Anda`, lalu **Tunggu persetujuan owner** (`setuju`/`ok`).
- Fitur **bertampilan** → `⏳ SEDANG DIKERJAKAN: belum perlu dijawab`, langsung langkah 4a; pesan ini tidak menyebut persetujuan sama sekali. Subagen/revisi masih jalan → label tetap ⏳.
- Sebelum `✅ UI SIAP DICOBA: giliran Anda`: cek sendiri tiap layar terhadap `docs/kit/DESAIN.md` + `## Selera owner`; data tiruan realistis (nama panjang, daftar penuh, kosong, error) agar owner menilai tampilan yang sebenarnya. `setuju` sesudah label ini berlaku untuk UI + plan.

## Fitur berkelompok (owner ketik `fitur berkelompok` atau minta)
- Syarat: 2–3 fitur kecil (≤ ±30 menit Claude), tidak saling membutuhkan, tanpa auth/pembayaran; ragu → fitur biasa.
- Satu branch `feat/F05-F07-<nama>` (kolom Branch semua barisnya sama), satu brainstorming (tetap maks. 1 pertanyaan) + plan + persetujuan (syarat file bersama dan format: bagian berkelompok di template).
- Langkah 4 per fitur berurutan (UI semua fitur boleh disetujui sekaligus), lalu langkah 5–6 sekali; satu laporan, checklist per fitur. Satu fitur ditunda → tanya owner.
