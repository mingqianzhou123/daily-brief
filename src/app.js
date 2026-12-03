(function () {
  const root = document.documentElement;
  const q = document.querySelector("[data-search]");
  const starOnly = document.querySelector("[data-star-only]");
  const hideRead = document.querySelector("[data-hide-read]");
  const segs = document.querySelectorAll("button[data-section]"); // cards carry data-section too; only the buttons filter
  const tags = document.querySelectorAll("[data-tag]");
  const cards = Array.from(document.querySelectorAll("[data-card]"));
  const empty = document.querySelector("[data-empty]");
  const issue = document.body.dataset.issue || "";
  const readKey = "daily-brief-read-" + issue;
  const starKey = "daily-brief-star-" + issue;

  function load(key) {
    try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch { return []; }
  }
  function save(key, ids) {
    try { localStorage.setItem(key, JSON.stringify(ids)); } catch {}
  }
  let read = new Set(load(readKey));
  let starred = new Set(load(starKey));

  function applyToggles() {
    cards.forEach((c) => {
      const id = c.dataset.card;
      const starBtn = c.querySelector("[data-star]");
      const readBtn = c.querySelector("[data-read]");
      if (starBtn) starBtn.setAttribute("aria-pressed", starred.has(id) ? "true" : "false");
      if (readBtn) readBtn.setAttribute("aria-pressed", read.has(id) ? "true" : "false");
    });
  }

  let section = "all";
  let tag = "all";

  function visible(card) {
    if (section !== "all" && card.dataset.section !== section) return false;
    if (tag !== "all") {
      const t = (card.dataset.tags || "").split(",").filter(Boolean);
      if (!t.includes(tag)) return false;
    }
    if (starOnly && starOnly.checked && !starred.has(card.dataset.card)) return false;
    if (hideRead && hideRead.checked && read.has(card.dataset.card)) return false;
    const needle = (q && q.value || "").trim().toLowerCase();
    if (needle) {
      const hay = (card.innerText || "").toLowerCase() + " " + (card.dataset.tags || "");
      if (!hay.includes(needle)) return false;
    }
    return true;
  }

  function filter() {
    let n = 0;
    cards.forEach((c) => {
      const ok = visible(c);
      c.classList.toggle("is-hidden", !ok);
      if (ok) n++;
    });
    if (empty) empty.hidden = n > 0;
  }

  if (q) q.addEventListener("input", filter);
  if (starOnly) starOnly.addEventListener("change", filter);
  if (hideRead) hideRead.addEventListener("change", filter);
  segs.forEach((b) => b.addEventListener("click", () => {
    section = b.dataset.section;
    segs.forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
    filter();
    const el = document.getElementById(section === "all" ? "top" : "sec-" + section);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }));
  tags.forEach((b) => b.addEventListener("click", () => {
    tag = b.dataset.tag;
    tags.forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
    filter();
  }));

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-expand],[data-star],[data-read],[data-jump],[data-zoom],[data-thumb]");
    if (!t) return;
    const card = t.closest("[data-card]");
    if (t.dataset.expand != null && card) {
      const open = !card.classList.contains("is-open");
      card.classList.toggle("is-open", open);
      t.setAttribute("aria-expanded", open ? "true" : "false");
      if (open && card.dataset.card) {
        read.add(card.dataset.card);
        save(readKey, [...read]);
        applyToggles();
        filter();
      }
    } else if (t.dataset.star != null && card) {
      const id = card.dataset.card;
      if (starred.has(id)) starred.delete(id); else starred.add(id);
      save(starKey, [...starred]);
      applyToggles();
      filter();
    } else if (t.dataset.read != null && card) {
      const id = card.dataset.card;
      if (read.has(id)) read.delete(id); else read.add(id);
      save(readKey, [...read]);
      applyToggles();
      filter();
    } else if (t.dataset.jump) {
      const el = document.getElementById(t.dataset.jump);
      if (el) {
        el.classList.add("is-open");
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        if (el.dataset.card) {
          read.add(el.dataset.card);
          save(readKey, [...read]);
          applyToggles();
        }
      }
    } else if (t.dataset.zoom) {
      openLightbox(t.dataset.zoom, t.dataset.caption || t.getAttribute("alt") || "");
    } else if (t.dataset.thumb && card) {
      const img = card.querySelector("[data-main-img]");
      if (img) {
        img.src = t.dataset.thumb;
        img.dataset.zoom = t.dataset.zoom || t.dataset.thumb;
        img.dataset.caption = t.dataset.caption || "";
        img.alt = t.dataset.caption || img.alt;
      }
      card.querySelectorAll("[data-thumb]").forEach((x) => x.setAttribute("aria-current", x === t ? "true" : "false"));
    }
  });

  const box = document.getElementById("lightbox");
  const stage = box && box.querySelector(".lb-stage");
  const boxImg = box && box.querySelector(".lb-stage img");
  const boxCap = box && box.querySelector(".lb-cap");
  const boxZoom = box && box.querySelector(".lb-zoom");
  const boxStatus = box && box.querySelector(".lb-status");
  const boxOpen = box && box.querySelector("[data-lb='open']");
  const MIN_Z = 1, MAX_Z = 8;
  let scale = 1, panX = 0, panY = 0;
  let dragging = false, moved = false, lastX = 0, lastY = 0, startPanX = 0, startPanY = 0;
  const pointers = new Map();
  let pinchStart = 0, pinchScale = 1;

  function clampZ(s) { return Math.min(MAX_Z, Math.max(MIN_Z, s)); }
  function applyTransform() {
    if (!boxImg) return;
    boxImg.style.transform = "translate(" + panX + "px, " + panY + "px) scale(" + scale + ")";
    if (boxZoom) boxZoom.textContent = Math.round(scale * 100) + "%";
    if (stage) stage.style.cursor = scale > 1 ? (dragging ? "grabbing" : "grab") : "zoom-in";
  }
  function setScale(s) {
    scale = clampZ(s);
    if (scale <= 1) { panX = 0; panY = 0; }
    applyTransform();
  }
  function resetView() { scale = 1; panX = 0; panY = 0; applyTransform(); }
  function setStatus(msg) { if (boxStatus) boxStatus.textContent = msg || ""; }

  function openLightbox(src, cap) {
    if (!box || !boxImg) return;
    boxImg.src = src;
    boxImg.alt = cap || "";
    if (boxCap) boxCap.textContent = cap || "";
    if (boxOpen) {
      boxOpen.href = src;
      boxOpen.hidden = !src;
    }
    setStatus("");
    resetView();
    box.classList.add("open");
    box.setAttribute("open", "");
  }
  function closeLightbox() {
    if (!box) return;
    box.classList.remove("open");
    box.removeAttribute("open");
    if (boxImg) {
      boxImg.removeAttribute("src");
      boxImg.style.transform = "";
    }
    pointers.clear();
    dragging = false;
  }

  function toPngBlob(blob) {
    if (blob.type === "image/png") return Promise.resolve(blob);
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const im = new Image();
      im.onload = () => {
        const c = document.createElement("canvas");
        c.width = im.naturalWidth;
        c.height = im.naturalHeight;
        const ctx = c.getContext("2d");
        if (!ctx) { URL.revokeObjectURL(url); reject(new Error("ctx")); return; }
        ctx.drawImage(im, 0, 0);
        c.toBlob((b) => {
          URL.revokeObjectURL(url);
          if (b) resolve(b); else reject(new Error("toBlob"));
        }, "image/png");
      };
      im.onerror = () => { URL.revokeObjectURL(url); reject(new Error("img")); };
      im.src = url;
    });
  }

  async function copyLbImage() {
    if (!boxImg || !boxImg.src) return;
    setStatus("正在复制…");
    try {
      const res = await fetch(boxImg.currentSrc || boxImg.src);
      const blob = await toPngBlob(await res.blob());
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setStatus("已复制到剪贴板");
    } catch (err) {
      setStatus("复制失败，请在图上右键「复制图片」，或点「打开原图」另存");
    }
  }

  if (box) {
    box.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-lb]");
      if (btn) {
        const act = btn.getAttribute("data-lb");
        if (act === "close") closeLightbox();
        else if (act === "zoom-in") setScale(scale * 1.25);
        else if (act === "zoom-out") setScale(scale / 1.25);
        else if (act === "reset") resetView();
        else if (act === "copy") copyLbImage();
        e.stopPropagation();
        return;
      }
      if (e.target === box || e.target.classList.contains("lb-cap") || e.target === box.querySelector(".lb-toolbar")) {
        closeLightbox();
      }
    });
  }

  if (stage && boxImg) {
    stage.addEventListener("wheel", (e) => {
      e.preventDefault();
      setScale(scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15));
    }, { passive: false });

    stage.addEventListener("dblclick", (e) => {
      e.preventDefault();
      if (scale > 1) resetView(); else setScale(2.5);
    });

    stage.addEventListener("click", (e) => {
      if (moved) { e.preventDefault(); e.stopPropagation(); return; }
      if (e.target === stage) closeLightbox();
    });

    stage.addEventListener("pointerdown", (e) => {
      if (e.button != null && e.button !== 0) return;
      stage.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size >= 2) {
        const pts = [...pointers.values()];
        pinchStart = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        pinchScale = scale;
        dragging = false;
      } else {
        dragging = true;
        moved = false;
        lastX = e.clientX;
        lastY = e.clientY;
        startPanX = panX;
        startPanY = panY;
        applyTransform();
      }
    });
    stage.addEventListener("pointermove", (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size >= 2 && pinchStart > 0) {
        const pts = [...pointers.values()];
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        setScale(pinchScale * (dist / pinchStart));
        return;
      }
      if (!dragging) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
      if (scale > 1) {
        panX = startPanX + dx;
        panY = startPanY + dy;
        applyTransform();
      }
    });
    function endPtr(e) {
      pointers.delete(e.pointerId);
      dragging = false;
      if (pointers.size < 2) pinchStart = 0;
      applyTransform();
    }
    stage.addEventListener("pointerup", endPtr);
    stage.addEventListener("pointercancel", endPtr);
  }

  document.addEventListener("keydown", (e) => {
    if (!box || !box.classList.contains("open")) return;
    if (e.key === "Escape") closeLightbox();
    else if (e.key === "+" || e.key === "=") { e.preventDefault(); setScale(scale * 1.25); }
    else if (e.key === "-" || e.key === "_") { e.preventDefault(); setScale(scale / 1.25); }
    else if (e.key === "0") { e.preventDefault(); resetView(); }
  });

  // archive search
  const aq = document.querySelector("[data-archive-q]");
  const asec = document.querySelectorAll("[data-archive-section]");
  const rows = document.querySelectorAll("[data-issue]");
  if (aq || asec.length) {
    let aSection = "all";
    function aFilter() {
      const needle = (aq && aq.value || "").trim().toLowerCase();
      rows.forEach((r) => {
        const hay = (r.innerText || "").toLowerCase();
        const secs = (r.dataset.sections || "").split(",");
        const okSec = aSection === "all" || secs.includes(aSection);
        const okQ = !needle || hay.includes(needle);
        r.classList.toggle("is-hidden", !(okSec && okQ));
      });
    }
    if (aq) aq.addEventListener("input", aFilter);
    asec.forEach((b) => b.addEventListener("click", () => {
      aSection = b.dataset.archiveSection;
      asec.forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
      aFilter();
    }));
  }

  applyToggles();
  filter();
})();

