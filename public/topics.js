// Collections (选题库, 重要新闻库). Marks are shared with the issue pages through the same localStorage keys,
// so an item marked anywhere shows up here, and the other way round.
(function () {
  var root = document.querySelector("[data-coll]");
  var items = Array.prototype.slice.call(document.querySelectorAll("[data-tp]"));
  if (!root || !items.length) return;
  var q = document.querySelector("[data-tp-q]"), empty = document.querySelector("[data-tp-empty]");
  var views = document.querySelectorAll("[data-tp-view]"), kinds = document.querySelectorAll("[data-tp-kindf]");
  var days = document.querySelectorAll("[data-tp-day]");
  var view = root.dataset.defaultView || "all", kindf = "all";
  function key(issue) { return "daily-brief-star-" + issue; }
  function load(issue) { try { return new Set(JSON.parse(localStorage.getItem(key(issue)) || "[]")); } catch (e) { return new Set(); } }
  function save(issue, set) { try { localStorage.setItem(key(issue), JSON.stringify(Array.from(set))); } catch (e) {} }
  function starred(it) { return load(it.dataset.issue).has(it.dataset.id); }
  function setView(v) {
    view = v;
    views.forEach(function (x) { x.setAttribute("aria-pressed", x.dataset.tpView === v ? "true" : "false"); });
  }
  function apply() {
    var needle = (q.value || "").trim().toLowerCase(), n = 0, nStar = 0;
    items.forEach(function (it) {
      var st = starred(it);
      if (st) nStar++;
      it.querySelector("[data-tp-star]").setAttribute("aria-pressed", st ? "true" : "false");
      var ok = view === "starred" ? st : view === "all" ? true : it.dataset.kind === view;
      if (ok && kindf !== "all" && it.dataset.kind !== kindf) ok = false;
      if (ok && needle && it.textContent.toLowerCase().indexOf(needle) < 0) ok = false;
      it.hidden = !ok;
      if (ok) n++;
    });
    days.forEach(function (d) { d.hidden = !d.querySelector("[data-tp]:not([hidden])"); });
    empty.hidden = n > 0;
    empty.textContent = view === "starred" && !needle && kindf === "all" && !nStar
      ? (empty.dataset.emptyStarred || "这里还是空的。") : "没有符合条件的条目。";
    views.forEach(function (b) {
      if (b.dataset.tpView === "starred") b.textContent = (b.dataset.label || "我标记的") + (nStar ? " " + nStar : "");
    });
    return nStar;
  }
  views.forEach(function (b) { b.addEventListener("click", function () { setView(b.dataset.tpView); apply(); }); });
  kinds.forEach(function (b) {
    b.addEventListener("click", function () {
      kindf = b.dataset.tpKindf;
      kinds.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      apply();
    });
  });
  q.addEventListener("input", apply);
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-tp-star],[data-tp-expand]");
    if (!b) return;
    var it = b.closest("[data-tp]");
    if (b.hasAttribute("data-tp-star")) {
      var set = load(it.dataset.issue);
      if (set.has(it.dataset.id)) set.delete(it.dataset.id); else set.add(it.dataset.id);
      save(it.dataset.issue, set);
      apply();
    } else {
      var d = it.querySelector(".tp-detail");
      d.hidden = !d.hidden;
      it.classList.toggle("is-open", !d.hidden);
      b.setAttribute("aria-expanded", d.hidden ? "false" : "true");
    }
  });
  if (location.hash === "#starred") setView("starred");
  // a page that opens on "mine" falls back to the full list while nothing is marked yet
  if (!apply() && view === "starred" && root.dataset.fallbackView) { setView(root.dataset.fallbackView); apply(); }
})();
