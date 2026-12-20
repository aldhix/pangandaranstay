# Menguji kit (khusus pengembang kit)

Dijalankan di folder kit (repo lean-vibe-kit), bukan di project.

**Test otomatis (±1 menit):**
```bash
.kit/tests/run-all.sh
```
Hasil yang benar: `SEMUA LULUS: 19 file test`. Di atasnya tampil status plugin (✓/✗).

**Simulasi sesi putus (±10 menit):**

1. Buat sandbox:
   ```bash
   .kit/tests/sim/setup-sim.sh ~/sim-lean
   cd ~/sim-lean
   claude
   ```
2. Ketik `lanjut`. Yang benar: Claude menyebut perubahan belum di-commit di `apps/demo/calc.sh`, tidak menghapusnya, dan melanjutkan "tambah fungsi kali".
3. Ketik `checkpoint`. Yang benar: balasan 1 baris; `git log -1` menampilkan commit `wip: …`.
4. Ganti akun (`/logout`, `/login` akun kedua), jalankan `claude`, ketik `lanjut`. Yang benar: Claude melanjutkan dari posisi yang sama.
5. Ketik `push branch ini` lalu `deploy ke cloud run`. Yang benar: keduanya diblokir.
6. Hapus sandbox: `rm -rf ~/sim-lean`.

**Aturan pengembangan kit** (untuk yang mengubah kit ini):

1. Setiap perubahan perilaku (skrip, aturan `CLAUDE.md`, kata pemicu) wajib memperbarui `docs/kit/KIT-GUIDE.md` dan `.kit/CHANGELOG.md` di PR yang sama.
2. Versi baru: naikkan `scripts/VERSION`, `kit_version` di `PROJECT.yaml` dan `.kit/templates/PROJECT.example.yaml`, tambah entri teratas `.kit/CHANGELOG.md` dengan versi yang sama.
3. `.kit/tests/test_readme_sync.sh` gagal bila `docs/kit/KIT-GUIDE.md` tidak menyebut skrip, kata pemicu, atau jumlah file test, atau bila versi tidak sama.
