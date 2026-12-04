#!/usr/bin/env python3
"""Build a static magazine site from data/YYYY-MM-DD.json and assets/YYYY-MM-DD/.

Usage:
  python3 scripts/build-site.py
Emits HTML into public/ (committed, served as-is by Cloudflare Pages).
"""
from __future__ import annotations

import json
import os
import re
import shutil
import sys
from datetime import datetime
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
OUT = ROOT / "public"
DATA = ROOT / "data"
ASSETS = ROOT / "assets"
# Optional fallback if a day's files have not been synced into this repo yet.
DESIGN = Path("/workspace/daily-brief-design")

NEWS_KEYS = ["labs", "industry", "platforms", "business", "politics", "world"]
AI_KEYS = ["labs", "industry"]  # stay on the issue page, as one section
MORE_KEYS = ["platforms", "business", "politics", "world"]  # live on /<date>/more/, with the video topics
META = {
    "papers": {"label": "论文", "heading": "科研论文与学术动态", "hue": "papers"},
    "labs": {"label": "实验室", "heading": "实验室与公司动态", "hue": "labs"},
    "industry": {"label": "产业", "heading": "AI 产业与科技前沿", "hue": "industry"},
    "platforms": {"label": "平台", "heading": "平台趋势", "hue": "platforms"},
    "business": {"label": "商业", "heading": "创业与商业", "hue": "business"},
    "politics": {"label": "时政", "heading": "时事政治", "hue": "politics"},
    "world": {"label": "要闻", "heading": "国内外要闻", "hue": "world"},
    "videos": {"label": "选题", "heading": "短视频选题", "hue": "videos"},
    "ai": {"label": "AI 动态", "heading": "AI 动态", "hue": "labs"},
}

sys.path.insert(0, str(Path(__file__).resolve().parent))
import library_pages as LP  # noqa: E402
import reading_plan as RP  # noqa: E402

CONFIG = {}
EXTS = [".png", ".jpg", ".jpeg", ".webp", ".gif"]


def e(s) -> str:
    return escape("" if s is None else str(s), quote=True)



def issue_dates() -> list[str]:
    dates = []
    for p in sorted(DATA.glob("*.json")):
        name = p.stem
        if len(name) == 10 and name[4] == "-" and name[7] == "-":
            dates.append(name)
    if not dates:
        raise SystemExit(f"no issue JSON in {DATA}")
    return dates


def load_issue(date: str) -> dict:
    for path in (DATA / f"{date}.json", DESIGN / "data" / f"{date}.json"):
        if path.exists():
            return json.loads(path.read_text())
    raise FileNotFoundError(f"missing {date}.json")


def iter_asset_refs(obj, acc=None):
    if acc is None:
        acc = []
    if isinstance(obj, dict):
        if isinstance(obj.get("src"), str) and obj["src"].startswith("asset:"):
            acc.append(obj["src"][6:])
        for v in obj.values():
            iter_asset_refs(v, acc)
    elif isinstance(obj, list):
        for x in obj:
            iter_asset_refs(x, acc)
    return acc


PREV = ROOT / ".public-prev"  # the previous build, kept during a rebuild as a source of full-size originals


def asset_dirs(date: str) -> list[Path]:
    # Full-size originals live only in the writing directory on the bot box. On any other machine (a laptop,
    # CI) they are taken from the previous build in public/, so a rebuild never drops them.
    return [ASSETS / date, DESIGN / "assets" / date, PREV / date / "assets"]


def copy_assets(date: str, dest: Path, needed: set[str] | None = None) -> dict[str, str]:
    dest.mkdir(parents=True, exist_ok=True)
    found: dict[str, str] = {}
    for folder in asset_dirs(date):
        if not folder.exists():
            continue
        for p in folder.iterdir():
            if not p.is_file() or p.suffix.lower() not in EXTS:
                continue
            if needed is not None and p.stem not in needed:
                continue
            target = dest / p.name
            if not target.exists():
                shutil.copyfile(p, target)
            if p.stem not in found:
                found[p.stem] = p.name
            elif p.name != found[p.stem]:
                # Keep a smaller/compressed file for page display, but
                # remember the design original for the lightbox / 打开原图.
                found[p.stem + "__full"] = p.name
    return found


def asset_url(src, assets, prefix, full=False):
    if not src:
        return None
    if src.startswith("http"):
        return src
    if src.startswith("asset:"):
        stem = src[6:]
        fn = (assets.get(stem + "__full") if full else None) or assets.get(stem)
        return f"{prefix}{fn}" if fn else None
    return src


def zoom_url(src, assets, prefix):
    return asset_url(src, assets, prefix, full=True) or asset_url(src, assets, prefix)


def pics_of(item):
    xs = list(item.get("images") or [])
    im = item.get("image")
    if im and not any((x.get("src") == im.get("src")) for x in xs):
        xs.insert(0, im)
    return [x for x in xs if x and x.get("src")]


def host_of(url):
    m = re.match(r"https?://([^/]+)", url or "")
    return (m.group(1).replace("www.", "") if m else url) or ""


def img_button(url, alt, credit="", cls="thumb", main=False, zoom=None):
    cap = " — ".join([x for x in (alt, credit) if x])
    z = zoom or url
    attrs = f' class="{cls}" src="{e(url)}" alt="{e(alt)}" data-zoom="{e(z)}" data-caption="{e(cap)}"'
    if main:
        attrs += " data-main-img"
    # Plain <img> so the browser's right-click / long-press "copy image" works.
    # Click still opens the lightbox via data-zoom on the img itself.
    return f"<img{attrs}>"


def render_table(tb):
    if not tb:
        return ""
    cols = tb.get("columns") or []
    rows = tb.get("rows") or []
    align = tb.get("align") or []
    thead = "".join(
        f'<th class="{"num" if (i < len(align) and align[i]=="end") else ""}">{e(c)}</th>'
        for i, c in enumerate(cols)
    )
    body = []
    for row in rows:
        tds = []
        for i, c in enumerate(row):
            cls = ' class="num"' if (i < len(align) and align[i] == "end") else ""
            tds.append(f"<td{cls}>{e(c)}</td>")
        body.append("<tr>" + "".join(tds) + "</tr>")
    cap = ""
    if tb.get("caption") or tb.get("source"):
        cap = f"<caption>{e(tb.get('caption') or '')}"
        if tb.get("source"):
            cap += f"<div class='src-note'>{e(tb.get('source'))}</div>"
        cap += "</caption>"
    return (
        f'<div class="table-wrap"><table>{cap}'
        f"<thead><tr>{thead}</tr></thead><tbody>{''.join(body)}</tbody></table></div>"
    )


def render_chart(ch):
    if not ch or not ch.get("bars"):
        return ""
    bars = ch["bars"]
    mx = max((b.get("value") or 0) for b in bars) or 1
    em = ch.get("emphasis")
    rows = []
    for i, b in enumerate(bars):
        w = max(0, min(100, (b.get("value") or 0) / mx * 100))
        cls = "bar-row em" if em == i else "bar-row"
        rows.append(
            f'<div class="{cls}"><span>{e(b.get("label"))}</span>'
            f'<div class="bar-track"><div class="bar-fill" style="width:{w:.1f}%"></div></div>'
            f'<span class="bar-val">{e(b.get("display"))}</span></div>'
        )
    cap = f"<figcaption>{e(ch.get('caption'))}</figcaption>" if ch.get("caption") else ""
    return f'<figure class="chart">{"".join(rows)}{cap}</figure>'


def render_clip(v, assets, prefix):
    if not v or not v.get("href"):
        return ""
    poster = v.get("poster") or {}
    url = asset_url(poster.get("src"), assets, prefix)
    img = f'<img src="{e(url)}" alt="{e(poster.get("alt") or v.get("title") or "")}">' if url else ""
    cap = f"<p>{e(v.get('caption'))}</p>" if v.get("caption") else ""
    site = v.get("site") or host_of(v["href"])
    return (
        f'<a class="clip{"" if img else " no-poster"}" href="{e(v["href"])}" target="_blank" rel="noopener">'
        f"{img}<div><strong>{e(v.get('title'))}</strong>"
        f"<span class='credit'>在 {e(site)} 观看（外链）</span>{cap}</div></a>"
    )