/* 一键精读: POST to a Cloudflare Worker proxy (holds the webhook secret). Sent as text/plain so
   the browser treats it as a CORS "simple request" (no preflight); the Worker still answers OPTIONS and
   returns Access-Control-Allow-Origin so this page can read the status code. */
(function () {
  var url = document.body.dataset.deepreadUrl || "";
  var PASS = "daily-brief-deepread-pass";
  var btns = document.querySelectorAll("[data-deepread]");
  if (!btns.length) return;
  btns.forEach(function (b) {
    if (!url) { b.disabled = true; b.textContent = "即将开放"; b.title = "一键精读还没有接通"; }
  });
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-deepread]");
    if (!b || b.disabled || !url) return;
    var msg = b.nextElementSibling;
    function say(t) { if (msg) msg.textContent = t; }
    var pass = "";
    try { pass = localStorage.getItem(PASS) || ""; } catch (e) {}
    if (!pass) {
      pass = window.prompt("请输入一键精读口令（只需输入一次，浏览器会记住）") || "";
      if (!pass) return;
      try { localStorage.setItem(PASS, pass); } catch (e) {}
    }
    b.disabled = true; say("提交中…");
    var card = b.closest("[data-card]");
    var payload = { title: b.dataset.drTitle, arxivUrl: b.dataset.drArxiv, issueDate: document.body.dataset.issue || "", passphrase: pass };
    fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify(payload) })
      .then(function (r) {
        if (r.ok) { say("已排队，约十几分钟后在聊天里收到链接"); b.textContent = "已排队"; return; }
        b.disabled = false;
        if (r.status === 401) { try { localStorage.removeItem(PASS); } catch (e) {} say("口令不对，请再点一次重新输入"); }
        else if (r.status === 429) say("今天的次数用完了，明天再试");
        else say("提交失败（" + r.status + "），稍后再试");
      })
      .catch(function () { b.disabled = false; say("网络错误，稍后再试"); });
  });
})();

/* date dropdown in the header: close on outside click or Escape */
(function () {
  var dp = document.querySelector("details.dp");
  if (!dp) return;
  document.addEventListener("click", function (ev) { if (dp.open && !dp.contains(ev.target)) dp.open = false; });
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && dp.open) { dp.open = false; dp.querySelector("summary").focus(); } });
  dp.addEventListener("toggle", function () {
    if (!dp.open) return;
    var cur = dp.querySelector('[aria-current="true"]');
    if (cur) cur.scrollIntoView({ block: "nearest" });
  });
})();
