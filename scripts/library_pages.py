"""Paper library, graph and open-question pages. Called from build-site.py."""
from __future__ import annotations

import json
import re
from html import escape
from pathlib import Path

LIB = Path(__file__).resolve().parents[1] / "library"
RESERVED = {"graph", "open-questions"}
EDGE_COLORS = {
    "沿用": "#1d5c38", "改掉": "#b0561a", "作为基线": "#7a7468",
    "反驳/修正": "#a32121", "解决了某篇的 limitation": "#214a8b", "同一问题的不同路线": "#5a3a8a",
}


def e(s):
    return escape("" if s is None else str(s), quote=True)


def load():
    out = {}
    for n in ("papers", "graph", "taxonomy", "questions"):
        out[n] = json.loads((LIB / f"{n}.json").read_text(encoding="utf-8"))
    return out


def validate(lib, issue_dates, issue_anchors):
    """Raise SystemExit with every problem found. Called on every build."""
    tax = lib["taxonomy"]
    areas = {a["id"]: {s["id"] for s in a["subs"]} for a in tax["areas"]}
    errs = []
    ids = set()
    need = ["id", "short", "title", "year", "venue", "links", "areas", "deepReadDate", "issue", "anchor", "status",
            "whatItDoes", "mechanism", "keyResults", "limitations", "openQuestions", "borrow"]
    for p in lib["papers"]:
        pid = p.get("id", "?")
        for k in need:
            if not p.get(k):
                errs.append(f"{pid}: missing {k}")
        if pid in ids or pid in RESERVED or not re.fullmatch(r"[a-z0-9-]+", pid):
            errs.append(f"{pid}: bad or duplicate id")
        ids.add(pid)
        if p.get("status") not in tax["statuses"]:
            errs.append(f"{pid}: bad status")
        for a in p.get("areas", []):
            if a["area"] not in areas or a["sub"] not in areas[a["area"]]:
                errs.append(f"{pid}: area/sub not in taxonomy: {a}")
        if p.get("issue") not in issue_dates:
            errs.append(f"{pid}: issue {p.get('issue')} has no data file")
        elif p.get("anchor") not in issue_anchors.get(p["issue"], set()):
            errs.append(f"{pid}: anchor {p.get('anchor')} not found in issue {p['issue']}")
        for L in p.get("limitations", []):
            if L.get("label") not in ("原文结果", "作者解释", "我的解读", "待验证") or not L.get("source"):
                errs.append(f"{pid}: limitation needs label+source: {str(L)[:50]}")
        for q in p.get("openQuestions", []):
            if q.get("qid") not in lib["questions"]:
                errs.append(f"{pid}: unknown qid {q.get('qid')}")
    g = lib["graph"]
    nodes = {n["id"] for n in g["nodes"]}
    for n in g["nodes"]:
        if n["area"] not in areas:
            errs.append(f"node {n['id']}: bad area")
        if n.get("deepRead") and n["id"] not in ids:
            errs.append(f"node {n['id']}: deepRead but no paper record")
    for i in ids - nodes:
        errs.append(f"paper {i} missing from graph nodes")
    for k, ed in enumerate(g["edges"]):
        if ed["type"] not in g["edgeTypes"]:
            errs.append(f"edge {k}: bad type {ed['type']}")
        for f in ("source", "target", "reason", "loc"):
            if not ed.get(f):
                errs.append(f"edge {k}: missing {f}")
        if ed["source"] not in nodes or ed["target"] not in nodes:
            errs.append(f"edge {k}: unknown node")
    if errs:
        raise SystemExit("library validation failed:\n  " + "\n  ".join(errs))


def area_map(lib):
    return {a["id"]: a for a in lib["taxonomy"]["areas"]}


def sub_label(lib, area, sub):
    for a in lib["taxonomy"]["areas"]:
        if a["id"] == area:
            for s in a["subs"]:
                if s["id"] == sub:
                    return s["label"]
    return sub


def lbl(label):
    cls = {"原文结果": "src", "作者解释": "auth", "我的解读": "mine", "待验证": "todo"}.get(label, "src")
    return f'<span class="lbl lbl-{cls}">{e(label)}</span>'


def area_chip(lib, a):
    am = area_map(lib)[a["area"]]
    return (f'<span class="achip" style="--ac:{am["color"]}">{e(am["label"])} · '
            f'{e(sub_label(lib, a["area"], a["sub"]))}</span>')


