"""Paper library, graph and open-question pages. Called from build-site.py."""
from __future__ import annotations

import json
import re
from html import escape
from pathlib import Path

LIB = Path(__file__).resolve().parents[1] / "library"
RESERVED = {"graph", "open-questions", "plan"}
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
    al = out["taxonomy"].get("aliases") or {}
    if al:  # old big-category ids keep working after a merge or rename
        for p in out["papers"]:
            for a in p.get("areas", []):
                a["area"] = al.get(a["area"], a["area"])
        for n in out["graph"]["nodes"]:
            n["area"] = al.get(n["area"], n["area"])
        for q in out["questions"].values():
            q["area"] = al.get(q["area"], q["area"])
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


def side_nav(lib, prefix, active=(), toc=False):
    """Left sidebar shared by the library, paper, graph and open-question pages."""
    papers = lib["papers"]
    act = set(active)
    items = [f'<a href="{prefix}papers/#all" data-area-link="all" data-label="全部论文" data-desc="">'
             f'<span class="sn-name">全部论文</span><small>{len(papers)}</small></a>']
    for a in lib["taxonomy"]["areas"]:
        n = sum(1 for p in papers if any(x["area"] == a["id"] for x in p["areas"]))
        cls = ' class="is-empty"' if not n else ""
        cur = ' aria-current="true"' if a["id"] in act else ""
        items.append(
            f'<a href="{prefix}papers/#{e(a["id"])}" data-area-link="{e(a["id"])}" data-label="{e(a["label"])}" '
            f'data-desc="{e(a.get("desc", ""))}" style="--ac:{a["color"]}"{cls}{cur}>'
            f'<span class="dot"></span><span class="sn-name">{e(a["label"])}</span><small>{n}</small></a>')
    toc_html = ('<div class="side-toc" data-toc hidden><p class="side-h">本页目录</p><nav class="side-nav toc"></nav></div>'
                if toc else "")
    return (
        f'<aside class="lib-side" aria-label="论文库导航"><div class="side-in">'
        f'<p class="side-h">大类</p><nav class="side-nav" data-area-nav>{"".join(items)}</nav>'
        f'<p class="side-h">视图</p><nav class="side-nav">'
        f'<a href="{prefix}papers/graph/"><span class="sn-name">知识图谱</span></a>'
        f'<a href="{prefix}papers/open-questions/"><span class="sn-name">开放问题</span></a></nav>'
        f'{toc_html}</div></aside>'
    )


def render_index(lib, shell):
    prefix = "../"
    papers = lib["papers"]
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
            f'<div class="prow-head"><div><h3><a class="prow-link" href="{e(p["id"])}/">{e(p["short"])}</a></h3>'
            f'<p class="en-title">{e(p["title"])} · {e(p["year"])}</p><div class="badge-row">{chips}</div></div>'
            f'<div class="pstatus"><label>状态 <select data-status-sel aria-label="阅读状态">'
            + "".join(f'<option value="{s}">{s}</option>' for s in lib["taxonomy"]["statuses"]) +
            f'</select></label><span class="muted">精读于 {e(p["deepReadDate"])}</span>'
            f'<span class="muted note-count" data-note-count="{e(p["issue"])}:{e(p["anchor"])}" hidden></span></div></div>'
            f'<div class="pgrid"><div><h4>做了什么</h4><p>{e(p["whatItDoes"])}</p></div>'
            f'<div><h4>Limitation</h4><ul>{lims}</ul></div>'
            f'<div><h4>开放问题</h4><ul>{oqs}</ul></div></div>'
            f'<p class="prow-open" aria-hidden="true">打开存档卡片和精读全文 →</p></article>'
        )
    sub_sets = []
    for a in lib["taxonomy"]["areas"]:
        btns = []
        for s in a["subs"]:
            n = sum(1 for p in papers if any(x["sub"] == s["id"] for x in p["areas"]))
            if n:
                btns.append(f'<button type="button" class="tag-btn" data-sub="{e(s["id"])}" aria-pressed="false">{e(s["label"])} <small>{n}</small></button>')
        if btns:
            sub_sets.append(f'<div class="subset" data-subset="{e(a["id"])}" hidden><span class="muted">小 topic</span>{"".join(btns)}</div>')
    body = (
        f'<div class="wrap lib-layout">{side_nav(lib, prefix)}<div class="lib-main">'
        f'<header class="lib-head"><p class="kicker">Library · 已收录 {len(papers)} 篇精读</p>'
        f'<h1 data-cur-title>全部论文</h1><p class="muted" data-cur-desc></p></header>'
        f'<div class="lib-tools"><input type="search" data-lib-q placeholder="搜索标题、机制、limitation、开放问题…" aria-label="搜索论文库"></div>'
        f'<div class="subsets">{"".join(sub_sets)}</div>'
        f'<p class="lib-empty" data-lib-empty hidden>这里还没有精读过的论文。</p>'
        f'<div class="plist">{"".join(rows)}</div></div></div>'
        f'<script src="{prefix}library.js"></script>'
    )
    return shell("精读论文库 · 每日资讯简报", prefix, body, nav="lib")


