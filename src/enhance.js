// Visual candidates: a preview-only style switcher, plus the interactions the candidates share.
(function () {
  var root = document.documentElement;
  var KEY = "db-theme";
  var THEMES = [["orig", "原版"], ["v2", "新版"]];
  var cur = root.dataset.theme || "orig";

  var sw = document.createElement("div");
  sw.className = "theme-sw";
  sw.setAttribute("role", "group");
  sw.setAttribute("aria-label", "切换视觉候选");
  sw.innerHTML = "<span>对比</span>" + THEMES.map(function (t) {
    return '<button type="button" data-th="' + t[0] + '" aria-pressed="' + (t[0] === cur) + '">' + t[1] + "</button>";
  }).join("");
  sw.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-th]");
    if (!b) return;
    try { localStorage.setItem(KEY, b.dataset.th); } catch (e) {}
    var u = new URL(location.href); u.searchParams.delete("theme");
    if (u.href !== location.href) location.replace(u.href); else location.reload();
  });
  // the old/new comparison switch is a local preview tool; it does not appear on the live site
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) document.body.appendChild(sw);
  if (cur === "orig") return; // the original look stays exactly as it is

  // reading progress
  var bar = document.createElement("div");
  bar.className = "read-bar";
  document.body.appendChild(bar);
  function onScroll() {
    var h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = "scaleX(" + (h > 0 ? Math.min(1, scrollY / h) : 0) + ")";
  }

  // section rail + read counter (issue pages)
  var sections = Array.prototype.slice.call(document.querySelectorAll('.section[id^="sec-"]'));
  var issue = document.body.dataset.issue || "";
  var railItems = [], prog = null;
  function readSet() { try { return new Set(JSON.parse(localStorage.getItem("daily-brief-read-" + issue) || "[]")); } catch (e) { return new Set(); } }
  function counts() {
    var read = readSet(), all = 0, done = 0;
    railItems.forEach(function (it) {
      var cards = it.sec.querySelectorAll("[data-card]"), n = 0;
      cards.forEach(function (c) { if (read.has(c.dataset.card)) n++; });
      all += cards.length; done += n;
      it.cnt.textContent = n + "/" + cards.length;
      it.a.classList.toggle("is-done", cards.length > 0 && n === cards.length);
    });
    if (prog) { prog.querySelector("b").textContent = done + " / " + all; prog.querySelector("i").style.transform = "scaleX(" + (all ? done / all : 0) + ")"; }
  }
  var sideNav = document.querySelector("[data-issue-nav]");
  if (sections.length && issue && sideNav) {
    sideNav.querySelectorAll("a[data-sec]").forEach(function (a) {
      var sec = document.getElementById("sec-" + a.dataset.sec);
      if (sec) railItems.push({ sec: sec, a: a, cnt: a.querySelector("small") });
    });
    prog = document.querySelector("[data-side-prog]");
    if (prog) prog.hidden = false;
    counts();
    document.addEventListener("click", function (ev) {
      if (ev.target.closest("[data-read],[data-expand],[data-jump]")) setTimeout(counts, 0);
    });
  } else if (sections.length && issue) {
    var rail = document.createElement("nav");
    rail.className = "rail";
    rail.setAttribute("aria-label", "本期栏目");
    sections.forEach(function (sec) {
      var key = sec.id.slice(4);
      var seg = document.querySelector('.filters [data-section="' + key + '"]');
      var label = seg ? seg.textContent.replace(/\s*\d+$/, "") : sec.querySelector("h2").textContent;
      var a = document.createElement("a");
      a.href = "#" + sec.id;
      a.innerHTML = '<span class="rl"></span><span class="rc"></span><span class="rd"></span>';
      a.querySelector(".rl").textContent = label;
      rail.appendChild(a);
      railItems.push({ sec: sec, a: a, cnt: a.querySelector(".rc") });
    });
    document.body.appendChild(rail);
    var filters = document.querySelector(".filters");
    if (filters) {
      prog = document.createElement("span");
      prog.className = "prog";
      prog.innerHTML = '已读 <b></b><span class="pt"><i></i></span>';
      filters.appendChild(prog);
    }
    counts();
    document.addEventListener("click", function (ev) {
      if (ev.target.closest("[data-read],[data-expand],[data-jump]")) setTimeout(counts, 0);
    });
  }
  function spy() {
    var curIt = null;
    railItems.forEach(function (it) { if (it.sec.getBoundingClientRect().top < innerHeight * 0.4) curIt = it; });
    railItems.forEach(function (it) { if (it === curIt) it.a.setAttribute("aria-current", "true"); else it.a.removeAttribute("aria-current"); });
  }
  var ticking = false;
  addEventListener("scroll", function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; onScroll(); spy(); });
  }, { passive: true });
  onScroll(); spy();

  // keyboard: J / K move between items, E expands, S stars, R marks read
  function visibleCards() { return Array.prototype.slice.call(document.querySelectorAll("[data-card]:not(.is-hidden)")); }
  document.addEventListener("keydown", function (ev) {
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test((ev.target.tagName || "")) || ev.target.isContentEditable) return;
    var lb = document.getElementById("lightbox");
    if (lb && lb.classList.contains("open")) return;
    var k = ev.key.toLowerCase(), list = visibleCards();
    if (!list.length) return;
    var cur = document.querySelector("[data-card].kb-focus:not(.is-hidden)"), i = list.indexOf(cur);
    if (k === "j" || k === "k") {
      if (i < 0) { // start from the first item on screen
        i = list.findIndex(function (c) { return c.getBoundingClientRect().bottom > 90; });
        if (i < 0) i = 0;
      } else i = Math.max(0, Math.min(list.length - 1, i + (k === "j" ? 1 : -1)));
      document.querySelectorAll(".kb-focus").forEach(function (c) { c.classList.remove("kb-focus"); });
      list[i].classList.add("kb-focus");
      scrollTo({ top: list[i].getBoundingClientRect().top + scrollY - 130, behavior: "smooth" });
      ev.preventDefault();
    } else if (cur && (k === "e" || k === "s" || k === "r")) {
      var btn = cur.querySelector(k === "e" ? "[data-expand]" : k === "s" ? "[data-star]" : "[data-read]");
      if (btn) btn.click();
      ev.preventDefault();
    }
  });
  if (sections.length) {
    var hint = document.createElement("div");
    hint.className = "kb-hint";
    hint.innerHTML = "<kbd>J</kbd><kbd>K</kbd> 上下条 <kbd>E</kbd> 展开 <kbd>S</kbd> 收藏 <kbd>R</kbd> 已读";
    document.body.appendChild(hint);
  }
})();
