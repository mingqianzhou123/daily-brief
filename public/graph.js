// Small self-contained force layout (no external libs).
(function () {
  var D = JSON.parse(document.getElementById("graph-data").textContent);
  var svg = document.getElementById("graph"), info = document.getElementById("ginfo");
  var NS = "http://www.w3.org/2000/svg";
  var W = 960, H = 620;
  svg.setAttribute("viewBox", "0 0 " + W + " " + H);
  function el(n, a, p) { var x = document.createElementNS(NS, n); for (var k in a) x.setAttribute(k, a[k]); if (p) p.appendChild(x); return x; }
  var defs = el("defs", {}, svg);
  Object.keys(D.edgeColors).forEach(function (t, i) {
    var m = el("marker", { id: "ar" + i, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, defs);
    el("path", { d: "M0,0L10,5L0,10z", fill: D.edgeColors[t] }, m);
  });
  var typeIdx = {}; Object.keys(D.edgeColors).forEach(function (t, i) { typeIdx[t] = i; });
  var nodes = D.nodes.map(function (n, i) {
    var a = (i / D.nodes.length) * 6.283;
    return Object.assign({}, n, { x: W / 2 + 220 * Math.cos(a), y: H / 2 + 200 * Math.sin(a), vx: 0, vy: 0 });
  });
  var byId = {}; nodes.forEach(function (n) { byId[n.id] = n; });
  var edges = D.edges.map(function (e) { return Object.assign({}, e, { s: byId[e.source], t: byId[e.target] }); });
  // group parallel edges for curvature
  var pair = {};
  edges.forEach(function (e) {
    var k = [e.source, e.target].sort().join("|");
    (pair[k] = pair[k] || []).push(e);
  });
  Object.keys(pair).forEach(function (k) { pair[k].forEach(function (e, i) { e.idx = i; e.cnt = pair[k].length; e.flip = e.source > e.target ? -1 : 1; }); });
  var eg = el("g", {}, svg), ng = el("g", {}, svg);
  var epaths = edges.map(function (e) {
    var g = el("g", { "class": "gedge", tabindex: 0 }, eg);
    var hit = el("path", { "class": "ghit", fill: "none", stroke: "transparent", "stroke-width": 12 }, g);
    var p = el("path", { fill: "none", stroke: D.edgeColors[e.type], "stroke-width": 1.8, "marker-end": "url(#ar" + typeIdx[e.type] + ")" }, g);
    var tx = el("text", { "class": "gelabel", "text-anchor": "middle", fill: D.edgeColors[e.type] }, g);
    tx.textContent = e.type;
    g.addEventListener("click", function () { showEdge(e); });
    g.addEventListener("keydown", function (ev) { if (ev.key === "Enter") showEdge(e); });
    return { e: e, p: p, hit: hit, tx: tx };
  });
  var nels = nodes.map(function (n) {
    var g = el("g", { "class": "gnode", tabindex: 0 }, ng);
    var col = (D.areas[n.area] || {}).color || "#555";
    var r = n.deepRead ? 14 : 10;
    el("circle", { r: r, fill: n.deepRead ? col : "#fffdf8", stroke: col, "stroke-width": 2.5 }, g);
    var t = el("text", { y: r + 14, "text-anchor": "middle", "class": "glabel" }, g);
    t.textContent = n.label;
    n.g = g; n.r = r;
    var down = false, moved = false;
    g.addEventListener("pointerdown", function (ev) { down = true; moved = false; n.fixed = true; g.setPointerCapture(ev.pointerId); alpha = 0.6; });
    g.addEventListener("pointermove", function (ev) {
      if (!down) return; moved = true;
      var pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
      var q = pt.matrixTransform(svg.getScreenCTM().inverse()); n.x = q.x; n.y = q.y; alpha = 0.3;
    });
    g.addEventListener("pointerup", function () { down = false; n.fixed = false; if (!moved) showNode(n); });
    g.addEventListener("keydown", function (ev) { if (ev.key === "Enter") showNode(n); });
    return g;
  });
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function showNode(n) {
    var h = "<h3>" + esc(n.label) + "</h3><p class='muted'>" + esc((D.areas[n.area] || {}).label || "") + " · " + n.year + "</p>";
    if (n.deepRead) h += "<p><a class='btn' href='" + D.base + n.id + "/'>打开精读论文页</a></p>";
    else h += "<p class='muted'>尚未精读。</p><p><a class='btn' href='" + esc(n.url) + "' target='_blank' rel='noopener noreferrer'>打开 arXiv</a></p>";
    var rel = edges.filter(function (e) { return e.source === n.id || e.target === n.id; });
    h += "<ul class='gl'>" + rel.map(function (e) { return "<li><b style='color:" + D.edgeColors[e.type] + "'>" + esc(e.type) + "</b> " + esc(e.s.label) + " → " + esc(e.t.label) + "</li>"; }).join("") + "</ul>";
    info.innerHTML = h;
  }
  function showEdge(e) {
    info.innerHTML = "<h3 style='color:" + D.edgeColors[e.type] + "'>" + esc(e.type) + "</h3><p><b>" + esc(e.s.label) + " → " + esc(e.t.label) + "</b></p><p>" + esc(e.reason) + "</p><p class='muted'>出处：" + esc(e.loc) + "</p><p class='muted'>标注：" + esc(e.label || "") + "</p>";
  }
  var alpha = 1;
  function tick() {
    var i, j, a, b, dx, dy, d, f;
    for (i = 0; i < nodes.length; i++) for (j = i + 1; j < nodes.length; j++) {
      a = nodes[i]; b = nodes[j]; dx = b.x - a.x; dy = b.y - a.y; d = Math.sqrt(dx * dx + dy * dy) || 1;
      f = 9000 / (d * d); a.vx -= f * dx / d; a.vy -= f * dy / d; b.vx += f * dx / d; b.vy += f * dy / d;
    }
    edges.forEach(function (e) {
      dx = e.t.x - e.s.x; dy = e.t.y - e.s.y; d = Math.sqrt(dx * dx + dy * dy) || 1;
      f = (d - 170) * 0.02; e.s.vx += f * dx / d; e.s.vy += f * dy / d; e.t.vx -= f * dx / d; e.t.vy -= f * dy / d;
    });
    nodes.forEach(function (n) {
      n.vx += (W / 2 - n.x) * 0.004; n.vy += (H / 2 - n.y) * 0.004;
      if (!n.fixed) { n.x += n.vx * alpha; n.y += n.vy * alpha; }
      n.vx *= 0.6; n.vy *= 0.6;
      n.x = Math.max(40, Math.min(W - 40, n.x)); n.y = Math.max(30, Math.min(H - 40, n.y));
      n.g.setAttribute("transform", "translate(" + n.x + "," + n.y + ")");
    });
    epaths.forEach(function (o) {
      var e = o.e, dx = e.t.x - e.s.x, dy = e.t.y - e.s.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      var ux = dx / d, uy = dy / d, off = (e.idx - (e.cnt - 1) / 2) * 38 * e.flip;
      var sx = e.s.x + ux * e.s.r, sy = e.s.y + uy * e.s.r, tx = e.t.x - ux * (e.t.r + 4), ty = e.t.y - uy * (e.t.r + 4);
      var mx = (sx + tx) / 2 - uy * off, my = (sy + ty) / 2 + ux * off;
      var dd = "M" + sx + "," + sy + " Q" + mx + "," + my + " " + tx + "," + ty;
      o.p.setAttribute("d", dd); o.hit.setAttribute("d", dd);
      o.tx.setAttribute("x", (sx + 2 * mx + tx) / 4); o.tx.setAttribute("y", (sy + 2 * my + ty) / 4 - 3);
    });
    alpha = Math.max(alpha * 0.985, 0.02);
    requestAnimationFrame(tick);
  }
  var focus = new URLSearchParams(location.search).get("focus");
  if (focus && byId[focus]) showNode(byId[focus]);
  for (var k = 0; k < 250; k++) { /* warm start */ }
  tick();
})();