def render_links(links):
    if not links:
        return ""
    items = []
    for L in links:
        href = L.get("href") or ""
        title = L.get("title") or href
        site = L.get("site") or host_of(href)
        items.append(
            f'<a href="{e(href)}" target="_blank" rel="noopener">{e(title)}</a>'
            + (f'<span class="credit"> · {e(site)}</span>' if site else "")
        )
    return f'<div class="links">{"".join(items)}</div>'


def render_gallery(pics, assets, prefix):
    if len(pics) < 2:
        return ""
    btns = []
    for i, p in enumerate(pics):
        url = asset_url(p.get("src"), assets, prefix)
        z = zoom_url(p.get("src"), assets, prefix)
        if not url:
            continue
        cur = ' aria-current="true"' if i == 0 else ""
        cap = " — ".join([x for x in (p.get("alt"), p.get("credit")) if x])
        btns.append(
            f'<button type="button" data-thumb="{e(url)}" data-zoom="{e(z)}" data-caption="{e(cap)}"{cur}>'
            f'<img src="{e(url)}" alt="{e(p.get("alt") or "")}"></button>'
        )
    return f'<div class="gallery">{"".join(btns)}</div>' if btns else ""


LABEL_RE = re.compile(r"【(原文结果|作者解释|我的解读|待验证|说明性示例)】")


def rich(s):
    """Escape text, then turn 【原文结果】-style labels into small pills."""
    if not s:
        return ""
    out = e(s)
    return LABEL_RE.sub(lambda m: f'<span class="lbl lbl-{LABEL_CLASS[m.group(1)]}">{m.group(1)}</span>', out)


LABEL_CLASS = {"原文结果": "src", "作者解释": "auth", "我的解读": "mine", "待验证": "todo", "说明性示例": "demo"}


def qblock(n, title, body):
    if not body:
        return ""
    num = f"{e(n)} · " if n else ""
    return f'<div class="q"><h4>{num}{e(title)}</h4><p>{rich(body)}</p></div>'


def kv(title, body):
    if not body:
        return ""
    return f'<div class="kv"><h5>{e(title)}</h5><p>{rich(body)}</p></div>'


def render_figure(f, assets, prefix):
    if not f or not f.get("img"):
        return ""
    im = f["img"]
    url = asset_url(im.get("src"), assets, prefix)
    if not url:
        return ""
    z = zoom_url(im.get("src"), assets, prefix)
    cap = " — ".join([x for x in (im.get("alt"), im.get("credit")) if x])
    credit = f'<span class="credit">图源：{e(im.get("credit"))}。点击放大，可继续缩放、复制或打开原图。</span>' if im.get("credit") else ""
    return (
        f'<figure class="dfig"><img class="dfig-img" src="{e(url)}" alt="{e(im.get("alt") or "")}" '
        f'data-zoom="{e(z)}" data-caption="{e(cap)}" loading="lazy">'
        f'<figcaption><span class="read">{rich(f.get("read"))}</span>{credit}</figcaption></figure>'
    )


def how_to_read(s):
    if not s:
        return ""
    s = re.sub(r"^怎么读这张表：", "", s)
    return f'<div class="kv howto"><h5>怎么读这张表</h5><p>{rich(s)}</p></div>'


def render_deep(p, d, assets, prefix):
    parts = ['<div class="deep">']
    parts.append('<p class="kicker">从具体研究问题切入</p>')
    for x in d.get("opening") or []:
        parts.append(f'<p class="dp">{rich(x)}</p>')
    for i, m in enumerate(d.get("method") or []):
        parts.append(f'<p class="kicker">方法 · 问题 {i + 1}</p><h3 class="dq">{e(m.get("q"))}</h3>')
        for b in m.get("blocks") or []:
            if b.get("p"):
                parts.append(f'<p class="dp">{rich(b["p"])}</p>')
            if b.get("steps"):
                lis = "".join(f'<li><strong>{e(x.get("k"))}</strong><div>{rich(x.get("v"))}</div></li>' for x in b["steps"])
                parts.append(f'<ol class="steps">{lis}</ol>')
            if b.get("figure"):
                parts.append(render_figure(b["figure"], assets, prefix))
            if b.get("table"):
                parts.append(render_table(b["table"]))
            if b.get("read"):
                parts.append(how_to_read(b["read"]))
    for i, x in enumerate(d.get("experiments") or []):
        parts.append(f'<p class="kicker">实验 {i + 1} · 带你读表</p><h3 class="dq">{e(x.get("title"))}</h3>')
        parts.append(kv("要回答的问题", x.get("question")))
        parts.append(kv("对照怎么做", x.get("setup")))
        if x.get("table"):
            parts.append(render_table(x["table"]))
        parts.append(how_to_read(x.get("read")))
        parts.append(kv("实际观察", x.get("observed")))
        parts.append(kv("能得出的判断", x.get("verdict")))
        parts.append(kv("值得再看的一格", x.get("lookAgain")))
        for n in x.get("notes") or []:
            parts.append(kv(n.get("k"), n.get("v")))
        if x.get("figure"):
            parts.append(render_figure(x["figure"], assets, prefix))
    f = d.get("failure") or {}
    if f:
        parts.append(f'<p class="kicker">失败与边界</p><h3 class="dq">{e(f.get("title"))}</h3>')
        if f.get("figure"):
            parts.append(render_figure(f["figure"], assets, prefix))
        parts.append(kv("任务是什么", f.get("task")))
        parts.append(kv("做对了哪一步", f.get("right")))
        parts.append(kv("在哪一步出错", f.get("wrong")))
        parts.append(kv("原因是解释还是验证过", f.get("cause")))
        parts.append(kv("这个案例帮你区分什么", f.get("lesson")))
        if f.get("video"):
            parts.append(render_clip(f["video"], assets, prefix))
    parts.append('<p class="kicker">结尾</p><h3 class="dq">组会上可以复述的判断</h3>')
    parts.append('<ol class="takeaways">' + "".join(f"<li>{rich(x)}</li>" for x in d.get("takeaways") or []) + "</ol>")
    parts.append(kv("我应该亲自看哪里", d.get("lookHere")))
    parts.append(kv("与你的研究", d.get("research")))
    fold = []
    if d.get("history"):
        fold.append(kv("历史定位", d["history"]))
    for fu in d.get("followups") or []:
        name = f'<a href="{e(fu["href"])}" target="_blank" rel="noopener">{e(fu.get("name"))}</a>' if fu.get("href") else e(fu.get("name"))
        fold.append(f'<div class="fu"><h5>{name}</h5>{kv("沿用了什么", fu.get("kept"))}{kv("改掉了什么", fu.get("changed"))}</div>')
    if d.get("corrections"):
        fold.append('<div class="kv"><h5>相对旧版的更正</h5><ul>' + "".join(f"<li>{rich(c)}</li>" for c in d["corrections"]) + "</ul></div>")
    if fold:
        parts.append('<details class="fold"><summary>历史定位、后续工作、本期更正</summary>' + "".join(fold) + "</details>")
    parts.append("</div>")
    return "".join(parts)


def render_skim_first(k):
    out = []
    if k.get("qualifiers"):
        chips = "".join(f'<span class="qual">{e(q)}</span>' for q in k["qualifiers"])
        out.append(f'<div class="quals"><span class="qlabel">限定</span>{chips}</div>')
    rows = [("研究什么", k.get("problem")), ("改了什么", k.get("change")), ("关键结果", k.get("result")), ("阅读价值", k.get("value"))]
    out.append('<dl class="skim">' + "".join(f"<dt>{e(a)}</dt><dd>{rich(b)}</dd>" for a, b in rows if b) + "</dl>")
    verdict = k.get("verdict") or ""
    vcls = "verdict up" if verdict == "升级精读" else "verdict"
    sig = f'<span class="credit">入选信号：{e(" · ".join(k.get("signals") or []))}</span>' if k.get("signals") else ""
    out.append(f'<div class="badge-row"><span class="{vcls}">建议：{e(verdict)}</span>{sig}</div>')
    return "".join(out)


