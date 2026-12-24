#!/usr/bin/env bash
# Papan fitur (GitHub Projects) pengganti docs/ROADMAP.md. Butuh gh ≥ 2.31 + izin `project` dan `read:org`
# (sekali: gh auth refresh -s project,read:org). Papan dicatat di PROJECT.yaml (board.owner, board.number).
# Kartu = draft item berjudul "<No> <Fitur>" (mis. "F01 MVP: Absensi (PRD §3.2)"), field Estimasi + Branch.
# Pemakaian:
#   scripts/board.sh buat                               → buat papan + kolom + field (sekali per project;
#                                                        docs/ROADMAP.md lama ikut diimpor lalu dihapus)
#   scripts/board.sh tambah <No> "<Fitur>" "<Estimasi>" [Kolom]   (bawaan Kolom: Backlog)
#   scripts/board.sh pindah <No> <Kolom> [branch]       → pindah kartu (+ isi Branch)
#   scripts/board.sh daftar [Kolom]                     → baris "Kolom<TAB>No Fitur<TAB>Estimasi<TAB>Branch"
#   scripts/board.sh impor [file]                       → baris docs/ROADMAP.md lama jadi kartu (sekali)
#   scripts/board.sh sinkron <commit-sebelum> <commit-sesudah>  → dipakai GitHub Actions (push main/production)
# Kolom: Backlog, To Do, Progress, Review, Staging, Done (huruf besar/kecil dan spasi bebas, mis. todo).
set -uo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib/common.sh"

COLUMNS=("Backlog" "To Do" "Progress" "Review" "Staging" "Done")
AUTH_HINT="Cek internet dan login gh: gh auth status; izin papan (sekali): gh auth refresh -s project,read:org"
TOKEN_FIX="Buat ulang token classic (centang repo, project, read:org) lalu simpan lagi sebagai secret PROJECT_TOKEN: docs/kit/KIT-GUIDE.md bagian Papan fitur."
[ -n "${GITHUB_ACTIONS:-}" ] && AUTH_HINT="Cek secret PROJECT_TOKEN. $TOKEN_FIX"
gh_error() { [ -n "${GITHUB_ACTIONS:-}" ] && echo "::error title=PROJECT_TOKEN::$1"; die "$1" 1; }

# token_check (GitHub Actions) → token dicek dulu agar pesan jelas, bukan "unknown owner type" dari gh.
# gh membaca jenis pemilik papan (akun pribadi/organisasi) sekaligus → butuh read:org walau papan milik akun pribadi.
token_check() {
  local out scopes s miss=""
  out="$(gh api -i user 2>&1)" || gh_error "PROJECT_TOKEN tidak valid (salah tempel, kedaluwarsa, atau dicabut). $TOKEN_FIX"
  scopes="$(printf '%s\n' "$out" | tr -d '\r' | sed -n 's/^[Xx]-[Oo][Aa][Uu][Tt][Hh]-[Ss][Cc][Oo][Pp][Ee][Ss]: *//p' | head -1)"
  [ -n "$scopes" ] || gh_error "PROJECT_TOKEN bukan token classic (fine-grained belum bisa membuka papan). $TOKEN_FIX"
  scopes=" $(printf '%s' "$scopes" | tr -d ' ' | tr ',' ' ') "
  [[ "$scopes" == *" project "* ]] || miss="project"
  for s in read:org write:org admin:org; do [[ "$scopes" == *" $s "* ]] && break; s=""; done
  [ -n "$s" ] || miss="${miss:+$miss, }read:org"
  [ -z "$miss" ] || gh_error "PROJECT_TOKEN tidak valid atau kurang izin $miss. $TOKEN_FIX"
}
ROOT="$(kit_root)"; cd "$ROOT"

# column_name <teks> → nama kolom baku, atau kosong bila tidak dikenal.
column_name() {
  local k c; k="$(printf '%s' "$1" | tr -d ' _-' | tr '[:upper:]' '[:lower:]')"
  for c in "${COLUMNS[@]}"; do
    [ "$k" = "$(printf '%s' "$c" | tr -d ' ' | tr '[:upper:]' '[:lower:]')" ] && { echo "$c"; return; }
  done
}

