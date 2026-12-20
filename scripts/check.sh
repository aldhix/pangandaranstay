#!/usr/bin/env bash
# Pemeriksaan kualitas sebelum UAT: test + typecheck + lint + build + e2e (yang didefinisikan di PROJECT.yaml).
# typecheck (mis. npx tsc --noEmit) dan e2e (test UI Playwright, mis. npx playwright test) hanya bila ada di commands app.
# Browser Playwright belum terpasang → e2e dilewati dengan label `belum teruji browser` (bukan gagal).
# Pemakaian: scripts/check.sh            → app aktif yang berubah dibanding branch staging (termasuk belum di-commit)
#            scripts/check.sh --all      → semua app aktif
#            scripts/check.sh <app>...   → app tertentu
#            --lengkap (di depan)        → keluaran utuh. Bawaan ringkas (hemat token): log tiap langkah di
#                                          tmp/run/<app>-<langkah>.log, layar hanya baris terakhir.
# Semua langkah tetap dijalankan walau ada yang gagal; exit 1 bila ada yang gagal.
set -uo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib/common.sh"
require_yq_v4
ROOT="$(kit_root)"; cd "$ROOT"
REG="$ROOT/PROJECT.yaml"; [ -f "$REG" ] || die "PROJECT.yaml tidak ditemukan" 2

FULL=(); [ "${1:-}" = "--lengkap" ] && { FULL=(--lengkap); shift; }
active() { "$YQ" '.apps[] | select(.status == "active") | .id + "	" + .path' "$REG"; }
ids=()
if [ "${1:-}" = "--all" ]; then
  while IFS=$'\t' read -r id _; do ids+=("$id"); done < <(active)
elif [ $# -gt 0 ]; then
  known=" $("$YQ" '[.apps[].id] | join(" ")' "$REG") "
  for a in "$@"; do [[ "$known" == *" $a "* ]] || die "aplikasi '$a' tidak ada di PROJECT.yaml" 2; ids+=("$a"); done
else
  stg="$(staging_branch)"; base=""
  for r in "$stg" "origin/$stg"; do git rev-parse -q --verify "$r" >/dev/null && { base="$r"; break; }; done
  if [ -z "$base" ]; then warn "branch '$stg' tidak ditemukan; memeriksa semua app."; while IFS=$'\t' read -r id _; do ids+=("$id"); done < <(active)
  else
    changed="$( { git diff --name-only "$base...HEAD"; git diff --name-only HEAD; git ls-files --others --exclude-standard; } | sort -u)"
    while IFS=$'\t' read -r id p; do
      p="${p%/}"
      printf '%s\n' "$changed" | grep -q "^$p/" && ids+=("$id")
    done < <(active)
  fi
fi
[ ${#ids[@]} -gt 0 ] || { info "Tidak ada aplikasi yang berubah dibanding '$(staging_branch)'. LULUS."; exit 0; }

fails=(); summary=(); skipped=()
for id in "${ids[@]}"; do
  export id
  for c in test typecheck lint build e2e; do
    has="$("$YQ" '.apps[] | select(.id == strenv(id)) | .commands | has("'"$c"'")' "$REG")"
    [ "$has" = "true" ] || continue
    if [ "$c" = "e2e" ] && ! playwright_ready "$ROOT/$("$YQ" '.apps[] | select(.id == strenv(id)) | .path' "$REG")"; then
      summary+=("– $id e2e dilewati: belum teruji browser"); skipped+=("$id"); continue
    fi
    if "$ROOT/scripts/run.sh" "${FULL[@]}" "$id" "$c"; then summary+=("✓ $id $c"); else summary+=("✗ $id $c"); fails+=("$id $c"); fi
  done
done
echo; echo "Ringkasan:"; printf '  %s\n' "${summary[@]}"
# Plan besar dibaca berulang oleh sesi utama dan subagen (boros token): batas ±4 KB termasuk Kontrak API (v1.5.0).
for f in docs/plans/*.md; do
  [ -f "$f" ] || continue
  git diff --quiet "$(staging_branch)...HEAD" -- "$f" 2>/dev/null; rc=$?
  if [ -n "$(git status --porcelain -- "$f")" ] || [ "$rc" -eq 1 ]; then
    b="$(wc -c < "$f")"; [ "$b" -le "${LEAN_PLAN_MAX:-4500}" ] || echo "  ! $f $((b / 1024)) KB (> ±4 KB): ringkas plan/kontrak sebelum lanjut (hemat token)"
  fi
done
if [ ${#skipped[@]} -gt 0 ]; then
  echo "Label untuk laporan: \`belum teruji browser\` (${skipped[*]}); reviewer wajib cek UI manual. $PLAYWRIGHT_HINT"
fi
if [ ${#fails[@]} -gt 0 ]; then echo "Hasil: GAGAL (${#fails[@]} langkah). Log utuh: tmp/run/<app>-<langkah>.log (baca dengan grep/tail). Perbaiki, jalankan ulang hanya langkah itu (scripts/run.sh <app> <langkah>), terakhir scripts/check.sh."; exit 1; fi
echo "Hasil: LULUS"
