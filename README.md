# 每日资讯简报

周鸣谦的每日资讯简报。每天一期：论文精读与新论文、实验室与产业动态、平台热榜、时政与要闻、短视频选题。

公开网站是静态站点。首页是最新一期，往期在 `/archive/`，每一期还有固定地址 `/YYYY-MM-DD/`。每期主页面只放论文和 AI 动态；平台趋势、商业、时政、要闻和短视频选题在 `/YYYY-MM-DD/more/`（「资讯与选题」），选题库和重要新闻库的入口也在那里。另有论文库（`/papers/`）和知识图谱。精读过的论文按研究领域收录，泛读卡上有「一键精读」按钮。每篇精读末尾有「读完三问」，写完后第 7 天和第 30 天首页会提醒回看；所有笔记汇总在 `/notes/`（「我的笔记」），可按时间或按研究大类看，也在那里一次导出成 Markdown；笔记都只存在读者自己的浏览器里。

公开地址：[https://daily-brief-csc.pages.dev/](https://daily-brief-csc.pages.dev/)

源码仓库：[https://github.com/mingqianzhou123/daily-brief](https://github.com/mingqianzhou123/daily-brief)（公开）。日常内容由机器人例行任务在每天 10:30（Asia/Singapore）撰写；本仓库同时存放网站生成器和写作/校验源码，供 Codex、Claude Code 等在本地迭代。

给编程助手看的说明见 [AGENTS.md](./AGENTS.md)（Claude Code 也可从 [CLAUDE.md](./CLAUDE.md) 转入）。

## 本地预览

只需 Python 3，不用装依赖：

```bash
python3 scripts/build-site.py
python3 -m http.server 4173 --directory public
```

打开 http://127.0.0.1:4173/

校验某一期的 JSON（Node.js，无 npm 依赖；2026-12-03 起的精读/泛读结构会做完整检查）：

```bash
node generator/scripts/build.mjs data/2026-12-03.json /tmp/page.canvas.tsx
```

## 仓库结构

- `data/YYYY-MM-DD.json` — 该期正文数据
- `assets/YYYY-MM-DD/` — 该期网站用配图（超过 1 MB 的已压缩；原图只留在写作目录，不进 git）
- `src/` — 网站样式和页面脚本
- `scripts/build-site.py` — 从 JSON 生成静态页
- `scripts/library_pages.py` / `scripts/library_upsert.py` — 论文库与图谱页面，以及把当天精读合并进 `library/`
- `scripts/compress_image.py` — 把大于 1 MB 的图压到网站用的版本
- `scripts/publish.sh` — 同步当天数据、重建 `public/`、同步 `generator/`、提交并推送
- `scripts/sync-generator.sh` — 从写作目录拷贝源码到 `generator/`（不移动原目录）
- `scripts/deploy-cf.sh` — Cloudflare Pages Direct Upload 的本地一半（JWT 只放临时文件）
- `library/` — 精读论文库、图谱、开放问题和领域分类；`map.json` 是图谱上预先放好的领域地图（待核的骨架和新作候选），`reading-queue.json` 是精读计划
- `site-config.json` — 公开的 Worker 地址（一键精读）
- `public/` — 已生成的网站，Cloudflare Pages 直接发布这一目录
- `generator/` — 写作与 Canvas 生成源码的仓库副本
  - `DESIGN.md` — 写作与数据规范（含 2026-12-03 起的论文写法）
  - `template.tsx` / `page.canvas.tsx` / `brief.js` — Canvas 模板、当前页、早期数据脚本
  - `scripts/build.mjs` — 把数据并入模板并做校验（含 overclaim 提醒）
  - `scripts/gen-*.py`、`t24u-2026-12-03.py` 等 — 各期生成与改版脚本
  - `deep-read-list.md` — 已做过精读的清单
  - `library/worker/worker.js` — `daily-brief-deepread` Worker 源码

写作目录在机器人环境里是 `/workspace/daily-brief-design`，例行任务依赖这个路径，不要改名或挪走。仓库里的 `generator/` 只是它的源码副本，由 `scripts/sync-generator.sh` 在每次 `publish.sh` 时更新。下列内容故意不进 git：原图和 `research/`（体积大）、`work-*/` 与 `assets-old-*/`（草稿）、热榜原文、旧迁移文件，以及口令、上传 JWT、例行任务 webhook 地址和密钥。

## 发布

```bash
scripts/publish.sh              # 默认用新加坡时间的今天
scripts/publish.sh 2026-12-01   # 指定某一期
# 只重建、不推送：
DAILY_BRIEF_SKIP_PUSH=1 scripts/publish.sh 2026-12-01
```

脚本会从 `/workspace/daily-brief-design/`（可用环境变量 `DAILY_BRIEF_DESIGN` 改路径）拷贝当天的 JSON 和原图，压缩后写入本仓库，更新论文库，生成 `public/`，同步 `generator/`，再 `git push`。

## 网站地址与部署

公开地址：[https://daily-brief-csc.pages.dev/](https://daily-brief-csc.pages.dev/)

Cloudflare Pages 项目名是 `daily-brief`，用的是 Direct Upload（没有连接 GitHub——账号里还没有 Pages 的 GitHub 安装）。GitHub 仓库是源码和往期归档；更新线上网站需要再跑一轮 Direct Upload。不要在未被要求时部署，也不要改动其他 Cloudflare 项目（尤其是 `cambridge-industrialisation`）或其他 GitHub 仓库。

## 自动上线（推到 main 就发布）

`.github/workflows/deploy.yml`：`main` 有新提交时，GitHub 自动校验最新一期数据、重建 `public/`、发布到 Cloudflare Pages 的 `daily-brief` 项目。地址不变。也可以在 GitHub 的 Actions 页手动点运行。

需要在仓库里设两个 secret（Settings → Secrets and variables → Actions），值不要写进仓库或聊天：

- `CLOUDFLARE_API_TOKEN`：Cloudflare API token，权限只要「Account → Cloudflare Pages → Edit」
- `CLOUDFLARE_ACCOUNT_ID`：Pages 项目所在账号的 ID

设好之后，下面「每天怎么发布」里的第 2 到 5 步（取上传令牌、手动 Direct Upload）就不需要了，`scripts/publish.sh` 推完 GitHub 即可。

原图只在写作目录里，不在 `assets/`。构建会从上一次的 `public/` 里把原图带过来，所以在任何机器上重建都不会丢图；前提是 `public/` 一直提交在仓库里。

## 每天怎么发布（机器人环境）

1. 生成并推到 GitHub（源码归档）：`scripts/publish.sh` 或 `scripts/publish.sh YYYY-MM-DD`
2. 用 Cloudflare MCP（已登录的连接器）取上传令牌：
   `GET /accounts/{account_id}/pages/projects/daily-brief/upload-token`  
   把返回的 JWT 写进临时文件，不要打印、不要提交。
3. 在仓库目录执行：`CF_PAGES_UPLOAD_JWT_FILE=/path/to/jwt scripts/deploy-cf.sh`  
   脚本会计算文件哈希、上传缺失资源，并写出 `.pages-upload/manifest.json`。
4. 再用 MCP 创建生产部署（这次用 MCP 会话认证，**不要**带上一步的 JWT）：
   `POST /accounts/{account_id}/pages/projects/daily-brief/deployments`  
   `multipart/form-data`，字段 `manifest` 为上一步的 JSON，`branch` 为 `main`。
5. 删掉 JWT 临时文件。打开 https://daily-brief-csc.pages.dev/ 确认当天内容。

无法用 Git 集成自动发布，除非以后在 Cloudflare 控制台给 Pages 授权 GitHub。

## 目前收录

2026-11-26 至 2026-12-03。11-27 缺一张新闻配图（`news-2`）。更早的几期只有旧 Canvas 源码，没有完整图片，尚未迁入。
