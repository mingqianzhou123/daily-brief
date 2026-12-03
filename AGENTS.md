# Guide for coding agents

This repository is the complete source of 周鸣谦's daily brief (每日资讯简报): the public static site, the writing/generation pipeline, and the Cloudflare Worker that fronts 一键精读. Daily *content* is written by a bot routine at 10:30 Asia/Singapore, not by this repo's CI. Code changes must keep the issue data format compatible with both generators below.

Canonical writing directory on the bot box is `/workspace/daily-brief-design`. Routines depend on that path; do not move or rename it. `generator/` in this repo is a curated mirror of that source, kept current by `scripts/sync-generator.sh` (hooked into `scripts/publish.sh`).

## Architecture

```
data/YYYY-MM-DD.json  +  assets/YYYY-MM-DD/
        │
        ├─► scripts/build-site.py  +  src/  +  library/*.json
        │         └─► public/     (static site)
        │               └─► Cloudflare Pages project `daily-brief`
        │                     via Direct Upload (not Git-connected)
        │                     https://daily-brief-csc.pages.dev/
        │
        └─► generator/scripts/build.mjs  +  generator/template.tsx
                  └─► generator/page.canvas.tsx
                        └─► existing Canvas Page (rewritten in place)
```

- **Issue data.** Each issue is one JSON file, `data/YYYY-MM-DD.json`. Images for the site live in `assets/YYYY-MM-DD/` (compressed; originals stay in the writing directory and are not in git). From 2026-12-03, papers use `skim` (new papers) or `deep` (the day's deep read) plus an optional `library` object. Earlier issues use the older five-question fields; both generators still accept them.
- **Static site.** `scripts/build-site.py` emits `public/` (HTML for `/`, `/archive/`, `/YYYY-MM-DD/`, plus `/papers/` library and graph pages). Client scripts and CSS come from `src/`. `scripts/library_pages.py` renders the paper library and knowledge graph. `scripts/library_upsert.py` merges that day's `library` entry into `library/{papers,graph,questions}.json`.
- **Canvas mirror.** `generator/scripts/build.mjs` validates the JSON and inlines it into `generator/template.tsx`, writing `generator/page.canvas.tsx`. The daily routine uploads that file to a single existing Canvas Page.
- **一键精读.** A button on a skim card POSTs to the Worker URL in `site-config.json` (`https://daily-brief-deepread.mingqian-daily-brief.workers.dev`). Source: `generator/library/worker/worker.js`. The Worker checks a passphrase (Cloudflare secret `PASSPHRASE`) and forwards the request to a bot routine webhook (`WEBHOOK_URL` + `WEBHOOK_SECRET`, also Cloudflare secrets). Those secrets, and the webhook URL, are not in this repository.
- **Publish on the bot box.** `scripts/publish.sh [YYYY-MM-DD]` copies that day's JSON and compressed images from the writing directory, upserts the library, rebuilds `public/`, syncs `generator/`, commits, and pushes to GitHub. A production deploy is a separate Direct Upload: obtain a short-lived Pages upload JWT via the Cloudflare MCP, run `CF_PAGES_UPLOAD_JWT_FILE=... scripts/deploy-cf.sh`, then create the deployment with the MCP (never print, commit, or keep the JWT). Set `DAILY_BRIEF_SKIP_PUSH=1` to rebuild without pushing. `DAILY_BRIEF_DESIGN` overrides the writing-directory path.

## Local build and preview

Python 3 is enough for the site. No package install is required.

```bash
python3 scripts/build-site.py
python3 -m http.server 4173 --directory public
```

Open http://127.0.0.1:4173/

## Validate issue data

`generator/scripts/build.mjs` is the schema and overclaim checker (Node.js; no npm dependencies). It must pass for a 2026-12-03-or-later issue before that issue is published:

```bash
node generator/scripts/build.mjs data/2026-12-03.json /tmp/page.canvas.tsx
```

It checks required fields, paper counts (1–4 papers, exactly one deep read from 2026-11-30), `skim` four-question length and `verdict`/`chase`, `deep` structure (two things, opening, method, 2–3 experiments with “how to read this table”, a failure case, takeaways), and warns on overclaim wording (首次 / 证明了 / 只改变了一个变量 / 可以直接迁移 / 已被普遍取代 / 默认起点, and similar). For issues before 2026-12-03 it still checks the older five-question fields.

## Content rules (from `generator/DESIGN.md`)

Full rules, including §10 (papers from 2026-12-03) and the library/graph schema, are in `generator/DESIGN.md`. Short version:

- Write in Chinese; keep technical terms in English.
- Link only sources that were actually opened. Cite the original article, not an aggregator page (AI leads may start from aihot.news, but the published citation must be the original).
- Mark anything unsupported as `【猜测】` or `【待验证】`. Never invent numbers, quotes, results, or events.
- Use only real images from the source (paper figures, official photos). No AI-generated images as news images. Retype tables with the exact numbers from the source.
- In papers, use the labels `【原文结果】` `【作者解释】` `【我的解读】` `【待验证】` where those distinctions matter. Do not treat “the authors’ explanation” as “what the experiment proved.”
- Do not assume a world model is the reader’s research focus. Relevance should be concrete (sensors, labels, controllers, experimental conditions) or omitted.

## Do not

- Commit secrets or private material: passphrases, upload JWTs, `.env`, `.wrangler/`, `.pages-upload/`, the routine webhook URL or its secret, personal contact or financial information. The repo is **public**.
- Change Worker secrets, or redeploy the Worker, unless explicitly asked.
- Touch the Cloudflare project `cambridge-industrialisation`, or any other GitHub repo — especially `mingqianzhou123.github.io`.
- Deploy the live site (Direct Upload / `deploy-cf.sh` / Pages deployment) unless explicitly asked.
- Move or rename `/workspace/daily-brief-design` on the bot box.
- Break compatibility with existing `data/*.json` (including pre-2026-12-03 five-question issues) unless a migration is part of the requested work.
- Change the live site’s look unless the user asked for a restyle.