board_conf() { # → mengisi OWNER dan NUMBER (env BOARD_OWNER/BOARD_NUMBER menang atas PROJECT.yaml)
  OWNER="${BOARD_OWNER:-}"; NUMBER="${BOARD_NUMBER:-}"
  if { [ -z "$OWNER" ] || [ -z "$NUMBER" ]; } && [ -f PROJECT.yaml ] && is_yq_v4; then
    [ -n "$OWNER" ] || OWNER="$("$YQ" '.board.owner // ""' PROJECT.yaml 2>/dev/null)"
    [ -n "$NUMBER" ] || NUMBER="$("$YQ" '.board.number // ""' PROJECT.yaml 2>/dev/null)"
  fi
  [ "$OWNER" = null ] && OWNER=""; [ "$NUMBER" = null ] && NUMBER=""
  [ -n "$OWNER" ] && [ -n "$NUMBER" ]
}
need_board() { board_conf || die "papan belum dibuat. Jalankan: scripts/board.sh buat" 3; require_cmd gh "Pasang GitHub CLI: https://cli.github.com"; }

# items → "id<TAB>judul<TAB>kolom<TAB>estimasi<TAB>branch", urut posisi di papan.
items() {
  gh project item-list "$NUMBER" --owner "$OWNER" --limit 500 --format json \
    --jq '.items[] | [.id, (.title // .content.title // ""), (.status // ""), (.estimasi // ""), (.branch // "")] | @tsv'
}
# meta → mengisi PID, F_STATUS, F_EST, F_BRANCH, dan OPT[kolom]=id opsi
declare -A OPT=()
meta() {
  local kind id name
  PID="$(gh project view "$NUMBER" --owner "$OWNER" --format json --jq .id)" || return 1
  F_STATUS=""; F_EST=""; F_BRANCH=""
  while IFS=$'\t' read -r kind id name; do
    case "$kind:$name" in
      field:Status) F_STATUS="$id" ;; field:Estimasi) F_EST="$id" ;; field:Branch) F_BRANCH="$id" ;;
      option:*) OPT["$name"]="$id" ;;
    esac
  done < <(gh project field-list "$NUMBER" --owner "$OWNER" --format json \
    --jq '.fields[] | (["field", .id, .name] | @tsv), (select(.name == "Status") | .options[]? | ["option", .id, .name] | @tsv)') || return 1
  [ -n "$F_STATUS" ] && [ -n "$F_EST" ] && [ -n "$F_BRANCH" ] || { warn "field Status/Estimasi/Branch tidak lengkap di papan"; return 1; }
}
set_column() { # <item-id> <kolom>
  [ -n "${OPT[$2]:-}" ] || die "kolom '$2' tidak ada di papan. Jalankan ulang: scripts/board.sh buat" 1
  gh project item-edit --id "$1" --project-id "$PID" --field-id "$F_STATUS" --single-select-option-id "${OPT[$2]}" >/dev/null
}
set_text() { # <item-id> <field-id> <nilai>
  [ -n "$3" ] || return 0
  gh project item-edit --id "$1" --project-id "$PID" --field-id "$2" --text "$3" >/dev/null
}
find_item() { # <data items> <No> → baris item
  awk -F'\t' -v no="$2" '{ split($2, w, " "); if (w[1] == no) { print; exit } }' <<< "$1"
}
add_card() { # <No> <Fitur> <Estimasi> <Kolom> [branch]
  local id
  id="$(gh project item-create "$NUMBER" --owner "$OWNER" --title "$1 $2" --format json --jq .id)" || return 1
  set_column "$id" "$4" && set_text "$id" "$F_EST" "$3" && set_text "$id" "$F_BRANCH" "${5:-}"
}