def lib_nav(prefix, current=""):
    items = [("index.html", "最新一期", ""), ("archive/", "往期归档", ""), ("papers/", "论文库", "lib"),
             ("papers/graph/", "知识图谱", "graph"), ("papers/open-questions/", "开放问题", "oq")]
    out = []
    for href, text, key in items:
        if key and key == current:
            out.append(f'<span class="current">{text}</span>')
        else:
            out.append(f'<a href="{prefix}{href}">{text}</a>')
    return "".join(out)


def neighbours(lib, pid):
    nm = {n["id"]: n for n in lib["graph"]["nodes"]}
    res = []
    for ed in lib["graph"]["edges"]:
        if ed["source"] == pid:
            res.append(("out", ed, nm[ed["target"]]))
        elif ed["target"] == pid:
            res.append(("in", ed, nm[ed["source"]]))
    return res


def node_link(n, prefix, ids):
    if n["id"] in ids:
        return f'<a href="{prefix}papers/{e(n["id"])}/">{e(n["label"])}</a>'
    return f'<a href="{e(n["url"])}" target="_blank" rel="noopener noreferrer">{e(n["label"])}</a><span class="muted"> · 尚未精读</span>'


def render_index(lib, shell):
    prefix = "../"
    papers = lib["papers"]
    am = area_map(lib)
    qmap = lib["questions"]
    rows = []
    for p in papers:
        subs = " ".join(a["sub"] for a in p["areas"])
        areas = " ".join(sorted({a["area"] for a in p["areas"]}))
        chips = "".join(area_chip(lib, a) for a in p["areas"])
        lims = "".join(f'<li>{lbl(L["label"])}{e(L["text"])}</li>' for L in p["limitations"][:3])
        oqs = "".join(f'<li>{e(qmap[q["qid"]]["text"])}</li>' for q in p["openQuestions"][:3])
        hay = " ".join([p["title"], p["short"], p["whatItDoes"], p["mechanism"], p["borrow"]] +
                       [L["text"] for L in p["limitations"]] + [qmap[q["qid"]]["text"] for q in p["openQuestions"]])
        rows.append(
            f'<article class="prow" data-paper="{e(p["id"])}" data-areas="{e(areas)}" data-subs="{e(subs)}" '
            f'data-hay="{e(hay.lower())}" data-status="{e(p["status"])}">'
            f'<div class="prow-head"><div><h3><a href="{e(p["id"])}/">{e(p["short"])}</a></h3>'
            f'<p class="en-title">{e(p["title"])} · {e(p["year"])}</p><div class="badge-row">{chips}</div></div>'
            f'<div class="pstatus"><label>状态 <select data-status-sel aria-label="阅读状态">'
            + "".join(f'<option value="{s}">{s}</option>' for s in lib["taxonomy"]["statuses"]) +
            f'</select></label><span class="muted">精读于 {e(p["deepReadDate"])}</span></div></div>'
            f'<div class="pgrid"><div><h4>做了什么</h4><p>{e(p["whatItDoes"])}</p></div>'
            f'<div><h4>Limitation</h4><ul>{lims}</ul></div>'
            f'<div><h4>开放问题</h4><ul>{oqs}</ul></div></div></article>'
        )
    area_btns = ['<button type="button" data-area="all" aria-pressed="true">全部方向</button>']
    sub_sets = []
    for a in lib["taxonomy"]["areas"]:
        used = [p for p in papers if any(x["area"] == a["id"] for x in p["areas"])]
        n = len(used)
        area_btns.append(f'<button type="button" data-area="{e(a["id"])}" aria-pressed="false" style="--ac:{a["color"]}">{e(a["label"])} <small>{n}</small></button>')
        subs = "".join(f'<button type="button" class="tag-btn" data-sub="{e(s["id"])}" aria-pressed="false">{e(s["label"])}</button>' for s in a["subs"])
        sub_sets.append(f'<div class="subset" data-subset="{e(a["id"])}" hidden>{subs}</div>')
    body = (
        f'<div class="wrap"><section class="hero" style="grid-template-columns:1fr"><div>'
        f'<p class="kicker">Library</p><h1 class="hero-date" style="font-size:clamp(36px,7vw,56px)">精读论文库</h1>'
        f'<p class="hero-meta">已收录 {len(papers)} 篇精读论文。按研究方向分类，每篇给出做了什么、limitation 和开放问题；'
        f'<a href="{prefix}papers/graph/">知识图谱</a>和<a href="{prefix}papers/open-questions/">开放问题汇总</a>在这里。</p>'
        f'</div></section>'
        f'<div class="filters"><input type="search" data-lib-q placeholder="搜索标题、机制、limitation、开放问题…" aria-label="搜索论文库">'
        f'<div class="seg" data-area-seg>{"".join(area_btns)}</div></div>'
        f'<div class="subsets">{"".join(sub_sets)}</div>'
        f'<p class="muted" data-lib-empty hidden>没有符合条件的论文。</p>'
        f'<div class="plist">{"".join(rows)}</div></div>'
        f'<script src="{prefix}library.js"></script>'
    )
    return shell("精读论文库 · 每日资讯简报", prefix, body, nav=lib_nav(prefix, "lib"))


