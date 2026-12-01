#!/usr/bin/env bash
# Cloudflare Pages Direct Upload — box half.
#
# This script does NOT talk to the Cloudflare API with the user's account
# session. The Cloudflare MCP connector must:
#   1. GET /accounts/{account_id}/pages/projects/daily-brief/upload-token
#      and write the JWT to a temp file (do not print it, do not commit it)
#   2. After this script succeeds, POST a production deployment
#      to /accounts/{account_id}/pages/projects/daily-brief/deployments
#      as multipart/form-data with fields:
#        manifest = JSON contents of $PAGES_UPLOAD_DIR/manifest.json
#        branch   = main
#      Do not send the upload JWT on that POST; use the MCP session.
#   3. Delete the JWT file.
#
# Usage:
#   CF_PAGES_UPLOAD_JWT_FILE=/path/to/jwt scripts/deploy-cf.sh
#
# Optional: first rebuild public/ (does not push):
#   DAILY_BRIEF_SKIP_PUSH=1 scripts/publish.sh [YYYY-MM-DD]
# Then git-push separately so GitHub stays the source archive.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

JWT_FILE="${CF_PAGES_UPLOAD_JWT_FILE:-}"
if [[ -z "$JWT_FILE" || ! -f "$JWT_FILE" ]]; then
  echo "Set CF_PAGES_UPLOAD_JWT_FILE to a temp file that contains the upload JWT." >&2
  echo "Get that JWT via the Cloudflare MCP upload-token endpoint; do not print it." >&2
  exit 1
fi

export PAGES_UPLOAD_DIR="${PAGES_UPLOAD_DIR:-$ROOT/.pages-upload}"
mkdir -p "$PAGES_UPLOAD_DIR"

VENV="${PAGES_VENV:-/tmp/pages-venv}"
if [[ ! -x "$VENV/bin/python" ]]; then
  python3 -m venv "$VENV"
  "$VENV/bin/pip" install -q blake3
fi

"$VENV/bin/python" "$ROOT/scripts/pages-upload.py" "$JWT_FILE"

echo "Assets uploaded. Manifest: $PAGES_UPLOAD_DIR/manifest.json"
echo "Next: create the Pages deployment via Cloudflare MCP (session auth, no upload JWT),"
echo "passing the manifest JSON as the multipart field 'manifest' and branch 'main'."
