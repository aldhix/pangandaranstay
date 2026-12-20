#!/usr/bin/env bash
source "$(dirname "$0")/lib/assert.sh"
source "$(dirname "$0")/lib/fixture.sh"

# Plugin palsu "terpasang" supaya hasil tidak bergantung komputer yang menjalankan test.
export KIT_CLAUDE_HOME="$(mktemp -d)"; FIXTURE_DIRS+=("$KIT_CLAUDE_HOME")
mkdir -p "$KIT_CLAUDE_HOME/plugins"
echo '{"plugins":{"superpowers@claude-plugins-official":[{}],"frontend-design@claude-plugins-official":[{}]}}' > "$KIT_CLAUDE_HOME/plugins/installed_plugins.json"

make_repo
cd "$REPO" || exit 1
assert_exit 1 "hooks belum terpasang → GAGAL" -- scripts/preflight.sh
assert_contains "$OUT" "install-hooks.sh" "memberi petunjuk memasang hooks"

scripts/install-hooks.sh >/dev/null
assert_exit 0 "template baru + hooks terpasang → SIAP" -- scripts/preflight.sh
assert_contains "$OUT" "placeholder" "placeholder dilaporkan sebagai WARN"

mkdir -p apps/demo
cat > PROJECT.yaml <<'YAML'
schema_version: 1
project: { id: demo, name: Demo, mode: new, default_branch: production, staging_branch: main }
toolkit: { kit_version: "1.0.0" }
apps:
  - id: demo
    path: apps/demo
    type: api
    status: active
    commands: { test: "true" }
YAML
assert_exit 0 "registry sehat → SIAP" -- scripts/preflight.sh
assert_contains "$OUT" "1 aplikasi terdaftar" "jumlah aplikasi dilaporkan"
assert_contains "$OUT" "commands.dev belum diisi" "api tanpa commands.dev → WARN"
assert_not_contains "$OUT" "Playwright" "tanpa commands.e2e → tidak cek browser"
sed -i 's/commands: { test: "true" }/commands: { test: "true", e2e: "true" }/' PROJECT.yaml
OUT="$(LEAN_E2E_READY=0 scripts/preflight.sh 2>&1)"
assert_contains "$OUT" "browser Playwright belum terpasang" "e2e tanpa browser → WARN (v1.4.11)"
assert_contains "$OUT" "npx playwright install --with-deps chromium" "perintah pasang VPS"
OUT="$(LEAN_E2E_READY=1 scripts/preflight.sh 2>&1)"
assert_contains "$OUT" "browser Playwright siap" "browser ada → OK"
sed -i 's/commands: { test: "true", e2e: "true" }/commands: { test: "true" }/' PROJECT.yaml
assert_not_contains "$OUT" "Blender" "tanpa depends_on blender → tidak cek Blender"
sed -i 's/    status: active/    status: active\n    depends_on: [blender]/' PROJECT.yaml
OUT="$(BLENDER=/tidak/ada scripts/preflight.sh 2>&1)"
assert_contains "$OUT" "Blender tidak ditemukan" "app 3D tanpa Blender → WARN (v1.4.13)"
OUT="$(BLENDER=true scripts/preflight.sh 2>&1)"
assert_contains "$OUT" "Blender ditemukan" "Blender ada → OK"
sed -i '/depends_on: \[blender\]/d' PROJECT.yaml

# Cek Git: branch staging, email, folder kosong (temuan uji crud-shinobi)
assert_contains "$OUT" "branch 'main' ada" "staging (main) ada"
assert_contains "$OUT" "branch 'production' belum ada; dibuat otomatis saat 'rilis' pertama" "production belum ada → info, bukan WARN"
git branch production
assert_exit 0 "production ada → SIAP" -- scripts/preflight.sh
assert_contains "$OUT" "branch 'production' ada" "production dilaporkan"
sed -i 's/staging_branch: main/staging_branch: uji/' PROJECT.yaml
OUT="$(scripts/preflight.sh 2>&1)"
assert_contains "$OUT" "branch 'uji' belum ada" "staging tidak ada → WARN"
assert_contains "$OUT" "STAGING.md" "petunjuk membuat staging"
sed -i 's/staging_branch: uji/staging_branch: main/' PROJECT.yaml
assert_contains "$OUT" "user.email = kit-test@example.invalid" "email Git dilaporkan"

