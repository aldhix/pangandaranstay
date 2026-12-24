#!/usr/bin/env bash
# Preflight: memeriksa alat, Git hooks, dan PROJECT.yaml sebelum bekerja.
# Exit 1 bila ada FAIL. WARN tidak menghentikan pekerjaan, tetapi harus dilaporkan ke owner.
set -uo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib/common.sh"

FAILS=0; WARNS=0
APP_PATHS=(); STAGING=""
ok()   { printf '  OK    %s\n' "$1"; }
wn()   { printf '  WARN  %s\n' "$1"; WARNS=$((WARNS+1)); }
bad()  { printf '  FAIL  %s\n' "$1"; FAILS=$((FAILS+1)); }

KV="$(kit_file_version)"
echo "Preflight Lean Vibe Kit v$KV"
echo "— Alat"
case "$(uname -s 2>/dev/null)" in
  MINGW*|MSYS*|CYGWIN*) IS_WINDOWS=1; ok "Windows terdeteksi ($(uname -s)); dijalankan lewat Git Bash" ;;
  *) IS_WINDOWS=0 ;;
esac
if command -v git >/dev/null 2>&1; then ok "git $(git --version | awk '{print $3}')"; else bad "git tidak ditemukan"; fi
ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || { bad "bukan di dalam repository Git"; echo "Hasil: GAGAL"; exit 1; }
cd "$ROOT"
YQ_OK=0
if is_yq_v4; then ok "yq $("$YQ" --version | grep -oE 'v4[0-9.]*')"; YQ_OK=1
elif command -v "$YQ" >/dev/null 2>&1; then bad "yq terpasang tetapi bukan v4 (mikefarah). $YQ_INSTALL_HINT"
else bad "yq tidak ditemukan. $YQ_INSTALL_HINT"; fi
if command -v gitleaks >/dev/null 2>&1; then ok "gitleaks $(gitleaks version 2>/dev/null)"
else wn "gitleaks tidak ditemukan; secret scan memakai pola sederhana (lihat docs/kit/KIT-GUIDE.md)"; fi

echo "— Git hooks"
hp="$(git config core.hooksPath || true)"
if [ "$hp" = ".githooks" ]; then ok "core.hooksPath = .githooks"; else bad "Git hooks belum terpasang (core.hooksPath='${hp}'). Jalankan: scripts/install-hooks.sh"; fi
for h in pre-commit; do
  if [ -x ".githooks/$h" ]; then ok "hook $h"; else bad "hook .githooks/$h tidak ada atau tidak executable"; fi
done

