#!/usr/bin/env python3
"""Direct-upload Pages assets. JWT is read from a file path in argv, never printed."""
from __future__ import annotations

import base64
import json
import mimetypes
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

import blake3

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
API = "https://api.cloudflare.com/client/v4"
BATCH_BYTES = 8 * 1024 * 1024  # ~8 MiB of raw file bytes per upload batch
OUT_DIR = Path(os.environ.get("PAGES_UPLOAD_DIR", str(ROOT / ".pages-upload")))
OUT_DIR.mkdir(parents=True, exist_ok=True)
MANIFEST_PATH = OUT_DIR / "manifest.json"
SUMMARY_PATH = OUT_DIR / "summary.json"


def file_hash(path: Path) -> str:
    data = path.read_bytes()
    b64 = base64.b64encode(data).decode("ascii")
    ext = path.suffix[1:] if path.suffix.startswith(".") else path.suffix
    return blake3.blake3((b64 + ext).encode("utf-8")).hexdigest()[:32]


def content_type(path: Path) -> str:
    ext = path.suffix.lower()
    mapping = {
        ".html": "text/html; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".js": "text/javascript; charset=utf-8",
        ".json": "application/json",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".webp": "image/webp",
        ".gif": "image/gif",
        ".svg": "image/svg+xml",
        ".txt": "text/plain; charset=utf-8",
        ".xml": "application/xml",
        ".ico": "image/x-icon",
        ".woff2": "font/woff2",
        ".woff": "font/woff",
    }
    if ext in mapping:
        return mapping[ext]
    guess, _ = mimetypes.guess_type(str(path))
    return guess or "application/octet-stream"


def manifest_path(path: Path) -> str:
    rel = path.relative_to(PUBLIC).as_posix()
    return "/" + rel


def api(method: str, url: str, jwt: str, body) -> dict:
    data = None if body is None else json.dumps(body).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        method=method,
        headers={
            "Authorization": "Bearer " + jwt,
            "Content-Type": "application/json",
            "User-Agent": "daily-brief-pages-deploy/1.0",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            raw = resp.read()
            return json.loads(raw.decode("utf-8") or "{}")
    except urllib.error.HTTPError as e:
        err = e.read().decode("utf-8", "replace")
        raise SystemExit(f"HTTP {e.code} {method} {url.split('?')[0]}: {err[:2000]}")
    except ValueError as e:
        # urllib raises ValueError on illegal header bytes; never include the header
        raise SystemExit(f"invalid request while calling {method} {url.split('?')[0]}") from None


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit("usage: pages-deploy.py JWT_FILE")
    jwt_path = Path(sys.argv[1])
    raw = jwt_path.read_text()
    # Strip any tool-result wrappers, then pull the JWT string only.
    import re
    m = re.search(r'"jwt"\s*:\s*"([^"]+)"', raw)
    if m:
        jwt = m.group(1)
    else:
        jwt = raw.strip()
        if jwt.startswith("{"):
            payload = json.loads(jwt)
            if isinstance(payload, dict):
                if "jwt" in payload:
                    jwt = payload["jwt"]
                elif isinstance(payload.get("result"), dict) and "jwt" in payload["result"]:
                    jwt = payload["result"]["jwt"]
                else:
                    raise SystemExit("could not find jwt in token file")
    if not jwt or jwt.count(".") < 2 or " " in jwt or "\n" in jwt:
        raise SystemExit("JWT file does not look like a token")

    files = []
    for p in sorted(PUBLIC.rglob("*")):
        if p.is_file():
            files.append(p)
    if not files:
        raise SystemExit(f"no files in {PUBLIC}")

    # hash unique content; manifest maps every path
    by_hash: dict[str, dict] = {}
    manifest: dict[str, str] = {}
    for p in files:
        h = file_hash(p)
        manifest[manifest_path(p)] = h
        if h not in by_hash:
            raw = p.read_bytes()
            by_hash[h] = {
                "path": manifest_path(p),
                "size": len(raw),
                "contentType": content_type(p),
                "b64": base64.b64encode(raw).decode("ascii"),
            }

    hashes = list(by_hash.keys())
    missing_resp = api("POST", f"{API}/pages/assets/check-missing", jwt, {"hashes": hashes})
    if missing_resp.get("success") is False:
        raise SystemExit(f"check-missing failed: {missing_resp}")
    missing = set(missing_resp.get("result") or [])

    # Upload missing hashes in size-bounded batches
    batch = []
    batch_size = 0
    uploaded = 0

    def flush():
        nonlocal batch, batch_size, uploaded
        if not batch:
            return
        resp = api("POST", f"{API}/pages/assets/upload", jwt, batch)
        if resp.get("success") is False:
            raise SystemExit(f"upload failed: {resp}")
        uploaded += len(batch)
        batch = []
        batch_size = 0

    for h in hashes:
        if h not in missing:
            continue
        item = by_hash[h]
        entry = {
            "key": h,
            "value": item["b64"],
            "base64": True,
            "metadata": {"contentType": item["contentType"]},
        }
        # flush if adding this would exceed the budget (unless batch empty)
        if batch and batch_size + item["size"] > BATCH_BYTES:
            flush()
        batch.append(entry)
        batch_size += item["size"]
    flush()

    upsert = api("POST", f"{API}/pages/assets/upsert-hashes", jwt, {"hashes": hashes})
    if upsert.get("success") is False:
        raise SystemExit(f"upsert-hashes failed: {upsert}")

    MANIFEST_PATH.write_text(json.dumps(manifest, indent=0, sort_keys=True), encoding="utf-8")
    summary = {
        "files": len(files),
        "unique_hashes": len(hashes),
        "missing_to_upload": len(missing),
        "uploaded": uploaded,
        "manifest_path": str(MANIFEST_PATH),
        "sample_paths": list(sorted(manifest))[:8],
    }
    SUMMARY_PATH.write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