def deepread_button(p):
    if not p.get("skim") or p.get("deep") or p.get("deepRead"):
        return ""
    ax = ""
    for L in p.get("links") or []:
        if re.match(r"https?://(www\.)?arxiv\.org/(abs|pdf)/", L.get("href", "")):
            ax = re.sub(r"/pdf/", "/abs/", L["href"]).replace(".pdf", "")
            break
    if not ax:
        return ""
    title = p.get("title") or p.get("short") or ""
    return (f'<button type="button" class="dr-btn" data-deepread data-dr-title="{e(title)}" '
            f'data-dr-arxiv="{e(ax)}">一键精读</button><span class="dr-msg" aria-live="polite"></span>')


def render_paper(p, assets, prefix):
    pics = pics_of(p)
    first = pics[0] if pics else None
    src0 = first.get("src") if first else None
    url = asset_url(src0, assets, prefix)
    zurl = zoom_url(src0, assets, prefix)
    deep = bool(p.get("deepRead"))
    classes = "card is-feature is-open" if deep else "card"
    if p.get("skim"):
        classes += " is-skim"
    if p.get("deep"):
        classes += " has-deep"
    badges = []
    if deep:
        badges.append('<span class="badge badge-deep">今日精读</span>')
    elif p.get("pick"):
        badges.append('<span class="badge badge-pick">今日重点</span>')
    for t in p.get("tags") or []:
        badges.append(f'<span class="badge">{e(t)}</span>')
    img = ""
    if url:
        img = img_button(url, first.get("alt") or p.get("short") or "", first.get("credit") or "", main=True, zoom=zurl)
    tags_attr = ",".join(p.get("tags") or [])
    head = (
        f'<article class="{classes}" id="{e(p.get("id"))}" data-card="{e(p.get("id"))}" '
        f'data-section="papers" data-tags="{e(tags_attr)}">'
        f"{img}<div class=\"card-body\">"
        f'<div class="badge-row">{"".join(badges)}</div>'
        f'<h3 class="title">{e(p.get("short") or p.get("title"))}</h3>'
        f'<p class="en-title">{e(p.get("title"))}</p>'
        f'<p class="orgs">{e(p.get("orgs"))}</p>'
    )
    actions = (
        f'<div class="actions">'
        f'<button type="button" data-expand aria-expanded="{"true" if deep else "false"}">展开 / 收起</button>'
        f'<button type="button" data-star aria-pressed="false">收藏</button>'
        f'<button type="button" data-read aria-pressed="false">已读</button>'
        f"{deepread_button(p)}"
        f"</div>"
    )
    extras = (
        f'{render_table(p.get("table"))}'
        f'{render_chart(p.get("chart"))}'
        f'{render_clip(p.get("video"), assets, prefix)}'
        f"{render_gallery(pics, assets, prefix)}"
        f'{render_links(p.get("links"))}'
    )
    if p.get("skim"):
        k = p["skim"]
        more = "".join(qblock("", x.get("k"), x.get("v")) for x in k.get("more") or [])
        chase = qblock("", "如果升级精读，追这个问题", k.get("chase"))
        return head + render_skim_first(k) + f'<div class="detail">{chase}{more}{extras}</div>' + actions + "</div></article>"
    if p.get("deep"):
        d = p["deep"]
        two = "".join(f"<li>{e(x)}</li>" for x in d.get("twoThings") or [])
        first_screen = (
            f'<div class="two"><h5>读完要真正学会的两件事</h5><ol>{two}</ol></div>'
            f'<p class="body clamp only-closed">{e(p.get("body"))}</p>'
            f'<p class="credit only-open">{e(d.get("scope"))}</p>'
        )
        return (
            head + first_screen + actions + "</div>"
            + f'<div class="detail deep-wrap">{render_deep(p, d, assets, prefix)}'
            + f'{render_clip(p.get("video"), assets, prefix)}{render_gallery(pics, assets, prefix)}{render_links(p.get("links"))}</div>'
            + "</article>"
        )
    ev = p.get("evidence") or {}
    extra = ""
    if deep:
        extra = (
            qblock("6", "为什么成了共识", p.get("whyConsensus"))
            + qblock("7", "后来建立在它之上的重要工作", p.get("followups"))
            + qblock("8", "现在回头看", p.get("inHindsight"))
        )
    why = ""
    if p.get("whyPicked") and not deep:
        why = f'<p class="why">为什么入选：{e(p.get("whyPicked"))}</p>'
    return (
        head
        + f"{why}"
        f'<p class="body clamp">{e(p.get("body"))}</p>'
        f'<div class="detail">'
        f'{qblock("1", "Claim", p.get("claim"))}'
        f'{qblock("2", "Delta", p.get("delta"))}'
        f'{qblock("3", "Mechanism", p.get("mechanism"))}'
        f'{qblock("4", "Evidence · 主结果", ev.get("mainResult"))}'
        f'{qblock("", "Baseline", ev.get("baselines"))}'
        f'{qblock("", "指标", ev.get("metrics"))}'
        f'{qblock("5", "Gap", p.get("gap"))}'
        f"{extra}"
        f'{qblock("", "与你的研究", p.get("relevance"))}'
        f"{extras}"
        f"</div>"
        + actions
        + "</div></article>"
    )


def render_story(s, section, assets, prefix, lead=False, group=None):
    pics = pics_of(s)
    first = pics[0] if pics else None
    src0 = first.get("src") if first else None
    url = asset_url(src0, assets, prefix)
    img = ""
    if url:
        img = img_button(url, first.get("alt") or s.get("title") or "", first.get("credit") or "", zoom=zoom_url(src0, assets, prefix))
    cls = "card lead" if lead and url else "card"
    meta = META[section]
    return (
        f'<article class="{cls}" id="{e(s.get("id"))}" data-card="{e(s.get("id"))}" data-section="{group or section}">'
        f"{img}<div class=\"card-body\">"
        f'<div class="badge-row"><span class="badge"><span class="dot dot-{meta["hue"]}"></span>{e(meta["label"])}</span></div>'
        f'<h3 class="title">{e(s.get("title"))}</h3>'
        f'<p class="body clamp">{e(s.get("body"))}</p>'
        f'<div class="detail">'
        f'<p class="body">{e(s.get("body"))}</p>'
        f'{render_table(s.get("table"))}'
        f'{render_chart(s.get("chart"))}'
        f'{render_clip(s.get("video"), assets, prefix)}'
        f"{render_gallery(pics, assets, prefix)}"
        f'{render_links(s.get("links"))}'
        f"</div>"
        f'<div class="actions">'
        f'<button type="button" data-expand aria-expanded="false">展开 / 收起</button>'
        f'<button type="button" data-star aria-pressed="false">{"加入选题库" if section == "platforms" else "标为重要"}</button>'
        f'<button type="button" data-read aria-pressed="false">已读</button>'
        f"</div></div></article>"
    )


def parse_video_detail(detail):
    if not detail:
        return ""
    parts = re.split(r"(?=切入点[:：]|关键数字[:：]|结构[:：])", detail)
    blocks = []
    for part in parts:
        part = part.strip()
        if not part:
            continue
        m = re.match(r"(切入点|关键数字|结构)[:：]\s*(.*)$", part, re.S)
        if not m:
            blocks.append(f"<p>{e(part)}</p>")
            continue
        label, body = m.group(1), m.group(2).strip()
        if label == "结构":
            items = re.split(r"(?:^|\s)(\d+)[）)]\s*", body)
            lis = []
            i = 1
            while i < len(items) - 1:
                if items[i].isdigit():
                    lis.append(f"<li>{e(items[i + 1].strip())}</li>")
                    i += 2
                else:
                    i += 1
            inner = f"<ol>{''.join(lis)}</ol>" if lis else f"<p>{e(body)}</p>"
            blocks.append(f'<div class="vid-block"><h4>{e(label)}</h4>{inner}</div>')
        else:
            blocks.append(f'<div class="vid-block"><h4>{e(label)}</h4><p>{e(body)}</p></div>')
    return "".join(blocks) or f"<p>{e(detail)}</p>"


