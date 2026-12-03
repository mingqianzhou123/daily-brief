// 对照原文: show a paper's arXiv PDF beside the page, for whichever paper asked (deep read or skim).
(function () {
  var root = document.documentElement, WKEY = "daily-brief-split-width";
  var widths = { narrow: "38vw", mid: "46vw", wide: "56vw" };
  var pane = null, frame, jump, cur = null;
  function build() {
    pane = document.createElement("aside");
    pane.className = "pdf-pane"; pane.hidden = true; pane.setAttribute("aria-label", "原论文");
    pane.innerHTML =
      '<header><p><b></b><span></span></p>' +
      '<label class="pp-jump">第 <input type="number" min="1" inputmode="numeric" aria-label="跳到原文页码"> 页</label>' +
      '<div class="pp-w" role="group" aria-label="原文栏宽度"><button type="button" data-w="narrow">窄</button><button type="button" data-w="mid">中</button><button type="button" data-w="wide">宽</button></div>' +
      '<button type="button" class="pp-note">记笔记</button>' +
      '<a target="_blank" rel="noopener noreferrer">新窗口打开</a>' +
      '<button type="button" class="pp-close">收起</button></header><iframe title="原论文 PDF"></iframe>';
    document.body.appendChild(pane);
    frame = pane.querySelector("iframe"); jump = pane.querySelector(".pp-jump input");
    pane.querySelector(".pp-close").addEventListener("click", hide);
    pane.querySelector(".pp-note").addEventListener("click", function () { dispatchEvent(new CustomEvent("daily-brief-note-open", { detail: { arxiv: cur } })); });
    pane.addEventListener("click", function (ev) { var b = ev.target.closest("[data-w]"); if (b) setWidth(b.dataset.w); });
    jump.addEventListener("change", function () { var n = parseInt(jump.value, 10); if (n > 0) show(cur, null, n); });
    var saved = null; try { saved = localStorage.getItem(WKEY); } catch (e) {}
    setWidth(saved || "mid");
  }
  function setWidth(k) {
    if (!widths[k]) k = "mid";
    root.style.setProperty("--split-w", widths[k]);
    pane.querySelectorAll("[data-w]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.w === k ? "true" : "false"); });
    try { localStorage.setItem(WKEY, k); } catch (e) {}
  }
  function show(arxiv, title, pageNo) {
    var pdf = "https://arxiv.org/pdf/" + arxiv;
    if (innerWidth < 1100) { window.open(pdf + (pageNo ? "#page=" + pageNo : ""), "_blank", "noopener"); return; } // no room for two columns
    if (!pane) build();
    cur = arxiv;
    if (title != null) pane.querySelector("header b").textContent = title;
    pane.querySelector("header span").textContent = "arXiv:" + arxiv;
    pane.querySelector("header a").href = pdf;
    if (pageNo) jump.value = pageNo;
    var want = pdf + (pageNo ? "#page=" + pageNo : "#view=FitH");
    pane.hidden = false; root.classList.add("split-open");
    if (frame.dataset.src !== want) { // a new #page on the same file needs a fresh load to take effect
      frame.dataset.src = want; frame.src = "about:blank";
      setTimeout(function () { frame.src = want; }, 30);
    }
  }
  function hide() { if (pane) pane.hidden = true; root.classList.remove("split-open"); }
  addEventListener("daily-brief-pdf-open", function (ev) {
    var d = ev.detail || {};
    if (!d.arxiv) return;
    if (pane && !pane.hidden && cur === d.arxiv && !d.page) { hide(); return; } // the same button closes it again
    show(d.arxiv, d.title, d.page);
  });
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && pane && !pane.hidden && !root.classList.contains("notes-open")) hide(); });
})();