def render_my_card(p):
    """Optional: the card the bot writes after the user finishes reading (see docs/grokbot-interface.md)."""
    c = p.get("card")
    if not c:
        return ""
    pts = "".join(f"<li>{e(x)}</li>" for x in c.get("points") or [])
    qs = "".join(f"<li>{e(x)}</li>" for x in c.get("questions") or [])
    return (
        f'<section class="mycard" id="mycard"><h2 data-toc>我的存档卡片</h2>'
        f'<p class="mycard-one">{e(c.get("oneLine"))}</p>'
        + (f'<h3>读完记住的</h3><ul>{pts}</ul>' if pts else "")
        + (f'<h3>我提出的问题</h3><ul>{qs}</ul>' if qs else "")
        + (f'<h3>和我的研究</h3><p>{e(c["myResearch"])}</p>' if c.get("myResearch") else "")
        + (f'<p class="muted">根据你的笔记整理于 {e(c.get("writtenAt"))}</p>' if c.get("writtenAt") else "")
        + '</section>'
    )


def render_paper_page(lib, p, shell, issue_label, deep_html=""):
    prefix = "../../"
    ids = {x["id"] for x in lib["papers"]}
    qmap = lib["questions"]
    am = area_map(lib)
    links = "".join(f'<a class="btn" href="{e(L["href"])}" target="_blank" rel="noopener noreferrer">{e(L["title"])}</a>' for L in p["links"])
    kr = "".join(f'<li>{e(k["text"])}<span class="loc">{e(k["loc"])}</span></li>' for k in p["keyResults"])
    lims = "".join(f'<li>{lbl(L["label"])}{e(L["text"])}<span class="loc">{e(L["source"])}</span></li>' for L in p["limitations"])
    oqs = "".join(
        f'<li>{e(qmap[q["qid"]]["text"])}<span class="loc">{lbl(q["label"])}本文：{e(q["note"])}</span></li>' for q in p["openQuestions"])
    nbh = ""
    for d, ed, n in neighbours(lib, p["id"]):
        who = node_link(n, prefix, ids)
        dirtxt = "本文指向" if d == "out" else "指向本文"
        nbh += (f'<li><span class="etype" style="--ec:{EDGE_COLORS[ed["type"]]}">{e(ed["type"])}</span> '
                f'<span class="muted">{dirtxt}</span> {who}<p>{e(ed["reason"])}</p>'
                f'<span class="loc">{lbl(ed.get("label", "原文结果"))}出处：{e(ed["loc"])}</span></li>')
    if not nbh:
        nbh = '<li class="muted">暂无有证据的关系边。</li>'
    unc = "".join(f"<li>{e(x)}</li>" for x in p.get("uncertain", []))
    chips = "".join(area_chip(lib, a) for a in p["areas"])
    main_area = am[p["areas"][0]["area"]]
    deep_sec = ""
    if deep_html:
        deep_sec = (f'<section id="deep" class="pp-deep"><h2 data-toc>精读全文</h2>'
                    f'<p class="muted">写于 {e(p["deepReadDate"])} 那期简报，'
                    f'<a href="{prefix}{e(p["issue"])}/#{e(p["anchor"])}">回到那一期</a>。</p>{deep_html}</section>')
    body = (
        f'<div class="wrap lib-layout">{side_nav(lib, prefix, active=[a["area"] for a in p["areas"]], toc=True)}'
        f'<div class="lib-main paper-page" data-paper="{e(p["id"])}" data-note-key="{e(p["issue"])}:{e(p["anchor"])}" data-note-title="{e(p["short"])}">'
        f'<p class="crumb"><a href="{prefix}papers/">论文库</a> / '
        f'<a href="{prefix}papers/#{e(main_area["id"])}">{e(main_area["label"])}</a> / {e(p["short"])}</p>'
        f'<h1 class="pp-title">{e(p["short"])}</h1><p class="en-title">{e(p["title"])}</p>'
        f'<p class="muted">{e(p["year"])} · {e(p["venue"])} · {e(p["orgs"])}</p>'
        f'<div class="badge-row">{chips}</div>'
        f'<div class="pp-actions"><label>状态 <select data-status-sel>' +
        "".join(f'<option value="{s}">{s}</option>' for s in lib["taxonomy"]["statuses"]) + '</select></label>'
        + (f'<a class="btn btn-main" href="#deep">读精读全文 ↓</a>' if deep_html else "") +
        f'<a class="btn" href="{prefix}papers/graph/?focus={e(p["id"])}">在图谱里看</a>{links}</div>'
        + render_my_card(p) +
        f'<section id="mynotes" class="mynotes" data-mynotes hidden><h2>我的笔记</h2><div data-mynotes-list></div></section>'
        f'<div class="pcard"><p class="pcard-h">存档卡片</p>'
        f'<section><h2 data-toc>做了什么</h2><p>{e(p["whatItDoes"])}</p></section>'
        f'<section><h2 data-toc>核心机制</h2><p>{e(p["mechanism"])}</p></section>'
        f'<section><h2 data-toc>关键结果</h2><ul class="cited">{kr}</ul></section>'
        f'<section><h2 data-toc>Limitation</h2><ul class="cited">{lims}</ul></section>'
        f'<section><h2 data-toc>开放问题</h2><ul class="cited">{oqs}</ul>'
        f'<p><a href="{prefix}papers/open-questions/">查看按大类汇总的开放问题 →</a></p></section>'
        f'<section><h2 data-toc>能借鉴到你的研究</h2><p>{e(p["borrow"])}</p></section>'
        + (f'<section><h2 data-toc>未核实 / 不确定</h2><ul class="cited">{unc}</ul></section>' if unc else "") +
        f'</div>'
        f'<section><h2 data-toc>在图谱里的邻居</h2><ul class="cited nb">{nbh}</ul></section>'
        f'{deep_sec}</div></div>'
        f'<script src="{prefix}library.js"></script>'
    )
    return shell(f'{p["short"]} · 精读论文库', prefix, body, nav="lib")