def render_video(v, idx):
    vid = f"video-{idx + 1}"
    return (
        f'<article class="card vid-card" id="{vid}" data-card="{vid}" data-section="videos">'
        f'<div class="card-body">'
        f'<div class="badge-row"><span class="badge badge-pick">选题 {idx + 1}</span></div>'
        f'<h3 class="title">{e(v.get("title"))}</h3>'
        f'<div class="detail">{parse_video_detail(v.get("detail") or "")}</div>'
        f'<div class="actions">'
        f'<button type="button" data-expand aria-expanded="false">展开 / 收起</button>'
        f'<button type="button" data-star aria-pressed="false">加入选题库</button>'
        f'<button type="button" data-read aria-pressed="false">已读</button>'
        f"</div></div></article>"
    )


def counts_of(d):
    return {
        "papers": len(d.get("papers") or []),
        "news": sum(len(d.get(k) or []) for k in NEWS_KEYS),
        "videos": len(d.get("videos") or []),
        "politics": len(d.get("politics") or []),
        "ai": sum(len(d.get(k) or []) for k in AI_KEYS),
        "more": sum(len(d.get(k) or []) for k in MORE_KEYS) + len(d.get("videos") or []),
    }


def main_ids(d):
    """Ids of what stays on the issue page: papers, the weekly AI picks and the AI news."""
    items = (d.get("papers") or []) + (d.get("aiWeekly") or []) + [s for k in AI_KEYS for s in (d.get(k) or [])]
    return {x.get("id") for x in items}


def moved_ids(d):
    """Anchors that used to be on the issue page and now live on its /more/ page."""
    out = [s.get("id") for k in MORE_KEYS for s in (d.get(k) or [])]
    out += [f"video-{i + 1}" for i in range(len(d.get("videos") or []))]
    out += [f"sec-{k}" for k in MORE_KEYS + ["videos"]]
    return [x for x in out if x]


def more_summary(d):
    parts = [f'{META[k]["label"]} {len(d.get(k) or [])}' for k in MORE_KEYS + ["videos"] if d.get(k)]
    return " · ".join(parts)


SITE = {"issues": []}  # filled in main(): [{date, weekday, deep}] oldest first
NAV_KEYS = {"issue", "more", "archive", "lib", "graph", "oq", "topics", "news", "plan", "notes"}


def cn_date(date):
    return f"{int(date[5:7])}月{int(date[8:10])}日"


def site_nav(prefix, key, issue=""):
    issues = SITE["issues"]
    dates = [i["date"] for i in issues]
    latest = dates[-1] if dates else ""
    cur = {"oq": "lib"}.get(key, key)
    if key == "issue":
        cur = "today" if issue == latest else "archive"
    items = [("index.html", "今日简报", "today"), ("papers/plan/", "精读计划", "plan"), ("papers/", "论文库", "lib"),
             ("papers/graph/", "知识图谱", "graph"), ("notes/", "我的笔记", "notes"),
             ("archive/", "往期归档", "archive")]
    links = "".join(
        f'<a href="{prefix}{href}"{" class=\"current\" aria-current=\"page\"" if k == cur else ""}>{text}</a>'
        for href, text, k in items)
    # 资讯与选题 sits apart from the reading links: on an issue it opens that day's page, elsewhere the latest one
    on_issue = key in ("issue", "more") and issue in dates
    sub = "more/" if key in ("more", "topics", "news") else ""
    more_date = issue if on_issue else latest
    more_cur = ' aria-current="page"' if key in ("more", "topics", "news") else ""
    more_a = (f'<a class="nav-more{" current" if more_cur else ""}" href="{prefix}{more_date}/more/"{more_cur}>资讯与选题</a>'
              if more_date else "")
    rows = []
    for i in reversed(issues):
        on = ' aria-current="true"' if on_issue and i["date"] == issue else ""
        deep = f'<em>精读 {e(i["deep"])}</em>' if i.get("deep") and not sub else "<em></em>"
        rows.append(f'<a href="{prefix}{i["date"]}/{sub}"{on}><b>{cn_date(i["date"])}</b>'
                    f'<span>{e((i.get("weekday") or "").replace("星期", "周"))}</span>{deep}</a>')
    label, prev_a, next_a = "选择日期", "", ""
    label_html = e(label)
    if on_issue:
        k = dates.index(issue)
        wd = (issues[k].get("weekday") or "").replace("星期", "周")
        label_html = f'{e(cn_date(issue))}<span class="dp-wd"> {e(wd)}</span>'
        if k > 0:
            prev_a = f'<a class="dp-step" href="{prefix}{dates[k - 1]}/{sub}" aria-label="前一期 {dates[k - 1]}" title="前一期">‹</a>'
        if k < len(dates) - 1:
            next_a = f'<a class="dp-step" href="{prefix}{dates[k + 1]}/{sub}" aria-label="后一期 {dates[k + 1]}" title="后一期">›</a>'
    picker = (
        f'<div class="datepick">{prev_a}<details class="dp"><summary>{label_html}</summary>'
        f'<div class="dp-list">{"".join(rows)}<a class="dp-all" href="{prefix}archive/">全部往期和每天的重点 →</a></div></details>{next_a}</div>'
    )
    return f'<div class="nav-main">{links}</div><div class="nav-side">{more_a}{picker}</div>'


def page_shell(title, prefix, body, issue="", nav=""):
    if nav in NAV_KEYS:
        nav = site_nav(prefix, nav, issue)
    footer = (
        "配图都是当时下载的原文图，不是 AI 生成。"
        "已读和收藏存在这台设备的浏览器里。"
    )
    return (
        "<!DOCTYPE html>\n"
        f'<html lang="zh-Hans">\n<head>\n'
        f'<meta charset="utf-8">\n'
        f'<meta name="viewport" content="width=device-width, initial-scale=1">\n'
        f"<title>{e(title)}</title>\n"
        f'<meta name="description" content="周鸣谦的每日资讯简报：具身智能论文精读、领域地图和 AI 动态。">\n'
        f'<link rel="stylesheet" href="{prefix}styles.css">\n'
        # visual candidates (preview): ?theme=press|lab|swiss, remembered in this browser
        f'<link rel="stylesheet" href="{prefix}themes.css">\n'
        '<script>var t=null;try{t=new URLSearchParams(location.search).get("theme");'
        'if(t!==null){if(t)localStorage.setItem("db-theme",t);else localStorage.removeItem("db-theme");}'
        't=localStorage.getItem("db-theme");}catch(e){}'
        'if(t!=="orig")document.documentElement.dataset.theme="v2";</script>\n'
        f"</head>\n"
        f'<body data-issue="{e(issue)}" data-root="{e(prefix)}" data-deepread-url="{e(CONFIG.get("deepReadWebhookUrl", ""))}" '
        f'data-sync-url="{e(os.environ.get("DAILY_BRIEF_SYNC_URL") or CONFIG.get("syncUrl", ""))}">\n'
        f'<a class="skip" href="#main">跳到正文</a>\n'
        f'<header class="site-header"><div class="wrap">'
        f'<a class="mark" href="{prefix}index.html">每日资讯简报<small>Daily Brief</small></a>'
        f'<nav class="nav">{nav}</nav>'
        f"</div></header>\n"
        f"<main id=\"main\">{body}</main>\n"
        f'<footer class="site-footer"><div class="wrap">{e(footer)}</div></footer>\n'
        f'<div id="lightbox" role="dialog" aria-modal="true" aria-label="查看原图">'
        f'<div class="lb-toolbar">'
        f'<button type="button" class="lb-btn" data-lb="zoom-out" aria-label="缩小">−</button>'
        f'<button type="button" class="lb-btn" data-lb="zoom-in" aria-label="放大">+</button>'
        f'<span class="lb-zoom">100%</span>'
        f'<button type="button" class="lb-btn" data-lb="reset">重置</button>'
        f'<button type="button" class="lb-btn" data-lb="copy">复制图片</button>'
        f'<a class="lb-btn" data-lb="open" href="#" target="_blank" rel="noopener noreferrer">打开原图</a>'
        f'<span class="lb-status"></span>'
        f'<button type="button" class="close" data-lb="close">关闭</button>'
        f"</div>"
        f'<div class="lb-stage"><img alt="" draggable="false"></div>'
        f'<div class="lb-cap"></div></div>\n'
        f'<script src="{prefix}app.js"></script>\n'
        f'<script src="{prefix}enhance.js"></script>\n'
        f'<script src="{prefix}notes.js"></script>\n'
        f'<script src="{prefix}recall.js"></script>\n'
        f'<script src="{prefix}split.js"></script>\n'
        f'<script src="{prefix}sync.js"></script>\n'
        f"</body>\n</html>\n"
    )


