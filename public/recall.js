// 读完三问, its two look-backs (day 7 and day 30), and the Markdown export of everything written about a paper.
// The answers live in the paper's own notes list (kind "q" / "review"), so cloud save carries them like any note.
(function () {
  var PREFIX = "daily-brief-notes-", DAY = 86400000, ROUNDS = [7, 30];
  var QS = [["problem", "这篇要解决什么问题？"], ["idea", "关键的一招是什么？"], ["doubt", "我不信它哪里？"]];
  var root = document.body.dataset.root || "./";
  function load(key) { try { return JSON.parse(localStorage.getItem(PREFIX + key) || "[]"); } catch (e) { return []; } }
  function save(key, list) {
    try { localStorage.setItem(PREFIX + key, JSON.stringify(list)); } catch (e) {}
    dispatchEvent(new CustomEvent("daily-brief-notes-changed", { detail: { key: key } }));
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function md(d) { d = new Date(d); return (d.getMonth() + 1) + "月" + d.getDate() + "日"; }
  function ymd(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function bump(n) { var prev = Date.parse(n.editedAt || n.at) || 0; return new Date(Math.max(Date.now(), prev + 1)).toISOString(); }

  // what has been answered, which look-backs are done, and whether one is due now
  function state(list) {
    var qa = {}, revs = [], first = null;
    list.forEach(function (n) {
      if (!n || n.deleted) return;
      if (n.kind === "q" && n.text) { qa[n.q] = n; if (!first || n.at < first) first = n.at; }
      else if (n.kind === "review") revs.push(n);
    });
    var due = null, next = null;
    if (first) {
      var t0 = Date.parse(first), age = (Date.now() - t0) / DAY, done = {};
      revs.forEach(function (r) { done[r.round] = 1; });
      ROUNDS.forEach(function (r) { if (age >= r) due = done[r] ? null : r; else if (!next) next = new Date(t0 + r * DAY); });
    }
    revs.sort(function (a, b) { return a.at < b.at ? -1 : 1; });
    return { qa: qa, revs: revs, first: first, due: due, next: next };
  }

  var index = null;
  function getIndex() { // "<issue>:<card>" -> { t: title, s: short name, u: link, p: library id }
    if (!index) index = fetch(root + "notes-index.json").then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
    return index;
  }
  function markdownFor(key, m) {
    var list = load(key).filter(function (n) { return n && !n.deleted; }), s = state(list);
    var notes = list.filter(function (n) { return !n.kind && n.text; });
    if (!notes.length && !s.first && !s.revs.length) return "";
    m = m || {};
    var name = m.s || m.t || key, out = ["---", "type: source", "title: " + JSON.stringify(name + " 阅读笔记")];
    if (m.t) out.push("paper: " + JSON.stringify(m.t));
    if (m.u) out.push("url: " + JSON.stringify(m.u));
    out.push("issue: " + key.slice(0, 10), "exported: " + ymd(new Date()), "from: daily-brief", "tags:", "  - 论文笔记", "---", "", "# " + name + " · 阅读笔记", "");
    if (m.t) out.push(m.u ? "[" + m.t + "](" + m.u + ")" : m.t, "");
    if (s.first) {
      out.push("## 读完三问", "");
      QS.forEach(function (q) { if (s.qa[q[0]]) out.push("**" + q[1] + "**", "", s.qa[q[0]].text, ""); });
    }
    if (s.revs.length) {
      out.push("## 回看", "");
      s.revs.forEach(function (r) { out.push("- " + ymd(new Date(r.at)) + "（第 " + r.round + " 天）：" + (r.text || "没有补充").replace(/\n/g, "\n  ")); });
      out.push("");
    }
    if (notes.length) {
      out.push("## 边读边记", "");
      var by = {}, order = [];
      notes.forEach(function (n) { if (!by[n.heading]) { by[n.heading] = []; order.push(n.heading); } by[n.heading].push(n); });
      order.forEach(function (h) {
        out.push("### " + h, "");
        by[h].forEach(function (n) { out.push("- " + (n.page ? "（原文第 " + n.page + " 页）" : "") + n.text.replace(/\n/g, "\n  ")); });
        out.push("");
      });
    }
    return out.join("\n");
  }
  window.dailyBriefNotesMarkdown = function (key, meta) { return markdownFor(key, meta); };
  function fileName(m, key) { return ((m && (m.s || m.t)) || key).replace(/[\\/:*?"<>|#^\[\]]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) + " 阅读笔记.md"; }
  function download(name, text) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/markdown;charset=utf-8" }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  // the three questions under one paper
  function mount(box, key) {
    var body = box.querySelector("[data-rc-body]"), editing = false, revealed = false;
    function say(t) { var m = box.querySelector(".rc-msg"); if (m) m.textContent = t; }
    function draw() {
      var s = state(load(key)), has = !!s.first, h = "";
      if (!has || editing) {
        h += '<p class="rc-hint">合上原文，用自己的话写，一两句就够。写完后第 7 天和第 30 天，首页会叫你回来看一眼。</p>' +
          QS.map(function (q) {
            return '<label class="rc-q"><span>' + q[1] + '</span><textarea rows="2" data-rc-q="' + q[0] + '">' + esc((s.qa[q[0]] || {}).text || "") + "</textarea></label>";
          }).join("") +
          '<div class="rc-row"><button type="button" class="rc-main" data-rc-save>保存</button>' +
          (editing ? '<button type="button" class="rc-link" data-rc-cancel>取消</button>' : "") + '<span class="rc-msg" aria-live="polite"></span></div>';
      } else if (s.due && !revealed) {
        h += '<p class="rc-due">读完 ' + s.due + " 天了。先别往下看，凭记忆把这三问过一遍。</p>" +
          '<ol class="rc-ask">' + QS.map(function (q) { return "<li>" + q[1] + "</li>"; }).join("") + "</ol>" +
          '<div class="rc-row"><button type="button" class="rc-main" data-rc-reveal>想好了，对照当时写的</button></div>';
      } else {
        h += '<dl class="rc-a">' + QS.map(function (q) { return s.qa[q[0]] ? "<dt>" + q[1] + "</dt><dd>" + esc(s.qa[q[0]].text) + "</dd>" : ""; }).join("") + "</dl>";
        if (s.due) {
          h += '<label class="rc-q"><span>和现在想的差在哪？（可不填）</span><textarea rows="2" data-rc-rev></textarea></label>' +
            '<div class="rc-row"><button type="button" class="rc-main" data-rc-done="' + s.due + '">回看完了</button></div>';
        }
        if (s.revs.length) {
          h += '<ul class="rc-revs">' + s.revs.map(function (r) {
            return "<li><b>" + md(r.at) + " 回看（第 " + r.round + " 天）</b>" + (r.text ? esc(r.text) : "没有补充") + "</li>";
          }).join("") + "</ul>";
        }
        h += '<p class="rc-foot"><span>写于 ' + md(s.first) + (s.next && !s.due ? "，" + md(s.next) + " 回看" : "") + "</span>" +
          '<button type="button" class="rc-link" data-rc-edit>修改</button>' +
          '<button type="button" class="rc-link" data-rc-export>下载这篇的笔记</button><span class="rc-msg" aria-live="polite"></span></p>';
      }
      body.innerHTML = h;
    }
    box.addEventListener("click", function (ev) {
      var t = ev.target;
      if (t.closest("[data-rc-save]")) {
        var list = load(key), now = new Date().toISOString(), any = false;
        var vals = {};
        box.querySelectorAll("[data-rc-q]").forEach(function (ta) { vals[ta.dataset.rcQ] = ta.value.trim(); if (vals[ta.dataset.rcQ]) any = true; });
        if (!any) { say("至少写一条"); return; }
        QS.forEach(function (q) {
          var text = vals[q[0]], old = list.filter(function (n) { return n.id === "q-" + q[0]; })[0];
          if (old) {
            if (old.text === text && !old.deleted) return;
            old.text = text; old.deleted = !text; old.editedAt = bump(old);
          } else if (text) list.push({ id: "q-" + q[0], kind: "q", q: q[0], heading: "读完三问", text: text, at: now });
        });
        editing = false; revealed = true; save(key, list); draw(); say("已保存");
      } else if (t.closest("[data-rc-cancel]")) { editing = false; draw(); }
      else if (t.closest("[data-rc-edit]")) { editing = true; draw(); }
      else if (t.closest("[data-rc-reveal]")) { revealed = true; draw(); }
      else if (t.closest("[data-rc-done]")) {
        var round = +t.closest("[data-rc-done]").dataset.rcDone, l2 = load(key).filter(function (n) { return n.id !== "rv-" + round; });
        l2.push({ id: "rv-" + round, kind: "review", round: round, heading: "回看", text: ((box.querySelector("[data-rc-rev]") || {}).value || "").trim(), at: new Date().toISOString() });
        save(key, l2); draw(); say("记下了");
      } else if (t.closest("[data-rc-export]")) {
        getIndex().then(function (idx) {
          var text = markdownFor(key, idx[key]);
          if (text) { download(fileName(idx[key], key), text); say("已下载，放进 Obsidian 就行"); }
        });
      }
    });
    addEventListener("daily-brief-synced", function () { if (!editing) draw(); });
    draw();
  }
  function shell(tag) {
    return "<" + tag + ">读完三问</" + tag + '><div data-rc-body></div>';
  }
  var page = document.querySelector(".paper-page[data-note-key]");
  if (page) {
    var slot = page.querySelector("[data-recall]");
    if (slot) { slot.insertAdjacentHTML("beforeend", '<div data-rc-body></div>'); mount(slot, page.dataset.noteKey); }
  } else {
    var issue = document.body.dataset.issue || "";
    document.querySelectorAll("#sec-papers [data-card].has-deep").forEach(function (card) {
      var detail = card.querySelector(":scope > .detail") || card.querySelector(".detail");
      if (!detail || !issue) return;
      var sec = document.createElement("section");
      sec.className = "recall"; sec.id = "recall-" + card.dataset.card; sec.innerHTML = shell("h3");
      detail.appendChild(sec);
      mount(sec, issue + ":" + card.dataset.card);
    });
  }

  // home: which papers are due for a look-back
  var dueBox = document.querySelector("[data-recall-due]");
  if (dueBox) {
    var due = [];
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k.indexOf(PREFIX) !== 0) continue;
      var s = state(load(k.slice(PREFIX.length)));
      if (s.due) due.push({ key: k.slice(PREFIX.length), round: s.due, first: s.first });
    }
    if (due.length) getIndex().then(function (idx) {
      due.sort(function (a, b) { return a.first < b.first ? -1 : 1; });
      dueBox.innerHTML = '<p class="rd-h">该回看了</p><ul>' + due.map(function (d) {
        var m = idx[d.key] || {}, parts = d.key.split(":");
        var href = m.p ? root + "papers/" + m.p + "/#recall" : root + parts[0] + "/#recall-" + parts[1];
        return '<li><a href="' + esc(href) + '">' + esc(m.s || m.t || d.key) + "</a><span>读完 " + d.round + " 天，花两分钟回想一遍</span></li>";
      }).join("") + "</ul>";
      dueBox.hidden = false;
    });
  }

  // library index: every paper's notes into one folder, one Markdown file each
  var allBtn = document.querySelector("[data-notes-export]");
  if (allBtn) {
    getIndex();
    var allMsg = document.querySelector("[data-notes-export-msg]");
    allBtn.addEventListener("click", function () {
      getIndex().then(function (idx) {
        var files = [], seen = {};
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (k.indexOf(PREFIX) !== 0) continue;
          var key = k.slice(PREFIX.length), text = markdownFor(key, idx[key]);
          if (!text) continue;
          var name = fileName(idx[key], key);
          if (seen[name]) name = name.replace(/\.md$/, " " + key.slice(0, 10) + ".md");
          seen[name] = 1; files.push({ name: name, text: text });
        }
        if (!files.length) { allMsg.textContent = "这台设备上还没有笔记"; return; }
        if (!window.showDirectoryPicker) {
          files.forEach(function (f, n) { setTimeout(function () { download(f.name, f.text); }, n * 250); });
          allMsg.textContent = "已下载 " + files.length + " 个文件，放进 Obsidian 就行";
          return;
        }
        window.showDirectoryPicker({ mode: "readwrite" }).then(function (dir) {
          return files.reduce(function (p, f) {
            return p.then(function () { return dir.getFileHandle(f.name, { create: true }); })
              .then(function (h) { return h.createWritable(); })
              .then(function (w) { return w.write(f.text).then(function () { return w.close(); }); });
          }, Promise.resolve()).then(function () { allMsg.textContent = "已写入 " + files.length + " 个文件到「" + dir.name + "」"; });
        }).catch(function (err) { if (!err || err.name !== "AbortError") allMsg.textContent = "没写成功：" + ((err && err.message) || "未知原因"); });
      });
    });
  }
})();
