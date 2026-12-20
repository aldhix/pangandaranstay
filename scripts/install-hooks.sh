#!/usr/bin/env bash
# Memasang Git hooks kit dengan mengarahkan core.hooksPath ke .githooks/. Aman dijalankan berulang.
# Catatan: AI dilarang menjalankan ulang/mengubah core.hooksPath tanpa izin owner (lihat CLAUDE.md).
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib/common.sh"
ROOT="$(kit_root)"
cd "$ROOT"
[ -d .githooks ] || die ".githooks/ tidak ditemukan" 2
git config core.hooksPath .githooks
chmod +x .githooks/* 2>/dev/null || true
info "Git hooks terpasang (core.hooksPath = .githooks):"
for h in pre-commit; do
  if [ -x ".githooks/$h" ]; then info "  ✓ $h"; else warn "hook $h belum ada"; fi
done