def render_issue(d, assets, prefix, asset_prefix, dates, is_home=False):
    date = d["issueDate"]
    idx = dates.index(date)
    prev_d = dates[idx - 1] if idx > 0 else None
    next_d = dates[idx + 1] if idx < len(dates) - 1 else None
    c = counts_of(d)
    cover = d.get("cover") or {}
    cover_url = asset_url(cover.get("src"), assets, asset_prefix)
    cover_zoom = zoom_url(cover.get("src"), assets, asset_prefix)
    md, dd = str(int(date[5:7])), str(int(date[8:10]))

    cover_html = ""
    if cover_url:
        cap = " — ".join([x for x in (cover.get("alt"), cover.get("credit")) if x])
        cover_html = (
            f'<figure class="cover">{img_button(cover_url, cover.get("alt") or "封面", cover.get("credit") or "", cls="", zoom=cover_zoom)}'
            f"<figcaption>{e(cap)}</figcaption></figure>"
        )

    pic_of = {}  # card id -> its first picture, so today's picks can show one
    for item in (d.get("papers") or []) + (d.get("aiWeekly") or []) + [s for k in AI_KEYS for s in (d.get(k) or [])]:
        pp = pics_of(item)
        u = asset_url(pp[0].get("src"), assets, asset_prefix) if pp else None
        if u:
            pic_of[item.get("id")] = u
    hls = []
    here = main_ids(d)
    for h in d.get("highlights") or []:
        if h.get("target") and h["target"] not in here:
            continue  # points at something that now lives on the /more/ page
        jump = f' data-jump="{e(h.get("target"))}"' if h.get("target") else ""
        pic = pic_of.get(h.get("target"))
        pic_html = f'<img class="hl-img" src="{e(pic)}" alt="" loading="lazy">' if pic else ""
        hls.append(
            f'<button type="button" class="hl{" has-img" if pic else ""}"{jump}>{pic_html}<div class="n">{e(h.get("lead"))}</div>'
            f"<h3>{e(h.get('title'))}</h3><p>{e(h.get('detail'))}</p>"
            f'<div class="meta">{e(h.get("meta") or "")}</div></button>'
        )

    tag_counts = {}
    for p in d.get("papers") or []:
        for t in p.get("tags") or []:
            tag_counts[t] = tag_counts.get(t, 0) + 1
    tag_btns = ['<button type="button" class="tag-btn" data-tag="all" aria-pressed="true">全部</button>']
    for t, n in sorted(tag_counts.items(), key=lambda x: (-x[1], x[0])):
        tag_btns.append(
            f'<button type="button" class="tag-btn" data-tag="{e(t)}" aria-pressed="false">{e(t)} {n}</button>'
        )

    plist = d.get("papers") or []
    skims = [p for p in plist if not p.get("deepRead")]
    deep_cards = "".join(render_paper(p, assets, asset_prefix) for p in plist if p.get("deepRead"))
    # a visible break between the deep read and the day's skim papers
    skim_head = (f'<div class="sub-head skim-head"><h3>今日泛读</h3>'
                 f'<span class="credit">{len(skims)} 篇新论文 · 每篇先看四问，值得的再点「一键精读」</span></div>'
                 if deep_cards and skims else "")
    papers_html = deep_cards + skim_head + "".join(render_paper(p, assets, asset_prefix) for p in skims)
    note = f'<p class="note">{e(d.get("papersNote"))}</p>' if d.get("papersNote") else ""
    # optional weekly round-up of papers from the wider AI field (same shape as a skim paper, ids start with aiw-)
    aiw = d.get("aiWeekly") or []
    aiw_html = ""
    if aiw:
        intro = f'<p class="note">{e(d.get("aiWeeklyIntro"))}</p>' if d.get("aiWeeklyIntro") else ""
        aiw_html = (f'<div class="sub-head" id="aiweekly"><h3>本周 AI 领域精选</h3><span class="credit">{len(aiw)} 篇</span></div>{intro}'
                    f'<div class="grid">{"".join(render_paper(p, assets, asset_prefix) for p in aiw)}</div>')

    # labs + industry stay here as one section; the other news and the video topics are on /more/
    ai = [(k, st) for k in AI_KEYS for st in (d.get(k) or [])]
    news_html = []
    if ai:
        cards = [render_story(st, k, assets, asset_prefix, lead=(i == 0 and len(ai) > 1 and bool(pics_of(st))), group="ai")
                 for i, (k, st) in enumerate(ai)]
        news_html.append(
            f'<section class="section" id="sec-ai">'
            f'<div class="section-head"><h2><span class="dot dot-labs"></span>{e(META["ai"]["heading"])}</h2>'
            f'<span class="credit">{len(ai)} 条 · 实验室、公司和产业</span></div>'
            f'<div class="grid">{"".join(cards)}</div></section>'
        )
    more_url = f"{prefix}{date}/more/"
    more_html = ""
    if c["more"]:
        more_html = (f'<section class="section more-link"><a href="{more_url}"><b>今天的其他资讯和选题</b>'
                     f'<span>{e(more_summary(d))} →</span></a></section>')
    moved_js = (f'<script>(function(){{var m={json.dumps(moved_ids(d))},h=location.hash.slice(1);'
                f'if(h&&m.indexOf(h)>=0)location.replace("{more_url}#"+h);}})();</script>')

    sources = d.get("sources") or []
    src_html = "<br>".join(
        f'<a href="{e(u)}" target="_blank" rel="noopener">{e(u)}</a>' for u in sources
    )

    segs = ['<button type="button" data-section="all" aria-pressed="true">全部</button>']
    here_n = {"papers": c["papers"], "ai": c["ai"]}
    for key, n in here_n.items():
        meta = META[key]
        if n == 0:
            continue
        segs.append(
            f'<button type="button" data-section="{key}" aria-pressed="false">{e(meta["label"])} {n}</button>'
        )

    _ = is_home
    deep_p = next((p for p in d.get("papers") or [] if p.get("deepRead")), None)
    hero_cta = (f'<button type="button" class="hero-cta" data-jump="{e(deep_p.get("id"))}">读今日精读 · {e(deep_p.get("short") or "")}</button>'
                if deep_p else "")
    side_links = []
    for key, n in here_n.items():
        meta = META[key]
        if n:
            side_links.append(f'<a href="#sec-{key}" data-sec="{key}"><span class="sn-name">{e(meta["label"])}</span><small>{n}</small></a>')
    issue_side = (
        f'<aside class="issue-side" aria-label="本期栏目"><div class="side-in">'
        f'<p class="side-h">本期栏目</p><nav class="side-nav" data-issue-nav>{"".join(side_links)}</nav>'
        f'<p class="side-h">积累</p><nav class="side-nav">'
        f'<a href="{prefix}papers/"><span class="sn-name">论文库</span></a>'
        f'<a href="{prefix}papers/graph/"><span class="sn-name">知识图谱</span></a>'
        f'<a href="{prefix}papers/open-questions/"><span class="sn-name">开放问题</span></a>'
        f'<a href="{prefix}archive/"><span class="sn-name">往期归档</span></a></nav>'
        f'<p class="side-prog" data-side-prog hidden>已读 <b></b><span class="pt"><i></i></span></p>'
        f'</div></aside>'
    )
    body = (
        f'{moved_js}<div class="wrap" id="top">'
        f'<section class="hero"><div>'
        f'<p class="kicker">{e(d.get("weekday"))} · {e(d.get("timezone"))}</p>'
        f'<h1 class="hero-date">{e(md)}<span class="slash">/</span>{e(dd)}</h1>'
        f'<p class="hero-meta">{e(d.get("dateLabel"))}</p>'
        f'<p class="hero-meta">今天 {c["papers"]} 篇论文、{c["ai"]} 条 AI 动态</p>'
        f'<p class="hero-focus">{e(d.get("focus"))}</p>'
        f'<div class="counts">'
        f'<span class="chip">{c["papers"]} 论文</span>'
        f'<span class="chip">{c["ai"]} AI 动态</span>'
        f"</div>{hero_cta}</div>{cover_html}</section>"
        f'<section class="section" id="highlights">'
        + ('<div class="recall-due" data-recall-due hidden></div>' if is_home else "") +
        f'<div class="section-head"><h2>今天先看这几件</h2></div>'
        f'<div class="highlights">{"".join(hls)}</div>'
        f'<div class="callout">{e(d.get("callout"))}</div></section>'
        f'{issue_side}'
        f'<div class="filters">'
        f'<input type="search" data-search placeholder="搜索标题、正文、标签…" aria-label="搜索本期">'
        f'<label class="toggle"><input type="checkbox" data-star-only> 只看收藏</label>'
        f'<label class="toggle"><input type="checkbox" data-hide-read> 隐藏已读</label>'
        f'<div class="seg">{"".join(segs)}</div></div>'
        f'<p class="empty" data-empty hidden>没有符合筛选的条目。'
        f'<button type="button" onclick="location.reload()">清除筛选</button></p>'
        f'<section class="section" id="sec-papers">'
        f'<div class="section-head"><h2><span class="dot dot-papers"></span>{e(META["papers"]["heading"])}</h2></div>'
        f'<p class="note">{e(d.get("papersIntro"))}</p>'
        f'<div class="seg" style="margin-bottom:14px">{"".join(tag_btns)}</div>'
        f'<div class="grid">{papers_html}</div>{note}{aiw_html}</section>'
        f'{"".join(news_html)}{more_html}'
        f'<section class="section" id="sources">'
        f'<div class="section-head"><h2>抓取范围与全部来源</h2></div>'
        f'<p class="note">{e(d.get("window"))}</p>'
        f'<div class="sources">{src_html}</div></section></div>'
    )
    title = f"每日资讯简报 · {d.get('dateLabel') or date}"
    return page_shell(title, prefix, body, issue=date, nav="issue")


