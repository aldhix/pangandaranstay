#!/usr/bin/env bash
# Panduan (docs/kit/KIT-GUIDE.md) harus sinkron dengan kit: setiap skrip, kata pemicu, versi (CHANGELOG = kit_version).
# Jumlah file test disebut di .kit/README.md (khusus pengembang kit).
source "$(dirname "$0")/lib/assert.sh"
K="$(cd "$(dirname "$0")/../.." && pwd)"
R="$(cat "$K/docs/kit/KIT-GUIDE.md")"

for f in "$K"/scripts/*.sh; do
  assert_contains "$R" "$(basename "$f")" "README menyebut scripts/$(basename "$f")"
done

# Kata pemicu = teks ber-backtick sebelum "→" di bagian "Kata pemicu" CLAUDE.md.
triggers="$(awk '/^## Kata pemicu/{on=1;next} /^## /{on=0} on && /^- /' "$K/CLAUDE.md" \
  | sed 's/→.*//' | grep -oE '`[^`]+`' | tr -d '`' | sort -u)"
[ -n "$triggers" ] && pass "kata pemicu terbaca dari CLAUDE.md" || fail "kata pemicu tidak terbaca dari CLAUDE.md"
while IFS= read -r t; do
  [ -n "$t" ] && assert_contains "$R" "\`$t\`" "README menyebut kata pemicu '$t'"
done <<< "$triggers"

n="$(ls "$K"/.kit/tests/test_*.sh | wc -l | tr -d ' ')"
assert_contains "$(cat "$K/.kit/README.md")" "SEMUA LULUS: $n file test" "README menyebut jumlah file test yang benar ($n)"

ver="$(sed -n 's/.*kit_version: "\(.*\)".*/\1/p' "$K/PROJECT.yaml")"
assert_eq "$ver" "$(sed -n 's/^## \([0-9][0-9.]*\) .*/\1/p' "$K/.kit/CHANGELOG.md" | head -1)" "entri teratas CHANGELOG = kit_version"
assert_eq "$ver" "$(tr -d '[:space:]' < "$K/scripts/VERSION")" "scripts/VERSION = kit_version"
assert_contains "$R" "scripts/VERSION" "README menyebut scripts/VERSION"
assert_eq "$ver" "$(sed -n 's/.*kit_version: "\(.*\)".*/\1/p' "$K/.kit/templates/PROJECT.example.yaml")" "template memakai kit_version yang sama"
assert_contains "$(cat "$K/README.md")" "docs/kit/KIT-GUIDE.md" "README root menautkan panduan"
assert_eq "1" "$([ ! -e "$K/CHANGELOG.md" ] && [ ! -e "$K/tests" ] && echo 1)" "CHANGELOG dan tests kit tidak di root (tidak ikut membingungkan project)"
assert_contains "$(cat "$K/README.md")" "[Aldhi Xar](https://aldhixar.com)" "README root mencantumkan pencipta kit"
assert_contains "$R" "[Aldhi Xar](https://aldhixar.com)" "panduan kit mencantumkan pencipta kit"
finish
