#!/usr/bin/env python3
"""Build a static magazine site from data/YYYY-MM-DD.json and assets/YYYY-MM-DD/.

Usage:
  python3 scripts/build-site.py
Emits HTML into public/ (committed, served as-is by Cloudflare Pages).
"""
from __future__ import annotations

import json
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
META = {
    "papers": {"label": "论文", "heading": "科研论文与学术动态", "hue": "papers"},
    "labs": {"label": "实验室", "heading": "实验室与公司动态", "hue": "labs"},
    "industry": {"label": "产业", "heading": "AI 产业与科技前沿", "hue": "industry"},
    "platforms": {"label": "平台", "heading": "平台趋势", "hue": "platforms"},
    "business": {"label": "商业", "heading": "创业与商业", "hue": "business"},
    "politics": {"label": "时政", "heading": "时事政治", "hue": "politics"},
    "world": {"label": "要闻", "heading": "国内外要闻", "hue": "world"},
    "videos": {"label": "选题", "heading": "短视频选题", "hue": "videos"},
}

sys.path.insert(0, str(Path(__file__).resolve().parent))
import library_pages as LP  # noqa: E402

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


def asset_dirs(date: str) -> list[Path]:
    return [ASSETS / date, DESIGN / "assets" / date]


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


def render_story(s, section, assets, prefix, lead=False):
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
        f'<article class="{cls}" id="{e(s.get("id"))}" data-card="{e(s.get("id"))}" data-section="{section}">'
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
        f'<button type="button" data-star aria-pressed="false">收藏</button>'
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
        f'<button type="button" data-star aria-pressed="false">收藏</button>'
        f'<button type="button" data-read aria-pressed="false">已读</button>'
        f"</div></div></article>"
    )


def counts_of(d):
    return {
        "papers": len(d.get("papers") or []),
        "news": sum(len(d.get(k) or []) for k in NEWS_KEYS),
        "videos": len(d.get("videos") or []),
        "politics": len(d.get("politics") or []),
    }


def page_shell(title, prefix, body, issue="", nav=""):
    footer = (
        "本地原型，尚未公开发布。"
        "数据来自每日简报 JSON，配图为当时下载的原文图，不是 AI 生成。"
        "已读和收藏存在这台设备的浏览器里。"
    )
    return (
        "<!DOCTYPE html>\n"
        f'<html lang="zh-Hans">\n<head>\n'
        f'<meta charset="utf-8">\n'
        f'<meta name="viewport" content="width=device-width, initial-scale=1">\n'
        f"<title>{e(title)}</title>\n"
        f'<meta name="description" content="周鸣谦的每日资讯简报：具身智能论文、实验室与产业动态、时事与选题。">\n'
        f'<link rel="stylesheet" href="{prefix}styles.css">\n'
        f"</head>\n"
        f'<body data-issue="{e(issue)}" data-deepread-url="{e(CONFIG.get("deepReadWebhookUrl", ""))}">\n'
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
        f"</body>\n</html>\n"
    )