def render_graph(lib, shell):
    prefix = "../../"
    papers = {p["id"]: p for p in lib["papers"]}
    nodes = []
    for n in lib["graph"]["nodes"]:
        n = dict(n)
        p = papers.get(n["id"])
        if p:  # deep-read papers carry every big category and small topic they belong to
            n["area"] = p["areas"][0]["area"]
            n["areas"] = list(dict.fromkeys(a["area"] for a in p["areas"]))
            n["subs"] = [sub_label(lib, a["area"], a["sub"]) for a in p["areas"]]
        nodes.append(n)
    data = {
        "nodes": nodes, "edges": lib["graph"]["edges"],
        "areas": [{"id": a["id"], "label": a["label"], "color": a["color"], "desc": a.get("desc", "")}
                  for a in lib["taxonomy"]["areas"]],
        "edgeColors": EDGE_COLORS,
        "base": prefix + "papers/",
    }
    js = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    leg_e = "".join(f'<button type="button" class="etype" data-etype="{e(t)}" aria-pressed="true" style="--ec:{c}">{e(t)}</button>'
                    for t, c in EDGE_COLORS.items())
    body = (
        f'<div class="wrap lib-layout">{side_nav(lib, prefix)}<div class="lib-main">'
        f'<header class="lib-head"><p class="kicker">Knowledge graph</p><h1>论文知识图谱</h1>'
        f'<p class="muted">每个大类一块地方，论文放在它的主大类里。实心圆是精读过的，空心圆是被连到、还没精读的。'
        f'两篇论文之间不管有几种关系都只画一条线，点线或点论文在右边看每种关系的理由和出处。</p></header>'
        f'<div class="gbar"><div class="gviews" role="group" aria-label="图谱视图">'
        f'<button type="button" data-gview="lanes" aria-pressed="true">按年份看脉络</button>'
        f'<button type="button" data-gview="clusters" aria-pressed="false">按大类看分布</button></div>'
        f'<div class="gtypes"><span class="muted">关系（点一下隐藏或显示）</span>{leg_e}</div></div>'
        f'<div class="graph-wrap"><div class="graph-scroll"><svg id="graph" role="img" aria-label="论文知识图谱"></svg></div>'
        f'<aside id="ginfo" class="ginfo"><p class="muted">点论文或连线查看详情。点左边的大类名可以只看这一类。</p></aside></div>'
        f'<noscript><p>知识图谱需要 JavaScript。边的列表见各论文页的「在图谱里的邻居」。</p></noscript></div></div>'
        f'<script type="application/json" id="graph-data">{js}</script>'
        f'<script src="{prefix}library.js"></script>'
        f'<script src="{prefix}graph.js"></script>'
    )
    return shell("知识图谱 · 每日资讯简报", prefix, body, nav="graph")


