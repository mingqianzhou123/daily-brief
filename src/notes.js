// Reading notes, for every paper on the page (the deep read and the skim papers alike). Stored in this
// browser, keyed by "<issue>:<card id>", so an issue page and the library paper page share the same notes.
// Each paper carries its own 记笔记 / 对照原文 buttons; one drawer serves whichever paper is being annotated.
(function () {
  var PREFIX = "daily-brief-notes-";
  function load(key) { try { return JSON.parse(localStorage.getItem(PREFIX + key) || "[]"); } catch (e) { return []; } }
  function save(key, list) { try { localStorage.setItem(PREFIX + key, JSON.stringify(list)); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function when(iso) {
    var d = new Date(iso);
    return (d.getMonth() + 1) + "月" + d.getDate() + "日 " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }
  // notes with a kind (读完三问 answers and look-backs) are shown by recall.js, not in the drawer
  function liveOf(key) { return load(key).filter(function (n) { return !n.deleted && !n.kind; }); }
  function arxivIn(scope) { // the paper's own arXiv id: the first arXiv link of its link list
    if (!scope) return null;
    var a = Array.prototype.filter.call(scope.querySelectorAll("a"), function (x) { return /arxiv\.org\/(abs|pdf)\//.test(x.href); })[0];
    var m = a && a.href.match(/arxiv\.org\/(?:abs|pdf)\/([0-9]{4}\.[0-9]{4,5})/);
    return m ? m[1] : null;
  }

  // library index: how many notes each paper has
  document.querySelectorAll("[data-note-count]").forEach(function (el) {
    var n = liveOf(el.dataset.noteCount).length;
    if (n) { el.textContent = n + " 条笔记"; el.hidden = false; }
  });

  // every paper on this page
  var page = document.querySelector(".paper-page[data-note-key]");
  var issue = document.body.dataset.issue || "";
  var papers = [];
  function heads(card) {
    var hs = card ? Array.prototype.slice.call(card.querySelectorAll(".deep h3.dq, .q h4")) : [];
    hs.forEach(function (h, i) { if (!h.id) h.id = "sec-" + (card.dataset.card || "p") + "-" + i; h._nm = h.textContent.trim(); });
    return hs;
  }
  if (page) {
    var pc = page.querySelector(".pp-deep .card");
    papers.push({ el: page, card: pc, key: page.dataset.noteKey, title: page.dataset.noteTitle, paperId: page.dataset.paper,
      arxiv: arxivIn(page.querySelector(".pp-actions")), heads: heads(pc), bar: page.querySelector(".pp-actions") });
  } else {
    document.querySelectorAll("#sec-papers [data-card]").forEach(function (card) {
      var links = card.querySelectorAll(".links");
      papers.push({ el: card, card: card, key: issue + ":" + card.dataset.card, title: (card.querySelector(".title") || {}).textContent || "",
        paperId: "", arxiv: arxivIn(links[links.length - 1]), heads: heads(card), bar: card.querySelector(".actions") });
    });
  }
  if (!papers.length) return;
  function paperOf(node) { for (var i = 0; i < papers.length; i++) if (papers[i].el.contains(node)) return papers[i]; return null; }

  // buttons on each paper
  function buttons(p, cls) {
    var h = '<button type="button" class="' + cls + '" data-note-open>记笔记</button>';
    if (p.arxiv) h += '<button type="button" class="' + cls + '" data-pdf-open>对照原文</button>';
    return h;
  }
  papers.forEach(function (p) {
    if (p.bar) p.bar.insertAdjacentHTML("beforeend", buttons(p, page ? "btn pa-btn" : "pa-btn"));
    // the deep read gets a rail beside it: the same two buttons plus an outline that follows the scroll
    var detail = !page && p.card.classList.contains("has-deep") ? p.card.querySelector(":scope > .detail") : null;
    if (detail && p.heads.length) {
      var rail = document.createElement("aside");
      rail.className = "deep-rail";
      rail.innerHTML = '<p class="dr-k">今日精读</p><p class="dr-t">' + esc(p.title) + '</p><div class="dr-b">' + buttons(p, "pa-btn") + "</div>" +
        '<p class="dr-k dr-toc-h">本文目录</p><nav class="dr-toc">' + p.heads.map(function (h) { return '<a href="#' + h.id + '">' + esc(h._nm) + "</a>"; }).join("") + "</nav>";
      detail.appendChild(rail);
      p.toc = Array.prototype.slice.call(rail.querySelectorAll(".dr-toc a"));
    }
  });

  var WHOLE = "整篇";
  var cur = null, all = [], notes = [], editing = null, forced = false, curSec = { name: WHOLE, id: "" };
  var drawer = document.createElement("aside");
  drawer.className = "notes-drawer"; drawer.setAttribute("aria-label", "阅读笔记"); drawer.hidden = true;
  drawer.innerHTML =
    '<header><div><p class="nd-k">阅读笔记</p><h2></h2></div><button type="button" class="nd-close" aria-label="收起笔记">收起</button></header>' +
    '<div class="nd-compose"><p class="nd-where">记在：<b></b><button type="button" class="nd-whole">改记在整篇</button></p>' +
    '<textarea rows="4" placeholder="读到这里想到什么，直接写。⌘ + 回车保存。"></textarea>' +
    '<label class="nd-page">这条对应原文第 <input type="number" min="1" inputmode="numeric" aria-label="原文页码"> 页（可不填）</label>' +
    '<div class="nd-row"><button type="button" class="nd-save">保存</button><button type="button" class="nd-cancel" hidden>取消修改</button><span class="nd-msg" aria-live="polite"></span></div></div>' +
    '<div class="nd-list"></div>' +
    '<footer><button type="button" class="nd-copy">读完了，复制给 grokbot 总结</button><button type="button" class="nd-md">复制成 Markdown</button></footer>';
  document.body.appendChild(drawer);
  var ta = drawer.querySelector("textarea"), whereB = drawer.querySelector(".nd-where b"), listEl = drawer.querySelector(".nd-list");
  var msg = drawer.querySelector(".nd-msg"), cancelBtn = drawer.querySelector(".nd-cancel"), wholeBtn = drawer.querySelector(".nd-whole");
  var pageIn = drawer.querySelector(".nd-page input");
  function pageNo() { var n = parseInt(pageIn.value, 10); return n > 0 ? n : null; }
  // an edit or deletion must always count as newer than the note it changes, even if another device's clock ran ahead
  function bump(n) { var prev = Date.parse(n.editedAt || n.at) || 0; return new Date(Math.max(Date.now(), prev + 1)).toISOString(); }
  function say(t) { msg.textContent = t; if (t) setTimeout(function () { if (msg.textContent === t) msg.textContent = ""; }, 2600); }

  function currentSection() {
    if (!cur || !cur.card || !cur.heads.length) return { name: WHOLE, id: "" };
    var here = null;
    cur.heads.forEach(function (h) { if (h.getBoundingClientRect().top < innerHeight * 0.45) here = h; });
    var r = cur.card.getBoundingClientRect();
    if (!here || r.bottom < 0 || r.top > innerHeight) return { name: WHOLE, id: "" };
    return { name: here._nm, id: here.id };
  }
  function syncWhere() {
    if (editing) return;
    curSec = forced ? { name: WHOLE, id: "" } : currentSection();
    whereB.textContent = curSec.name;
    wholeBtn.hidden = curSec.name === WHOLE;
  }
  function groupsOf(list) { var g = {}; list.forEach(function (n) { (g[n.heading] = g[n.heading] || []).push(n); }); return g; }

  // counts on every paper's buttons, and a badge beside each heading that has notes
  function refreshMarks() {
    papers.forEach(function (p) {
      var list = liveOf(p.key), g = groupsOf(list);
      p.el.querySelectorAll("[data-note-open]").forEach(function (b) {
        b.textContent = list.length ? "笔记 " + list.length : "记笔记";
        b.classList.toggle("has-notes", list.length > 0);
      });
      p.heads.forEach(function (h) {
        var n = (g[h._nm] || []).length, b = h.querySelector(".note-badge");
        if (b) b.remove();
        if (n) { b = document.createElement("button"); b.type = "button"; b.className = "note-badge"; b.textContent = n + " 条笔记"; h.appendChild(b); }
      });
    });
  }
  function render() {
    notes = all.filter(function (n) { return !n.deleted && !n.kind; });
    var order = [WHOLE].concat(cur.heads.map(function (h) { return h._nm; }));
    var groups = groupsOf(notes);
    var names = Object.keys(groups).sort(function (a, b) { return (order.indexOf(a) + 1 || 999) - (order.indexOf(b) + 1 || 999); });
    function block(n, withTools) {
      return '<div class="note" data-note="' + n.id + '"><p>' + esc(n.text) + '</p><div class="note-meta"><span>' + when(n.at) + "</span>" +
        (n.page ? '<button type="button" data-note-page="' + n.page + '">原文第 ' + n.page + " 页</button>" : "") +
        (withTools ? '<button type="button" data-note-edit>修改</button><button type="button" data-note-del>删除</button>' : "") + "</div></div>";
    }
    function html(withTools) {
      return names.map(function (name) {
        var h = cur.heads.filter(function (x) { return x._nm === name; })[0];
        var head = h ? '<a href="#' + h.id + '">' + esc(name) + "</a>" : esc(name);
        return '<section class="note-group"><h3>' + head + "</h3>" + groups[name].map(function (n) { return block(n, withTools); }).join("") + "</section>";
      }).join("");
    }
    listEl.innerHTML = notes.length ? html(true) : '<p class="nd-empty">这篇还没有笔记。边读边记，精读会按小节自动归好。</p>';
    var mine = document.querySelector("[data-mynotes]");
    if (mine) { mine.hidden = !notes.length; mine.querySelector("[data-mynotes-list]").innerHTML = html(false); }
    refreshMarks();
  }
  function use(p) {
    if (cur === p) return;
    cur = p; all = load(p.key); editing = null; forced = false;
    ta.value = ""; pageIn.value = ""; cancelBtn.hidden = true;
    drawer.querySelector("h2").textContent = p.title;
    render();
  }
  function inView() { // the paper under the middle of the screen, else the nearest one
    var mid = innerHeight / 2, best = papers[0], bestD = Infinity;
    papers.forEach(function (p) {
      var r = p.el.getBoundingClientRect(), d = r.top <= mid && r.bottom >= mid ? 0 : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid));
      if (d < bestD) { bestD = d; best = p; }
    });
    return best;
  }
  function open(p, focus) { use(p); drawer.hidden = false; document.documentElement.classList.add("notes-open"); syncWhere(); if (focus) ta.focus(); }
  function close() { drawer.hidden = true; document.documentElement.classList.remove("notes-open"); }
  function commit() {
    var text = ta.value.trim();
    if (!text) { say("先写点什么"); return; }
    if (editing) {
      all.forEach(function (n) { if (n.id === editing) { n.text = text; n.page = pageNo(); n.editedAt = bump(n); } });
      editing = null; cancelBtn.hidden = true;
    } else {
      all.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), heading: curSec.name, text: text, page: pageNo(), at: new Date().toISOString() });
    }
    save(cur.key, all); ta.value = ""; pageIn.value = ""; render(); syncWhere(); say("已保存");
  }
  function payloadText() {
    var data = { type: "finish-reading", paperId: cur.paperId || null, issue: cur.key.split(":")[0], anchor: cur.key.split(":")[1], title: cur.title,
      notes: notes.map(function (n) { var o = { heading: n.heading, text: n.text, at: n.at }; if (n.page) o.page = n.page; return o; }) };
    var qa = {};
    all.forEach(function (n) { if (!n.deleted && n.kind === "q" && n.text) qa[n.q] = n.text; });
    if (Object.keys(qa).length) data.threeQuestions = qa;
    return "我读完了《" + cur.title + "》，请按 docs/grokbot-interface.md 第 3 节，根据下面的笔记给这篇写存档卡片（card），写进 library/papers.json 后照常发布。\n\n" +
      JSON.stringify(data, null, 1);
  }
  function markdown() {
    if (window.dailyBriefNotesMarkdown) return window.dailyBriefNotesMarkdown(cur.key, { s: cur.title });
    var out = "# " + cur.title + " · 我的笔记\n", by = groupsOf(notes);
    Object.keys(by).forEach(function (h) { out += "\n## " + h + "\n\n" + by[h].map(function (n) { return "- " + (n.page ? "（原文第 " + n.page + " 页）" : "") + n.text.replace(/\n/g, "\n  "); }).join("\n") + "\n"; });
    return out;
  }
  function copy(text, ok) {
    if (!notes.length) { say("还没有笔记可以复制"); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { say(ok); }, function () {
      ta.value = text; ta.select(); say("自动复制失败，内容已放进输入框，请手动复制");
    });
  }
  function openPdf(p, pageNum) {
    if (!p || !p.arxiv) return;
    dispatchEvent(new CustomEvent("daily-brief-pdf-open", { detail: { arxiv: p.arxiv, title: p.title, page: pageNum || null } }));
  }

  drawer.querySelector(".nd-close").addEventListener("click", close);
  drawer.querySelector(".nd-save").addEventListener("click", commit);
  wholeBtn.addEventListener("click", function () { forced = true; syncWhere(); ta.focus(); });
  cancelBtn.addEventListener("click", function () { editing = null; ta.value = ""; pageIn.value = ""; cancelBtn.hidden = true; syncWhere(); });
  drawer.querySelector(".nd-copy").addEventListener("click", function () { copy(payloadText(), "已复制，粘贴给 grokbot 就行"); });
  drawer.querySelector(".nd-md").addEventListener("click", function () { copy(markdown(), "已复制 Markdown"); });
  ta.addEventListener("keydown", function (ev) { if (ev.key === "Enter" && (ev.metaKey || ev.ctrlKey)) { ev.preventDefault(); commit(); } });
  listEl.addEventListener("click", function (ev) {
    var holder = ev.target.closest("[data-note]");
    if (!holder) return;
    var id = holder.dataset.note;
    if (ev.target.closest("[data-note-del]")) {
      all.forEach(function (n) { if (n.id === id) { n.deleted = true; n.text = ""; n.editedAt = bump(n); } });
      if (editing === id) { editing = null; ta.value = ""; cancelBtn.hidden = true; }
      save(cur.key, all); render(); say("已删除");
    } else if (ev.target.closest("[data-note-edit]")) {
      var n = notes.filter(function (x) { return x.id === id; })[0];
      editing = id; ta.value = n.text; pageIn.value = n.page || ""; whereB.textContent = n.heading; wholeBtn.hidden = true; cancelBtn.hidden = false; ta.focus();
    }
  });
  document.addEventListener("click", function (ev) {
    var t = ev.target;
    if (t.closest("[data-note-open]")) { ev.preventDefault(); forced = false; open(paperOf(t) || inView(), true); }
    else if (t.closest("[data-pdf-open]")) { ev.preventDefault(); openPdf(paperOf(t) || inView()); }
    else if (t.closest(".note-badge")) { ev.preventDefault(); open(paperOf(t) || inView(), false); }
    else if (t.closest("[data-note-page]")) openPdf(cur || inView(), t.closest("[data-note-page]").dataset.notePage);
  });
  // the original-paper pane can ask for the notes of the paper it shows
  addEventListener("daily-brief-note-open", function (ev) {
    var p = papers.filter(function (x) { return x.arxiv && x.arxiv === (ev.detail || {}).arxiv; })[0];
    open(p || inView(), true);
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (ev.key === "Escape" && !drawer.hidden) { close(); return; }
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName || "")) return;
    if (ev.key.toLowerCase() === "n") { ev.preventDefault(); forced = false; open(inView(), true); }
  });
  var tick = false;
  function onScroll() {
    tick = false;
    if (!drawer.hidden && !forced) syncWhere();
    papers.forEach(function (p) { // the outline beside the deep read follows the scroll
      if (!p.toc) return;
      var on = 0;
      p.heads.forEach(function (h, i) { if (h.getBoundingClientRect().top < 130) on = i; });
      p.toc.forEach(function (a, i) { if (i === on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    });
  }
  addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener("daily-brief-synced", function () { if (cur && !editing) { all = load(cur.key); render(); } else refreshMarks(); });
  // recall.js wrote into the same list: take its copy, or the next save here would drop what it added
  addEventListener("daily-brief-notes-changed", function (ev) { if (cur && cur.key === (ev.detail || {}).key) { all = load(cur.key); render(); } });
  refreshMarks(); onScroll();
  if (page) use(papers[0]); // the library page shows its notes in the page itself
})();
