#!/usr/bin/env bash
# Checkpoint: simpan perubahan di branch kerja sebagai satu commit WIP.
# Pemakaian: scripts/save.sh "<ringkasan>" ["<langkah berikutnya>"] [file...]
# Tanpa daftar file: semua perubahan disimpan. Dengan daftar file: hanya file itu.
# Contoh:    scripts/save.sh "validasi form login" "tambah tombol logout"
#            scripts/save.sh "MVP oke" "fitur berikutnya" docs/KEPUTUSAN.md
# "Langkah berikutnya" disimpan sebagai trailer "Next:" dan dibaca scripts/resume.sh.
set -uo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib/common.sh"

[ -n "${1:-}" ] || { echo 'Pemakaian: scripts/save.sh "<ringkasan>" ["<langkah berikutnya>"]' >&2; exit 2; }
summary="$1"; next="${2:-}"; shift; [ $# -gt 0 ] && shift; files=("$@")
ROOT="$(kit_root)"; cd "$ROOT"
branch="$(current_branch)"
[ -n "$branch" ] || die "HEAD tidak berada di branch (detached)" 2
if [ -z "$(git status --porcelain)" ]; then info "Tidak ada perubahan untuk disimpan."; exit 0; fi
prefix="wip"
if is_protected_branch "$branch"; then
  # Pengecualian: di branch staging, perubahan yang HANYA menyentuh docs/KEPUTUSAN.md boleh disimpan
  # (keputusan owner, mis. `MVP oke`). Daftar fitur ada di papan GitHub Projects, bukan file.
  if [ ${#files[@]} -gt 0 ]; then others="$(printf '%s\n' "${files[@]}" | grep -vxF 'docs/KEPUTUSAN.md' || true)"
  else others="$(git status --porcelain --untracked-files=all | cut -c4- | grep -vxF 'docs/KEPUTUSAN.md' || true)"; fi
  if [ "$branch" = "$(staging_branch)" ] && [ -z "$others" ]; then
    prefix="docs:"
  else
    die "jangan simpan langsung di '$branch' (branch ini ter-deploy). Buat branch kerja dulu: git checkout -b feat/<nama>" 2
  fi
fi

if [ ${#files[@]} -gt 0 ]; then git add -- "${files[@]}" || die "file tidak ditemukan: ${files[*]}" 2
else git add -A; fi
git diff --cached --quiet && { info "Tidak ada perubahan pada file yang disebut."; exit 0; }
if [ "$prefix" = wip ]; then args=(-q -m "wip: $summary"); else args=(-q -m "$prefix $summary"); fi
[ -n "$next" ] && args+=(--trailer "Next: $next")
git commit "${args[@]}" || die "commit gagal (lihat pesan hook di atas)" 1
info "Tersimpan: $(git log -1 --format='%h %s')"
info "File: $(git show --name-only --format= HEAD | head -8 | paste -sd ' ' -)"
[ -z "$(git status --porcelain)" ] || info "Belum disimpan: $(git status --porcelain | wc -l | tr -d ' ') file lain."