def render_paper_page(lib, p, shell, issue_label):
    prefix = "../../"
    ids = {x["id"] for x in lib["papers"]}
    qmap = lib["questions"]
    links = "".join(f'<a class="btn" href="{e(L["href"])}" target="_blank" rel="noopener noreferrer">{e(L["title"])}</a>' for L in p["links"])
    kr = "".join(f'<li>{e(k["text"])}<span class="loc">{e(k["loc"])}</span></li>' for k in p["keyResults"])
    lims = "".join(f'<li>{lbl(L["label"])}{e(L["text"])}<span class="loc">{e(L["source"])}</span></li>' for L in p["limitations"])
    oqs = "".join(
        f'<li>{e(qmap[q["qid"]]["text"])}<span class="loc">{lbl(q["label"])}本文：{e(q["note"])}</span></li>' for q in p["openQuestions"])
    nb = neighbours(lib, p["id"])
    nbh = ""
    for d, ed, n in nb:
        arrow = "→" if d == "out" else "←"
        verb = f'{e(p["short"])} {arrow} ' if d == "out" else ""
        who = node_link(n, prefix, ids)
        dirtxt = "本文指向" if d == "out" else "指向本文"
        nbh += (f'<li><span class="etype" style="--ec:{EDGE_COLORS[ed["type"]]}">{e(ed["type"])}</span> '
                f'<span class="muted">{dirtxt}</span> {who}<p>{e(ed["reason"])}</p>'
                f'<span class="loc">{lbl(ed.get("label", "原文结果"))}出处：{e(ed["loc"])}</span></li>')
    if not nbh:
        nbh = '<li class="muted">暂无有证据的关系边。</li>'
    unc = "".join(f"<li>{e(x)}</li>" for x in p.get("uncertain", []))
    chips = "".join(area_chip(lib, a) for a in p["areas"])
    body = (
        f'<div class="wrap paper-page" data-paper="{e(p["id"])}"><p class="crumb"><a href="{prefix}papers/">论文库</a> / {e(p["short"])}</p>'
        f'<h1 class="pp-title">{e(p["short"])}</h1><p class="en-title">{e(p["title"])}</p>'
        f'<p class="muted">{e(p["year"])} · {e(p["venue"])} · {e(p["orgs"])}</p>'
        f'<div class="badge-row">{chips}</div>'
        f'<div class="pp-actions"><label>状态 <select data-status-sel>' +
        "".join(f'<option value="{s}">{s}</option>' for s in lib["taxonomy"]["statuses"]) + '</select></label>'
        f'<a class="btn" href="{prefix}{e(p["issue"])}/#{e(p["anchor"])}">原精读（{e(p["deepReadDate"])} 那期）</a>{links}</div>'
        f'<section><h2>做了什么</h2><p>{e(p["whatItDoes"])}</p></section>'
        f'<section><h2>核心机制</h2><p>{e(p["mechanism"])}</p></section>'
        f'<section><h2>关键结果</h2><ul class="cited">{kr}</ul></section>'
        f'<section><h2>Limitation</h2><ul class="cited">{lims}</ul></section>'
        f'<section><h2>开放问题</h2><ul class="cited">{oqs}</ul>'
        f'<p><a href="{prefix}papers/open-questions/">查看按方向汇总的开放问题 →</a></p></section>'
        f'<section><h2>能借鉴到你的研究</h2><p>{e(p["borrow"])}</p></section>'
        f'<section><h2>在图谱里的邻居</h2><ul class="cited nb">{nbh}</ul>'
        f'<p><a href="{prefix}papers/graph/?focus={e(p["id"])}">在知识图谱里查看 →</a></p></section>'
        + (f'<section><h2>未核实 / 不确定</h2><ul class="cited">{unc}</ul></section>' if unc else "") +
        '</div>'
        f'<script src="{prefix}library.js"></script>'
    )
    return shell(f'{p["short"]} · 精读论文库', prefix, body, nav=lib_nav(prefix, "lib"))


