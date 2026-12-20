#!/usr/bin/env bash
# scripts/dev.sh: satu perintah menyalakan semua aplikasi (commands.dev) sekaligus.
source "$(dirname "$0")/lib/assert.sh"
source "$(dirname "$0")/lib/fixture.sh"
YQ="${KIT_YQ:-yq}"

make_repo
cd "$REPO" || exit 1
mkdir -p apps/api apps/web apps/lib
MARK="kitdev$$"
cat > PROJECT.yaml <<YAML
schema_version: 1
project: { id: demo, name: Demo, mode: new, default_branch: production, staging_branch: main }
toolkit: { kit_version: "1.0.0" }
apps:
  - { id: api, path: apps/api, type: api, status: active, commands: { test: "true", dev: "echo halo-api; pwd" } }
  - { id: web, path: apps/web, type: web, status: active, commands: { test: "true", dev: "echo halo-web" } }
  - { id: lib, path: apps/lib, type: library, status: active, commands: { test: "true" } }
YAML
assert_exit 0 "dev.sh menyalakan semua app ber-commands.dev" -- scripts/dev.sh
assert_contains "$OUT" "[api] halo-api" "output api diberi label"
assert_contains "$OUT" "[web] halo-web" "output web diberi label"
assert_contains "$OUT" "[api] $REPO/apps/api" "dijalankan dari path app"
assert_not_contains "$OUT" "[lib]" "app tanpa commands.dev dilewati"
assert_exit 0 "dev.sh <app> hanya app itu" -- scripts/dev.sh web
assert_not_contains "$OUT" "[api]" "api tidak dijalankan"
assert_exit 2 "app tidak dikenal ditolak" -- scripts/dev.sh xyz

# Ctrl+C menghentikan semua proses anak.
"$YQ" -i '.apps[0].commands.dev = "sleep 37; echo '"$MARK"'" | .apps[1].commands.dev = "sleep 38; echo '"$MARK"'"' PROJECT.yaml
scripts/dev.sh >/dev/null 2>&1 &
dpid=$!
sleep 1
assert_eq "2" "$(pgrep -fc "$MARK")" "kedua app berjalan"
kill -TERM "$dpid"; sleep 0.5
assert_eq "0" "$(pgrep -fc "$MARK")" "dihentikan → semua app ikut berhenti"
timeout -s INT 1 scripts/dev.sh >/dev/null 2>&1; sleep 0.5
assert_eq "0" "$(pgrep -fc "$MARK")" "Ctrl+C (SIGINT) menghentikan semua app"
pkill -f "$MARK" 2>/dev/null; pkill -f "sleep 3[78]" 2>/dev/null || true
finish