def render_oq(lib, shell):
    prefix = "../../"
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
        f'<div class="wrap lib-layout">{side_nav(lib, prefix)}<div class="lib-main">'
        f'<header class="lib-head"><p class="kicker">Open questions</p><h1>开放问题汇总</h1>'
        f'<p class="muted">按大类汇总：哪些问题至今没有被这些精读论文回答，以及哪几篇提到过。'
        f'「原文结果」表示论文自己承认；「我的解读」表示从其实验设计推出，用作找课题和写 related work 的线索。</p></header>'
        + "".join(secs) + "</div></div>"
        f'<script src="{prefix}library.js"></script>'
    )
    return shell("开放问题 · 每日资讯简报", prefix, body, nav="oq")


def render_plan(lib, shell, queue, sched):
    """精读计划: the reader orders the embodied track; the foundation track and the dates follow."""
    prefix = "../../"
    done = {p["id"] for p in lib["papers"]}
    data = {
        "items": queue["items"], "foundations": queue["foundations"], "read": queue.get("read", {}),
        "papers": [{"id": p["id"], "short": p["short"], "deepReadDate": p["deepReadDate"]} for p in lib["papers"]],
        "stages": queue.get("stages", {}),
    }
    js = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    todo = [x for x in queue["items"] if x["id"] not in done]
    static_rows = "".join(f'<li><b>{e(x["short"])}</b> {e(x["title"])}</li>' for x in todo)
    static_sched = "".join(
        f'<li><span class="ps-d">{e(r["date"])}</span><span class="ps-t">{"基础" if r["track"] == "foundation" else "具身"}</span>'
        f'<span class="ps-n">{e(r["short"])}</span></li>' for r in sched)
    groups = {}
    for f in queue["foundations"]:
        groups.setdefault(f["group"], []).append(f)
    fl = "".join(
        f'<div class="pf-g"><h3>{e(g)}</h3><ul>' + "".join(
            f'<li class="{"is-done" if f["id"] in done else ""}"><a href="{e(f["url"])}" target="_blank" rel="noopener noreferrer">{e(f["short"])}</a>'
            f'<span>{e(f["why"])}</span></li>' for f in fs) + '</ul></div>'
        for g, fs in groups.items())
    body = (
        f'<div class="wrap plan-wrap"><div class="plan-page">'
        f'<header class="lib-head"><p class="kicker">Reading plan · 具身 {len(todo)} 篇待读 · AI 基础 {sum(1 for f in queue["foundations"] if f["id"] not in done)} 篇待读</p>'
        f'<h1>精读计划</h1><p class="muted">每天一篇精读，具身和 AI 基础隔天交替。左边的具身论文由你排序，拖动就行；'
        f'右边的日期和配套的基础论文会跟着重排：读完一篇具身论文，下一个基础日就读它用到的东西，前置知识排在前面。</p>'
        f'<p class="plan-eta" data-plan-eta></p></header>'
        f'<div class="plan-cols"><section class="plan-list"><div class="plan-h"><h2>具身线</h2><span class="muted">拖动，或用右边的箭头</span></div>'
        f'<ol data-plan-list>{static_rows}</ol>'
        f'<form class="plan-add" data-plan-add><p class="muted">想加一篇？填好后会排在最前面。</p>'
        f'<input name="title" placeholder="论文名" aria-label="论文名" required>'
        f'<input name="url" placeholder="arXiv 链接" aria-label="arXiv 链接" inputmode="url" required>'
        f'<button type="submit">加到最前</button></form></section>'
        f'<section class="plan-sched"><div class="plan-h"><h2>接下来两周</h2><span class="muted" data-plan-state></span></div>'
        f'<ol data-plan-sched>{static_sched}</ol>'
        f'<div class="plan-actions"><button type="button" class="plan-copy" data-plan-copy>顺序定了，复制给 grokbot</button>'
        f'<button type="button" class="plan-reset" data-plan-reset>恢复成已生效的顺序</button><span class="nd-msg" data-plan-msg aria-live="polite"></span></div>'
        f'</section></div>'
        f'<details class="fold plan-found"><summary>AI 基础线的全部 {len(queue["foundations"])} 篇（不用排序，自动跟着具身线走）</summary>{fl}</details>'
        f'</div></div>'
        f'<script type="application/json" id="plan-data">{js}</script>'
        f'<script src="{prefix}library.js"></script><script src="{prefix}plan.js"></script>'
    )
    return shell("精读计划 · 每日资讯简报", prefix, body, nav="plan")