git config --unset user.email
assert_exit 0 "email kosong tetap SIAP (hanya WARN)" -- env GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1 scripts/preflight.sh
assert_contains "$OUT" "git config --global user.email" "petunjuk mengisi email"
git config user.email "kit-test@example.invalid"

mkdir -p apps/demo/tests/Unit apps/demo/node_modules/x
assert_exit 0 "folder kosong → tetap SIAP (WARN)" -- scripts/preflight.sh
assert_contains "$OUT" "apps/demo/tests/Unit" "folder kosong dilaporkan"
assert_contains "$OUT" ".gitkeep" "petunjuk .gitkeep"
assert_not_contains "$OUT" "node_modules" "folder dependency diabaikan"
touch apps/demo/tests/Unit/.gitkeep
assert_exit 0 "folder ber-.gitkeep → SIAP" -- scripts/preflight.sh
assert_not_contains "$OUT" "folder kosong" "tidak dilaporkan lagi"
rm -rf apps/demo/tests apps/demo/node_modules

mv "$KIT_CLAUDE_HOME/plugins/installed_plugins.json" "$KIT_CLAUDE_HOME/ip.bak"
assert_exit 1 "superpowers tidak ada → GAGAL" -- scripts/preflight.sh
assert_contains "$OUT" "✗ superpowers" "plugin hilang dilaporkan"
mv "$KIT_CLAUDE_HOME/ip.bak" "$KIT_CLAUDE_HOME/plugins/installed_plugins.json"


"${KIT_YQ:-yq}" -i '.apps += [.apps[0]]' PROJECT.yaml
assert_exit 1 "id duplikat → GAGAL" -- scripts/preflight.sh
assert_contains "$OUT" "duplikat" "duplikat dilaporkan"

"${KIT_YQ:-yq}" -i 'del(.apps[1]) | .apps[0].id = "Demo_App" | del(.apps[0].commands.test) | .apps[0].path = "apps/hilang"' PROJECT.yaml
assert_exit 1 "registry rusak → GAGAL" -- scripts/preflight.sh
assert_contains "$OUT" "huruf kecil" "format id dilaporkan"
assert_contains "$OUT" "commands.test" "perintah wajib dilaporkan"
assert_contains "$OUT" "apps/hilang" "path tidak ada dilaporkan"

echo "a: [b" > PROJECT.yaml
assert_exit 1 "YAML tidak valid → GAGAL" -- scripts/preflight.sh
# Skrip ber-CRLF terdeteksi
make_repo; cd "$REPO" || exit 1; scripts/install-hooks.sh >/dev/null
printf 'echo hi\r\n' >> .githooks/pre-commit
assert_exit 1 "hook ber-CRLF → GAGAL" -- scripts/preflight.sh
assert_contains "$OUT" "CRLF" "CRLF dilaporkan"

# Versi PHP: composer.json vs composer.lock vs PHP lokal (temuan uji crud-shinobi/crud-produk).
make_repo; cd "$REPO" || exit 1; scripts/install-hooks.sh >/dev/null
mkdir -p apps/api
cat > PROJECT.yaml <<'YAML'
schema_version: 1
project: { id: demo, name: Demo, mode: new, default_branch: production, staging_branch: main }
toolkit: { kit_version: "1.0.0" }
apps:
  - { id: api, path: apps/api, type: api, status: active, commands: { test: "true", dev: "true" } }
YAML
echo '{"require":{"php":"^8.3","laravel/framework":"^13.0"}}' > apps/api/composer.json
echo '{"packages":[{"name":"a/a","require":{"php":"^8.2"}},{"name":"b/b","require":{"php":">=8.4.1"}},{"name":"c/c","require":{"php":"^7.4|^8.0"}},{"name":"d/d"}]}' > apps/api/composer.lock
FAKE="$(mktemp -d)"; FIXTURE_DIRS+=("$FAKE")
printf '#!/bin/sh\necho 8.3.6\n' > "$FAKE/php"; chmod +x "$FAKE/php"
PATH="$FAKE:$PATH" assert_exit 0 "versi PHP tidak cocok → tetap SIAP (WARN)" -- scripts/preflight.sh
assert_contains "$OUT" 'composer.lock butuh PHP ≥ 8.4.1' "lock butuh PHP lebih baru dari composer.json"
assert_contains "$OUT" '"^8.4"' "saran perbaikan composer.json"
assert_contains "$OUT" "PHP lokal 8.3.6 lebih lama" "PHP lokal terlalu lama dilaporkan"
echo '{"require":{"php":"^8.4"}}' > apps/api/composer.json
printf '#!/bin/sh\necho 8.4.5\n' > "$FAKE/php"
PATH="$FAKE:$PATH" assert_exit 0 "versi PHP cocok → SIAP" -- scripts/preflight.sh
assert_not_contains "$OUT" "composer.lock butuh" "tidak ada WARN versi"
assert_contains "$OUT" "cocok dengan composer.lock" "OK versi cocok"
assert_contains "$OUT" "OK    PHP lokal 8.4.5" "PHP lokal OK"

