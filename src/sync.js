// Cloud save: mirrors the reader's marks and notes (stars, read state, paper status, reading notes) to the
// daily-brief-sync worker so they survive a cleared browser and follow the reader across devices.
// Off until the reader enters the passphrase once on this device. Nothing is sent before that.
(function () {
  var url = document.body.dataset.syncUrl || "";
  var holder = document.querySelector(".datepick");
  if (!url || !holder) return;
  var PASS = "daily-brief-sync-pass", META = "daily-brief-sync-meta";
  var RE = /^daily-brief-(star|read|notes)-[0-9]{4}-[0-9]{2}-[0-9]{2}(:[A-Za-z0-9_-]{1,80})?$|^daily-brief-paper-status$/;
  var rawSet = Storage.prototype.setItem;
  var loadedAt = Date.now(), interacted = false, busy = false, again = false, timer = null;

  var chip = document.createElement("button");
  chip.type = "button"; chip.className = "sync-chip";
  holder.insertBefore(chip, holder.firstChild);
  function status(state, text, title) { chip.dataset.state = state; chip.textContent = text; chip.title = title || ""; }
  function hhmm() { var d = new Date(); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }

  function meta() { try { var m = JSON.parse(localStorage.getItem(META) || "{}"); return { since: m.since || 0, snap: m.snap || {} }; } catch (e) { return { since: 0, snap: {} }; } }
  function tracked() { var out = []; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (RE.test(k)) out.push(k); } return out; }
  function mergeNotes(aJson, bJson) { // same rule as the worker: per note, the newer edit wins
    var a = [], b = [];
    try { a = JSON.parse(aJson || "[]"); } catch (e) {}
    try { b = JSON.parse(bJson || "[]"); } catch (e) {}
    function stamp(n) { return n.editedAt || n.at || ""; }
    var by = {};
    a.concat(b).forEach(function (n) { if (n && typeof n.id === "string" && (!by[n.id] || stamp(n) > stamp(by[n.id]))) by[n.id] = n; });
    return JSON.stringify(Object.keys(by).map(function (k) { return by[k]; }).sort(function (x, y) { return (x.at || "").localeCompare(y.at || ""); }));
  }

  function sync(keepalive) {
    var pass = localStorage.getItem(PASS);
    if (!pass) { status("off", "开启云端保存", "笔记和标记现在只存在这台设备。点这里输入口令，开启云端保存。"); return; }
    if (busy) { again = true; return; }
    busy = true;
    var m = meta(), before = {}, changes = {};
    tracked().forEach(function (k) { before[k] = localStorage.getItem(k); if (m.snap[k] !== before[k]) changes[k] = { v: before[k] }; });
    status("busy", "保存中…");
    fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, keepalive: !!keepalive,
      body: JSON.stringify({ passphrase: pass, since: m.since, changes: changes }) })
      .then(function (r) {
        if (r.status === 401) { localStorage.removeItem(PASS); throw { msg: "口令不对，点这里重新输入", state: "off" }; }
        if (!r.ok) throw { msg: "保存失败，点这里重试", state: "err" };
        return r.json();
      })
      .then(function (res) {
        var touched = false;
        Object.keys(res.items).forEach(function (k) {
          if (!RE.test(k)) return;
          var remote = res.items[k].v, local = localStorage.getItem(k), final = remote;
          var changedMeanwhile = local !== (k in before ? before[k] : null);
          if (changedMeanwhile) final = k.indexOf("daily-brief-notes-") === 0 ? mergeNotes(local, remote) : local; // keep what was just done here
          if (local !== final) { rawSet.call(localStorage, k, final); touched = true; }
          m.snap[k] = remote;
        });
        m.since = res.now;
        rawSet.call(localStorage, META, JSON.stringify(m));
        status("ok", "已保存 " + hhmm(), "笔记和标记已保存到云端。点一下立即再同步。");
        if (touched) {
          window.dispatchEvent(new Event("daily-brief-synced"));
          var typing = /^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || "");
          if (!interacted && !typing && Date.now() - loadedAt < 6000 && !sessionStorage.getItem("db-sync-reloaded")) {
            sessionStorage.setItem("db-sync-reloaded", "1"); location.reload();
          } else status("new", "有其他设备的更新，点此刷新");
        }
      })
      .catch(function (err) { status((err && err.state) || "err", (err && err.msg) || "网络不通，点这里重试"); })
      .then(function () { busy = false; if (again) { again = false; schedule(500); } });
  }
  function schedule(ms) { clearTimeout(timer); timer = setTimeout(sync, ms == null ? 2500 : ms); }

  // any change to a tracked key schedules a save
  Storage.prototype.setItem = function (k, v) {
    rawSet.call(this, k, v);
    if (this === localStorage && RE.test(k)) schedule();
  };
  chip.addEventListener("click", function (ev) {
    if (chip.dataset.state === "new") { location.reload(); return; }
    if (!localStorage.getItem(PASS) || chip.dataset.state === "off") {
      var p = window.prompt("输入云端保存口令（只需一次，这台设备会记住）");
      if (!p) return;
      rawSet.call(localStorage, PASS, p.trim());
    } else if (ev.altKey) {
      if (window.confirm("在这台设备上关闭云端保存？已保存到云端的内容不会删除。")) { localStorage.removeItem(PASS); status("off", "开启云端保存"); }
      return;
    }
    sync();
  });
  ["pointerdown", "keydown"].forEach(function (t) { addEventListener(t, function () { interacted = true; }, { once: true, capture: true }); });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden" && localStorage.getItem(PASS)) { clearTimeout(timer); sync(true); } });
  sync();
})();
