---
name: brainstorming-ringkas
description: Langkah 2 alur per fitur Lean Vibe Kit. Tinjau PRD, rekomendasi, dan maks. 1 pertanyaan (satu putaran) untuk fitur baru atau F00, sebelum plan. Bukan untuk fix kecil, subfitur, atau UI kecil.
---
# Brainstorming ringkas (Lean Vibe Kit)

Tujuan: owner cepat memutuskan, Claude tidak menebak. Hemat token: tanpa dokumen desain, tanpa skill lanjutan.

1. Baca hanya yang perlu: kartu fitur (`scripts/board.sh daftar`), bagian PRD yang disebut kartu itu (cari judul `grep -n '^#'`, baca bagian itu saja), dan file kode yang langsung terkait. Butuh fitur lain yang belum di staging (`git branch --list <staging> --contains <branch itu>` kosong) → ikuti langkah 1 CLAUDE.md. Fitur bertampilan → `docs/kit/DESAIN.md`; project 3D → `docs/kit/3D.md`.
2. **Tinjau PRD** (PRD = titik awal, bukan aturan mati): bandingkan bagian itu dengan KEPUTUSAN, `## Selera owner`, DESAIN, dan fitur yang sudah jadi. Tulis 1–3 poin yang berisiko meleset (tampilan dulu, lalu alur/fungsi): `PRD minta … → risikonya … → saran saya …`. Tidak ada → `PRD: tidak ada yang berisiko`. Tanpa PRD → tinjau permintaan owner dengan cara yang sama.
3. **Satu putaran**, satu balasan: poin di atas + rekomendasi untuk semua hal yang belum jelas (fitur bertampilan: tugas utama layar + apa yang dibuang), lalu **maks. 1 pertanyaan** (2 opsi + rekomendasi) yang paling menentukan. Tutup dengan `Balas ok = pakai semua saran saya`. Jangan bertanya yang sudah dijawab PRD/KEPUTUSAN; sisanya pakai rekomendasi, owner mengoreksi saat melihat UI.
   - Pilihan pertanyaan: pengguna utama (belum ada di KEPUTUSAN); **tampilan alur** (wizard, form bertahap, isian/absensi di HP) → contoh aplikasi atau screenshot acuan.
   - `ok` di sini hanya untuk saran, bukan persetujuan UI atau plan.
4. Setelah dijawab: saran yang mengubah PRD ditulis ke bagian PRD itu (`(diubah owner <tanggal>)`), lalu desain ≤ 10 baris di chat (alur, data, layar), lalu lanjut ke skill `plan-fitur`. Fitur bertampilan selalu **UI dulu** (CLAUDE.md langkah 4): jangan rancang tabel atau endpoint di sini.
