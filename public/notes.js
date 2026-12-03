// Reading notes for a deep read. Stored in this browser, keyed by "<issue>:<card id>", so the issue page and
// the library paper page share the same notes. A drawer on the right holds the composer and the list.
(function () {
  var PREFIX = "daily-brief-notes-";
  function load(key) { try { return JSON.parse(localStorage.getItem(PREFIX + key) || "[]"); } catch (e) { return []; } }
  function save(key, list) { try { localStorage.setItem(PREFIX + key, JSON.stringify(list)); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function when(iso) {
    var d = new Date(iso);
    return (d.getMonth() + 1) + "月" + d.getDate() + "日 " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }

  // library index: how many notes each paper has
  document.querySelectorAll("[data-note-count]").forEach(function (el) {
    var n = load(el.dataset.noteCount).filter(function (x) { return !x.deleted; }).length;
    if (n) { el.textContent = n + " 条笔记"; el.hidden = false; }
  });

  // which deep read is on this page?
  var page = document.querySelector(".paper-page[data-note-key]");
  var card = page ? page.querySelector(".pp-deep .card") : document.querySelector("#sec-papers .card.is-feature[data-card]");
  if (!card) return;
  var issue = document.body.dataset.issue || "";
  var key = page ? page.dataset.noteKey : issue + ":" + card.dataset.card;
  var title = page ? page.dataset.noteTitle : (card.querySelector(".title") || {}).textContent || "";
  var paperId = page ? page.dataset.paper : "";
  var heads = Array.prototype.slice.call(card.querySelectorAll(".deep h3.dq, .q h4"));
  heads.forEach(function (h, i) { if (!h.id) h.id = "note-sec-" + i; h._nm = h.textContent.trim(); }); // name taken before any badge is added
  var WHOLE = "整篇";
  var all = load(key), notes = [], editing = null; // `all` keeps deleted notes as tombstones so a deletion syncs
  // an edit or deletion must always count as newer than the note it changes, even if another device's clock ran ahead
  function bump(n) { var prev = Date.parse(n.editedAt || n.at) || 0; return new Date(Math.max(Date.now(), prev + 1)).toISOString(); }
  function live() { notes = all.filter(function (n) { return !n.deleted; }); }
  live();

  var fab = document.createElement("button");
  fab.type = "button"; fab.className = "notes-fab";
  var drawer = document.createElement("aside");
  drawer.className = "notes-drawer"; drawer.setAttribute("aria-label", "精读笔记"); drawer.hidden = true;
  drawer.innerHTML =
    '<header><div><p class="nd-k">精读笔记</p><h2></h2></div><button type="button" class="nd-close" aria-label="收起笔记">收起</button></header>' +
    '<div class="nd-compose"><p class="nd-where">记在：<b></b><button type="button" class="nd-whole">改记在整篇</button></p>' +
    '<textarea rows="4" placeholder="读到这里想到什么，直接写。⌘ + 回车保存。"></textarea>' +
    '<div class="nd-row"><button type="button" class="nd-save">保存</button><button type="button" class="nd-cancel" hidden>取消修改</button><span class="nd-msg" aria-live="polite"></span></div></div>' +
    '<div class="nd-list"></div>' +
    '<footer><button type="button" class="nd-copy">读完了，复制给 grokbot 总结</button><button type="button" class="nd-md">复制成 Markdown</button></footer>';
  document.body.appendChild(fab); document.body.appendChild(drawer);
  drawer.querySelector("h2").textContent = title;
  var ta = drawer.querySelector("textarea"), whereB = drawer.querySelector(".nd-where b"), listEl = drawer.querySelector(".nd-list");
  var msg = drawer.querySelector(".nd-msg"), cancelBtn = drawer.querySelector(".nd-cancel"), wholeBtn = drawer.querySelector(".nd-whole");
  var forced = false, curSec = WHOLE;

  function currentSection() {
    var cur = null;
    heads.forEach(function (h) { if (h.getBoundingClientRect().top < innerHeight * 0.45) cur = h; });
    var r = card.getBoundingClientRect();
    if (!cur || r.bottom < 0 || r.top > innerHeight) return { name: WHOLE, id: "" };
    return { name: cur._nm, id: cur.id };
  }
  function syncWhere() {
    if (editing) return;
    var s = forced ? { name: WHOLE, id: "" } : currentSection();
    curSec = s;
    whereB.textContent = s.name;
    wholeBtn.hidden = s.name === WHOLE;
  }
  function say(t) { msg.textContent = t; if (t) setTimeout(function () { if (msg.textContent === t) msg.textContent = ""; }, 2600); }

  function render() {
    live();
    fab.textContent = notes.length ? "笔记 " + notes.length : "记笔记";
    fab.classList.toggle("has-notes", notes.length > 0);
    var order = [WHOLE].concat(heads.map(function (h) { return h._nm; }));
    var groups = {};
    notes.forEach(function (n) { (groups[n.heading] = groups[n.heading] || []).push(n); });
    var names = Object.keys(groups).sort(function (a, b) { return (order.indexOf(a) + 1 || 999) - (order.indexOf(b) + 1 || 999); });
    function block(n, withTools) {
      return '<div class="note" data-note="' + n.id + '"><p>' + esc(n.text) + '</p><div class="note-meta"><span>' + when(n.at) + "</span>" +
        (withTools ? '<button type="button" data-note-edit>修改</button><button type="button" data-note-del>删除</button>' : "") + "</div></div>";
    }
    function html(withTools) {
      return names.map(function (name) {
        var h = heads.filter(function (x) { return x._nm === name; })[0];
        var head = h ? '<a href="#' + h.id + '">' + esc(name) + "</a>" : esc(name);
        return '<section class="note-group"><h3>' + head + "</h3>" + groups[name].map(function (n) { return block(n, withTools); }).join("") + "</section>";
      }).join("");
    }
    listEl.innerHTML = notes.length ? html(true) : '<p class="nd-empty">还没有笔记。边读边记，按小节自动归好。</p>';
    var mine = document.querySelector("[data-mynotes]");
    if (mine) {
      mine.hidden = !notes.length;
      mine.querySelector("[data-mynotes-list]").innerHTML = html(false);
    }
    heads.forEach(function (h) { // a small count beside each heading that has notes
      var n = (groups[h._nm] || []).length, b = h.querySelector(".note-badge");
      if (b) { b.remove(); }
      if (n) { b = document.createElement("button"); b.type = "button"; b.className = "note-badge"; b.textContent = n + " 条笔记"; h.appendChild(b); }
    });
  }
  function open(focus) { drawer.hidden = false; document.documentElement.classList.add("notes-open"); syncWhere(); if (focus) ta.focus(); }
  function close() { drawer.hidden = true; document.documentElement.classList.remove("notes-open"); }
  function commit() {
    var text = ta.value.trim();
    if (!text) { say("先写点什么"); return; }
    if (editing) {
      all.forEach(function (n) { if (n.id === editing) { n.text = text; n.editedAt = bump(n); } });
      editing = null; cancelBtn.hidden = true;
    } else {
      all.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), heading: curSec.name, text: text, at: new Date().toISOString() });
    }
    save(key, all); ta.value = ""; render(); syncWhere(); say("已保存");
  }
  function payloadText() {
    var data = { type: "finish-reading", paperId: paperId || null, issue: key.split(":")[0], anchor: key.split(":")[1], title: title,
      notes: notes.map(function (n) { return { heading: n.heading, text: n.text, at: n.at }; }) };
    return "我读完了《" + title + "》，请按 docs/grokbot-interface.md 第 3 节，根据下面的笔记给这篇写存档卡片（card），写进 library/papers.json 后照常发布。\n\n" +
      JSON.stringify(data, null, 1);
  }
  function markdown() {
    var out = "# " + title + " · 我的笔记\n";
    var by = {}; notes.forEach(function (n) { (by[n.heading] = by[n.heading] || []).push(n); });
    Object.keys(by).forEach(function (h) { out += "\n## " + h + "\n\n" + by[h].map(function (n) { return "- " + n.text.replace(/\n/g, "\n  "); }).join("\n") + "\n"; });
    return out;
  }
  function copy(text, ok) {
    if (!notes.length) { say("还没有笔记可以复制"); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { say(ok); }, function () {
      ta.value = text; ta.select(); say("自动复制失败，内容已放进输入框，请手动复制");
    });
  }

  fab.addEventListener("click", function () { if (drawer.hidden) open(true); else close(); });
  drawer.querySelector(".nd-close").addEventListener("click", close);
  drawer.querySelector(".nd-save").addEventListener("click", commit);
  wholeBtn.addEventListener("click", function () { forced = true; syncWhere(); ta.focus(); });
  cancelBtn.addEventListener("click", function () { editing = null; ta.value = ""; cancelBtn.hidden = true; syncWhere(); });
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
      save(key, all); render(); say("已删除");
    } else if (ev.target.closest("[data-note-edit]")) {
      var n = notes.filter(function (x) { return x.id === id; })[0];
      editing = id; ta.value = n.text; whereB.textContent = n.heading; wholeBtn.hidden = true; cancelBtn.hidden = false; ta.focus();
    }
  });
  document.addEventListener("click", function (ev) { if (ev.target.closest(".note-badge")) { ev.preventDefault(); open(false); } });
  document.addEventListener("keydown", function (ev) {
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (ev.key === "Escape" && !drawer.hidden) { close(); return; }
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName || "")) return;
    if (ev.key.toLowerCase() === "n") { ev.preventDefault(); forced = false; open(true); }
  });
  var tick = false;
  addEventListener("scroll", function () {
    if (tick || drawer.hidden) return; tick = true;
    requestAnimationFrame(function () { tick = false; if (!forced) syncWhere(); });
  }, { passive: true });
  addEventListener("daily-brief-synced", function () { if (!editing) { all = load(key); render(); } });
  render();
})();