crlf=""
for f in .githooks/* scripts/*.sh scripts/lib/*.sh .claude/hooks/*; do
  [ -f "$f" ] && grep -q $'\r' "$f" && crlf="$crlf $f"
done
if [ -n "$crlf" ]; then
  bad "file berakhiran baris Windows (CRLF) — hook/skrip bisa gagal:$crlf. Perbaiki (owner): pastikan .gitattributes ada, lalu git checkout -- <file> untuk file tersebut (setelah memastikan tidak ada perubahan lain di file itu)"
else
  ok "skrip dan hooks memakai akhir baris LF"
fi
if [ "${IS_WINDOWS:-0}" = "1" ] && [ "$(git config core.autocrlf || true)" = "true" ]; then
  wn "core.autocrlf=true; aman untuk skrip kit karena .gitattributes memaksa LF, tetapi periksa file lain"
fi

echo "— Registry (PROJECT.yaml)"
if [ ! -f PROJECT.yaml ]; then bad "PROJECT.yaml tidak ditemukan"
elif [ $YQ_OK -eq 0 ]; then bad "PROJECT.yaml tidak bisa diperiksa tanpa yq v4"
elif ! "$YQ" '.' PROJECT.yaml >/dev/null 2>&1; then bad "PROJECT.yaml bukan YAML yang valid"
else
  q() { "$YQ" "$1" PROJECT.yaml 2>/dev/null; }
  STAGING="$(q '.project.staging_branch // ""')"
  PROD="$(q '.project.default_branch // ""')"
  [ "$(q '.schema_version')" = "1" ] && ok "schema_version 1" || bad "schema_version harus 1"
  for f in project.id project.name project.mode project.default_branch project.staging_branch toolkit.kit_version; do
    v="$(q ".$f // \"\"")"
    if [ -z "$v" ]; then bad "field wajib '$f' kosong"
    elif [[ "$v" == *"<"*">"* ]]; then wn "field '$f' masih placeholder ($v)"
    else ok "$f = $v"; fi
  done
  pv="$(q '.toolkit.kit_version // ""')"
  if [ -n "$pv" ] && [[ "$pv" != *"<"*">"* ]] && [ "$pv" != "$KV" ]; then
    wn "kit_version di PROJECT.yaml ($pv) berbeda dengan versi file kit ($KV). Ubah toolkit.kit_version ke \"$KV\""
  fi
  case "$(q '.project.mode')" in new|adopted) ;; *) bad "project.mode harus new atau adopted" ;; esac
  n="$(q '.apps | length')"
  if [ "${n:-0}" = "0" ]; then wn "belum ada aplikasi di apps[] (wajar di project baru)"; fi
  dup="$(q '[.apps[].id] | group_by(.) | map(select(length > 1) | .[0]) | join(", ")')"
  [ -n "$dup" ] && bad "apps[].id duplikat: $dup"
  for ((k = 0; k < ${n:-0}; k++)); do
    id="$(q ".apps[$k].id // \"\"")"
    label="app #$k (${id:-tanpa id})"
    [[ "$id" =~ ^[a-z0-9]+(-[a-z0-9]+)*$ ]] || bad "$label: id harus huruf kecil/angka/tanda hubung"
    for f in path type status commands; do
      [ "$(q ".apps[$k] | has(\"$f\")")" = "true" ] || bad "$label: field wajib '$f' tidak ada"
    done
    case "$(q ".apps[$k].type")" in api|web|monolith|worker|library) ;; *) bad "$label: type tidak valid" ;; esac
    st="$(q ".apps[$k].status")"
    case "$st" in planned|active|deprecated) ;; *) bad "$label: status tidak valid" ;; esac
    [ -n "$(q ".apps[$k].commands.test // \"\"")" ] || bad "$label: commands.test wajib"
    case "$(q ".apps[$k].type")" in api|web|monolith)
      [ "$st" != "active" ] || [ -n "$(q ".apps[$k].commands.dev // \"\"")" ] || \
        wn "$label: commands.dev belum diisi; scripts/dev.sh tidak menyalakan app ini (mis. dev: php artisan serve)" ;;
    esac
    p="$(q ".apps[$k].path // \"\"")"
    if [ "$st" = "active" ] && [ ! -d "$p" ]; then bad "$label: path '$p' tidak ada"; fi
    if [ "$st" = "active" ] && [ -d "$p" ] && [ -n "$(q ".apps[$k].commands.e2e // \"\"")" ]; then
      if playwright_ready "$p"; then ok "$label: browser Playwright siap (test UI)"
      else wn "$label: browser Playwright belum terpasang; test UI dilewati (\`belum teruji browser\`). Jalankan npm install di $p, lalu: $PLAYWRIGHT_HINT"; fi
    fi
    if [ "$st" = "active" ] && [ "$(q "[.apps[$k].depends_on[]?] | any_c(. == \"blender\")")" = "true" ]; then
      bl="${BLENDER:-blender}"
      if command -v "$bl" >/dev/null 2>&1; then ok "$label: Blender ditemukan ($bl)"
      else wn "$label: Blender tidak ditemukan (variabel BLENDER kosong/salah); ekspor glb tidak bisa jalan. Pasang (owner, VPS): lihat docs/kit/3D.md bagian 2"; fi
    fi
    [ -n "$p" ] && [ -d "$p" ] && APP_PATHS+=("$p")
  done
  [ "$FAILS" -eq 0 ] && [ "${n:-0}" != "0" ] && ok "$n aplikasi terdaftar"
fi

echo "— Git"
email="$(git config user.email || true)"
if [ -n "$email" ]; then ok "user.email = $email"
else wn "email Git belum diisi; commit akan memakai nama server. Isi (owner): git config --global user.email \"email-anda@contoh.com\""; fi
if [ -n "$STAGING" ] && [[ "$STAGING" != *"<"*">"* ]]; then
  if git show-ref -q --verify "refs/heads/$STAGING" || git show-ref -q --verify "refs/remotes/origin/$STAGING"; then
    ok "branch '$STAGING' ada"
  else
    wn "branch '$STAGING' belum ada; UAT staging akan terlewat. Buat (owner): lihat docs/kit/STAGING.md Langkah 1"
  fi
fi
if [ -n "${PROD:-}" ] && [[ "$PROD" != *"<"*">"* ]]; then
  if git show-ref -q --verify "refs/heads/$PROD" || git show-ref -q --verify "refs/remotes/origin/$PROD"; then
    ok "branch '$PROD' ada"
  else
    ok "branch '$PROD' belum ada; dibuat otomatis saat 'rilis' pertama (scripts/promote.sh production)"
  fi
fi
cb="$(current_branch)"
if [ -n "$cb" ] && [ -n "$STAGING" ] && ! is_protected_branch "$cb"; then
  ov="$(overlap_report "$cb" "$STAGING")"
  if [ -n "$ov" ]; then overlap_print "$ov"; WARNS=$((WARNS + $(printf '%s\n' "$ov" | wc -l)))
  else ok "tidak ada file yang juga diubah branch kerja lain"; fi
fi
empty=""
for p in "${APP_PATHS[@]}"; do
  while IFS= read -r d; do
    git check-ignore -q "$d" || empty="$empty $d"
  done < <(find "$p" \( -name node_modules -o -name vendor -o -name .git -o -name dist -o -name build -o -name target \) -prune -o -type d -empty -print 2>/dev/null)
done
if [ -n "$empty" ]; then
  wn "folder kosong tidak ikut ke Git (test/aplikasi bisa gagal di clone baru):$empty. Perbaiki: buat file .gitkeep di folder itu"
fi

# Versi PHP: composer.json vs composer.lock vs PHP lokal (lock bisa butuh versi lebih baru dari composer.json).
lowb() { tr '|' '\n' | grep -oE '[0-9]+(\.[0-9]+)*' | sort -V | head -1; }   # batas bawah constraint
mm() { printf '%s' "$1" | cut -d. -f1,2; }   # major.minor (^8.4 sudah mencakup 8.4.1)
vlt() { [ "$1" != "$2" ] && [ "$(printf '%s\n%s\n' "$1" "$2" | sort -V | head -1)" = "$1" ]; }  # $1 < $2
if [ $YQ_OK -eq 1 ]; then
  for p in "${APP_PATHS[@]}"; do
    [ -f "$p/composer.json" ] || continue
    echo "— PHP ($p)"
    jc="$("$YQ" -p=json -oy '.require.php // ""' "$p/composer.json" 2>/dev/null)"
    jmin="$(printf '%s' "$jc" | lowb)"; lmin=""
    if [ -f "$p/composer.lock" ]; then
      lmin="$("$YQ" -p=json -oy '.packages[].require.php // ""' "$p/composer.lock" 2>/dev/null | grep -v '^$' \
        | while IFS= read -r c; do printf '%s' "$c" | lowb; done | sort -V | tail -1)"
    fi
    if [ -n "$jmin" ] && [ -n "$lmin" ] && vlt "$(mm "$jmin")" "$(mm "$lmin")"; then
      wn "composer.json php \"$jc\" tetapi composer.lock butuh PHP ≥ $lmin. Samakan: ubah composer.json ke \"^$(mm "$lmin")\" (sesuai versi server)"
    elif [ -n "$jc" ]; then ok "composer.json php \"$jc\"${lmin:+ cocok dengan composer.lock (≥ $lmin)}"; fi
    if command -v php >/dev/null 2>&1; then
      lv="$(php -r 'echo PHP_VERSION;' 2>/dev/null)"; need="${lmin:-$jmin}"
      if [ -n "$need" ] && vlt "$lv" "$need"; then wn "PHP lokal $lv lebih lama dari yang dibutuhkan (≥ $need)"
      else ok "PHP lokal $lv"; fi
    fi
  done
fi

# Rust (Axum): cargo terpasang, Cargo.lock ikut Git (build server memakai versi crate yang sama).
for p in "${APP_PATHS[@]}"; do
  [ -f "$p/Cargo.toml" ] || continue
  echo "— Rust ($p)"
  cg="${KIT_CARGO:-cargo}"
  if command -v "$cg" >/dev/null 2>&1; then ok "$("$cg" --version 2>/dev/null | head -1)"
  else wn "cargo tidak ditemukan; API Rust tidak bisa dijalankan/diuji. Pasang (owner): docs/kit/KIT-GUIDE.md bagian 5 \"Memakai Axum (Rust)\""; fi
  if git ls-files --error-unmatch "$p/Cargo.lock" >/dev/null 2>&1; then ok "Cargo.lock ikut Git"
  else wn "$p/Cargo.lock belum di-commit; jalankan build sekali lalu commit file itu"; fi
done

# Standar konfigurasi (pola Laravel): env hanya dibaca di satu pintu, semua variabel tercatat di .env.example.
for p in "${APP_PATHS[@]}"; do
  ex="$p/.env.example"; issues=0
  phpenv="$(grep -rlE "(^|[^A-Za-z0-9_>:\$])env\(['\"]" "$p" --include='*.php' \
    --exclude-dir={vendor,node_modules,config,tests,storage,bootstrap} 2>/dev/null | sed "s|^$p/||" | head -3 | tr '\n' ' ')"
  jsfiles=(--include='*.js' --include='*.jsx' --include='*.ts' --include='*.tsx' --include='*.mjs' --include='*.vue'
    --exclude='*.test.*' --exclude='*.spec.*' --exclude-dir={node_modules,vendor,dist,build,coverage,public,tests})
  names="$(grep -rhoE 'import\.meta\.env\.VITE_[A-Z0-9_]+|process\.env\.[A-Z][A-Z0-9_]*' "$p" "${jsfiles[@]}" 2>/dev/null \
    | sed 's/.*\.//' | grep -vx NODE_ENV | sort -u)"
  rsenv=""
  if [ -f "$p/Cargo.toml" ]; then   # Axum: env hanya di src/config.rs; nama variabel = teks huruf besar di file itu
    rsenv="$(grep -rlE 'env::vars?(_os)?\(' "$p" --include='*.rs' --exclude='build.rs' --exclude-dir={target,tests} 2>/dev/null \
      | sed "s|^$p/||" | grep -vx 'src/config.rs' | head -3 | tr '\n' ' ')"
    names="$(printf '%s\n' "$names" "$(grep -oE '"[A-Z][A-Z0-9_]+"' "$p/src/config.rs" 2>/dev/null | tr -d '"')" | sed '/^$/d' | sort -u)"
  fi
  [ -n "$phpenv$rsenv$names" ] || [ -f "$ex" ] || continue
  echo "— Konfigurasi env ($p)"
  if [ -n "$phpenv" ]; then wn "env() dipakai di luar config/: $phpenv— pindahkan ke config/*.php, kode memakai config('...')"; issues=1; fi
  if [ -n "$rsenv" ]; then wn "env::var dibaca di luar src/config.rs: $rsenv— pindahkan ke src/config.rs"; issues=1; fi
  vite="$(grep -rlE 'import\.meta\.env\.VITE_' "$p" "${jsfiles[@]}" 2>/dev/null | sed "s|^$p/||" \
    | grep -vE '(^|/)config\.(js|ts|jsx|tsx|mjs)$' | head -3 | tr '\n' ' ')"
  if [ -n "$vite" ]; then wn "import.meta.env.VITE_ dibaca di luar src/config.ts (JS lama: config.js): $vite— baca di satu file src/config.ts"; issues=1; fi
  if [ -n "$names" ]; then
    if [ ! -f "$ex" ]; then wn "$p/.env.example belum ada; buat berisi:$(printf ' %s' $names)"; issues=1
    else
      miss=""; for n in $names; do grep -qE "^[[:space:]]*(export[[:space:]]+)?$n=" "$ex" || miss="$miss $n"; done
      if [ -n "$miss" ]; then wn "variabel belum ada di $ex:$miss (tambahkan + catat di docs/DEPLOYMENT.md)"; issues=1; fi
    fi
  fi
  [ "$issues" = 0 ] && ok "env sesuai standar (.env.example${names:+ lengkap})"
done

plug="$("$ROOT/scripts/check-plugins.sh" 2>&1)"; pcode=$?
printf '%s\n' "$plug"
if [ $pcode -ne 0 ]; then FAILS=$((FAILS+1)); elif printf '%s' "$plug" | grep -q '✗'; then WARNS=$((WARNS+1)); fi

echo
if [ "$FAILS" -gt 0 ]; then echo "Hasil: GAGAL ($FAILS FAIL, $WARNS WARN). Perbaiki sebelum melanjutkan tahap yang bergantung padanya."; exit 1; fi
echo "Hasil: SIAP ($WARNS WARN)"
