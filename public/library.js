(function () {
  // reading status (stored in this browser)
  var KEY = "daily-brief-paper-status";
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  var st = load();
  function holder(sel) { return sel.closest("[data-paper]"); }
  document.querySelectorAll("[data-status-sel]").forEach(function (sel) {
    var h = holder(sel), id = h && h.dataset.paper;
    if (id && st[id]) sel.value = st[id]; else if (h && h.dataset.status) sel.value = h.dataset.status;
    sel.addEventListener("change", function () {
      st[id] = sel.value; save(st);
      document.querySelectorAll('[data-paper="' + id + '"] [data-status-sel]').forEach(function (o) { o.value = sel.value; });
      if (h) h.dataset.status = sel.value;
    });
  });

  // library index: the sidebar picks one big category, small topics narrow it down
  var rows = Array.prototype.slice.call(document.querySelectorAll(".prow"));
  var links = Array.prototype.slice.call(document.querySelectorAll("[data-area-link]"));
  if (rows.length) {
    var q = document.querySelector("[data-lib-q]"), empty = document.querySelector("[data-lib-empty]");
    var title = document.querySelector("[data-cur-title]"), desc = document.querySelector("[data-cur-desc]");
    var area = "all", subs = new Set();
    var known = links.map(function (a) { return a.dataset.areaLink; });
    function apply() {
      var t = (q.value || "").trim().toLowerCase(), n = 0;
      rows.forEach(function (r) {
        var ok = true;
        if (area !== "all" && r.dataset.areas.split(" ").indexOf(area) < 0) ok = false;
        if (ok && subs.size) { var rs = r.dataset.subs.split(" "); ok = Array.from(subs).some(function (s) { return rs.indexOf(s) >= 0; }); }
        if (ok && t && r.dataset.hay.indexOf(t) < 0) ok = false;
        r.hidden = !ok; if (ok) n++;
      });
      empty.hidden = n > 0;
      empty.textContent = t || subs.size ? "没有符合条件的论文。" : "这个大类下还没有精读过的论文。";
    }
    function setArea(id) {
      area = known.indexOf(id) >= 0 ? id : "all";
      subs.clear();
      links.forEach(function (a) {
        var on = a.dataset.areaLink === area;
        if (on) { a.setAttribute("aria-current", "true"); title.textContent = a.dataset.label; desc.textContent = a.dataset.desc || ""; }
        else a.removeAttribute("aria-current");
      });
      desc.hidden = !desc.textContent;
      document.querySelectorAll("[data-subset]").forEach(function (s) { s.hidden = s.dataset.subset !== area; });
      document.querySelectorAll("[data-sub]").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
      apply();
    }
    q.addEventListener("input", apply);
    links.forEach(function (a) {
      a.addEventListener("click", function (ev) {
        ev.preventDefault();
        history.replaceState(null, "", "#" + a.dataset.areaLink);
        setArea(a.dataset.areaLink);
      });
    });
    window.addEventListener("hashchange", function () { setArea(location.hash.slice(1)); });
    document.querySelectorAll("[data-sub]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.dataset.sub;
        if (subs.has(id)) subs.delete(id); else subs.add(id);
        b.setAttribute("aria-pressed", subs.has(id) ? "true" : "false");
        apply();
      });
    });
    setArea(location.hash.slice(1) || "all");
  }

  // paper page: table of contents in the sidebar, following the scroll position
  var tocBox = document.querySelector("[data-toc][hidden]"), tocNav = tocBox && tocBox.querySelector(".toc");
  if (tocNav) {
    var heads = Array.prototype.slice.call(document.querySelectorAll(".paper-page h2[data-toc], .pp-deep h3.dq, .pp-deep .q h4"));
    var items = heads.map(function (h, i) {
      if (!h.id) h.id = "sec-" + i;
      var a = document.createElement("a");
      a.href = "#" + h.id;
      a.textContent = h.textContent.replace(/^\d+\s*·\s*/, "");
      if (h.tagName !== "H2") a.className = "sub";
      tocNav.appendChild(a);
      return { h: h, a: a };
    });
    if (items.length) {
      tocBox.hidden = false;
      var ticking = false;
      function spy() {
        ticking = false;
        var cur = items[0];
        items.forEach(function (it) { if (it.h.getBoundingClientRect().top < 120) cur = it; });
        items.forEach(function (it) {
          if (it === cur) it.a.setAttribute("aria-current", "true"); else it.a.removeAttribute("aria-current");
        });
        var side = document.querySelector(".lib-side"); // keep the current entry visible inside the sidebar
        if (side && side.scrollHeight > side.clientHeight) {
          var top = cur.a.offsetTop - side.offsetTop;
          if (top < side.scrollTop + 40 || top > side.scrollTop + side.clientHeight - 60) side.scrollTop = top - side.clientHeight / 2;
        }
      }
      window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }, { passive: true });
      spy();
    }
  }
})();