def render_graph(lib, shell):
    prefix = "../../"
    am = area_map(lib)
    data = {
        "nodes": lib["graph"]["nodes"], "edges": lib["graph"]["edges"],
        "areas": {k: {"label": v["label"], "color": v["color"]} for k, v in am.items()},
        "edgeColors": EDGE_COLORS,
        "base": prefix + "papers/",
    }
    js = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    leg_a = "".join(f'<span class="achip" style="--ac:{v["color"]}">{e(v["label"])}</span>' for v in am.values())
    leg_e = "".join(f'<span class="etype" style="--ec:{c}">{e(t)}</span>' for t, c in EDGE_COLORS.items())
    body = (
        f'<div class="wrap"><section class="hero" style="grid-template-columns:1fr"><div>'
        f'<p class="kicker">Knowledge graph</p><h1 class="hero-date" style="font-size:clamp(36px,7vw,56px)">论文知识图谱</h1>'
        f'<p class="hero-meta">实心圆是精读过的论文，空心圆是相连但尚未精读的论文。线的颜色是关系类型；点线上的边，查看理由和原文出处。'
        f'每条边都附一句理由和出处，没有证据的关系不画。拖动节点，点击节点或边查看详情。</p></div></section>'
        f'<div class="legend"><div>{leg_a}</div><div>{leg_e}</div></div>'
        f'<div class="graph-wrap"><svg id="graph" role="img" aria-label="论文知识图谱"></svg>'
        f'<aside id="ginfo" class="ginfo"><p class="muted">点击节点或边查看详情。</p></aside></div>'
        f'<noscript><p>知识图谱需要 JavaScript。边的列表见各论文页的「在图谱里的邻居」。</p></noscript></div>'
        f'<script type="application/json" id="graph-data">{js}</script>'
        f'<script src="{prefix}graph.js"></script>'
    )
    return shell("知识图谱 · 每日资讯简报", prefix, body, nav=lib_nav(prefix, "graph"))


def render_oq(lib, shell):
    prefix = "../../"
    ids = {p["id"]: p for p in lib["papers"]}
    by_q = {}
    for p in lib["papers"]:
        for q in p["openQuestions"]:
            by_q.setdefault(q["qid"], []).append((p, q))
    secs = []
    for a in lib["taxonomy"]["areas"]:
        qs = [(qid, q) for qid, q in lib["questions"].items() if q["area"] == a["id"] and qid in by_q]
        if not qs:
            continue
        items = ""
        for qid, q in qs:
            ps = "".join(
                f'<li><a href="{prefix}papers/{e(p["id"])}/">{e(p["short"])}</a> {lbl(x["label"])}{e(x["note"])}</li>'
                for p, x in by_q[qid])
            items += f'<li><p class="q">{e(q["text"])}</p><ul class="who">{ps}</ul></li>'
        secs.append(f'<section><h2 style="--ac:{a["color"]}"><span class="dot"></span>{e(a["label"])}</h2><ol class="oq">{items}</ol></section>')
    body = (
        f'<div class="wrap"><section class="hero" style="grid-template-columns:1fr"><div>'
        f'<p class="kicker">Open questions</p><h1 class="hero-date" style="font-size:clamp(36px,7vw,56px)">开放问题汇总</h1>'
        f'<p class="hero-meta">按研究方向汇总：哪些问题至今没有被这些精读论文回答，以及哪几篇提到过。'
        f'「原文结果」表示论文自己承认；「我的解读」表示从其实验设计推出，用作找课题和写 related work 的线索。</p></div></section>'
        + "".join(secs) + "</div>"
    )
    return shell("开放问题 · 每日资讯简报", prefix, body, nav=lib_nav(prefix, "oq"))
