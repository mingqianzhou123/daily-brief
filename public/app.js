(function () {
  const root = document.documentElement;
  const q = document.querySelector("[data-search]");
  const starOnly = document.querySelector("[data-star-only]");
  const hideRead = document.querySelector("[data-hide-read]");
  const segs = document.querySelectorAll("[data-section]");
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
        img.dataset.zoom = t.dataset.thumb;
        img.dataset.caption = t.dataset.caption || "";
        img.alt = t.dataset.caption || img.alt;
      }
      card.querySelectorAll("[data-thumb]").forEach((x) => x.setAttribute("aria-current", x === t ? "true" : "false"));
    }
  });

  const box = document.getElementById("lightbox");
  const boxImg = box && box.querySelector("img");
  const boxCap = box && box.querySelector(".lb-cap");
  function openLightbox(src, cap) {
    if (!box || !boxImg) return;
    boxImg.src = src;
    boxImg.alt = cap || "";
    if (boxCap) boxCap.textContent = cap || "";
    box.classList.add("open");
    box.setAttribute("open", "");
  }
  function closeLightbox() {
    if (!box) return;
    box.classList.remove("open");
    box.removeAttribute("open");
    if (boxImg) boxImg.removeAttribute("src");
  }
  if (box) {
    box.addEventListener("click", (e) => {
      if (e.target === box || e.target.closest(".close") || e.target === boxImg) closeLightbox();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeLightbox();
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