def render_issue(d, assets, prefix, asset_prefix, dates, is_home=False):
    date = d["issueDate"]
    idx = dates.index(date)
    prev_d = dates[idx - 1] if idx > 0 else None
    next_d = dates[idx + 1] if idx < len(dates) - 1 else None
    nav = [f'<a href="{prefix}archive/">往期归档</a>', f'<a href="{prefix}papers/">论文库</a>', f'<a href="{prefix}papers/graph/">知识图谱</a>']
    if prev_d:
        nav.append(f'<a href="{prefix}{prev_d}/">&larr; {prev_d[5:]}</a>')
    nav.append(f'<span class="current">{date}</span>')
    if next_d:
        nav.append(f'<a href="{prefix}{next_d}/">{next_d[5:]} &rarr;</a>')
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

    hls = []
    for h in d.get("highlights") or []:
        jump = f' data-jump="{e(h.get("target"))}"' if h.get("target") else ""
        hls.append(
            f'<button type="button" class="hl"{jump}><div class="n">{e(h.get("lead"))}</div>'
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

    papers_html = "".join(render_paper(p, assets, asset_prefix) for p in d.get("papers") or [])
    note = f'<p class="note">{e(d.get("papersNote"))}</p>' if d.get("papersNote") else ""

    news_html = []
    for key in NEWS_KEYS:
        stories = d.get(key) or []
        if not stories:
            continue
        meta = META[key]
        cards = []
        for i, s in enumerate(stories):
            lead = i == 0 and len(stories) > 1 and bool(pics_of(s))
            cards.append(render_story(s, key, assets, asset_prefix, lead=lead))
        news_html.append(
            f'<section class="section" id="sec-{key}">'
            f'<div class="section-head"><h2><span class="dot dot-{meta["hue"]}"></span>{e(meta["heading"])}</h2>'
            f'<span class="credit">{len(stories)} 条</span></div>'
            f'<div class="grid">{"".join(cards)}</div></section>'
        )

    vids = d.get("videos") or []
    videos_html = ""
    if vids:
        videos_html = (
            f'<section class="section" id="sec-videos">'
            f'<div class="section-head"><h2><span class="dot dot-videos"></span>{e(META["videos"]["heading"])}</h2>'
            f'<span class="credit">{len(vids)} 个</span></div>'
            f'<div class="grid">{"".join(render_video(v, i) for i, v in enumerate(vids))}</div></section>'
        )

    sources = d.get("sources") or []
    src_html = "<br>".join(
        f'<a href="{e(u)}" target="_blank" rel="noopener">{e(u)}</a>' for u in sources
    )

    segs = ['<button type="button" data-section="all" aria-pressed="true">全部</button>']
    for key, meta in META.items():
        n = len(d.get("papers") or []) if key == "papers" else len(d.get(key) or [])
        if n == 0:
            continue
        segs.append(
            f'<button type="button" data-section="{key}" aria-pressed="false">{e(meta["label"])} {n}</button>'
        )

    _ = is_home
    body = (
        f'<div class="wrap" id="top">'
        f'<section class="hero"><div>'
        f'<p class="kicker">{e(d.get("weekday"))} · {e(d.get("timezone"))}</p>'
        f'<h1 class="hero-date">{e(md)}<span class="slash">/</span>{e(dd)}</h1>'
        f'<p class="hero-meta">{e(d.get("dateLabel"))}</p>'
        f'<p class="hero-meta">今天 {c["papers"]} 篇论文、{c["news"]} 条动态、{c["videos"]} 个视频选题</p>'
        f'<p class="hero-focus">{e(d.get("focus"))}</p>'
        f'<div class="counts">'
        f'<span class="chip">{c["papers"]} 论文</span>'
        f'<span class="chip">{c["news"]} 动态</span>'
        f'<span class="chip">{c["videos"]} 选题</span>'
        f"</div></div>{cover_html}</section>"
        f'<section class="section" id="highlights">'
        f'<div class="section-head"><h2>今天先看这几件</h2></div>'
        f'<div class="highlights">{"".join(hls)}</div>'
        f'<div class="callout">{e(d.get("callout"))}</div></section>'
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
        f'<div class="grid">{papers_html}</div>{note}</section>'
        f'{"".join(news_html)}{videos_html}'
        f'<section class="section" id="sources">'
        f'<div class="section-head"><h2>抓取范围与全部来源</h2></div>'
        f'<p class="note">{e(d.get("window"))}</p>'
        f'<div class="sources">{src_html}</div></section></div>'
    )
    title = f"每日资讯简报 · {d.get('dateLabel') or date}"
    return page_shell(title, prefix, body, issue=date, nav="".join(nav))


def render_archive(issues, prefix):
    rows = []
    for d in reversed(issues):
        c = counts_of(d)
        secs = ["papers"]
        for k in NEWS_KEYS + ["videos"]:
            if d.get(k):
                secs.append(k)
        rows.append(
            f'<a class="issue-row" href="{prefix}{e(d["issueDate"])}/" data-issue="{e(d["issueDate"])}" '
            f'data-sections="{e(",".join(secs))}">'
            f'<div class="d">{e(d["issueDate"])}<span class="wd">{e(d.get("weekday") or "")}</span></div>'
            f'<div><h2>{e(d.get("dateLabel") or d["issueDate"])}</h2><p>{e(d.get("focus") or "")}</p></div>'
            f'<div class="meta">{c["papers"]} 篇论文 · {c["news"]} 条动态 · {c["videos"]} 个选题</div></a>'
        )
    segs = ['<button type="button" data-archive-section="all" aria-pressed="true">全部</button>']
    for key, meta in META.items():
        segs.append(
            f'<button type="button" data-archive-section="{key}" aria-pressed="false">{e(meta["label"])}</button>'
        )
    body = (
        f'<div class="wrap"><section class="hero" style="grid-template-columns:1fr"><div>'
        f'<p class="kicker">Archive</p>'
        f'<h1 class="hero-date" style="font-size:clamp(40px,8vw,64px)">往期归档</h1>'
        f'<p class="hero-meta">已收录 {len(issues)} 期。点进某一天即可回看全文和配图。</p>'
        f"</div></section>"
        f'<div class="filters">'
        f'<input type="search" data-archive-q placeholder="按日期、标题或正文关键词筛选…" aria-label="搜索往期">'
        f'<div class="seg">{"".join(segs)}</div></div>'
        f'<div class="archive-list">{"".join(rows)}</div></div>'
    )
    nav = f'<a href="{prefix}index.html">最新一期</a><span class="current">往期归档</span><a href="{prefix}papers/">论文库</a><a href="{prefix}papers/graph/">知识图谱</a>'
    return page_shell("往期归档 · 每日资讯简报", prefix, body, nav=nav)


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)
    shutil.copy2(SRC / "styles.css", OUT / "styles.css")
    shutil.copy2(SRC / "app.js", OUT / "app.js")
    for extra in ("library.js", "graph.js"):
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

    # paper library: validate against the real issue pages, then render
    lib = LP.load()
    anchors = {d["issueDate"]: {p.get("id") for p in d.get("papers") or []} for d in issues}
    LP.validate(lib, set(dates), anchors)

    for d in issues:
        date = d["issueDate"]
        html = render_issue(d, assets_map[date], prefix="../", asset_prefix="./assets/", dates=dates)
        (OUT / date / "index.html").write_text(html, encoding="utf-8")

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
    (OUT / "archive" / "index.html").write_text(render_archive(issues, prefix="../"), encoding="utf-8")

    (OUT / "papers").mkdir(exist_ok=True)
    (OUT / "papers" / "index.html").write_text(LP.render_index(lib, page_shell), encoding="utf-8")
    for pp in lib["papers"]:
        (OUT / "papers" / pp["id"]).mkdir(exist_ok=True)
        (OUT / "papers" / pp["id"] / "index.html").write_text(LP.render_paper_page(lib, pp, page_shell, ""), encoding="utf-8")
    (OUT / "papers" / "graph").mkdir(exist_ok=True)
    (OUT / "papers" / "graph" / "index.html").write_text(LP.render_graph(lib, page_shell), encoding="utf-8")
    (OUT / "papers" / "open-questions").mkdir(exist_ok=True)
    (OUT / "papers" / "open-questions" / "index.html").write_text(LP.render_oq(lib, page_shell), encoding="utf-8")
    for n in ("papers", "graph", "taxonomy", "questions"):
        shutil.copy2(LP.LIB / f"{n}.json", OUT / "papers" / f"{n}.json") if n != "papers" else shutil.copy2(LP.LIB / "papers.json", OUT / "papers" / "papers.json")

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
            date: {"presentSlots": list(assets_map[date].keys()), "missing": miss, "refs": n}
            for date, miss, n in missing_report
        },
    }
    (OUT / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=2), encoding="utf-8")

    print("Built", OUT)
    print("Latest:", latest["issueDate"])
    for date, miss, n in missing_report:
        print(f"  {date}: {n - len(miss)}/{n} assets, missing={miss or 'none'}")
    total = sum(p.stat().st_size for p in OUT.rglob("*") if p.is_file())
    print(f"Output size: {total/1024/1024:.1f} MB, files: {sum(1 for p in OUT.rglob('*') if p.is_file())}")


if __name__ == "__main__":
    main()