def render_more(d, assets, prefix, asset_prefix):
    """/<date>/more/: platform trends, business, politics, world news and the video topics, kept apart from the reading."""
    date = d["issueDate"]
    secs, segs, side = [], ['<button type="button" data-section="all" aria-pressed="true">全部</button>'], []
    for key in MORE_KEYS:
        stories = d.get(key) or []
        if not stories:
            continue
        meta = META[key]
        cards = [render_story(st, key, assets, asset_prefix, lead=(i == 0 and len(stories) > 1 and bool(pics_of(st))))
                 for i, st in enumerate(stories)]
        secs.append(
            f'<section class="section" id="sec-{key}">'
            f'<div class="section-head"><h2><span class="dot dot-{meta["hue"]}"></span>{e(meta["heading"])}</h2>'
            f'<span class="credit">{len(stories)} 条</span></div>'
            f'<div class="grid">{"".join(cards)}</div></section>')
        segs.append(f'<button type="button" data-section="{key}" aria-pressed="false">{e(meta["label"])} {len(stories)}</button>')
        side.append(f'<a href="#sec-{key}" data-sec="{key}"><span class="sn-name">{e(meta["label"])}</span><small>{len(stories)}</small></a>')
    vids = d.get("videos") or []
    if vids:
        secs.append(
            f'<section class="section" id="sec-videos">'
            f'<div class="section-head"><h2><span class="dot dot-videos"></span>{e(META["videos"]["heading"])}</h2>'
            f'<span class="credit">{len(vids)} 个</span></div>'
            f'<div class="grid">{"".join(render_video(v, i) for i, v in enumerate(vids))}</div></section>')
        segs.append(f'<button type="button" data-section="videos" aria-pressed="false">选题 {len(vids)}</button>')
        side.append(f'<a href="#sec-videos" data-sec="videos"><span class="sn-name">选题</span><small>{len(vids)}</small></a>')
    issue_side = (
        f'<aside class="issue-side" aria-label="本页栏目"><div class="side-in">'
        f'<p class="side-h">本页栏目</p><nav class="side-nav" data-issue-nav>{"".join(side)}</nav>'
        f'<p class="side-h">收藏</p><nav class="side-nav">'
        f'<a href="{prefix}topics/"><span class="sn-name">选题库</span></a>'
        f'<a href="{prefix}news/"><span class="sn-name">重要新闻库</span></a></nav>'
        f'<p class="side-prog" data-side-prog hidden>已读 <b></b><span class="pt"><i></i></span></p>'
        f'</div></aside>')
    body = (
        f'<div class="wrap" id="top">'
        f'<header class="lib-head more-head"><p class="kicker">{e(d.get("weekday"))} · {e(d.get("dateLabel") or date)}</p>'
        f'<h1>资讯与选题</h1><p class="muted">平台趋势、商业、时政、要闻和短视频选题。和论文分开放，想看的时候再来。</p>'
        f'<p class="more-acts"><a href="{prefix}{date}/">← 回到这一期的论文</a>'
        f'<a href="{prefix}topics/">选题库</a><a href="{prefix}news/">重要新闻库</a></p></header>'
        f'<div class="filters">'
        f'<input type="search" data-search placeholder="搜索标题、正文…" aria-label="搜索本页">'
        f'<label class="toggle"><input type="checkbox" data-star-only> 只看收藏</label>'
        f'<label class="toggle"><input type="checkbox" data-hide-read> 隐藏已读</label>'
        f'<div class="seg">{"".join(segs)}</div></div>'
        f'{issue_side}'
        f'<p class="empty" data-empty hidden>没有符合筛选的条目。'
        f'<button type="button" onclick="location.reload()">清除筛选</button></p>'
        + ("".join(secs) or '<p class="note">这一期没有这些栏目。</p>') +
        f'<p class="note">来源链接见<a href="{prefix}{date}/#sources">这一期页面底部</a>。</p></div>'
    )
    return page_shell(f"资讯与选题 · {d.get('dateLabel') or date}", prefix, body, issue=date, nav="more")


def render_archive(issues, prefix, assets_map):
    rows = []
    for d in reversed(issues):
        date = d["issueDate"]
        c = counts_of(d)
        secs = ["papers"]
        for k in NEWS_KEYS + ["videos"]:
            if d.get(k):
                secs.append(k)
        cover = asset_url((d.get("cover") or {}).get("src"), assets_map.get(date, {}), f"{prefix}{date}/assets/")
        cover_html = (f'<a class="ir-cover" href="{prefix}{date}/" tabindex="-1" aria-hidden="true"><img src="{e(cover)}" alt="" loading="lazy"></a>'
                      if cover else '<span class="ir-cover"></span>')
        deep = next((p for p in d.get("papers") or [] if p.get("deepRead")), None)
        deep_html = (f'<p class="ir-deep"><span>精读</span><a href="{prefix}{date}/#{e(deep.get("id"))}">{e(deep.get("short") or deep.get("title"))}</a></p>'
                     if deep else "")
        here = main_ids(d)
        hls = "".join(
            f'<li><a href="{prefix}{date}/#{e(h.get("target") or "highlights")}">{e(h.get("title"))}</a></li>'
            for h in d.get("highlights") or [] if not h.get("target") or h["target"] in here)
        rows.append(
            f'<article class="issue-row" data-issue="{e(date)}" data-sections="{e(",".join(secs))}">'
            f'<a class="ir-date" href="{prefix}{date}/"><span class="d">{cn_date(date)}</span>'
            f'<span class="wd">{e(d.get("weekday") or "")} · {date[:4]}</span></a>'
            f'{cover_html}'
            f'<div class="ir-main">{deep_html}<ol class="ir-hl">{hls}</ol>'
            f'<p class="meta">{c["papers"]} 篇论文 · {c["ai"]} 条 AI 动态 · '
            f'<a href="{prefix}{date}/">打开这一期 →</a>'
            + (f' · <a class="ir-more" href="{prefix}{date}/more/">资讯与选题</a>' if c["more"] else "") +
            f'</p></div></article>'
        )
    body = (
        f'<div class="wrap"><section class="hero" style="grid-template-columns:1fr"><div>'
        f'<p class="kicker">Archive · 已收录 {len(issues)} 期</p>'
        f'<h1 class="hero-date" style="font-size:clamp(40px,8vw,64px)">往期归档</h1>'
        f'<p class="hero-meta">每一天列出当天的精读和最重要的几件事，点标题直接跳到那一条。</p>'
        f"</div></section>"
        f'<div class="filters">'
        f'<input type="search" data-archive-q placeholder="按日期、标题关键词筛选…" aria-label="搜索往期"></div>'
        f'<div class="archive-list">{"".join(rows)}</div></div>'
    )
    return page_shell("往期归档 · 每日资讯简报", prefix, body, nav="archive")


