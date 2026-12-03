(function () {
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
  var rows = Array.prototype.slice.call(document.querySelectorAll(".prow"));
  if (!rows.length) return;
  var q = document.querySelector("[data-lib-q]"), empty = document.querySelector("[data-lib-empty]");
  var area = "all", subs = new Set();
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
  }
  q.addEventListener("input", apply);
  document.querySelectorAll("[data-area]").forEach(function (b) {
    b.addEventListener("click", function () {
      area = b.dataset.area; subs.clear();
      document.querySelectorAll("[data-area]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      document.querySelectorAll("[data-subset]").forEach(function (s) { s.hidden = s.dataset.subset !== area; });
      document.querySelectorAll("[data-sub]").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
      apply();
    });
  });
  document.querySelectorAll("[data-sub]").forEach(function (b) {
    b.addEventListener("click", function () {
      var id = b.dataset.sub;
      if (subs.has(id)) subs.delete(id); else subs.add(id);
      b.setAttribute("aria-pressed", subs.has(id) ? "true" : "false");
      apply();
    });
  });
})();
