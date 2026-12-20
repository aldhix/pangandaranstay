---
name: brainstorming-ringkas
description: Langkah 2 alur per fitur Lean Vibe Kit. Brainstorming satu putaran (maks. 3 pertanyaan) untuk fitur baru atau F00, sebelum plan. Bukan untuk fix kecil, subfitur, atau UI kecil.
---
# Brainstorming ringkas (Lean Vibe Kit)

Tujuan: owner cepat memutuskan, Claude tidak menebak. Hemat token: tanpa dokumen desain, tanpa skill lanjutan.

1. Baca hanya yang perlu: kartu fitur (`scripts/board.sh daftar`), bagian PRD yang disebut kartu itu (cari judul `grep -n '^#'`, baca bagian itu saja), dan file kode yang langsung terkait. Butuh fitur lain yang belum di staging (`git branch --list <staging> --contains <branch itu>` kosong) → ikuti langkah 1 CLAUDE.md. Fitur bertampilan → `docs/kit/DESAIN.md`; project 3D → `docs/kit/3D.md`.
2. **Satu putaran**, maks. 3 pertanyaan total, dalam satu balasan. Tiap pertanyaan 2 opsi + rekomendasi. Jangan bertanya yang sudah dijawab PRD/KEPUTUSAN.
   - Fitur bertampilan: tanyakan tugas utama layar + apa yang bisa dibuang (pengguna dari KEPUTUSAN; belum ada → ikut ditanya).
   - **Tampilan alur** (wizard, form bertahap, isian/absensi di HP) → satu pertanyaannya: contoh aplikasi atau screenshot acuan.
3. Setelah dijawab: desain ≤ 10 baris di chat (alur, data, layar), lalu lanjut ke skill `plan-fitur`. Fitur bertampilan selalu **UI dulu** (CLAUDE.md langkah 4): jangan rancang tabel atau endpoint di sini.
