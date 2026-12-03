#!/usr/bin/env python3
"""Reading plan: which paper is the deep read on which day.

The embodied track follows the order of `items` in library/reading-queue.json (the reader's order).
The AI-foundation track is derived: on a foundation day, read what the most recently read embodied paper
needs, prerequisites first; when nothing is needed, take the next unread foundation in list order.
The two tracks alternate day by day, starting from the opposite of the last deep read.

Usage:
  python3 scripts/reading_plan.py next        # today's pick as JSON (for the daily routine)
  python3 scripts/reading_plan.py plan [N]    # the next N days (default 14)
"""
import json, sys
from datetime import date, timedelta
from pathlib import Path

LIB = Path(__file__).resolve().parents[1] / "library"


def load():
    q = json.loads((LIB / "reading-queue.json").read_text(encoding="utf-8"))
    papers = json.loads((LIB / "papers.json").read_text(encoding="utf-8"))
    return q, papers


def schedule(q, papers, days=14, order=None):
    """Return [{date, track, id, short, title, url, why, because}] for the next `days` days."""
    items = {x["id"]: x for x in q["items"]}
    founds = {x["id"]: x for x in q["foundations"]}
    seq = [i for i in (order or [x["id"] for x in q["items"]]) if i in items]
    seq += [i for i in items if i not in seq]  # anything the given order left out keeps its place at the end
    done = {p["id"] for p in papers}
    read_sorted = sorted(papers, key=lambda p: p.get("deepReadDate", ""))
    # what is wanted from the foundation track, most recent need first: (foundation id, the paper that needs it)
    wanted = []
    for p in read_sorted:
        needs = q.get("read", {}).get(p["id"]) or items.get(p["id"], {}).get("needs") or []
        wanted = [(n, p.get("short") or p["id"]) for n in needs] + wanted
    last = read_sorted[-1] if read_sorted else None
    last_track = "foundation" if last and last["id"] in founds else "embodied"
    day = (date.fromisoformat(last["deepReadDate"]) if last else date.today()) + timedelta(days=1)
    track = "foundation" if last_track == "embodied" else "embodied"
    taken, out = set(done), []

    def first_unread(fid, seen=()):
        """The deepest unread prerequisite of fid, or fid itself."""
        if fid in seen:
            return fid
        for dep in founds[fid].get("needs", []):
            if dep not in taken:
                return first_unread(dep, seen + (fid,))
        return fid

    for _ in range(days):
        pick = None
        if track == "embodied":
            nxt = next((i for i in seq if i not in taken), None)
            if nxt:
                x = items[nxt]
                pick = {"track": "embodied", "because": ""}
                wanted = [(n, x["short"]) for n in x.get("needs", [])] + wanted
        if pick is None and track == "foundation" or pick is None and track == "embodied":
            # foundation day, or the embodied list is finished
            target = next(((f, who) for f, who in wanted if f not in taken), None)
            if target:
                fid = first_unread(target[0])
                because = (f"{target[1]} 用到" if fid == target[0]
                           else f"{target[1]} 用到 {founds[target[0]]['short']}，先读它的前置")
            else:
                fid = next((f for f in founds if f not in taken), None)
                because = "按清单顺序"
            if fid is None and track == "foundation":
                nxt = next((i for i in seq if i not in taken), None)  # foundations finished: go on with embodied
                if nxt:
                    x = items[nxt]
                    pick = {"track": "embodied", "because": ""}
            elif fid is not None:
                x = founds[fid]
                pick = {"track": "foundation", "because": because}
        if pick is None:
            break
        taken.add(x["id"])
        out.append({"date": day.isoformat(), **pick, "id": x["id"], "short": x["short"], "title": x["title"],
                    "url": x["url"], "why": x["why"]})
        day += timedelta(days=1)
        track = "foundation" if track == "embodied" else "embodied"
    return out


if __name__ == "__main__":
    q, papers = load()
    cmd = sys.argv[1] if len(sys.argv) > 1 else "plan"
    if cmd == "next":
        s = schedule(q, papers, 1)
        print(json.dumps(s[0] if s else None, ensure_ascii=False, indent=1))
    else:
        for r in schedule(q, papers, int(sys.argv[2]) if len(sys.argv) > 2 else 14):
            print(r["date"], "基础" if r["track"] == "foundation" else "具身", r["short"], ("（" + r["because"] + "）") if r["because"] else "")