def render_topics(issues, prefix):
    """选题库: every topic the briefs proposed, plus the platform items, which show once starred."""
    days, n_topics = [], 0
    for d in reversed(issues):
        date = d["issueDate"]
        items = []
        for i, v in enumerate(d.get("videos") or []):
            n_topics += 1
            vid = f"video-{i + 1}"
            items.append(
                f'<article class="tp" data-tp data-kind="topic" data-issue="{e(date)}" data-id="{vid}">'
                f'<p class="tp-kind">选题 {i + 1}</p><h3>{e(v.get("title"))}</h3>'
                f'<div class="tp-detail" hidden>{parse_video_detail(v.get("detail") or "")}</div>'
                f'<div class="actions"><button type="button" data-tp-expand aria-expanded="false">展开 / 收起</button>'
                f'<button type="button" data-tp-star aria-pressed="false">加入选题库</button>'
                f'<a class="btn" href="{prefix}{date}/more/#{vid}">回到那一期</a></div></article>')
        for s in d.get("platforms") or []:
            items.append(
                f'<article class="tp" data-tp data-kind="hot" data-issue="{e(date)}" data-id="{e(s.get("id"))}" hidden>'
                f'<p class="tp-kind">平台热点</p><h3>{e(s.get("title"))}</h3>'
                f'<div class="tp-detail" hidden><p>{e(s.get("body"))}</p>{render_links(s.get("links"))}</div>'
                f'<div class="actions"><button type="button" data-tp-expand aria-expanded="false">展开 / 收起</button>'
                f'<button type="button" data-tp-star aria-pressed="false">加入选题库</button>'
                f'<a class="btn" href="{prefix}{date}/more/#{e(s.get("id"))}">回到那一期</a></div></article>')
        if items:
            days.append(
                f'<section class="tp-day" data-tp-day><h2><a href="{prefix}{date}/more/#sec-videos">{cn_date(date)}</a>'
                f'<small>{e(d.get("weekday") or "")}</small></h2>{"".join(items)}</section>')
    body = (
        f'<div class="wrap topics-page" data-coll data-default-view="topic"><header class="lib-head"><p class="crumb"><a href="{prefix}{SITE["issues"][-1]["date"]}/more/">资讯与选题</a> / 选题库</p><p class="kicker">Topics · 简报给过 {n_topics} 个选题</p>'
        f'<h1>选题库</h1><p class="muted">每期简报给的短视频选题都收在这里。在任何一期里点了「加入选题库」的选题和平台热点，'
        f'会出现在「我加入的」。记在这台设备的浏览器里。</p></header>'
        f'<div class="lib-tools tp-tools"><input type="search" data-tp-q placeholder="搜索选题和热点…" aria-label="搜索选题库">'
        f'<div class="seg"><button type="button" data-tp-view="topic" aria-pressed="true">简报选题</button>'
        f'<button type="button" data-tp-view="hot" aria-pressed="false">平台热点</button>'
        f'<button type="button" data-tp-view="starred" data-label="我加入的" aria-pressed="false">我加入的</button></div></div>'
        f'<p class="lib-empty" data-tp-empty data-empty-starred="还没有加入任何选题。在任何一期的选题或平台热点上点「加入选题库」，它就会出现在这里。" hidden></p>'
        f'<div class="tp-list">{"".join(days)}</div></div>'
        f'<script src="{prefix}topics.js"></script>'
    )
    return page_shell("选题库 · 每日资讯简报", prefix, body, nav="topics")


def render_news(issues, prefix, assets_map):
    """重要新闻库: every news item of every issue; the ones marked 重要 on any page show first."""
    days, n = [], 0
    for d in reversed(issues):
        date = d["issueDate"]
        items = []
        for key in NEWS_KEYS:
            if key == "platforms":
                continue  # platform items belong to the topic library
            for s in d.get(key) or []:
                n += 1
                pp = pics_of(s)
                img = asset_url(pp[0].get("src"), assets_map.get(date, {}), f"{prefix}{date}/assets/") if pp else None
                img_html = f'<img class="nw-img" src="{e(img)}" alt="" loading="lazy">' if img else ""
                items.append(
                    f'<article class="tp nw{" has-img" if img else ""}" data-tp data-kind="{key}" data-issue="{e(date)}" data-id="{e(s.get("id"))}">'
                    f'{img_html}<p class="tp-kind">{e(META[key]["label"])}</p><h3>{e(s.get("title"))}</h3>'
                    f'<div class="tp-detail" hidden><p>{e(s.get("body"))}</p>{render_links(s.get("links"))}</div>'
                    f'<div class="actions"><button type="button" data-tp-expand aria-expanded="false">展开 / 收起</button>'
                    f'<button type="button" data-tp-star aria-pressed="false">标为重要</button>'
                    f'<a class="btn" href="{prefix}{date}/{"" if key in AI_KEYS else "more/"}#{e(s.get("id"))}">回到那一期</a></div></article>')
        if items:
            days.append(
                f'<section class="tp-day" data-tp-day><h2><a href="{prefix}{date}/">{cn_date(date)}</a>'
                f'<small>{e(d.get("weekday") or "")}</small></h2>{"".join(items)}</section>')
    kinds = "".join(
        f'<button type="button" data-tp-kindf="{k}" aria-pressed="false">{e(META[k]["label"])}</button>'
        for k in NEWS_KEYS if k != "platforms")
    body = (
        f'<div class="wrap topics-page" data-coll data-default-view="starred" data-fallback-view="all">'
        f'<header class="lib-head"><p class="crumb"><a href="{prefix}{SITE["issues"][-1]["date"]}/more/">资讯与选题</a> / 重要新闻库</p><p class="kicker">News · 往期共 {n} 条动态</p>'
        f'<h1>重要新闻库</h1><p class="muted">在任何一期的新闻上点「标为重要」，它就收进这里，以后可以回来翻。'
        f'也可以在「全部新闻」里跨期搜索，再补标。记在这台设备的浏览器里。</p></header>'
        f'<div class="lib-tools tp-tools"><input type="search" data-tp-q placeholder="搜索标题和正文…" aria-label="搜索新闻">'
        f'<div class="seg"><button type="button" data-tp-view="starred" data-label="我标为重要的" aria-pressed="true">我标为重要的</button>'
        f'<button type="button" data-tp-view="all" aria-pressed="false">全部新闻</button></div></div>'
        f'<div class="tp-kinds seg"><button type="button" data-tp-kindf="all" aria-pressed="true">全部栏目</button>{kinds}</div>'
        f'<p class="lib-empty" data-tp-empty data-empty-starred="还没有标过重要新闻。在任何一期的新闻上点「标为重要」，或者切到「全部新闻」里补标。" hidden></p>'
        f'<div class="tp-list">{"".join(days)}</div></div>'
        f'<script src="{prefix}topics.js"></script>'
    )
    return page_shell("重要新闻库 · 每日资讯简报", prefix, body, nav="news")