cmd_buat() {
  require_cmd gh "Pasang GitHub CLI: https://cli.github.com"; require_yq_v4
  board_conf && die "papan sudah ada (PROJECT.yaml board.number = $NUMBER)." 2
  local owner title num fid repo opts="" c
  owner="$(gh api user --jq .login)" || die "gh belum login. $AUTH_HINT" 1
  title="$("$YQ" '.project.name // ""' PROJECT.yaml 2>/dev/null)"
  case "$title" in ""|null|"<"*) title="$(basename "$ROOT")" ;; esac
  num="$(gh project create --owner "$owner" --title "$title · Fitur" --format json --jq .number)" || die "gagal membuat papan. $AUTH_HINT" 1
  OWNER="$owner"; NUMBER="$num"
  fid="$(gh project field-list "$num" --owner "$owner" --format json --jq '.fields[] | select(.name == "Status") | .id')"
  for c in "${COLUMNS[@]}"; do opts="$opts{name:\"$c\",color:GRAY,description:\"\"},"; done
  gh api graphql -f query="mutation(\$f: ID!) { updateProjectV2Field(input: {fieldId: \$f, singleSelectOptions: [${opts%,}]}) { clientMutationId } }" \
    -f f="$fid" >/dev/null || die "gagal mengisi kolom papan" 1
  gh project field-create "$num" --owner "$owner" --name Estimasi --data-type TEXT >/dev/null || die "gagal membuat field Estimasi" 1
  gh project field-create "$num" --owner "$owner" --name Branch --data-type TEXT >/dev/null || die "gagal membuat field Branch" 1
  repo="$(git remote get-url origin 2>/dev/null | sed -E 's#^.*github\.com[:/]##; s#\.git$##')"
  [ -n "$repo" ] && { gh project link "$num" --owner "$owner" --repo "$repo" >/dev/null 2>&1 || warn "papan belum ditautkan ke repo $repo (tidak wajib)."; }
  "$YQ" -i ".board.owner = \"$owner\" | .board.number = $num" PROJECT.yaml
  info "✓ Papan dibuat: $(gh project view "$num" --owner "$owner" --format json --jq .url) (dicatat di PROJECT.yaml)"
  info "  Owner (sekali): buka link → tab View 1 → Layout: Board, supaya tampil sebagai kolom."
  # ROADMAP lama (kit ≤ 1.5.0): dipindah ke papan sekali, lalu file dihapus (daftar fitur hanya di papan).
  if [ -f docs/ROADMAP.md ]; then
    cmd_impor docs/ROADMAP.md && git rm -q docs/ROADMAP.md && info "  docs/ROADMAP.md dihapus (isinya sudah di papan)."
  fi
  info "  Simpan: scripts/save.sh \"papan fitur\" \"<langkah berikutnya>\""
}

cmd_tambah() {
  [ $# -ge 3 ] || die 'Pemakaian: scripts/board.sh tambah <No> "<Fitur>" "<Estimasi>" [Kolom]' 2
  case "$1" in F[0-9]*) ;; *) die "No harus diawali F, mis. F01 atau F01a" 2 ;; esac
  local col; col="$(column_name "${4:-Backlog}")"; [ -n "$col" ] || die "kolom tidak dikenal: $4" 2
  need_board; meta || die "papan tidak terbaca. $AUTH_HINT" 1
  local data; data="$(items)" || die "papan tidak terbaca. $AUTH_HINT" 1
  [ -z "$(find_item "$data" "$1")" ] || die "kartu $1 sudah ada di papan." 2
  add_card "$1" "$2" "$3" "$col" || die "gagal menambah kartu $1" 1
  info "✓ $1 $2 → $col"
}

