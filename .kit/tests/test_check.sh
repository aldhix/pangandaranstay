#!/usr/bin/env bash
# scripts/check.sh: test + lint + build untuk app yang berubah dibanding branch staging.
source "$(dirname "$0")/lib/assert.sh"
source "$(dirname "$0")/lib/fixture.sh"

make_repo
cd "$REPO" || exit 1
mkdir -p apps/api apps/web apps/old
touch apps/api/.gitkeep apps/web/.gitkeep apps/old/.gitkeep
cat > PROJECT.yaml <<'YAML'
schema_version: 1
project: { id: demo, name: Demo, mode: new, default_branch: production, staging_branch: main }
toolkit: { kit_version: "1.0.0" }
apps:
  - { id: api, path: apps/api, type: api, status: active, commands: { test: "echo api-test", typecheck: "echo api-tsc", lint: "echo api-lint", build: "echo api-build", dev: "echo no" } }
  - { id: web, path: apps/web, type: web, status: active, commands: { test: "echo web-test", e2e: "echo web-e2e" } }
  - { id: old, path: apps/old, type: api, status: deprecated, commands: { test: "echo old-test" } }
YAML
git add -A && git commit -qm "app" && git checkout -qb feat/F01-x

assert_exit 0 "tanpa perubahan → lulus, tidak ada app" -- scripts/check.sh
assert_contains "$OUT" "Tidak ada aplikasi yang berubah" "pesan tanpa perubahan"

echo x > apps/api/a.txt
assert_exit 0 "perubahan belum di-commit ikut terdeteksi" -- scripts/check.sh
assert_contains "$OUT" "api-test" "test dijalankan"
assert_contains "$OUT" "api-tsc" "typecheck dijalankan bila ada"
assert_contains "$OUT" "api-lint" "lint dijalankan"
assert_contains "$OUT" "api-build" "build dijalankan"
assert_not_contains "$OUT" "web-test" "app yang tidak berubah dilewati"
assert_not_contains "$OUT" "echo no" "dev tidak dijalankan"
assert_contains "$OUT" "LULUS" "ringkasan lulus"
assert_contains "$(cat tmp/run/api-test.log)" "api-test" "keluaran utuh tersimpan di log"
assert_exit 0 "--lengkap tetap jalan" -- scripts/check.sh --lengkap
assert_contains "$OUT" "▶ [api] build" "--lengkap: keluaran utuh"
# v1.5.0: plan > ±4 KB diberi peringatan (dibaca berulang = boros token)
mkdir -p docs/plans; head -c 6000 /dev/zero | tr '\0' 'x' > docs/plans/2026-01-01-F01-x.md
assert_exit 0 "plan besar hanya peringatan" -- scripts/check.sh
assert_contains "$OUT" "F01-x.md 5 KB (> ±4 KB)" "peringatan plan besar"
rm -f docs/plans/2026-01-01-F01-x.md
git add -A && git commit -qm "api"

assert_exit 0 "--all menjalankan semua app aktif" -- scripts/check.sh --all
assert_contains "$OUT" "web-test" "web ikut"
assert_not_contains "$OUT" "old-test" "app non-aktif dilewati"
assert_exit 0 "check.sh <app> hanya app itu" -- scripts/check.sh web
assert_not_contains "$OUT" "api-test" "api tidak dijalankan"
assert_exit 2 "app tidak dikenal ditolak" -- scripts/check.sh xyz

# Test UI (Playwright, v1.4.11): browser belum terpasang → dilewati berlabel, bukan gagal.
export LEAN_E2E_READY=0
assert_exit 0 "browser belum ada → e2e dilewati, tetap lulus" -- scripts/check.sh web
assert_not_contains "$OUT" "web-e2e" "e2e tidak dijalankan"
assert_contains "$OUT" "belum teruji browser" "label belum teruji browser tampil"
assert_contains "$OUT" "playwright install" "perintah pasang browser tampil"
export LEAN_E2E_READY=1
assert_exit 0 "browser ada → e2e dijalankan" -- scripts/check.sh web
assert_contains "$OUT" "web-e2e" "e2e dijalankan"
assert_not_contains "$OUT" "belum teruji browser" "tanpa label bila browser ada"
unset LEAN_E2E_READY

KIT_YQ="${KIT_YQ:-yq}"; "$KIT_YQ" -i '.apps[0].commands.lint = "echo lint-rusak; exit 1"' PROJECT.yaml
assert_exit 1 "lint gagal → exit 1" -- scripts/check.sh api
assert_contains "$OUT" "lint-rusak" "ringkas: baris terakhir langkah gagal tampil"
assert_contains "$OUT" "tmp/run/api-lint.log" "ringkas: lokasi log disebut"
assert_contains "$OUT" "✓ api build" "langkah lain tetap dijalankan"
assert_contains "$OUT" "✗ api lint" "ringkasan menyebut langkah gagal"
assert_contains "$OUT" "GAGAL" "ringkasan gagal"
finish
