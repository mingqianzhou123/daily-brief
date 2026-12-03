// 精读计划: drag the embodied track into the order you want; the dates and the AI-foundation track follow.
// The order lives in this browser until it is handed to the bot, which writes it into library/reading-queue.json.
(function () {
  var el = document.getElementById("plan-data");
  if (!el) return;
  var D = JSON.parse(el.textContent);
  var ORDER = "daily-brief-plan-order", ADDED = "daily-brief-plan-added";
  var listEl = document.querySelector("[data-plan-list]"), schedEl = document.querySelector("[data-plan-sched]");
  var stateEl = document.querySelector("[data-plan-state]"), msgEl = document.querySelector("[data-plan-msg]");
  function get(k, d) { try { return JSON.parse(localStorage.getItem(k) || "null") || d; } catch (e) { return d; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function say(t) { msgEl.textContent = t; if (t) setTimeout(function () { if (msgEl.textContent === t) msgEl.textContent = ""; }, 3200); }

  var done = {}; D.papers.forEach(function (p) { done[p.id] = 1; });
  var founds = {}; D.foundations.forEach(function (f) { founds[f.id] = f; });
  var added = get(ADDED, []);
  function allItems() { var m = {}; D.items.concat(added).forEach(function (x) { m[x.id] = x; }); return m; }
  var repoOrder = D.items.map(function (x) { return x.id; }).filter(function (i) { return !done[i]; });
  function currentOrder() {
    var items = allItems(), saved = get(ORDER, null) || added.map(function (x) { return x.id; }).concat(repoOrder);
    var seq = saved.filter(function (i) { return items[i] && !done[i]; });
    Object.keys(items).forEach(function (i) { if (!done[i] && seq.indexOf(i) < 0) seq.push(i); });
    return seq;
  }
  var order = currentOrder();

  // the same rule as scripts/reading_plan.py
  function schedule(days) {
    var items = allItems(), read = D.papers.slice().sort(function (a, b) { return a.deepReadDate < b.deepReadDate ? -1 : 1; });
    var wanted = [];
    read.forEach(function (p) {
      var needs = (D.read || {})[p.id] || (items[p.id] || {}).needs || [];
      wanted = needs.map(function (n) { return [n, p.short]; }).concat(wanted);
    });
    var last = read[read.length - 1], taken = Object.assign({}, done), out = [];
    var day = last ? new Date(last.deepReadDate + "T00:00:00") : new Date();
    day.setDate(day.getDate() + 1);
    var track = last && founds[last.id] ? "embodied" : "foundation";
    function firstUnread(fid, seen) {
      if (seen.indexOf(fid) >= 0) return fid;
      var deps = founds[fid].needs || [];
      for (var i = 0; i < deps.length; i++) if (!taken[deps[i]]) return firstUnread(deps[i], seen.concat(fid));
      return fid;
    }
    function nextEmbodied() { for (var i = 0; i < order.length; i++) if (!taken[order[i]]) return items[order[i]]; return null; }
    for (var d = 0; d < days; d++) {
      var x = null, pick = null;
      if (track === "embodied") {
        x = nextEmbodied();
        if (x) { pick = { track: "embodied", because: "" }; wanted = (x.needs || []).map(function (n) { return [n, x.short]; }).concat(wanted); }
      }
      if (!pick) {
        var target = null;
        for (var i = 0; i < wanted.length; i++) if (founds[wanted[i][0]] && !taken[wanted[i][0]]) { target = wanted[i]; break; }
        var fid = null, because = "按清单顺序";
        if (target) {
          fid = firstUnread(target[0], []);
          because = fid === target[0] ? target[1] + " 用到" : target[1] + " 用到 " + founds[target[0]].short + "，先读它的前置";
        } else for (var k = 0; k < D.foundations.length; k++) if (!taken[D.foundations[k].id]) { fid = D.foundations[k].id; break; }
        if (fid) { x = founds[fid]; pick = { track: "foundation", because: because }; }
        else if (track === "foundation") { x = nextEmbodied(); if (x) pick = { track: "embodied", because: "" }; }
      }
      if (!pick) break;
      taken[x.id] = 1;
      out.push({ date: new Date(day), track: pick.track, because: pick.because, x: x });
      day.setDate(day.getDate() + 1);
      track = track === "embodied" ? "foundation" : "embodied";
    }
    return out;
  }

  var WD = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  function render() {
    var items = allItems(), sched = schedule(14), when = {};
    sched.forEach(function (r) { if (r.track === "embodied") when[r.x.id] = r.date; });
    listEl.innerHTML = order.map(function (id, i) {
      var x = items[id], d = when[id];
      var needs = (x.needs || []).map(function (n) { return founds[n] ? '<span class="pn' + (done[n] ? " is-done" : "") + '">' + esc(founds[n].short) + "</span>" : ""; }).join("");
      return '<li draggable="true" data-id="' + esc(id) + '"><span class="pl-h" aria-hidden="true"></span>' +
        '<div class="pl-b"><p class="pl-s">' + (x.core ? '<span class="pl-core">核心</span>' : "") + esc((D.stages || {})[x.stage] || (x.stage ? x.stage : "你加的")) + "</p>" +
        '<p class="pl-t"><b>' + esc(x.short) + "</b>" +
        (x.url ? '<a href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">' + esc(x.title) + "</a>" : "<span>" + esc(x.title) + "</span>") + "</p>" +
        (x.why ? '<p class="pl-w">' + esc(x.why) + "</p>" : "") +
        '<p class="pl-n">' + (d ? '<span class="pl-d">' + (d.getMonth() + 1) + "月" + d.getDate() + "日</span>" : '<span class="pl-d is-later">两周后</span>') +
        (needs ? '<span class="pl-nl">用到</span>' + needs : "") + "</p></div>" +
        '<div class="pl-m"><button type="button" data-mv="top" aria-label="置顶" title="置顶"' + (i === 0 ? " disabled" : "") + ">⤒</button>" +
        '<button type="button" data-mv="up" aria-label="上移" title="上移"' + (i === 0 ? " disabled" : "") + ">↑</button>" +
        '<button type="button" data-mv="down" aria-label="下移" title="下移"' + (i === order.length - 1 ? " disabled" : "") + ">↓</button></div></li>";
    }).join("");
    schedEl.innerHTML = sched.map(function (r) {
      return '<li class="is-' + r.track + '"><span class="ps-d">' + (r.date.getMonth() + 1) + "月" + r.date.getDate() + "日 <i>" + WD[r.date.getDay()] + "</i></span>" +
        '<span class="ps-t">' + (r.track === "foundation" ? "基础" : "具身") + "</span>" +
        '<span class="ps-n"><b>' + esc(r.x.short) + "</b>" + (r.because ? "<em>" + esc(r.because) + "</em>" : "") + "</span></li>";
    }).join("");
    // when would the core set, and everything, be finished at one deep read a day?
    var all = schedule(400), lastCore = null, lastAny = all.length ? all[all.length - 1].date : null;
    all.forEach(function (r) { if (r.track === "embodied" && r.x.core) lastCore = r.date; });
    function md(d) { return (d.getMonth() + 1) + "月" + d.getDate() + "日"; }
    var nCore = order.filter(function (i) { return items[i].core; }).length;
    document.querySelector("[data-plan-eta]").textContent = lastAny
      ? "按现在的顺序、每天一篇：" + (lastCore ? "核心 " + nCore + " 篇在 " + md(lastCore) + " 读完，" : "") + "全部（含 AI 基础）在 " + md(lastAny) + " 读完。"
      : "计划里的论文都读完了。";
    var changed = added.length || order.join("|") !== repoOrder.join("|");
    stateEl.textContent = changed ? "顺序改过了，还没交给 grokbot" : "和已生效的顺序一致";
    stateEl.classList.toggle("is-changed", !!changed);
  }
  function commit() { put(ORDER, order); render(); }
  function move(id, to) {
    var i = order.indexOf(id);
    if (i < 0) return;
    order.splice(i, 1);
    order.splice(Math.max(0, Math.min(order.length, to)), 0, id);
    commit();
  }

  listEl.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-mv]");
    if (!b) return;
    var id = b.closest("li").dataset.id, i = order.indexOf(id);
    move(id, b.dataset.mv === "top" ? 0 : b.dataset.mv === "up" ? i - 1 : i + 1);
  });
  var dragId = null;
  listEl.addEventListener("dragstart", function (ev) {
    var li = ev.target.closest("li"); if (!li) return;
    dragId = li.dataset.id; li.classList.add("is-drag");
    ev.dataTransfer.effectAllowed = "move"; ev.dataTransfer.setData("text/plain", dragId);
  });
  listEl.addEventListener("dragover", function (ev) {
    if (!dragId) return;
    ev.preventDefault();
    var li = ev.target.closest("li");
    listEl.querySelectorAll(".drop-above,.drop-below").forEach(function (x) { x.classList.remove("drop-above", "drop-below"); });
    if (!li || li.dataset.id === dragId) return;
    var r = li.getBoundingClientRect();
    li.classList.add(ev.clientY < r.top + r.height / 2 ? "drop-above" : "drop-below");
  });
  listEl.addEventListener("drop", function (ev) {
    if (!dragId) return;
    ev.preventDefault();
    var li = ev.target.closest("li");
    if (li && li.dataset.id !== dragId) {
      var r = li.getBoundingClientRect(), after = ev.clientY >= r.top + r.height / 2;
      var from = order.indexOf(dragId);
      order.splice(from, 1);
      var to = order.indexOf(li.dataset.id) + (after ? 1 : 0);
      order.splice(to, 0, dragId);
      put(ORDER, order);
    }
    dragId = null; render();
  });
  listEl.addEventListener("dragend", function () { dragId = null; render(); });

  document.querySelector("[data-plan-add]").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var f = ev.target, title = f.title.value.trim(), url = f.url.value.trim();
    if (!title || !/^https?:\/\//.test(url)) { say("论文名和以 http 开头的链接都要填"); return; }
    var id = "add-" + Date.now().toString(36);
    added.push({ id: id, short: title.length > 28 ? title.slice(0, 28) + "…" : title, title: title, url: url, why: "你加的", needs: [] });
    put(ADDED, added);
    order.unshift(id); f.reset(); commit(); say("已加到最前");
  });
  document.querySelector("[data-plan-reset]").addEventListener("click", function () {
    if (!window.confirm("放弃你在这台设备上改的顺序和新加的论文，恢复成已生效的顺序？")) return;
    localStorage.removeItem(ORDER); localStorage.removeItem(ADDED);
    added = []; order = currentOrder(); render(); say("已恢复");
  });
  document.querySelector("[data-plan-copy]").addEventListener("click", function () {
    var items = allItems();
    var data = { type: "reading-order", order: order, titles: order.map(function (i) { return items[i].short; }),
      added: added.map(function (x) { return x.mapId ? { id: x.id, title: x.title, url: x.url, mapId: x.mapId } : { id: x.id, title: x.title, url: x.url }; }) };
    var text = "请把 library/reading-queue.json 里 items 的顺序改成下面这样（added 里的是新加的论文，请补全 id、short、why、needs 后放到对应位置；带 mapId 的是从知识图谱加的，正式 id 就用 mapId），然后照常发布。规则见 docs/grokbot-interface.md 第 7.6 节。\n\n" + JSON.stringify(data, null, 1);
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { say("已复制，粘贴给 grokbot 就行"); }, function () {
      window.prompt("自动复制失败，请手动复制下面的内容：", text);
    });
  });
  render();
})();
