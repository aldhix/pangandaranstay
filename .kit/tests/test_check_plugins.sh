#!/usr/bin/env bash
source "$(dirname "$0")/lib/assert.sh"
source "$(dirname "$0")/lib/fixture.sh"

make_repo
cd "$REPO" || exit 1
CH="$(mktemp -d)"; FIXTURE_DIRS+=("$CH")
export KIT_CLAUDE_HOME="$CH"

assert_exit 1 "tanpa plugin → gagal" -- scripts/check-plugins.sh
assert_contains "$OUT" "✗ superpowers" "superpowers belum terpasang"
assert_contains "$OUT" "/plugin install superpowers@claude-plugins-official" "cara pasang ditampilkan"
assert_contains "$OUT" "✗ frontend-design" "frontend-design belum terpasang"

mkdir -p "$CH/plugins"
cat > "$CH/plugins/installed_plugins.json" <<'J'
{"version":2,"plugins":{"superpowers@claude-plugins-official":[{"scope":"user"}],"frontend-design@claude-plugins-official":[{"scope":"user"}]}}
J
assert_exit 0 "keduanya terpasang → lulus" -- scripts/check-plugins.sh
assert_contains "$OUT" "✓ superpowers" "superpowers OK"
assert_contains "$OUT" "✓ frontend-design" "frontend-design OK"

echo '{"enabledPlugins":{"superpowers@claude-plugins-official":false}}' > "$CH/settings.json"
assert_exit 1 "superpowers dinonaktifkan → gagal" -- scripts/check-plugins.sh
assert_contains "$OUT" "nonaktif" "status nonaktif dilaporkan"
rm "$CH/settings.json"

echo '{"version":2,"plugins":{"superpowers@superpowers-marketplace":[{}]}}' > "$CH/plugins/installed_plugins.json"
assert_exit 1 "frontend-design hilang → gagal (wajib sejak 1.0.3)" -- scripts/check-plugins.sh
assert_contains "$OUT" "✓ superpowers" "marketplace lain diterima"
assert_contains "$OUT" "✗ frontend-design" "frontend-design dilaporkan"

rm "$CH/plugins/installed_plugins.json"; mkdir -p "$CH/plugins/synced/superpowers" "$CH/plugins/synced/frontend-design"
assert_exit 0 "plugin dari claude.ai (synced) diterima" -- scripts/check-plugins.sh
finish
