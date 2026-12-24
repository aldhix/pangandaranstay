#!/usr/bin/env bash
# Ringkasan posisi kerja dari Git (tanpa dokumen yang ditulis AI). Output sengaja pendek
# supaya hemat kuota saat dibaca Claude di awal sesi.
# Pemakaian: scripts/resume.sh
set -uo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib/common.sh"
ROOT="$(kit_root)"; cd "$ROOT"
main="$(staging_branch)"  # branch fitur dibuat dari staging
git rev-parse -q --verify "$main" >/dev/null || main="$(default_branch)"
branch="$(current_branch)"

echo "== Posisi kerja (dari Git) · Lean Vibe Kit v$(kit_file_version) =="
if [ -z "$branch" ]; then
  echo "Branch : (detached HEAD $(git rev-parse --short HEAD 2>/dev/null))"
elif is_protected_branch "$branch"; then
  echo "Branch : $branch (ter-deploy; jangan commit di sini, buat branch kerja)"
  last_next="$(git log -1 --format='%(trailers:key=Next,valueonly)' | sed '/^[[:space:]]*$/d' | head -1)"
  # Staging sudah masuk production (rilis) → langkah lama "ketik rilis" sudah basi.
  prodb="$(default_branch)"
  if [ "$branch" != "$prodb" ] && git rev-parse -q --verify "$prodb" >/dev/null && \
     git merge-base --is-ancestor HEAD "$prodb" 2>/dev/null; then last_next="sudah rilis, ketik: fitur berikutnya"; fi
  [ -n "$last_next" ] && echo "Langkah berikutnya: $last_next"
  others=""
  while IFS= read -r b; do
    [ -z "$b" ] || is_protected_branch "$b" && continue
    n="$(git rev-list --count "$main..$b" 2>/dev/null || echo 0)"
    [ "$n" -gt 0 ] && others="$others  $b ($n commit belum di $main)\n"
  done < <(git for-each-ref --format='%(refname:short)' refs/heads | head -20)
  [ -n "$others" ] && { echo "Branch kerja lain:"; printf '%b' "$others" | head -3; }
else
  base="$main"; git rev-parse -q --verify "$main" >/dev/null || base=""
  if [ -n "$base" ]; then
    n="$(git rev-list --count "$base..HEAD")"
    # Sudah dipromosikan: tidak ada commit baru dan staging punya commit merge branch ini.
    if [ "$n" -eq 0 ] && git log --format=%s "$base" | grep -xF "merge: $branch ke $main" >/dev/null; then
      echo "Branch : $branch (sudah di-merge ke $main)"
      echo "Langkah berikutnya: sudah di staging, mulai fitur berikutnya dari $main (git checkout $main)"
    else
      echo "Branch : $branch ($n commit di depan $main)"
      next="$(git log "$base..HEAD" --format='%(trailers:key=Next,valueonly)' | sed '/^[[:space:]]*$/d' | head -1)"
      echo "Langkah berikutnya: ${next:--}"
      [ "$n" -gt 0 ] && { echo "Commit terakhir:"; git log "$base..HEAD" -3 --format='  %h %s'; }
    fi
  else
    echo "Branch : $branch"
  fi
fi

# Papan fitur (GitHub Projects, scripts/board.sh): fitur aktif + berikutnya. Gagal dibaca → kerja tetap jalan.
if ! out="$("$(dirname "${BASH_SOURCE[0]}")/board.sh" daftar 2>&1)"; then
  case "$out" in
    *"belum dibuat"*) echo "Papan  : belum dibuat — owner siapkan izin (docs/kit/KIT-GUIDE.md, Papan fitur), lalu Claude: scripts/board.sh buat"
      [ -f docs/ROADMAP.md ] && echo "         docs/ROADMAP.md lama ikut dipindah ke papan saat itu; sementara baca dari file itu." ;;
    *) echo "Papan  : tidak terbaca (internet/login gh). Cek: gh auth status; izin papan: gh auth refresh -s project,read:org" ;;
  esac
elif [ -z "$out" ]; then
  echo "Papan  : kosong — isi kartu dari analisis PRD/ide (skill setup-proyek)"
else
  active=""; nextf=""; waiting=""
  while IFS=$'\t' read -r col title est br; do
    case "$col" in
      Progress|Review)
        if [ -n "$br" ] && [ "$br" = "$branch" ]; then active="$title ($col)"
        elif [ -z "$active" ]; then active="$title ($col)"; fi ;;
      Staging) waiting="${waiting:+$waiting, }${title%% *}" ;;
      "To Do") [ -z "$nextf" ] && nextf="$title${est:+ ($est)}" ;;
    esac
  done <<< "$out"
  echo "Fitur aktif: ${active:--}"
  [ -n "$waiting" ] && echo "Di staging, tunggu rilis: $waiting"
  # MVP dulu (v1.4.2): fitur Kelola: menunggu owner ketik `MVP oke` (dicatat di KEPUTUSAN).
  case "$nextf" in "F"*" Kelola:"*)
    kep="$( { git show "$main:docs/KEPUTUSAN.md" 2>/dev/null; cat docs/KEPUTUSAN.md 2>/dev/null; } )"
    grep -qi "MVP oke" <<< "$kep" || nextf="$nextf (tunggu owner ketik MVP oke)" ;;
  esac
  echo "Fitur berikutnya: ${nextf:--}"
fi

changes="$(git status --porcelain)"
if [ -n "$changes" ]; then
  c="$(printf '%s\n' "$changes" | wc -l | tr -d ' ')"
  echo "Belum di-commit ($c file) — JANGAN dihapus; lanjutkan lalu simpan dengan scripts/save.sh:"
  printf '%s\n' "$changes" | head -5 | sed 's/^/  /'
  [ "$c" -gt 5 ] && echo "  … dan $((c - 5)) file lain"
fi

if [ "$(git config core.hooksPath || true)" = ".githooks" ]; then echo "Hooks  : OK"
else echo "Hooks  : BELUM terpasang — minta owner menjalankan scripts/install-hooks.sh"; fi
