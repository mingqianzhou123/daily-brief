#!/usr/bin/env bash
# Mirror writing/generation source from daily-brief-design into generator/.
# Does not modify the writing directory. Skips secrets, scratch, and large binaries.
#
# The live writing directory (on the bot box) stays at
# /workspace/daily-brief-design — routines depend on that path.
# This repo only keeps a copy so other machines and coding agents can iterate.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DESIGN="${DAILY_BRIEF_DESIGN:-/workspace/daily-brief-design}"
DEST="$ROOT/generator"

if [[ ! -d "$DESIGN" ]]; then
  echo "warning: writing directory not found: $DESIGN (skip generator sync)" >&2
  exit 0
fi

mkdir -p "$DEST/scripts" "$DEST/library/worker"

copy_file() {
  local rel="$1"
  local src="$DESIGN/$rel"
  local dst="$DEST/$rel"
  if [[ ! -f "$src" ]]; then
    echo "warning: missing $src" >&2
    return 0
  fi
  mkdir -p "$(dirname "$dst")"
  cp -p "$src" "$dst"
}

for f in DESIGN.md template.tsx page.canvas.tsx brief.js deep-read-list.md; do
  copy_file "$f"
done

# Generator scripts (validators, per-issue generators, one-off rewrites).
while IFS= read -r -d '' src; do
  rel="${src#"$DESIGN"/}"
  mkdir -p "$DEST/$(dirname "$rel")"
  cp -p "$src" "$DEST/$rel"
done < <(find "$DESIGN/scripts" -maxdepth 1 -type f \( -name '*.py' -o -name '*.mjs' -o -name '*.js' -o -name '*.sh' -o -name '*.md' \) -print0)

# Worker source only. build-upload.sh and deploy-nosecret.js hardcode the
# routine webhook URL and must stay on the box, not in this public repo.
copy_file "library/worker/worker.js"

# Belt and suspenders: never leave these in the copy, even if a path changes.
rm -f \
  "$DEST/library/deep-read-passphrase.txt" \
  "$DEST/library/worker/build-upload.sh" \
  "$DEST/library/worker/deploy-nosecret.js" \
  "$DEST/story-links.txt" \
  "$DEST/old-1126.canvas.tsx" \
  "$DEST/old-1126.txt" \
  "$DEST/brief-1126.json" \
  "$DEST/page.noimg.canvas.tsx"

# Refuse to keep a copy that contains the private routine webhook path.
leaks="$(grep -RIl 'api2.cursor.sh/automations/webhook/' "$DEST" 2>/dev/null || true)"
if [[ -n "$leaks" ]]; then
  echo "error: generator sync found a routine webhook URL in:" >&2
  echo "$leaks" >&2
  echo "$leaks" | xargs rm -f
  exit 1
fi

echo "Synced generator/ from $DESIGN"
