#!/usr/bin/env bash
# Rebuild the static brief and push to GitHub (Cloudflare Pages will pick it up).
# Usage:
#   scripts/publish.sh              # today's date in Asia/Singapore
#   scripts/publish.sh 2026-12-01   # a specific issue
# Set DAILY_BRIEF_SKIP_PUSH=1 to rebuild without pushing.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

DATE="${1:-}"
if [[ -z "$DATE" ]]; then
  DATE="$(TZ=Asia/Singapore date +%F)"
fi

DESIGN="${DAILY_BRIEF_DESIGN:-/workspace/daily-brief-design}"

if [[ -f "$DESIGN/data/$DATE.json" ]]; then
  mkdir -p "$ROOT/data" "$ROOT/assets/$DATE"
  cp "$DESIGN/data/$DATE.json" "$ROOT/data/$DATE.json"
  if [[ -d "$DESIGN/assets/$DATE" ]]; then
    python3 "$ROOT/scripts/compress_image.py" "$DESIGN/assets/$DATE" "$ROOT/assets/$DATE"
  else
    echo "warning: no $DESIGN/assets/$DATE (expected going forward)" >&2
  fi
elif [[ ! -f "$ROOT/data/$DATE.json" ]]; then
  echo "no data/$DATE.json in the repo or in $DESIGN/data" >&2
  exit 1
fi

# deep-read library: merge today's `library` entry (if any) and mirror taxonomy; then build validates it
mkdir -p "$ROOT/library"
for f in taxonomy questions papers graph; do
  [[ -f "$ROOT/library/$f.json" || ! -f "$DESIGN/library/$f.json" ]] || cp "$DESIGN/library/$f.json" "$ROOT/library/$f.json"
done
python3 "$ROOT/scripts/library_upsert.py" "$DATE"

python3 "$ROOT/scripts/build-site.py"

# Keep the in-repo copy of the writing/generation source current.
# No-ops (exit 0) if the writing directory is not on this machine.
"$ROOT/scripts/sync-generator.sh"

if [[ -n "${DAILY_BRIEF_SKIP_PUSH:-}" ]]; then
  echo "Built public/. Skip push because DAILY_BRIEF_SKIP_PUSH is set."
  exit 0
fi

if ! git -C "$ROOT" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "not a git repo: $ROOT" >&2
  exit 1
fi

git pull --rebase --autostash origin HEAD || git pull --rebase --autostash origin main || true

git add data "assets/$DATE" public library site-config.json
# include generator changes when present
git add scripts src README.md .gitignore AGENTS.md CLAUDE.md generator 2>/dev/null || true

if git diff --cached --quiet; then
  echo "No changes to publish for $DATE"
  exit 0
fi

git commit -m "brief: $DATE"
git push origin HEAD
echo "Published $DATE"
