#!/usr/bin/env bash
source "$(dirname "$0")/lib/assert.sh"
export KIT_GUARD_BRANCH=feat/test   # supaya hasil tidak bergantung branch tempat test dijalankan
GUARD="$(cd "$(dirname "$0")/../.." && pwd)/.claude/hooks/guard-bash.sh"

run_guard() { # <perintah>
  local json
  json="$(CMD="$1" "${KIT_YQ:-yq}" -n -o json -I0 '{"tool_name":"Bash","tool_input":{"command": strenv(CMD)}}')"
  printf '%s' "$json" | "$GUARD"
}

blocked=(
  'git push'
  'git push origin feat/x'
  'git push -u origin HEAD'
  'git -C . push origin main'
  'git -c push.default=current push'
  'cd app && git push'
  'bash -c "git push"'
  "sh -c 'cd x; git push origin main'"
  'FOO=1 git push'
  'timeout 30 git push'
  'gcloud run deploy svc --source .'
  'gcloud --project p run deploy svc'
  'npx wrangler pages deploy dist'
  'wrangler deploy'
  'firebase deploy --only hosting'
  'npm run deploy'
  'git commit --no-verify -m x'
  'git commit -nm x'
  'git push --no-verify'
  'git config core.hooksPath /dev/null'
  'git config --unset core.hooksPath'
  'git.exe push origin main'
  '/mingw64/bin/git.exe push'
  'C:\\Git\\cmd\\git.exe push origin main'
)
allowed=(
  'git status'
  'git commit -m "fix push button"'
  'git log --oneline -5'
  'grep -r "git push" docs/'
  'echo deploy'
  'git config core.hooksPath'
  'npm run build'
  'scripts/run.sh web test'
  'gcloud run services list'
  'git commit -m "wip(F-001): task 2 tambah form"'
)
for c in "${blocked[@]}"; do
  assert_exit 2 "diblokir: $c" -- run_guard "$c"
done
assert_contains "$OUT" "owner" "pesan blokir mengarahkan ke owner"
for c in "${allowed[@]}"; do
  assert_exit 0 "diizinkan: $c" -- run_guard "$c"
done
# Jalur tanpa jq (umum di Git Bash Windows): guard memakai yq
export KIT_GUARD_NO_JQ=1
assert_exit 2 "tanpa jq: git push tetap diblokir" -- run_guard 'git push origin main'
assert_exit 0 "tanpa jq: git status diizinkan" -- run_guard 'git status'
unset KIT_GUARD_NO_JQ
# Commit/merge AI di branch yang ter-deploy (main = staging, production) diblokir
export KIT_GUARD_BRANCH=main
assert_exit 2 "di main: git commit diblokir" -- run_guard 'git commit -m x'
assert_contains "$OUT" "branch" "pesan menyebut branch"
assert_exit 2 "di main: git merge diblokir" -- run_guard 'git merge feat/x'
assert_exit 0 "di main: git status diizinkan" -- run_guard 'git status'
assert_exit 0 "di main: git checkout -b diizinkan" -- run_guard 'git checkout -b feat/x'
export KIT_GUARD_BRANCH=production
assert_exit 2 "di production: git commit diblokir" -- run_guard 'git commit -m x'
assert_exit 2 "di production: git merge diblokir" -- run_guard 'git merge main'
export KIT_GUARD_BRANCH=feat/login
assert_exit 0 "di branch kerja: git commit diizinkan" -- run_guard 'git commit -m x'
assert_exit 0 "di branch kerja: git merge main diizinkan" -- run_guard 'git merge main'
export KIT_GUARD_BRANCH=feat/test
finish