# Versi kit: judul dari scripts/VERSION, WARN bila PROJECT.yaml berbeda.
make_repo; cd "$REPO" || exit 1; scripts/install-hooks.sh >/dev/null
KV="$(cat scripts/VERSION)"
sed -i 's/kit_version: ".*"/kit_version: "1.0.2"/' PROJECT.yaml
assert_exit 0 "kit_version basi → tetap SIAP (WARN)" -- scripts/preflight.sh
assert_contains "$OUT" "Preflight Lean Vibe Kit v$KV" "judul menampilkan versi file kit"
assert_contains "$OUT" "kit_version di PROJECT.yaml (1.0.2) berbeda dengan versi file kit ($KV)" "WARN versi basi"
sed -i "s/kit_version: \".*\"/kit_version: \"$KV\"/" PROJECT.yaml
assert_exit 0 "kit_version sama → SIAP" -- scripts/preflight.sh
assert_not_contains "$OUT" "berbeda dengan versi file kit" "tanpa WARN versi"
# Standar konfigurasi env (pola Laravel): satu pintu baca + .env.example lengkap.
make_repo; cd "$REPO" || exit 1; scripts/install-hooks.sh >/dev/null
cat > PROJECT.yaml <<'YAML'
schema_version: 1
project: { id: demo, name: Demo, mode: new, default_branch: production, staging_branch: main }
toolkit: { kit_version: "1.0.0" }
apps:
  - { id: api, path: apps/api, type: api, status: active, commands: { test: "true", dev: "true" } }
YAML
mkdir -p apps/api/app apps/api/config apps/api/src apps/api/node_modules/pkg
echo "<?php return ['url' => env('API_URL')];" > apps/api/config/app.php
echo "<?php \$k = env('SECRET_KEY');" > apps/api/app/Svc.php
echo "export const apiUrl = import.meta.env.VITE_API_URL ?? '';" > apps/api/src/config.js
echo "fetch(import.meta.env.VITE_OTHER)" > apps/api/src/App.jsx
echo "process.env.FROM_LIB" > apps/api/node_modules/pkg/index.js
echo "vi.stubEnv('VITE_TEST', 'x'); import.meta.env.VITE_TEST" > apps/api/src/App.test.jsx
assert_exit 0 "env tidak standar → tetap SIAP (WARN)" -- scripts/preflight.sh
assert_contains "$OUT" "env() dipakai di luar config/: app/Svc.php" "env() di luar config dilaporkan"
assert_not_contains "$OUT" "config/app.php" "env() di config/ boleh"
assert_contains "$OUT" "di luar src/config.ts (JS lama: config.js): src/App.jsx" "VITE_ di luar config.js dilaporkan"
assert_contains "$OUT" ".env.example belum ada; buat berisi: VITE_API_URL VITE_OTHER" ".env.example belum ada → daftar variabel"
assert_not_contains "$OUT" "FROM_LIB" "node_modules diabaikan"
assert_not_contains "$OUT" "VITE_TEST" "file test diabaikan"
echo "<?php \$k = config('svc.key');" > apps/api/app/Svc.php
echo "import { apiUrl } from './config'; fetch(apiUrl)" > apps/api/src/App.jsx
printf '# alamat API (kosong = proxy lokal)\nVITE_API_URL=\n' > apps/api/.env.example
assert_exit 0 "env sesuai standar → SIAP" -- scripts/preflight.sh
assert_contains "$OUT" "env sesuai standar (.env.example lengkap)" "env standar dilaporkan OK"
echo "export const x = import.meta.env.VITE_BARU" >> apps/api/src/config.js
OUT="$(scripts/preflight.sh 2>&1)"
assert_contains "$OUT" "belum ada di apps/api/.env.example: VITE_BARU" "variabel baru belum di .env.example → WARN"
finish