cmd_pindah() {
  [ $# -ge 2 ] || die 'Pemakaian: scripts/board.sh pindah <No> <Kolom> [branch]' 2
  local col row id; col="$(column_name "$2")"; [ -n "$col" ] || die "kolom tidak dikenal: $2" 2
  need_board; meta || die "papan tidak terbaca. $AUTH_HINT" 1
  row="$(find_item "$(items)" "$1")"; [ -n "$row" ] || die "kartu $1 tidak ada di papan." 2
  id="${row%%$'\t'*}"
  set_column "$id" "$col" || die "gagal memindah kartu $1" 1
  [ -n "${3:-}" ] && { set_text "$id" "$F_BRANCH" "$3" || die "gagal mengisi Branch kartu $1" 1; }
  info "✓ $1 → $col${3:+ ($3)}"
}

cmd_daftar() {
  local col=""; [ -n "${1:-}" ] && { col="$(column_name "$1")"; [ -n "$col" ] || die "kolom tidak dikenal: $1" 2; }
  need_board
  local data; data="$(items)" || die "papan tidak terbaca. $AUTH_HINT" 1
  awk -F'\t' -v OFS='\t' -v c="$col" '$1 != "" && (c == "" || $3 == c) { print ($3 == "" ? "-" : $3), $2, $4, $5 }' <<< "$data"
}

cmd_impor() {
  local file="${1:-docs/ROADMAP.md}" no name est st br col n=0 data
  [ -f "$file" ] || die "$file tidak ada." 2
  need_board; meta || die "papan tidak terbaca. $AUTH_HINT" 1
  data="$(items)" || die "papan tidak terbaca. $AUTH_HINT" 1
  while IFS=$'\t' read -r no name est st br; do
    [ -n "$(find_item "$data" "$no")" ] && { info "  lewati $no (sudah ada)"; continue; }
    case "$st" in
      belum) col="To Do" ;; sedang) col=Progress ;; "UAT lokal") col=Review ;;
      staging) col=Staging ;; rilis|batal) col=Done ;; *) col=Backlog ;;
    esac
    [ "$br" = "-" ] && br=""
    [ "$st" = batal ] && name="$name (batal)"
    add_card "$no" "$name" "$est" "$col" "$br" || die "gagal mengimpor $no" 1
    n=$((n + 1))
  done < <(awk -F'|' '/^\|[[:space:]]*F[0-9]/ {
      for (i = 2; i <= 6; i++) gsub(/^[[:space:]]+|[[:space:]]+$/, "", $i)
      print $2 "\t" $3 "\t" $4 "\t" $5 "\t" $6 }' "$file")
  info "✓ $n kartu diimpor dari $file."
}

# Branch fitur yang masuk lewat commit merge di rentang <a>..<b> (promote.sh, PR GitHub, atau merge biasa).
merged_branches() {
  local stg; stg="$(staging_branch)"
  git log --format=%s "$1" 2>/dev/null | sed -nE \
    -e "s/^merge: (.+) ke $stg\$/\1/p" \
    -e "s/^Merge pull request #[0-9]+ from [^/]+\/(.+)\$/\1/p" \
    -e "s/^Merge branch '([^']+)'.*\$/\1/p" | grep -vxF "$stg" | sort -u
}

cmd_sinkron() {
  local before="${1:-}" after="${2:-HEAD}" br col range row id n=0 data
  br="${GITHUB_REF_NAME:-$(current_branch)}"
  if [ "$br" = "$(staging_branch)" ]; then col=Staging
  elif [ "$br" = "$(default_branch)" ]; then col=Done
  else info "Branch $br bukan staging/production: papan tidak diubah."; return 0; fi
  board_conf || { info "Papan belum dibuat (PROJECT.yaml board): dilewati."; return 0; }
  [ -n "${GH_TOKEN:-}${GITHUB_TOKEN:-}" ] || [ -z "${GITHUB_ACTIONS:-}" ] || \
    { echo "::warning title=PROJECT_TOKEN::Secret PROJECT_TOKEN belum diisi: kartu tidak dipindah. Buat token classic (repo, project, read:org): docs/kit/KIT-GUIDE.md bagian Papan fitur."; return 0; }
  if [ -n "$before" ] && git cat-file -e "$before^{commit}" 2>/dev/null && [ "${before//0/}" != "" ]; then range="$before..$after"
  else range="$after"; fi
  [ -z "${GITHUB_ACTIONS:-}" ] || token_check
  meta || gh_error "papan tidak terbaca. $AUTH_HINT"
  data="$(items)" || gh_error "papan tidak terbaca. $AUTH_HINT"
  while IFS= read -r b; do
    [ -n "$b" ] || continue
    while IFS=$'\t' read -r id _ cur _ _; do
      [ -n "$id" ] || continue
      [ "$cur" = Done ] || [ "$cur" = "$col" ] && continue
      set_column "$id" "$col" || die "gagal memindah kartu branch $b" 1
      n=$((n + 1)); info "  $b → $col"
    done < <(awk -F'\t' -v b="$b" '$5 == b' <<< "$data")
  done < <(merged_branches "$range")
  info "✓ $n kartu dipindah ke $col."
}

case "${1:-}" in
  buat|tambah|pindah|daftar|impor|sinkron) c="$1"; shift; "cmd_$c" "$@" ;;
  *) sed -n '2,13p' "$0" | sed 's/^# \{0,1\}//'; exit 2 ;;
esac