def render_notes(lib, prefix):
    """我的笔记: the page is a frame; src/notebook.js fills it from this browser's own storage."""
    areas = [{"id": a["id"], "label": a["label"], "color": a["color"]} for a in lib["taxonomy"]["areas"]]
    body = (
        f'<div class="wrap lib-layout nb-layout"><aside class="lib-side" aria-label="笔记的排列和筛选"><div class="side-in">'
        f'<p class="side-h">排列</p><nav class="side-nav" data-nb-views>'
        f'<a href="#time" data-nb-view="time"><span class="sn-name">按时间</span></a>'
        f'<a href="#topic" data-nb-view="topic"><span class="sn-name">按 topic</span></a></nav>'
        f'<p class="side-h">大类</p><nav class="side-nav" data-nb-areas></nav></div></aside>'
        f'<div class="lib-main" data-notebook>'
        f'<header class="lib-head"><p class="kicker">Notes · <span data-nb-count></span></p><h1>我的笔记</h1>'
        f'<p class="muted">边读边记的、读完三问、回看时补的，都在这里。只存在这台设备的浏览器里，换设备或清缓存前先导出。</p></header>'
        f'<div class="lib-tools"><input type="search" data-nb-q placeholder="搜索笔记、论文名…" aria-label="搜索笔记">'
        f'<button type="button" class="lib-export" data-notes-export>导出全部到 Obsidian</button>'
        f'<span class="muted" data-notes-export-msg aria-live="polite"></span></div>'
        f'<div class="nb-list" data-nb-list></div></div></div>'
        f'<script type="application/json" id="nb-areas">{json.dumps(areas, ensure_ascii=False).replace("</", "<\\/")}</script>'
        f'<script src="{prefix}notebook.js"></script>'
    )
    return page_shell("我的笔记 · 每日资讯简报", prefix, body, nav="notes")


def main():
    if PREV.exists():
        shutil.rmtree(PREV)
    if OUT.exists():
        OUT.rename(PREV)
    OUT.mkdir(parents=True)
    shutil.copy2(SRC / "styles.css", OUT / "styles.css")
    shutil.copy2(SRC / "app.js", OUT / "app.js")
    for extra in ("library.js", "graph.js", "themes.css", "enhance.js", "topics.js", "notes.js", "recall.js", "notebook.js", "sync.js", "plan.js", "split.js"):
        shutil.copy2(SRC / extra, OUT / extra)
    cfg = ROOT / "site-config.json"
    if cfg.exists():
        CONFIG.update(json.loads(cfg.read_text(encoding="utf-8")))
        shutil.copy2(cfg, OUT / "site-config.json")

    issues = []
    assets_map = {}
    missing_report = []
    for date in issue_dates():
        d = load_issue(date)
        dest = OUT / date / "assets"
        refs = sorted(set(iter_asset_refs(d)))
        found = copy_assets(date, dest, needed=set(refs))
        assets_map[date] = found
        miss = [r for r in refs if r not in found]
        missing_report.append((date, miss, len(refs)))
        shutil.copy2(DATA / f"{date}.json", OUT / date / "brief.json")
        issues.append(d)

    dates = [d["issueDate"] for d in issues]
    latest = issues[-1]
    SITE["issues"] = [
        {"date": d["issueDate"], "weekday": d.get("weekday"),
         "deep": next((p.get("short") for p in d.get("papers") or [] if p.get("deepRead")), "")}
        for d in issues
    ]

    # paper library: validate against the real issue pages, then render
    lib = LP.load()
    anchors = {d["issueDate"]: {p.get("id") for p in d.get("papers") or []} for d in issues}
    LP.validate(lib, set(dates), anchors)

    for d in issues:
        date = d["issueDate"]
        html = render_issue(d, assets_map[date], prefix="../", asset_prefix="./assets/", dates=dates)
        (OUT / date / "index.html").write_text(html, encoding="utf-8")
        (OUT / date / "more").mkdir(exist_ok=True)
        (OUT / date / "more" / "index.html").write_text(
            render_more(d, assets_map[date], prefix="../../", asset_prefix="../assets/"), encoding="utf-8")

    home = render_issue(
        latest,
        assets_map[latest["issueDate"]],
        prefix="./",
        asset_prefix=f"./{latest['issueDate']}/assets/",
        dates=dates,
        is_home=True,
    )
    (OUT / "index.html").write_text(home, encoding="utf-8")

    (OUT / "archive").mkdir(exist_ok=True)
    (OUT / "archive" / "index.html").write_text(render_archive(issues, "../", assets_map), encoding="utf-8")
    (OUT / "topics").mkdir(exist_ok=True)
    (OUT / "topics" / "index.html").write_text(render_topics(issues, prefix="../"), encoding="utf-8")
    (OUT / "news").mkdir(exist_ok=True)
    (OUT / "news" / "index.html").write_text(render_news(issues, "../", assets_map), encoding="utf-8")

    (OUT / "papers").mkdir(exist_ok=True)
    (OUT / "papers" / "index.html").write_text(LP.render_index(lib, page_shell), encoding="utf-8")
    for pp in lib["papers"]:
        (OUT / "papers" / pp["id"]).mkdir(exist_ok=True)
        src_issue = next(d for d in issues if d["issueDate"] == pp["issue"])
        src_paper = next(x for x in src_issue.get("papers") or [] if x.get("id") == pp["anchor"])
        deep_html = render_paper(src_paper, assets_map[pp["issue"]], f'../../{pp["issue"]}/assets/')
        (OUT / "papers" / pp["id"] / "index.html").write_text(
            LP.render_paper_page(lib, pp, page_shell, "", deep_html=deep_html), encoding="utf-8")
    (OUT / "papers" / "graph").mkdir(exist_ok=True)
    (OUT / "papers" / "graph" / "index.html").write_text(LP.render_graph(lib, page_shell), encoding="utf-8")
    queue, _papers = RP.load()
    (OUT / "papers" / "plan").mkdir(exist_ok=True)
    (OUT / "papers" / "plan" / "index.html").write_text(
        LP.render_plan(lib, page_shell, queue, RP.schedule(queue, lib["papers"], 14)), encoding="utf-8")
    shutil.copy2(LP.LIB / "reading-queue.json", OUT / "papers" / "reading-queue.json")
    (OUT / "papers" / "open-questions").mkdir(exist_ok=True)
    (OUT / "papers" / "open-questions" / "index.html").write_text(LP.render_oq(lib, page_shell), encoding="utf-8")
    for n in ("papers", "graph", "taxonomy", "questions", "map"):
        if (LP.LIB / f"{n}.json").exists():
            shutil.copy2(LP.LIB / f"{n}.json", OUT / "papers" / f"{n}.json")

    # every paper a reader can take notes on: recall.js needs names and links for the look-back list and the export
    lib_by_key = {f'{p["issue"]}:{p["anchor"]}': p for p in lib["papers"]}
    notes_index = {}
    for d in issues:
        for p in d.get("papers") or []:
            key = f'{d["issueDate"]}:{p.get("id")}'
            lp = lib_by_key.get(key)
            link = next((L.get("href") for L in p.get("links") or [] if L.get("href")), "")
            notes_index[key] = {"t": p.get("title") or "", "s": p.get("short") or "", "u": link, "p": lp["id"] if lp else "",
                                "a": lp["areas"][0]["area"] if lp and lp.get("areas") else ""}
    (OUT / "notes-index.json").write_text(json.dumps(notes_index, ensure_ascii=False), encoding="utf-8")
    (OUT / "notes").mkdir(exist_ok=True)
    (OUT / "notes" / "index.html").write_text(render_notes(lib, "../"), encoding="utf-8")

    index = {
        "generatedAt": datetime.now().isoformat(timespec="seconds"),
        "timezone": "Asia/Singapore",
        "latest": latest["issueDate"],
        "issues": [
            {
                "date": d["issueDate"],
                "label": d.get("dateLabel"),
                "weekday": d.get("weekday"),
                "focus": d.get("focus"),
                **counts_of(d),
            }
            for d in issues
        ],
        "assets": {
            date: {"presentSlots": sorted(assets_map[date].keys()), "missing": miss, "refs": n}
            for date, miss, n in missing_report
        },
    }
    (OUT / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=2), encoding="utf-8")

    if PREV.exists():
        shutil.rmtree(PREV)
    print("Built", OUT)
    print("Latest:", latest["issueDate"])
    for date, miss, n in missing_report:
        print(f"  {date}: {n - len(miss)}/{n} assets, missing={miss or 'none'}")
    total = sum(p.stat().st_size for p in OUT.rglob("*") if p.is_file())
    print(f"Output size: {total/1024/1024:.1f} MB, files: {sum(1 for p in OUT.rglob('*') if p.is_file())}")


if __name__ == "__main__":
    main()
