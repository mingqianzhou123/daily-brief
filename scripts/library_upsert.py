#!/usr/bin/env python3
"""Merge a day's deep-read library entry into library/papers.json and library/graph.json.

Usage: python3 scripts/library_upsert.py YYYY-MM-DD
Reads data/YYYY-MM-DD.json, finds the paper with deepRead=true and a `library` object, then upserts:
  papers.json   record keyed by library.id (status defaults to 已读; an existing status is kept)
  graph.json    nodes keyed by id; edges keyed by (source, target, type, loc)
  questions.json  library.newQuestions {qid: {area, text}} (existing qids are not overwritten)
The build (scripts/library_pages.validate) then checks taxonomy ids, anchors, labels, sources and edge fields.
Also mirrors the three files into /workspace/daily-brief-design/library/.
"""
import json, shutil, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LIB = ROOT / "library"
DESIGN_LIB = Path("/workspace/daily-brief-design/library")


def main(date):
    d = json.loads((ROOT / "data" / f"{date}.json").read_text(encoding="utf-8"))
    cands = [p for p in d.get("papers", []) if p.get("deepRead") and p.get("library")]
    if not cands:
        print(f"{date}: no deep read with a `library` entry, nothing to upsert")
        return
    papers = json.loads((LIB / "papers.json").read_text(encoding="utf-8"))
    graph = json.loads((LIB / "graph.json").read_text(encoding="utf-8"))
    qs = json.loads((LIB / "questions.json").read_text(encoding="utf-8"))
    # every deep read with a `library` entry (the day's own, plus any onDemand 一键精读 added to the issue)
    for p in cands:
        papers, graph, qs = upsert_one(date, p, papers, graph, qs)
    for name, obj in (("papers", papers), ("graph", graph), ("questions", qs)):
        (LIB / f"{name}.json").write_text(json.dumps(obj, ensure_ascii=False, indent=1), encoding="utf-8")
    DESIGN_LIB.mkdir(parents=True, exist_ok=True)
    for name in ("papers", "graph", "questions", "taxonomy"):
        shutil.copy2(LIB / f"{name}.json", DESIGN_LIB / f"{name}.json")
    print(f"{date}: upserted {', '.join(p['library']['id'] for p in cands)}; {len(papers)} papers, {len(graph['nodes'])} nodes, {len(graph['edges'])} edges")


def upsert_one(date, p, papers, graph, qs):
    ent = dict(p["library"])
    for k, v in (ent.pop("newQuestions", None) or {}).items():
        qs.setdefault(k, v)
    nodes = ent.pop("nodes", [])
    edges = ent.pop("edges", [])
    rec = {**ent, "deepReadDate": date, "issue": date, "anchor": p["id"]}
    rec.setdefault("title", p.get("title"))
    rec.setdefault("short", p.get("short"))
    rec.setdefault("orgs", p.get("orgs", ""))
    old = next((x for x in papers if x["id"] == rec["id"]), None)
    rec["status"] = (old or {}).get("status") or rec.get("status") or "已读"
    if old and old.get("card") and not rec.get("card"):
        rec["card"] = old["card"]  # 读完后写的「我的存档卡片」不能被重跑覆盖
    papers = [x for x in papers if x["id"] != rec["id"]] + [rec]
    by = {n["id"]: n for n in graph["nodes"]}
    for n in nodes:
        by[n["id"]] = {**by.get(n["id"], {}), **n}
    by[rec["id"]] = {**by.get(rec["id"], {}), "id": rec["id"], "label": rec["short"], "year": rec["year"],
                     "area": rec["areas"][0]["area"], "url": (rec.get("links") or [{}])[0].get("href", ""), "deepRead": True}
    graph["nodes"] = list(by.values())
    key = lambda e: (e["source"], e["target"], e["type"], e["loc"])
    ek = {key(e): e for e in graph["edges"]}
    for e in edges:
        ek[key(e)] = e
    graph["edges"] = list(ek.values())
    return papers, graph, qs


if __name__ == "__main__":
    main(sys.argv[1])
