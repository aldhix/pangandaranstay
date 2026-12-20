#!/usr/bin/env bash
# .claude/settings.json: izin .env spesifik. File berisi secret ditolak (Read + Edit/Write),
# .env.example (tanpa secret) boleh dibaca/ditulis. Pola izin Claude Code = sintaks gitignore,
# jadi dicek dengan git check-ignore.
source "$(dirname "$0")/lib/assert.sh"
K="$(cd "$(dirname "$0")/../.." && pwd)"
S="$K/.claude/settings.json"
assert_not_contains "$(cat "$S")" '.env.*)"' "tidak ada pola .env.* yang ikut memblokir .env.example"
for tool in Read Edit; do
  T="$(mktemp -d)"
  git -C "$T" init -q
  export tool
  "${KIT_YQ:-yq}" -p=json -oy '.permissions.deny[] | select(test("^" + strenv(tool) + "\\(.*\\.env")) | sub("^[A-Za-z]+\\("; "") | sub("\\)$"; "")' "$S" > "$T/.gitignore"
  [ -s "$T/.gitignore" ] && pass "$tool: ada aturan deny .env" || fail "$tool: aturan deny .env tidak ada"
  for f in .env apps/api/.env apps/web/.env.local apps/web/.env.production.local .env.staging apps/api/.env.production .env.prod .env.backup; do
    git -C "$T" check-ignore -q --no-index "$f" && pass "$tool ditolak: $f" || fail "$tool seharusnya ditolak: $f"
  done
  for f in .env.example apps/api/.env.example apps/web/.env.example; do
    git -C "$T" check-ignore -q --no-index "$f" && fail "$tool seharusnya boleh: $f" || pass "$tool boleh: $f"
  done
  rm -rf "$T"
done
finish
