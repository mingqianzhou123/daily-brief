// Knowledge graph. Two fixed layouts (no physics): lanes by year, and clusters by big category.
(function () {
  var D = JSON.parse(document.getElementById("graph-data").textContent);
  var svg = document.getElementById("graph"), info = document.getElementById("ginfo");
  var scroller = svg.parentNode;
  var NS = "http://www.w3.org/2000/svg";
  var VIEW_KEY = "daily-brief-graph-view";
  var params = new URLSearchParams(location.search);

  function el(n, a, p) { var x = document.createElementNS(NS, n); for (var k in a) x.setAttribute(k, a[k]); if (p) p.appendChild(x); return x; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  var areaById = {}; D.areas.forEach(function (a) { areaById[a.id] = a; });
  var nodes = D.nodes.map(function (n) { return Object.assign({ areas: [n.area], subs: [] }, n); });
  var byId = {}; nodes.forEach(function (n) { byId[n.id] = n; });
  // one line per pair of papers, however many relations they have
  var pairs = [], pairByKey = {};
  D.edges.forEach(function (e) {
    var k = [e.source, e.target].sort().join("|");
    if (!pairByKey[k]) { pairByKey[k] = { key: k, a: e.source, b: e.target, edges: [] }; pairs.push(pairByKey[k]); }
    pairByKey[k].edges.push(e);
  });

  var state = {
    view: params.get("view") || (function () { try { return localStorage.getItem(VIEW_KEY); } catch (e) { return null; } })() || "lanes",
    types: new Set(Object.keys(D.edgeColors)),
    sel: null // {kind:"node"|"pair"|"area", id}
  };
  if (state.view !== "clusters") state.view = "lanes";

  function areaColor(id) { return (areaById[id] || {}).color || "#666"; }
  function inArea(n, id) { return n.areas.indexOf(id) >= 0; }

  // ---------- layouts: each returns {W, H} and sets n.x / n.y, drawing its own background ----------
  function layoutLanes(bg, cw) {
    var years = Array.from(new Set(nodes.map(function (n) { return n.year; }))).sort();
    var colOf = {}; years.forEach(function (yr, i) { colOf[yr] = i; });
    var left = 190, top = 34, nY = years.length;
    var colW = Math.max(112, (cw - left - 12) / nY);
    var W = left + colW * nY + 12, y = top;
    for (var i = 0; i < nY; i++) {
      var cx = left + (i + 0.5) * colW;
      el("text", { x: cx, y: 20, "text-anchor": "middle", "class": "gyear" }, bg).textContent = years[i];
      el("line", { x1: left + i * colW, y1: top, x2: left + i * colW, y2: 0, "class": "ggrid", "data-grid": "1" }, bg);
    }
    D.areas.forEach(function (a) {
      var mine = nodes.filter(function (n) { return n.area === a.id; });
      var cells = {};
      mine.forEach(function (n) { (cells[n.year] = cells[n.year] || []).push(n); });
      var stack = 0; Object.keys(cells).forEach(function (k) { stack = Math.max(stack, cells[k].length); });
      var h = mine.length ? stack * 66 + 20 : 28;
      var g = el("g", { "class": "glane" + (mine.length ? "" : " is-empty"), "data-area": a.id }, bg);
      el("rect", { x: 0, y: y, width: W, height: h - 4, rx: 10, style: "fill:color-mix(in srgb," + a.color + " " + (mine.length ? 7 : 3) + "%, transparent)" }, g);
      var lab = el("g", { "class": "garea", tabindex: 0, "data-area": a.id }, g);
      el("circle", { cx: 16, cy: y + (h - 4) / 2, r: 5, fill: a.color }, lab);
      var t = el("text", { x: 28, y: y + (h - 4) / 2 + 4.5, "class": "garea-t" }, lab);
      t.textContent = a.label;
      if (!mine.length) el("text", { x: left + 8, y: y + (h - 4) / 2 + 4, "class": "gnone" }, g).textContent = "还没有论文";
      Object.keys(cells).forEach(function (yr) {
        var col = cells[yr].sort(function (p, q) { return (q.deepRead ? 1 : 0) - (p.deepRead ? 1 : 0); });
        var startY = y + (h - 4) / 2 - (col.length - 1) * 33 - 12;
        col.forEach(function (n, k) { n.x = left + (colOf[yr] + 0.5) * colW; n.y = startY + k * 66; });
      });
      y += h;
    });
    Array.prototype.forEach.call(bg.querySelectorAll("[data-grid]"), function (l) { l.setAttribute("y2", y); });
    return { W: W, H: y + 6 };
  }

  function layoutClusters(bg, cw) {
    var used = D.areas.filter(function (a) { return nodes.some(function (n) { return n.area === a.id; }); });
    var unused = D.areas.filter(function (a) { return used.indexOf(a) < 0; });
    var gap = 26, x = gap, y = 40, rowH = 0, W = Math.max(cw, 520);
    used.forEach(function (a) {
      var mine = nodes.filter(function (n) { return n.area === a.id; });
      var ring = mine.length > 1 ? Math.max(66, mine.length * 100 / 6.283) : 0;
      var R = ring + 58;
      if (x + 2 * R + gap > W && x > gap) { x = gap; y += rowH + 46; rowH = 0; }
      var cx = x + R, cy = y + R;
      var g = el("g", { "class": "gcluster", "data-area": a.id }, bg);
      el("circle", { cx: cx, cy: cy, r: R, style: "fill:color-mix(in srgb," + a.color + " 7%, transparent);stroke:color-mix(in srgb," + a.color + " 35%, transparent)" }, g);
      var lab = el("g", { "class": "garea", tabindex: 0, "data-area": a.id }, g);
      var t = el("text", { x: cx, y: y - 10, "text-anchor": "middle", "class": "garea-t", style: "fill:" + a.color }, lab);
      t.textContent = a.label + " · " + mine.length;
      mine.sort(function (p, q) { return p.year - q.year; }).forEach(function (n, k) {
        var ang = -Math.PI / 2 + k * 6.283 / mine.length;
        n.x = cx + ring * Math.cos(ang); n.y = cy + ring * Math.sin(ang) - 6;
      });
      x += 2 * R + gap; rowH = Math.max(rowH, 2 * R);
    });
    y += rowH + 40;
    if (unused.length) {
      el("text", { x: gap, y: y, "class": "gnone" }, bg).textContent = "还没有论文的大类";
      var ux = gap; y += 14;
      unused.forEach(function (a) {
        var w = a.label.length * 14 + 34;
        if (ux + w > W - gap) { ux = gap; y += 36; }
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
  function labelLines(s) { // break a long name at the space nearest its middle
    if (s.length <= 14 || s.indexOf(" ") < 0) return [s];
    var best = -1, mid = s.length / 2;
    for (var i = 0; i < s.length; i++) if (s[i] === " " && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
    return [s.slice(0, best), s.slice(best + 1)];
  }
  function visibleEdges(p) { return p.edges.filter(function (e) { return state.types.has(e.type); }); }

  function edgePath(p) {
    var s = byId[p.a], t = byId[p.b], sr = s.r + 2, tr = t.r + 5;
    if (state.view === "lanes") {
      if (Math.abs(s.x - t.x) < 2) { // same year: bow out to the right
        var bow = 52 + Math.min(40, Math.abs(s.y - t.y) / 5);
        return "M" + (s.x + sr) + "," + s.y + " C" + (s.x + bow) + "," + s.y + " " + (t.x + bow) + "," + t.y + " " + (t.x + tr) + "," + t.y;
      }
      var dir = t.x > s.x ? 1 : -1, mx = (s.x + t.x) / 2;
      return "M" + (s.x + dir * sr) + "," + s.y + " C" + mx + "," + s.y + " " + mx + "," + t.y + " " + (t.x - dir * tr) + "," + t.y;
    }
    var dx = t.x - s.x, dy = t.y - s.y, d = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / d, uy = dy / d;
    var sx = s.x + ux * sr, sy = s.y + uy * sr, tx = t.x - ux * tr, ty = t.y - uy * tr;
    var mx2 = (sx + tx) / 2 - uy * d * 0.12, my2 = (sy + ty) / 2 + ux * d * 0.12;
    return "M" + sx + "," + sy + " Q" + mx2 + "," + my2 + " " + tx + "," + ty;
  }

  function render() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var defs = el("defs", {}, svg);
    var cols = Object.assign({ mixed: "#7a7468" }, D.edgeColors), mk = {};
    Object.keys(cols).forEach(function (t, i) {
      mk[t] = "ar" + i;
      var m = el("marker", { id: "ar" + i, viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 6.5, markerHeight: 6.5, orient: "auto" }, defs);
      el("path", { d: "M0,1L9,5L0,9z", fill: cols[t] }, m);
    });
    var bg = el("g", {}, svg), eg = el("g", {}, svg), ng = el("g", {}, svg);
    nodes.forEach(function (n) { n.r = n.deepRead ? 11 : 8; });
    var cw = scroller.clientWidth || 800;
    var size = state.view === "lanes" ? layoutLanes(bg, cw) : layoutClusters(bg, cw);
    svg.setAttribute("viewBox", "0 0 " + size.W + " " + size.H);
    svg.setAttribute("width", size.W); svg.setAttribute("height", size.H);

    pairs.forEach(function (p) {
      var vis = visibleEdges(p);
      p.g = null;
      if (!vis.length) return;
      var types = Array.from(new Set(vis.map(function (e) { return e.type; })));
      var key = types.length === 1 ? types[0] : "mixed";
      var oneWay = vis.every(function (e) { return e.source === p.a; });
      var g = el("g", { "class": "gedge", tabindex: 0 }, eg);
      var d = edgePath(p);
      el("path", { d: d, "class": "ghit" }, g);
      var line = el("path", { d: d, "class": "gline", stroke: cols[key], "stroke-width": 1.2 + Math.min(vis.length, 4) * 0.5 }, g);
      if (oneWay) line.setAttribute("marker-end", "url(#" + mk[key] + ")");
      if (vis.length > 1) {
        var mid = line.getPointAtLength(line.getTotalLength() / 2);
        el("circle", { cx: mid.x, cy: mid.y, r: 8, "class": "gcount-bg", stroke: cols[key] }, g);
        el("text", { x: mid.x, y: mid.y + 3.5, "text-anchor": "middle", "class": "gcount", fill: cols[key] }, g).textContent = vis.length;
      }
      el("title", {}, g).textContent = byId[p.a].label + " — " + byId[p.b].label + "：" + types.join("、");
      g.addEventListener("click", function (ev) { ev.stopPropagation(); select({ kind: "pair", id: p.key }); });
      g.addEventListener("keydown", function (ev) { if (ev.key === "Enter") select({ kind: "pair", id: p.key }); });
      p.g = g;
    });

    nodes.forEach(function (n) {
      var g = el("g", { "class": "gnode", tabindex: 0, transform: "translate(" + n.x + "," + n.y + ")" }, ng);
      var col = areaColor(n.area);
      el("circle", { r: n.r, fill: n.deepRead ? col : "var(--bg-card)", stroke: col, "stroke-width": 2.2 }, g);
      n.areas.slice(1).forEach(function (a, i) { // other big categories this paper also belongs to
        el("circle", { cx: n.r + 5 + i * 9, cy: -n.r + 1, r: 3.5, fill: areaColor(a), "class": "gextra" }, g);
      });
      var t = el("text", { y: n.r + 15, "text-anchor": "middle", "class": "glabel" + (n.deepRead ? " is-deep" : "") }, g);
      labelLines(n.label).forEach(function (line, i) { el("tspan", { x: 0, dy: i ? 14 : 0 }, t).textContent = line; });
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
  function relList(list) {
    return "<ul class='gl'>" + list.map(function (e) {
      return "<li><span class='etype' style='--ec:" + D.edgeColors[e.type] + "'>" + esc(e.type) + "</span> <b>" +
        esc(byId[e.source].label) + " → " + esc(byId[e.target].label) + "</b><p>" + esc(e.reason) + "</p><span class='loc'>出处：" +
        esc(e.loc) + (e.label ? " · " + esc(e.label) : "") + "</span></li>";
    }).join("") + "</ul>";
  }
  function nodeBtn(n) {
    return n.deepRead ? "<a class='btn' href='" + D.base + n.id + "/'>打开存档卡片和精读</a>"
      : "<a class='btn' href='" + esc(n.url) + "' target='_blank' rel='noopener noreferrer'>打开 arXiv</a>";
  }
  function paintSelection() {
    var s = state.sel, onNodes = {}, onPairs = {};
    if (s && s.kind === "node" && byId[s.id]) {
      onNodes[s.id] = 1;
      pairs.forEach(function (p) { if (p.g && (p.a === s.id || p.b === s.id)) { onPairs[p.key] = 1; onNodes[p.a] = 1; onNodes[p.b] = 1; } });
      var n = byId[s.id];
      var rel = D.edges.filter(function (e) { return (e.source === n.id || e.target === n.id) && state.types.has(e.type); });
      info.innerHTML = "<h3>" + esc(n.label) + "</h3><p class='muted'>" + n.year + " · " +
        n.areas.map(function (a) { return "<span class='achip' style='--ac:" + areaColor(a) + "'>" + esc((areaById[a] || {}).label) + "</span>"; }).join(" ") + "</p>" +
        (n.subs.length ? "<p class='gsubs'>" + n.subs.map(function (x) { return "<span class='gsub'>" + esc(x) + "</span>"; }).join("") + "</p>" : "") +
        (n.deepRead ? "" : "<p class='muted'>还没精读，只是被别的论文连到。</p>") +
        "<p>" + nodeBtn(n) + "</p>" + (rel.length ? "<h4>" + rel.length + " 条关系</h4>" + relList(rel) : "<p class='muted'>当前显示的关系类型里没有它的连线。</p>");
    } else if (s && s.kind === "pair" && pairByKey[s.id]) {
      var p = pairByKey[s.id];
      onPairs[p.key] = 1; onNodes[p.a] = 1; onNodes[p.b] = 1;
      var vis = visibleEdges(p);
      info.innerHTML = "<h3>" + esc(byId[p.a].label) + " 和 " + esc(byId[p.b].label) + "</h3><p class='muted'>" + vis.length + " 条关系，箭头从引用方指向被引用方</p>" + relList(vis);
    } else if (s && s.kind === "area" && areaById[s.id]) {
      var a = areaById[s.id];
      var mine = nodes.filter(function (n) { return inArea(n, a.id); });
      mine.forEach(function (n) { onNodes[n.id] = 1; });
      pairs.forEach(function (p) { if (onNodes[p.a] && onNodes[p.b]) onPairs[p.key] = 1; });
      info.innerHTML = "<h3 style='color:" + a.color + "'>" + esc(a.label) + "</h3><p class='muted'>" + esc(a.desc) + "</p>" +
        (mine.length ? "<ul class='gl'>" + mine.sort(function (x, y) { return x.year - y.year; }).map(function (n) {
          return "<li>" + n.year + " · " + (n.deepRead ? "<a href='" + D.base + n.id + "/'>" + esc(n.label) + "</a>" : esc(n.label) + " <span class='muted'>未精读</span>") + "</li>";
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
  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(render, 150); });

  var focus = params.get("focus");
  if (focus && byId[focus]) state.sel = { kind: "node", id: focus };
  syncViewBtns();
  render();
})();
