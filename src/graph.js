// Knowledge graph. Two fixed layouts (no physics): lanes by year, and boxes by big category.
// Three kinds of paper: deep read / in the reading plan / only on the map.
// Two kinds of line: verified (graph.json, with reason and source) and draft (map.json and the plan's `needs`, dashed).
(function () {
  var D = JSON.parse(document.getElementById("graph-data").textContent);
  var svg = document.getElementById("graph"), info = document.getElementById("ginfo");
  var candBox = document.querySelector("[data-gcands]");
  var scroller = svg.parentNode;
  var NS = "http://www.w3.org/2000/svg";
  var VIEW_KEY = "daily-brief-graph-view", PLAN_ADDED = "daily-brief-plan-added", DECIDE = "daily-brief-map-decisions";
  var params = new URLSearchParams(location.search);

  function el(n, a, p) { var x = document.createElementNS(NS, n); for (var k in a) x.setAttribute(k, a[k]); if (p) p.appendChild(x); return x; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function get(k, d) { try { return JSON.parse(localStorage.getItem(k) || "null") || d; } catch (e) { return d; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var areaById = {}; D.areas.forEach(function (a) { areaById[a.id] = a; });
  var allNodes = D.nodes.map(function (n) { return Object.assign({ areas: [n.area], subs: [], state: "map", tier: "A" }, n); });
  var candNodes = (D.candidates || []).map(function (c) {
    return Object.assign({ areas: [c.area], subs: [], state: "map", tier: "A", cand: true }, c);
  });
  var nodes = [], byId = {}, pairs = [], pairByKey = {};

  var state = {
    view: params.get("view") || (function () { try { return localStorage.getItem(VIEW_KEY); } catch (e) { return null; } })() || "lanes",
    types: new Set(Object.keys(D.edgeColors)),
    draft: true,   // show the unverified, dashed relations
    tierB: false,  // show the second-tier papers
    sel: null      // {kind:"node"|"pair"|"area", id}
  };
  if (state.view !== "clusters") state.view = "lanes";

  function decisions() { return get(DECIDE, {}); }
  function planAdded() { return get(PLAN_ADDED, []); }
  function inMyPlan(id) { return planAdded().some(function (x) { return x.mapId === id; }); }
  function isNew(n) {
    if (n.cand) return true;
    if (!n.addedAt) return false;
    return (Date.now() - new Date(n.addedAt + "T00:00:00").getTime()) < 30 * 864e5;
  }

  // which papers and lines are on screen right now
  function rebuild() {
    var dec = decisions();
    nodes = allNodes.filter(function (n) { return n.tier !== "B" || state.tierB; })
      .concat(candNodes.filter(function (c) { return dec[c.id] === "add"; }));
    byId = {}; nodes.forEach(function (n) { byId[n.id] = n; });
    pairs = []; pairByKey = {};
    function pair(a, b) {
      var k = [a, b].sort().join("|");
      if (!pairByKey[k]) { pairByKey[k] = { key: k, a: a, b: b, edges: [], draft: null }; pairs.push(pairByKey[k]); }
      return pairByKey[k];
    }
    D.edges.forEach(function (e) { if (byId[e.source] && byId[e.target]) pair(e.source, e.target).edges.push(e); });
    (D.draft || []).forEach(function (e) {
      if (!byId[e.source] || !byId[e.target]) return;
      var p = pair(e.source, e.target);
      if (!p.edges.length && !p.draft) p.draft = e;
    });
    candNodes.forEach(function (c) {
      if (!byId[c.id]) return;
      (c.after || []).forEach(function (t) {
        if (!byId[t]) return;
        var p = pair(c.id, t);
        if (!p.edges.length && !p.draft) p.draft = { source: c.id, target: t, kind: "map" };
      });
    });
  }

  function areaColor(id) { return (areaById[id] || {}).color || "#666"; }
  function inArea(n, id) { return n.areas.indexOf(id) >= 0; }
  var RANK = { read: 0, queue: 1, map: 2 };
  function byYear(p, q) { return (p.year - q.year) || (RANK[p.state] - RANK[q.state]) || (p.label < q.label ? -1 : 1); }

  // ---------- layouts: each returns {W, H} and sets n.x / n.y, drawing its own background ----------
  var CW = 108, RH = 62, FIRST = 2021; // column width, row height; everything before FIRST shares one column

  function layoutLanes(bg, cw) {
    function bucket(n) { return n.year < FIRST ? FIRST - 1 : n.year; }
    var keys = Array.from(new Set(nodes.map(bucket))).sort();
    var count = {}; // area|bucket -> papers
    nodes.forEach(function (n) { var k = n.area + "|" + bucket(n); (count[k] = count[k] || []).push(n); });
    function subs(rows) { // how many sub-columns each year needs so that no cell is taller than `rows`
      return keys.map(function (b) {
        var m = 1;
        D.areas.forEach(function (a) { var c = (count[a.id + "|" + b] || []).length; m = Math.max(m, Math.ceil(c / rows)); });
        return m;
      });
    }
    var pad = 12, rows = 3, sub = subs(rows);
    function width(s) { return pad * 2 + s.reduce(function (x, y) { return x + y; }, 0) * CW; }
    while (rows < 7 && width(sub) > cw) { rows++; sub = subs(rows); }
    var W = Math.max(width(sub), Math.min(cw, width(sub) * 1.3)), x0 = [], acc = pad; // use spare room, up to a point
    var stretch = (W - pad * 2) / (width(sub) - pad * 2);
    var cwx = CW * stretch;
    keys.forEach(function (b, i) { x0[i] = acc; acc += sub[i] * cwx; });
    var y = 6;
    D.areas.forEach(function (a) {
      var tall = 0;
      keys.forEach(function (b, i) { var c = (count[a.id + "|" + b] || []).length; tall = Math.max(tall, Math.ceil(c / sub[i])); });
      var head = 50, h = head + (tall ? tall * RH + 6 : 6);
      var mineN = nodes.filter(function (n) { return n.area === a.id; }).length;
      var g = el("g", { "class": "glane" + (mineN ? "" : " is-empty"), "data-area": a.id }, bg);
      el("rect", { x: 0, y: y, width: W, height: h - 8, rx: 10, style: "fill:color-mix(in srgb," + a.color + " " + (mineN ? 7 : 3) + "%, transparent)" }, g);
      var lab = el("g", { "class": "garea", tabindex: 0, "data-area": a.id }, g);
      el("circle", { cx: 16, cy: y + 17, r: 5, fill: a.color }, lab);
      el("text", { x: 28, y: y + 21.5, "class": "garea-t" }, lab).textContent = a.label + (mineN ? " · " + mineN : "");
      if (!mineN) el("text", { x: 28, y: y + 41, "class": "gnone" }, g).textContent = "还没有论文";
      keys.forEach(function (b, i) {
        var cell = (count[a.id + "|" + b] || []).sort(byYear);
        if (i) el("line", { x1: x0[i], y1: y + 30, x2: x0[i], y2: y + h - 14, "class": "ggrid" }, g);
        if (!cell.length) return;
        el("text", { x: x0[i] + sub[i] * cwx / 2, y: y + 43, "text-anchor": "middle", "class": "gyear" }, g).textContent = b < FIRST ? b + " 及以前" : b;
        cell.forEach(function (n, k) {
          n.x = x0[i] + (k % sub[i] + 0.5) * cwx;
          n.y = y + head + Math.floor(k / sub[i]) * RH + 16;
        });
      });
      y += h;
    });
    return { W: W, H: y };
  }

  function layoutClusters(bg, cw) {
    var used = D.areas.filter(function (a) { return nodes.some(function (n) { return n.area === a.id; }); });
    var unused = D.areas.filter(function (a) { return used.indexOf(a) < 0; });
    var gap = 18, W = Math.max(cw, 520), x = 0, y = 6, rowH = 0;
    var per = W >= 900 ? 2 : 1, bw = (W - gap * (per - 1)) / per; // two boxes side by side when there is room
    var cols = Math.max(2, Math.floor((bw - 24) / CW)), cwx = (bw - 24) / cols;
    used.forEach(function (a, i) {
      var mine = nodes.filter(function (n) { return n.area === a.id; }).sort(byYear);
      var bh = 40 + Math.ceil(mine.length / cols) * RH + 8;
      if (i && i % per === 0) { x = 0; y += rowH + gap; rowH = 0; }
      var g = el("g", { "class": "gcluster", "data-area": a.id }, bg);
      var box = el("rect", { x: x, y: y, width: bw, height: bh, rx: 12, style: "fill:color-mix(in srgb," + a.color + " 7%, transparent)" }, g);
      var lab = el("g", { "class": "garea", tabindex: 0, "data-area": a.id }, g);
      el("circle", { cx: x + 16, cy: y + 19, r: 5, fill: a.color }, lab);
      el("text", { x: x + 28, y: y + 23.5, "class": "garea-t" }, lab).textContent = a.label + " · " + mine.length;
      mine.forEach(function (n, k) {
        n.x = x + 12 + (k % cols + 0.5) * cwx;
        n.y = y + 40 + Math.floor(k / cols) * RH + 16;
      });
      a._box = box; a._row = Math.floor(i / per);
      x += bw + gap; rowH = Math.max(rowH, bh);
      if (i % per === per - 1 || i === used.length - 1) { // boxes in one row share a height
        used.forEach(function (o) { if (o._row === a._row && o._box) o._box.setAttribute("height", rowH); });
      }
    });
    y += rowH + 30;
    if (unused.length) {
      el("text", { x: 4, y: y, "class": "gnone" }, bg).textContent = "还没有论文的大类";
      var ux = 4; y += 14;
      unused.forEach(function (a) {
        var w = a.label.length * 14 + 34;
        if (ux + w > W - 4) { ux = 4; y += 36; }
        var g = el("g", { "class": "garea is-empty", tabindex: 0, "data-area": a.id }, bg);
        el("rect", { x: ux, y: y, width: w, height: 26, rx: 13, "class": "gpill", style: "stroke:" + a.color }, g);
        el("text", { x: ux + w / 2, y: y + 17.5, "text-anchor": "middle", "class": "garea-t", style: "fill:" + a.color }, g).textContent = a.label;
        ux += w + 10;
      });
      y += 40;
    }
    return { W: W, H: y };
  }

  // ---------- drawing ----------
  function wide(s) { var w = 0; for (var i = 0; i < s.length; i++) w += s.charCodeAt(i) > 0x2e7f ? 2 : 1; return w; }
  function labelLines(s) { // break a long name at the space nearest its middle
    if (wide(s) <= 14 || s.indexOf(" ") < 0) return [s];
    var best = -1, mid = s.length / 2;
    for (var i = 0; i < s.length; i++) if (s[i] === " " && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
    return [s.slice(0, best), s.slice(best + 1)];
  }
  function visibleEdges(p) { return p.edges.filter(function (e) { return state.types.has(e.type); }); }

  function edgePath(s, t) {
    var sr = s.r + 2, tr = t.r + 5;
    var dx = t.x - s.x, dy = t.y - s.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
    if (state.view === "lanes" && Math.abs(dx) > 40) { // across years: leave and arrive horizontally
      var dir = dx > 0 ? 1 : -1, mx = (s.x + t.x) / 2;
      return "M" + (s.x + dir * sr) + "," + s.y + " C" + mx + "," + s.y + " " + mx + "," + t.y + " " + (t.x - dir * tr) + "," + t.y;
    }
    var ux = dx / d, uy = dy / d;
    var sx = s.x + ux * sr, sy = s.y + uy * sr, tx = t.x - ux * tr, ty = t.y - uy * tr;
    var bend = Math.min(0.22, 14 / d + 0.1);
    var mx2 = (sx + tx) / 2 - uy * d * bend, my2 = (sy + ty) / 2 + ux * d * bend;
    return "M" + sx + "," + sy + " Q" + mx2 + "," + my2 + " " + tx + "," + ty;
  }

  var R = { read: 11, queue: 9, map: 6.5 };
  function render() {
    rebuild();
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var defs = el("defs", {}, svg);
    var cols = Object.assign({ mixed: "#7a7468", draft: "#8d8a83" }, D.edgeColors), mk = {};
    Object.keys(cols).forEach(function (t, i) {
      mk[t] = "ar" + i;
      var m = el("marker", { id: "ar" + i, viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 6.5, markerHeight: 6.5, orient: "auto" }, defs);
      el("path", { d: "M0,1L9,5L0,9z", fill: cols[t] }, m);
    });
    var bg = el("g", {}, svg), eg = el("g", {}, svg), ng = el("g", {}, svg);
    nodes.forEach(function (n) { n.r = n.tier === "B" ? 5.5 : R[n.state] || 6.5; });
    var cw = (scroller.clientWidth || 800) - 30;
    var size = state.view === "lanes" ? layoutLanes(bg, cw) : layoutClusters(bg, cw);
    svg.setAttribute("viewBox", "0 0 " + size.W + " " + size.H);
    svg.setAttribute("width", size.W); svg.setAttribute("height", size.H);

    pairs.forEach(function (p) {
      p.g = null;
      var vis = visibleEdges(p), g, d, line;
      if (!vis.length) {
        if (!p.draft || !state.draft) return;
        // not checked against the papers yet: thin and dashed; the plan's "needs" lines only show for a selected paper
        g = el("g", { "class": "gedge is-draft" + (p.draft.kind === "needs" ? " is-quiet" : "") + (byId[p.draft.source].area === byId[p.draft.target].area ? "" : " is-cross"), tabindex: p.draft.kind === "needs" ? -1 : 0 }, eg);
        d = edgePath(byId[p.draft.source], byId[p.draft.target]);
        el("path", { d: d, "class": "ghit" }, g);
        el("path", { d: d, "class": "gline", stroke: cols.draft, "stroke-width": 1.3, "stroke-dasharray": "4 4", "marker-end": "url(#" + mk.draft + ")" }, g);
        el("title", {}, g).textContent = byId[p.draft.source].label + " → " + byId[p.draft.target].label + "（待核）";
      } else {
        var types = Array.from(new Set(vis.map(function (e) { return e.type; })));
        var key = types.length === 1 ? types[0] : "mixed";
        var oneWay = vis.every(function (e) { return e.source === p.a; });
        g = el("g", { "class": "gedge", tabindex: 0 }, eg);
        d = edgePath(byId[p.a], byId[p.b]);
        el("path", { d: d, "class": "ghit" }, g);
        line = el("path", { d: d, "class": "gline", stroke: cols[key], "stroke-width": 1.2 + Math.min(vis.length, 4) * 0.5 }, g);
        if (oneWay) line.setAttribute("marker-end", "url(#" + mk[key] + ")");
        if (vis.length > 1) {
          var mid = line.getPointAtLength(line.getTotalLength() / 2);
          el("circle", { cx: mid.x, cy: mid.y, r: 8, "class": "gcount-bg", stroke: cols[key] }, g);
          el("text", { x: mid.x, y: mid.y + 3.5, "text-anchor": "middle", "class": "gcount", fill: cols[key] }, g).textContent = vis.length;
        }
        el("title", {}, g).textContent = byId[p.a].label + " — " + byId[p.b].label + "：" + types.join("、");
      }
      g.addEventListener("click", function (ev) { ev.stopPropagation(); select({ kind: "pair", id: p.key }); });
      g.addEventListener("keydown", function (ev) { if (ev.key === "Enter") select({ kind: "pair", id: p.key }); });
      p.g = g;
    });

    nodes.forEach(function (n) {
      var g = el("g", { "class": "gnode is-" + n.state + (n.tier === "B" ? " is-b" : ""), tabindex: 0, transform: "translate(" + n.x + "," + n.y + ")" }, ng);
      var col = areaColor(n.area);
      var fill = n.state === "read" ? col : n.state === "queue" ? "color-mix(in srgb," + col + " 34%, var(--bg-card))" : "var(--bg-card)";
      var c = el("circle", { r: n.r, fill: fill, stroke: col, "stroke-width": n.state === "map" ? 1.7 : 2.2 }, g);
      if (n.tier === "B") c.setAttribute("stroke-dasharray", "2.5 2.5");
      n.areas.slice(1).forEach(function (a, i) { // other big categories this paper also belongs to
        el("circle", { cx: n.r + 5 + i * 9, cy: -n.r + 1, r: 3.5, fill: areaColor(a), "class": "gextra" }, g);
      });
      if (isNew(n)) el("text", { x: -n.r - 4, y: -n.r + 3, "text-anchor": "end", "class": "gnew" }, g).textContent = "新";
      if (n.state === "map" && inMyPlan(n.id)) el("circle", { r: 2.6, fill: col }, g);
      var t = el("text", { y: n.r + 14, "text-anchor": "middle", "class": "glabel is-" + n.state }, g);
      labelLines(n.label).forEach(function (line, i) { el("tspan", { x: 0, dy: i ? 13.5 : 0 }, t).textContent = line; });
      el("title", {}, g).textContent = (n.title || n.label) + " · " + n.year;
      g.addEventListener("click", function (ev) { ev.stopPropagation(); select({ kind: "node", id: n.id }); });
      g.addEventListener("keydown", function (ev) { if (ev.key === "Enter") select({ kind: "node", id: n.id }); });
      n.g = g;
    });

    Array.prototype.forEach.call(svg.querySelectorAll(".garea"), function (g) {
      function go(ev) { ev.stopPropagation(); select({ kind: "area", id: g.getAttribute("data-area") }); }
      g.addEventListener("click", go);
      g.addEventListener("keydown", function (ev) { if (ev.key === "Enter") go(ev); });
    });
    paintSelection();
  }

  // ---------- selection + side panel ----------
  var STATE_TEXT = { read: "精读过", queue: "在精读计划里", map: "只在地图上" };
  function relList(list) {
    return "<ul class='gl'>" + list.map(function (e) {
      return "<li><span class='etype' style='--ec:" + D.edgeColors[e.type] + "'>" + esc(e.type) + "</span> <b>" +
        esc(byId[e.source].label) + " → " + esc(byId[e.target].label) + "</b><p>" + esc(e.reason) + "</p><span class='loc'>出处：" +
        esc(e.loc) + (e.label ? " · " + esc(e.label) : "") + "</span></li>";
    }).join("") + "</ul>";
  }
  function draftList(list, me) {
    return "<ul class='gl gl-draft'>" + list.map(function (e) {
      var other = e.source === me ? e.target : e.source;
      var link = "<button type='button' class='glink' data-goto='" + esc(other) + "'>" + esc(byId[other].label) + "</button>";
      var mine = e.source === me, needs = e.kind === "needs";
      return "<li>" + (needs ? (mine ? "<span class='muted'>用到</span> " + link : link + " <span class='muted'>用到它</span>")
        : (mine ? "<span class='muted'>接在</span> " + link + " <span class='muted'>后面</span>" : link + " <span class='muted'>接在它后面</span>")) + "</li>";
    }).join("") + "</ul>";
  }
  function nodeBtns(n) {
    var out = n.state === "read" ? "<a class='btn btn-main' href='" + D.base + n.id + "/'>打开存档卡片和精读</a>"
      : "<a class='btn' href='" + esc(n.url) + "' target='_blank' rel='noopener noreferrer'>" + (/arxiv\.org/.test(n.url) ? "打开 arXiv" : "打开原文") + "</a>";
    if (n.state === "queue") out += " <a class='btn' href='" + D.base + "plan/'>看排在哪天</a>";
    if (n.state === "map") {
      out += inMyPlan(n.id)
        ? " <a class='btn' href='" + D.base + "plan/'>已加入，去排顺序</a> <button type='button' class='glink' data-unplan='" + esc(n.id) + "'>撤回</button>"
        : " <button type='button' class='btn btn-main' data-plan='" + esc(n.id) + "'>加入精读计划</button>";
    }
    return out;
  }
  function paintSelection() {
    var s = state.sel, onNodes = {}, onPairs = {};
    if (s && s.kind === "node" && byId[s.id]) {
      onNodes[s.id] = 1;
      pairs.forEach(function (p) { if (p.g && (p.a === s.id || p.b === s.id)) { onPairs[p.key] = 1; onNodes[p.a] = 1; onNodes[p.b] = 1; } });
      var n = byId[s.id];
      var rel = D.edges.filter(function (e) { return (e.source === n.id || e.target === n.id) && state.types.has(e.type) && byId[e.source] && byId[e.target]; });
      var dr = state.draft ? pairs.filter(function (p) { return p.g && p.draft && !p.edges.length && (p.a === n.id || p.b === n.id); }).map(function (p) { return p.draft; }) : [];
      var dMap = dr.filter(function (e) { return e.kind !== "needs"; }), dNeed = dr.filter(function (e) { return e.kind === "needs"; });
      info.innerHTML = "<h3>" + esc(n.label) + "</h3>" +
        (n.title && n.title !== n.label ? "<p class='gtitle'>" + esc(n.title) + "</p>" : "") +
        "<p class='muted'>" + n.year + " · " +
        n.areas.map(function (a) { return "<span class='achip' style='--ac:" + areaColor(a) + "'>" + esc((areaById[a] || {}).label) + "</span>"; }).join(" ") + "</p>" +
        (n.subs.length ? "<p class='gsubs'>" + n.subs.map(function (x) { return "<span class='gsub'>" + esc(x) + "</span>"; }).join("") + "</p>" : "") +
        "<p class='gstate is-" + n.state + "'>" + STATE_TEXT[n.state] + (n.core ? " · 核心" : "") + (n.tier === "B" ? " · 备选" : "") + (n.cand ? " · 你刚放上来的新作" : "") + "</p>" +
        (n.why ? "<p class='gwhy'>" + esc(n.why) + "</p>" : "") +
        "<p class='gbtns'>" + nodeBtns(n) + "</p>" +
        (rel.length ? "<h4>核过的关系 · " + rel.length + "</h4>" + relList(rel) : "") +
        (dMap.length ? "<h4>待核的关系 · " + dMap.length + "</h4><p class='muted gnote'>搭地图时的初步判断，精读到这篇时会对着原文核实或删掉。</p>" + draftList(dMap, n.id) : "") +
        (dNeed.length ? "<h4>" + (n.area === "arch" ? "谁用到它" : "用到的 AI 基础") + " · " + dNeed.length + "</h4>" + draftList(dNeed, n.id) : "") +
        (!rel.length && !dr.length ? "<p class='muted'>当前显示的关系里没有它的连线。</p>" : "");
    } else if (s && s.kind === "pair" && pairByKey[s.id] && pairByKey[s.id].g) {
      var p = pairByKey[s.id];
      onPairs[p.key] = 1; onNodes[p.a] = 1; onNodes[p.b] = 1;
      var vis = visibleEdges(p);
      if (vis.length) {
        info.innerHTML = "<h3>" + esc(byId[p.a].label) + " 和 " + esc(byId[p.b].label) + "</h3><p class='muted'>" + vis.length + " 条关系，箭头从引用方指向被引用方</p>" + relList(vis);
      } else {
        var e = p.draft;
        info.innerHTML = "<h3>" + esc(byId[e.source].label) + " → " + esc(byId[e.target].label) + "</h3><p class='gstate is-map'>待核的关系</p>" +
          "<p>" + (e.kind === "needs" ? "精读计划里记着前者用到后者。" : "搭地图时的初步判断：前者接在后者后面（沿用、改进或拿它当基线）。") +
          "还没有对着原文核过，所以没有理由和出处。精读到其中一篇时会核实，成立就变成实线，不成立就删掉。</p>" +
          "<p class='gbtns'><button type='button' class='btn' data-goto='" + esc(e.source) + "'>看 " + esc(byId[e.source].label) + "</button> " +
          "<button type='button' class='btn' data-goto='" + esc(e.target) + "'>看 " + esc(byId[e.target].label) + "</button></p>";
      }
    } else if (s && s.kind === "area" && areaById[s.id]) {
      var a = areaById[s.id];
      var mine = nodes.filter(function (n) { return inArea(n, a.id); });
      mine.forEach(function (n) { onNodes[n.id] = 1; });
      pairs.forEach(function (p) { if (onNodes[p.a] && onNodes[p.b]) onPairs[p.key] = 1; });
      info.innerHTML = "<h3 style='color:" + a.color + "'>" + esc(a.label) + "</h3><p class='muted'>" + esc(a.desc) + "</p>" +
        (mine.length ? "<ul class='gl gl-area'>" + mine.sort(byYear).map(function (n) {
          return "<li><span class='muted'>" + n.year + "</span> <button type='button' class='glink' data-goto='" + esc(n.id) + "'>" + esc(n.label) + "</button>" +
            (n.state === "map" ? "" : " <span class='gtag is-" + n.state + "'>" + STATE_TEXT[n.state] + "</span>") + "</li>";
        }).join("") + "</ul>" : "<p class='muted'>这个大类下还没有论文。</p>") +
        "<p><a class='btn' href='" + D.base + "#" + a.id + "'>在论文库里看这一类</a></p>";
    } else {
      state.sel = null;
      info.innerHTML = "<p class='muted'>点论文或连线查看详情。点大类的名字可以只看这一类。</p>";
    }
    svg.classList.toggle("dim", !!state.sel);
    nodes.forEach(function (n) { if (n.g) n.g.classList.toggle("on", !!onNodes[n.id]); });
    pairs.forEach(function (p) { if (p.g) p.g.classList.toggle("on", !!onPairs[p.key]); });
    Array.prototype.forEach.call(svg.querySelectorAll(".garea"), function (g) {
      g.classList.toggle("on", !!(state.sel && state.sel.kind === "area" && state.sel.id === g.getAttribute("data-area")));
    });
  }
  function select(s) {
    var same = state.sel && s && state.sel.kind === s.kind && state.sel.id === s.id;
    state.sel = same ? null : s;
    paintSelection();
  }
  svg.addEventListener("click", function () { if (state.sel) select(null); });

  // buttons inside the side panel
  info.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-goto],[data-plan],[data-unplan]");
    if (!b) return;
    if (b.dataset.goto) {
      state.sel = { kind: "node", id: b.dataset.goto }; paintSelection();
      var n = byId[b.dataset.goto];
      if (n && n.g && n.g.scrollIntoView) n.g.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
      return;
    }
    var id = b.dataset.plan || b.dataset.unplan, node = byId[id], list = planAdded();
    if (!node) return;
    if (b.dataset.plan) {
      if (!inMyPlan(id)) list.push({ id: "add-" + id, mapId: id, short: node.label, title: node.title || node.label, url: node.url, why: node.why || "从知识图谱加的", needs: [] });
    } else list = list.filter(function (x) { return x.mapId !== id; });
    put(PLAN_ADDED, list);
    render();
  });

  // ---------- new papers waiting for a decision ----------
  function renderCands() {
    if (!candBox) return;
    if (!candNodes.length) { candBox.hidden = true; return; }
    var dec = decisions(), nAdd = 0, nSkip = 0;
    candNodes.forEach(function (c) { if (dec[c.id] === "add") nAdd++; else if (dec[c.id] === "skip") nSkip++; });
    candBox.hidden = false;
    candBox.innerHTML = "<div class='gc-head'><h2>新作候选 · " + candNodes.length + "</h2>" +
      "<p class='muted'>新出的论文，还看不出分量，所以不直接上图。点「放上图」它会立刻出现在上面（只在这台设备上），都定好后复制给 grokbot，它写进仓库才算正式生效。</p></div>" +
      "<ul class='gc-list'>" + candNodes.map(function (c) {
        var d = dec[c.id] || "";
        var after = (c.after || []).filter(function (t) { return byIdAll(t); }).map(function (t) { return esc(byIdAll(t).label); }).join("、");
        return "<li class='" + (d ? "is-" + d : "") + "'><div class='gc-b'><p class='gc-t'><a href='" + esc(c.url) + "' target='_blank' rel='noopener noreferrer'>" + esc(c.label) + "</a>" +
          "<span class='muted'>" + c.year + "</span><span class='achip' style='--ac:" + areaColor(c.area) + "'>" + esc((areaById[c.area] || {}).label) + "</span></p>" +
          "<p class='gc-w'>" + esc(c.why) + "</p>" + (after ? "<p class='muted gc-a'>接在 " + after + " 后面（待核）</p>" : "") + "</div>" +
          "<div class='gc-m'><button type='button' data-cand='" + esc(c.id) + "' data-do='add' aria-pressed='" + (d === "add") + "'>放上图</button>" +
          "<button type='button' data-cand='" + esc(c.id) + "' data-do='skip' aria-pressed='" + (d === "skip") + "'>不放</button></div></li>";
      }).join("") + "</ul>" +
      "<div class='gc-foot'><button type='button' class='plan-copy' data-cand-copy" + (nAdd + nSkip ? "" : " disabled") + ">定好了，复制给 grokbot</button>" +
      "<span class='muted'>" + (nAdd + nSkip ? "放上图 " + nAdd + " 篇，不放 " + nSkip + " 篇，还没交给 grokbot" : "还没有做决定") + "</span>" +
      "<span class='nd-msg' data-cand-msg aria-live='polite'></span></div>";
  }
  function byIdAll(id) {
    for (var i = 0; i < allNodes.length; i++) if (allNodes[i].id === id) return allNodes[i];
    for (var k = 0; k < candNodes.length; k++) if (candNodes[k].id === id) return candNodes[k];
    return null;
  }
  if (candBox) candBox.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-cand]"), dec = decisions();
    if (b) {
      if (dec[b.dataset.cand] === b.dataset.do) delete dec[b.dataset.cand]; else dec[b.dataset.cand] = b.dataset.do;
      put(DECIDE, dec);
      if (b.dataset.do === "add" && dec[b.dataset.cand] === "add") state.sel = { kind: "node", id: b.dataset.cand };
      render(); renderCands();
      return;
    }
    if (ev.target.closest("[data-cand-copy]")) {
      var data = { type: "map-candidates", add: [], skip: [] };
      candNodes.forEach(function (c) { if (dec[c.id]) data[dec[c.id]].push({ id: c.id, title: c.label, url: c.url }); });
      var text = "请按下面的决定处理 library/map.json 里的 candidates：add 里的移到 nodes（tier 为 A，带上 addedAt，after 写成待核的 edges），skip 里的直接删掉，然后照常发布。规则见 docs/grokbot-interface.md 第 8 节。\n\n" + JSON.stringify(data, null, 1);
      var msg = candBox.querySelector("[data-cand-msg]");
      (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { msg.textContent = "已复制，粘贴给 grokbot 就行"; }, function () {
        window.prompt("自动复制失败，请手动复制下面的内容：", text);
      });
    }
  });

  // ---------- controls ----------
  var viewBtns = document.querySelectorAll("[data-gview]");
  function syncViewBtns() { viewBtns.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.gview === state.view ? "true" : "false"); }); }
  viewBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      state.view = b.dataset.gview;
      try { localStorage.setItem(VIEW_KEY, state.view); } catch (e) {}
      syncViewBtns(); render();
    });
  });
  document.querySelectorAll("[data-etype]").forEach(function (b) {
    b.addEventListener("click", function () {
      var t = b.dataset.etype;
      if (state.types.has(t)) state.types.delete(t); else state.types.add(t);
      b.setAttribute("aria-pressed", state.types.has(t) ? "true" : "false");
      render();
    });
  });
  function toggle(sel, key) {
    var b = document.querySelector(sel);
    if (b) b.addEventListener("click", function () { state[key] = !state[key]; b.setAttribute("aria-pressed", state[key] ? "true" : "false"); render(); });
  }
  toggle("[data-gdraft]", "draft");
  toggle("[data-gtier]", "tierB");
  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(render, 150); });

  var focus = params.get("focus");
  if (focus) {
    var f = byIdAll(focus);
    if (f && f.tier === "B") { state.tierB = true; var tb = document.querySelector("[data-gtier]"); if (tb) tb.setAttribute("aria-pressed", "true"); }
    if (f) state.sel = { kind: "node", id: focus };
  }
  syncViewBtns();
  render();
  renderCands();
  if (state.sel && byId[state.sel.id] && byId[state.sel.id].g) byId[state.sel.id].g.scrollIntoView({ block: "center" });
})();
