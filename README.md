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

## 网站地址

公开地址：[https://daily-brief-csc.pages.dev/](https://daily-brief-csc.pages.dev/)

Cloudflare Pages 项目名是 `daily-brief`，用的是 Direct Upload（没有连接 GitHub——账号里还没有 Pages 的 GitHub 安装）。GitHub 仓库仍是源码和往期归档；每天更新网站需要再跑一轮 Direct Upload。

## 每天怎么发布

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

2026-11-26 至 2026-12-01，共 6 期。11-27 缺一张新闻配图（`news-2`）。更早的几期只有旧 Canvas 源码，没有完整图片，尚未迁入。
