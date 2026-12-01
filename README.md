# 每日资讯简报

周鸣谦的每日资讯简报公开网站。每天一期：论文精读与新论文、实验室与产业动态、平台热榜、时政与要闻、短视频选题。

这是静态站点。首页是最新一期，往期在 `/archive/`，每一期还有固定地址 `/YYYY-MM-DD/`。

本地预览：

```bash
python3 scripts/build-site.py
python3 -m http.server 4173 --directory public
```

打开 http://127.0.0.1:4173/

## 仓库结构

- `data/YYYY-MM-DD.json` — 该期正文数据
- `assets/YYYY-MM-DD/` — 该期配图（网站用；超过 1 MB 的已压缩，原图留在写作目录 `daily-brief-design/assets/YYYY-MM-DD/`）
- `src/` — 样式和页面脚本
- `scripts/build-site.py` — 从 JSON 生成静态页
- `scripts/compress_image.py` — 把大于 1 MB 的图压到网站用的版本
- `scripts/publish.sh` — 同步当天数据、重建 `public/`、提交并推送
- `public/` — 已生成的网站，Cloudflare Pages 直接发布这一目录

## 发布

```bash
scripts/publish.sh              # 默认用新加坡时间的今天
scripts/publish.sh 2026-12-01   # 指定某一期
# 只重建、不推送：
DAILY_BRIEF_SKIP_PUSH=1 scripts/publish.sh 2026-12-01
```

脚本会从 `/workspace/daily-brief-design/`（可用环境变量 `DAILY_BRIEF_DESIGN` 改路径）拷贝当天的 JSON 和原图，压缩后写入本仓库，再生成 `public/` 并 `git push`。

## Cloudflare Pages（第一次需要在控制台点一次）

本仓库**没有**配置 Cloudflare，需要你在已有的 Cloudflare 账号里新建一个 Pages 项目并接上这个 GitHub 仓库：

| 设置 | 值 |
|---|---|
| 生产分支 | `main` |
| 框架预设 | None |
| Build command | （留空，不要填） |
| Build output directory | `public` |
| Root directory | `/` |

接好之后，每次向 `main` 推送都会更新网站。先用免费地址，形如 `https://daily-brief.pages.dev`（以控制台最终显示的为准）。站点是公开的。

## 目前收录

2026-11-26 至 2026-12-01，共 6 期。11-27 缺一张新闻配图（`news-2`）。更早的几期只有旧 Canvas 源码，没有完整图片，尚未迁入。
