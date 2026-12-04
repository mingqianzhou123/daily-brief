// 我的笔记: every note this browser holds, across all papers. Two orders (by day, by research area) and an
// area filter that works in both. Reading notes, 读完三问 answers and look-backs sit in the same stream.
(function () {
  var box = document.querySelector("[data-notebook]");
  if (!box) return;
  var PREFIX = "daily-brief-notes-", VIEW = "daily-brief-notes-view", NONE = "none";
  var QL = { problem: "这篇要解决什么问题？", idea: "关键的一招是什么？", doubt: "我不信它哪里？" }, QORDER = ["problem", "idea", "doubt"];
  var WD = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  var root = document.body.dataset.root || "./";
  var areas = JSON.parse(document.getElementById("nb-areas").textContent).concat([{ id: NONE, label: "泛读 / 未归类", color: "" }]);
  var areaOf = {}; areas.forEach(function (a) { areaOf[a.id] = a; });
  var listEl = box.querySelector("[data-nb-list]"), countEl = box.querySelector("[data-nb-count]");
  var areaNav = document.querySelector("[data-nb-areas]"), viewNav = document.querySelector("[data-nb-views]"), search = box.querySelector("[data-nb-q]");
  var view = "time", area = "all", q = "", idx = {};
  try { if (localStorage.getItem(VIEW) === "topic") view = "topic"; } catch (e) {}
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function pad(n) { return String(n).padStart(2, "0"); }
  function dayKey(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function md(d) { return (d.getMonth() + 1) + "月" + d.getDate() + "日"; }

  function collect() {
    var out = [];
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k.indexOf(PREFIX) !== 0) continue;
      var key = k.slice(PREFIX.length), list = [], m = idx[key] || {}, parts = key.split(":");
      try { list = JSON.parse(localStorage.getItem(k) || "[]"); } catch (e) {}
      list.forEach(function (n) {
        if (!n || n.deleted || !n.at) return;
        if (n.kind !== "review" && !n.text) return;
        var label = n.kind === "q" ? QL[n.q] || "读完三问" : n.kind === "review" ? "第 " + n.round + " 天回看" : (n.heading && n.heading !== "整篇" ? n.heading : "");
        out.push({
          key: key, name: m.s || m.t || key, title: m.t || "", area: areaOf[m.a] ? m.a : NONE,
          href: m.p ? root + "papers/" + m.p + "/" + (n.kind ? "#recall" : "#mynotes") : root + parts[0] + "/#" + (parts[1] || ""),
          kind: n.kind || "note", q: n.q || "", label: label, text: n.text || "没有补充", page: n.page || null, at: new Date(n.at)
        });
      });
    }
    return out;
  }
  function item(x, inPaper) {
    var meta = inPaper
      ? "<time>" + md(x.at) + "</time>" + (x.label ? "<span>" + esc(x.label) + "</span>" : "")
      : "<time>" + pad(x.at.getHours()) + ":" + pad(x.at.getMinutes()) + '</time><a href="' + esc(x.href) + '">' + esc(x.name) + "</a>" + (x.label ? "<span>" + esc(x.label) + "</span>" : "");
    return '<article class="nb-item is-' + x.kind + '"><p class="nb-meta">' + meta + (x.page ? "<span>原文第 " + x.page + " 页</span>" : "") + '</p><p class="nb-text">' + esc(x.text) + "</p></article>";
  }
  function render() {
    var all = collect(), papersAll = {};
    all.forEach(function (x) { papersAll[x.key] = 1; });
    countEl.textContent = all.length ? all.length + " 条 · " + Object.keys(papersAll).length + " 篇论文" : "还没有笔记";
    // area list with counts; picking one filters both orders
    var per = {}; all.forEach(function (x) { per[x.area] = (per[x.area] || 0) + 1; });
    if (area !== "all" && !per[area]) area = "all";
    areaNav.innerHTML = '<a href="#all" data-nb-area="all"' + (area === "all" ? ' aria-current="true"' : "") + '><span class="sn-name">全部</span><small>' + all.length + "</small></a>" +
      areas.filter(function (a) { return per[a.id]; }).map(function (a) {
        return '<a href="#' + a.id + '" data-nb-area="' + a.id + '"' + (a.color ? ' style="--ac:' + a.color + '"' : "") + (area === a.id ? ' aria-current="true"' : "") +
          '><span class="dot"></span><span class="sn-name">' + esc(a.label) + "</span><small>" + per[a.id] + "</small></a>";
      }).join("");
    viewNav.querySelectorAll("[data-nb-view]").forEach(function (a) { if (a.dataset.nbView === view) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });

    var items = all.filter(function (x) {
      if (area !== "all" && x.area !== area) return false;
      return !q || (x.text + " " + x.name + " " + x.title + " " + x.label).toLowerCase().indexOf(q) >= 0;
    });
    if (!all.length) { listEl.innerHTML = '<p class="nb-empty">这台设备上还没有笔记。读论文时点「记笔记」，或者在精读末尾填「读完三问」，写下的都会出现在这里。</p>'; return; }
    if (!items.length) { listEl.innerHTML = '<p class="nb-empty">没有符合条件的笔记。</p>'; return; }
    var h = "";
    if (view === "time") {
      items.sort(function (a, b) { return b.at - a.at; });
      var days = {}, order = [];
      items.forEach(function (x) { var d = dayKey(x.at); if (!days[d]) { days[d] = []; order.push(d); } days[d].push(x); });
      h = order.map(function (d) {
        var first = days[d][0].at;
        return '<section class="nb-group"><h2>' + md(first) + "<small>" + WD[first.getDay()] + " · " + days[d].length + " 条</small></h2>" + days[d].map(function (x) { return item(x, false); }).join("") + "</section>";
      }).join("");
    } else {
      var rank = { q: 0, review: 1, note: 2 };
      h = areas.map(function (a) {
        var mine = items.filter(function (x) { return x.area === a.id; });
        if (!mine.length) return "";
        var papers = {}, porder = [];
        mine.forEach(function (x) { if (!papers[x.key]) { papers[x.key] = []; porder.push(x.key); } papers[x.key].push(x); });
        porder.sort(function (k1, k2) { return k1 < k2 ? 1 : -1; }); // newest issue first
        return '<section class="nb-group"' + (a.color ? ' style="--ac:' + a.color + '"' : "") + '><h2><i class="nb-dot"></i>' + esc(a.label) + "<small>" + porder.length + " 篇 · " + mine.length + " 条</small></h2>" +
          porder.map(function (k) {
            var l = papers[k].slice().sort(function (x, y) {
              return rank[x.kind] - rank[y.kind] || (x.kind === "q" ? QORDER.indexOf(x.q) - QORDER.indexOf(y.q) : x.at - y.at);
            });
            return '<div class="nb-paper"><h3><a href="' + esc(l[0].href.replace(/#.*$/, "")) + '">' + esc(l[0].name) + "</a>" +
              (l[0].title && l[0].title !== l[0].name ? "<small>" + esc(l[0].title) + "</small>" : "") + "</h3>" + l.map(function (x) { return item(x, true); }).join("") + "</div>";
          }).join("") + "</section>";
      }).join("");
    }
    listEl.innerHTML = h;
  }
  viewNav.addEventListener("click", function (ev) {
    var a = ev.target.closest("[data-nb-view]");
    if (!a) return;
    ev.preventDefault(); view = a.dataset.nbView;
    try { localStorage.setItem(VIEW, view); } catch (e) {}
    render();
  });
  areaNav.addEventListener("click", function (ev) {
    var a = ev.target.closest("[data-nb-area]");
    if (!a) return;
    ev.preventDefault(); area = a.dataset.nbArea; render();
  });
  search.addEventListener("input", function () { q = search.value.trim().toLowerCase(); render(); });
  addEventListener("daily-brief-synced", render);
  fetch(root + "notes-index.json").then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }).then(function (d) { idx = d; render(); });
})();
