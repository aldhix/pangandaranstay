#!/usr/bin/env bash
# Promosi lokal: merge --no-ff ke branch staging atau production. TIDAK push.
# Pemakaian: scripts/promote.sh staging     → merge branch fitur saat ini ke staging_branch
#            scripts/promote.sh production  → staging_branch di-merge ke default_branch (production = salinan staging)
# Kartu papan fitur pindah ke Staging/Done otomatis lewat GitHub Actions saat owner push (scripts/board.sh sinkron).
# Nama branch dibaca dari PROJECT.yaml (project.staging_branch, project.default_branch).
# Selesai: kembali ke branch awal dan mencetak satu perintah push untuk owner.
set -uo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib/common.sh"

usage='Pemakaian: scripts/promote.sh staging|production'
ROOT="$(kit_root)"; cd "$ROOT"
main="$(default_branch)"; stg="$(staging_branch)"
start="$(current_branch)"
[ -n "$start" ] || die "HEAD tidak berada di branch (detached)" 2

case "${1:-}" in
  staging)
    is_protected_branch "$start" && die "jalankan dari branch fitur (feat/...), bukan '$start'." 2
    src="$start"; target="$stg" ;;
  production) src="$stg"; target="$main" ;;
  *) die "$usage" 2 ;;
esac
[ -z "$(git status --porcelain)" ] || die "ada perubahan belum di-commit. Simpan dulu: scripts/save.sh \"<ringkasan>\"" 2

has_origin=0
if git remote get-url origin >/dev/null 2>&1; then
  has_origin=1
  git fetch -q origin || warn "git fetch origin gagal; memakai data lokal."
fi
remote_has() { [ "$has_origin" = 1 ] && git rev-parse -q --verify "refs/remotes/origin/$1" >/dev/null; }
local_has() { git rev-parse -q --verify "refs/heads/$1" >/dev/null; }

back() { git checkout -q "$start" 2>/dev/null || true; }

# Branch kerja lain (belum di staging) yang mengubah file yang sama → WARN di akhir.
overlap=""; [ "$1" = staging ] && overlap="$(overlap_report "$src" "$stg")"

src_ref="$src"; stg_commit=0
if [ "$1" = production ]; then
  # Sumber production = staging yang sudah di-push (itu yang diuji).
  if local_has "$src"; then
    git checkout -q "$src" || die "tidak bisa pindah ke '$src'" 1
    if remote_has "$src"; then
      git merge -q --ff-only "origin/$src" >/dev/null 2>&1 || { back; die "'$src' lokal berbeda dengan origin/$src. Minta owner cek dulu." 1; }
    fi
  elif remote_has "$src"; then
    git checkout -q -b "$src" --track "origin/$src" || die "tidak bisa membuat '$src' dari origin" 1
  else
    die "branch sumber '$src' tidak ditemukan" 1
  fi
  # Commit lokal yang belum di-push hanya boleh berisi KEPUTUSAN (kode harus sudah diuji di staging).
  if remote_has "$src" && git diff --name-only "origin/$src" HEAD | grep -vxF 'docs/KEPUTUSAN.md' >/dev/null; then
    back; die "'$src' lokal punya kode yang belum di-push (belum diuji di staging). Owner: git push origin $src, uji staging, lalu ketik rilis lagi." 1
  fi
  remote_has "$src" && [ -n "$(git rev-list "origin/$src..HEAD")" ] && stg_commit=1
fi

# Siapkan branch target (ikuti origin bila ada).
if local_has "$target"; then
  git checkout -q "$target" || die "tidak bisa pindah ke '$target'" 1
  if remote_has "$target"; then
    git merge -q --ff-only "origin/$target" >/dev/null 2>&1 || { back; die "'$target' lokal berbeda dengan origin/$target. Minta owner cek dulu." 1; }
  fi
elif remote_has "$target"; then
  git checkout -q -b "$target" --track "origin/$target" || die "tidak bisa membuat '$target' dari origin" 1
elif [ "$1" = production ]; then
  # Rilis pertama: production dibuat dari staging.
  git checkout -q -b "$target" "$src_ref" || die "tidak bisa membuat '$target' dari $src_ref" 1
  info "Branch '$target' dibuat dari $src_ref (rilis pertama)."
else
  base="$main"; remote_has "$main" && base="origin/$main"
  git rev-parse -q --verify "$base" >/dev/null || die "branch '$target' dan '$main' tidak ditemukan. Lihat docs/kit/STAGING.md Langkah 1" 1
  git checkout -q -b "$target" "$base" || die "tidak bisa membuat '$target' dari $base" 1
  info "Branch '$target' dibuat dari $base."
fi

if ! git merge -q --no-ff --no-commit "$src_ref" >/dev/null 2>&1; then
  files="$(git diff --name-only --diff-filter=U)"
  git merge --abort 2>/dev/null || true
  back
  printf 'GAGAL: konflik saat merge %s ke %s. Merge dibatalkan, tidak ada yang berubah.\nFile konflik:\n%s\n' "$src" "$target" "$files" >&2
  exit 1
fi
if [ "$1" = staging ]; then nextstep="UAT di staging, lalu ketik rilis"; else nextstep="fitur berikutnya"; fi
if git rev-parse -q --verify MERGE_HEAD >/dev/null; then
  git commit -q --no-edit -m "merge: $src ke $target" --trailer "Next: $nextstep" || { git merge --abort 2>/dev/null; back; die "commit merge gagal (lihat pesan hook)" 1; }
fi
mig=""
[ "$(git log -1 --format=%p "$target" | wc -w)" -eq 2 ] && \
  mig="$(git diff --name-only --diff-filter=AMD "$target^1" "$target" | grep -E '(^|/)migrations?/' || true)"
back

info "✓ $src di-merge ke $target (lokal, belum di-push)."
if [ -n "$mig" ]; then
  info "⚠ Ada perubahan migrasi database (dijalankan saat deploy):"
  printf '%s\n' "$mig" | sed 's/^/    /'
  if [ "$1" = production ]; then info "  Backup database production dulu sebelum push (lihat docs/DEPLOYMENT.md)."; fi
fi
[ -n "$overlap" ] && { info "⚠ Risiko konflik dengan branch lain:"; overlap_print "$overlap"; }
if [ "$stg_commit" = 1 ]; then
  info "$src punya commit KEPUTUSAN yang belum di-push. Owner, salin 2 perintah ini (urut):"
  info "  git push origin $src"
else
  info "Owner, salin perintah ini:"
fi
if remote_has "$target"; then info "  git push origin $target"; else info "  git push -u origin $target"; fi
