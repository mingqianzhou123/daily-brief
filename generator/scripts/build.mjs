// 用法：node scripts/build.mjs data/2026-11-26.json [输出路径，默认 page.canvas.tsx]
import fs from "fs";
import path from "path";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const dataPath = process.argv[2];
if (!dataPath) { console.error("缺少数据文件路径"); process.exit(1); }
const data = JSON.parse(fs.readFileSync(path.resolve(dataPath), "utf8"));
const need = ["issueDate","dateLabel","weekday","timezone","window","focus","highlights","callout","papersIntro","papers","labs","industry","platforms","business","world","videos","sources"];
const miss = need.filter((k) => !(k in data));
if (miss.length) { console.error("数据缺字段：", miss.join(", ")); process.exit(1); }
if ("papersNote" in data && typeof data.papersNote !== "string") throw new Error("papersNote 若出现必须是字符串");
if (!Array.isArray(data.politics)) data.politics = [];
const ids = new Set();
const fiveQ = ["claim", "delta", "mechanism", "gap", "relevance", "body"];
const evKeys = ["mainResult", "baselines", "metrics"];
const minLen = { claim: 20, delta: 60, mechanism: 60, gap: 60, relevance: 30, body: 60 };
const stale = ["problem", "method", "results", "limit"];
const deepExtra = ["whyConsensus", "followups", "inHindsight"];
const newRules = typeof data.issueDate === "string" && data.issueDate >= "2026-11-30";
if (!Array.isArray(data.papers)) throw new Error("papers 必须是数组");
// onDemand: true = 用户按「一键精读」临时加的精读，不占每天 1 篇精读和 1–4 篇的名额（仍做完整结构校验）
const deepPapers = data.papers.filter((p) => p && p.deepRead && !p.onDemand);
// roundup: true = 专题盘点泛读卡（如 2026-12-16 的 RUA / 蒸馏盘点），用户允许超过平时 3 篇上限，不计入 1–4 篇；每期最多 10 篇
const roundupCount = data.papers.filter((p) => p && p.roundup && !p.onDemand).length;
if (roundupCount > 10) throw new Error(`roundup 盘点卡最多 10 篇，当前 ${roundupCount}`);
const regularCount = data.papers.filter((p) => p && !p.onDemand && !p.roundup).length;
if (regularCount < 1 || regularCount > 4) {
  const msg = `论文数量应为 1–4 篇（最多 3 篇新论文 + 1 篇精读，onDemand 不计），当前 ${regularCount}`;
  if (newRules) throw new Error(msg);
  else console.warn("提醒：" + msg);
}
// planSkip：精读计划给的论文按用户规则跳过（如 VLA 前置），改用 onDemand 精读顶替时，允许当天 0 篇计划内精读
const planSkip = data.planSkip && typeof data.planSkip === "object" ? data.planSkip : null;
if (planSkip && !(planSkip.skipped && planSkip.reason && planSkip.replacement)) throw new Error("planSkip 需要 skipped / reason / replacement");
const planSkipOk = planSkip && deepPapers.length === 0 && data.papers.filter((p) => p && p.deepRead && p.onDemand).length >= 1;
if (newRules && deepPapers.length !== 1 && !planSkipOk) {
  throw new Error(`每天应有且仅有 1 篇精读（deepRead: true），当前 ${deepPapers.length}`);
}
if (!newRules && deepPapers.length > 1) console.warn(`提醒：精读应只有 1 篇，当前 ${deepPapers.length}`);
if (deepPapers.length === 1 && data.papers[0] !== deepPapers[0]) {
  console.warn("提醒：精读论文应排在 papers 数组首位；模板会自动把它放到最前");
}
// 2026-12-03 起（用户 t24u）：精读写 deep、泛读写 skim，不再要求五问字段
const t24u = typeof data.issueDate === "string" && data.issueDate >= "2026-12-03";
const LABELS = ["【原文结果】", "【作者解释】", "【我的解读】", "【待验证】"];
const OVERCLAIM = [/首次(?!接触)/, /第一次/, /证明了/, /只改变了一个变量/, /只改了一个变量/, /可以直接迁移/, /直接搬/, /已被普遍取代/, /普遍取代/, /所有.{0,12}默认起点/, /几乎所有/];
const cjk = (s) => (s.match(/[\u4e00-\u9fff]/g) || []).length;
const textOf = (o, skip) => {
  const out = [];
  const walk = (x, k) => {
    if (skip && skip.includes(k)) return;
    if (typeof x === "string") out.push(x);
    else if (Array.isArray(x)) x.forEach((y) => walk(y, k));
    else if (x && typeof x === "object") for (const [kk, v] of Object.entries(x)) if (!["src", "ratio", "href", "file"].includes(kk)) walk(v, kk);
  };
  walk(o, "");
  return out.join("\n");
};
function checkOverclaim(id, txt) {
  for (const re of OVERCLAIM) {
    const m = txt.match(re);
    if (m) console.warn(`提醒：${id} 出现需要核查的表述「${m[0]}」：证据不足时换成原文能支持的具体说法（DESIGN.md 第 10 节）`);
  }
}
function checkDeep(p) {
  const d = p.deep;
  if (!d || typeof d !== "object") throw new Error(`${p.id} 精读缺 deep 对象（2026-12-03 起的精读结构，见 DESIGN.md 第 10 节）`);
  const req = ["scope", "lookHere"];
  for (const k of req) if (typeof d[k] !== "string" || d[k].trim().length < 20) throw new Error(`${p.id} deep.${k} 缺失或过短`);
  if (!Array.isArray(d.twoThings) || d.twoThings.length !== 2) throw new Error(`${p.id} deep.twoThings 必须恰好 2 条（读完最值得学会的两件事，写成问题）`);
  if (!Array.isArray(d.opening) || d.opening.length < 1 || d.opening.length > 2) throw new Error(`${p.id} deep.opening 应为 1–2 段`);
  if (!Array.isArray(d.method) || d.method.length < 1) throw new Error(`${p.id} deep.method 至少 1 节`);
  for (const m of d.method) {
    if (typeof m.q !== "string" || !/[？?]$/.test(m.q.trim())) console.warn(`提醒：${p.id} 方法小标题建议写成具体问题（以问号结尾）：${m.q}`);
    if (!Array.isArray(m.blocks) || !m.blocks.length) throw new Error(`${p.id} deep.method「${m.q}」没有内容`);
    for (const b of m.blocks) {
      if (b.table) { checkTable(b.table, p.id); if (!b.read) throw new Error(`${p.id} 方法节里的表需要配 read（怎么读这张表）`); }
      if (b.figure && (!b.figure.img || typeof b.figure.read !== "string" || b.figure.read.length < 20)) throw new Error(`${p.id} 方法图需要 img 和 read（沿哪些箭头读）`);
    }
  }
  if (!Array.isArray(d.experiments) || d.experiments.length < 2 || d.experiments.length > 3) throw new Error(`${p.id} deep.experiments 应为 2–3 组（主结果 + 消融或关键对照）`);
  for (const x of d.experiments) {
    for (const k of ["title", "question", "setup", "observed", "verdict"]) if (typeof x[k] !== "string" || x[k].trim().length < 15) throw new Error(`${p.id} 实验「${x.title || "?"}」缺 ${k}`);
    if (!/Table|Fig|Figure|表|图|Sec|Appendix|附录/.test(x.setup)) throw new Error(`${p.id} 实验「${x.title}」的 setup 要写明图表位置`);
    if (x.table) { checkTable(x.table, p.id); if (!x.read) throw new Error(`${p.id} 实验「${x.title}」有表就要有 read（怎么读这张表）`); }
  }
  const f = d.failure;
  if (!f) throw new Error(`${p.id} deep.failure 缺失（至少深入一个失败或边界）`);
  for (const k of ["title", "task", "right", "wrong", "cause", "lesson"]) if (typeof f[k] !== "string" || f[k].trim().length < 15) throw new Error(`${p.id} deep.failure.${k} 缺失或过短`);
  if (!Array.isArray(d.takeaways) || d.takeaways.length < 1 || d.takeaways.length > 2) throw new Error(`${p.id} deep.takeaways 应为 1–2 条`);
  const all = textOf(d, ["corrections"]);
  const missing = LABELS.filter((l) => !all.includes(l));
  if (missing.length) console.warn(`提醒：${p.id} 精读没有用到标签 ${missing.join(" ")}；容易混淆的地方要分清原文结果、作者解释、我的解读和待验证`);
  if (!/(Table|Fig\.?|Figure|Sec\.?|Appendix) ?[A-Z0-9]/.test(all)) throw new Error(`${p.id} 精读需要标出原文位置（Table / Figure / Sec / Appendix）`);
  checkOverclaim(p.id, all + "\n" + p.body);
}
const VERDICTS = ["升级精读", "收藏作参考", "了解结论即可"];
function checkSkim(p) {
  const k = p.skim;
  if (!k || typeof k !== "object") throw new Error(`${p.id} 泛读缺 skim 对象（2026-12-03 起首屏四问，见 DESIGN.md 第 10 节）`);
  for (const f of ["problem", "change", "result", "value"]) if (typeof k[f] !== "string" || k[f].trim().length < 10) throw new Error(`${p.id} skim.${f} 缺失或过短`);
  const n = cjk(k.problem + k.change + k.result + k.value);
  if (n < 100 || n > 220) console.warn(`提醒：${p.id} 首屏四问共 ${n} 个汉字，目标约 120–200`);
  if (!VERDICTS.includes(k.verdict)) throw new Error(`${p.id} skim.verdict 只能是 ${VERDICTS.join(" / ")}`);
  if (!Array.isArray(k.qualifiers) || !k.qualifiers.length) console.warn(`提醒：${p.id} 没有 qualifiers：会改变结论含义的限定（仿真 / 真机、平台与控制器、判据、外部引导）应放在首屏`);
  if (k.verdict === "升级精读" && (typeof k.chase !== "string" || k.chase.length < 20)) throw new Error(`${p.id} 建议升级精读时必须写 chase（精读应追的那个问题）`);
  if (p.whyPicked) console.warn(`提醒：${p.id} 仍带 whyPicked；新结构里把入选信号写进 skim.signals，与摘要重复的部分合并进四问`);
  checkOverclaim(p.id, textOf(k) + "\n" + p.body);
}
for (const p of data.papers) {
  if (t24u) {
    if (!p.id.startsWith("paper-")) throw new Error("论文 id 需以 paper- 开头：" + p.id);
    ids.add(p.id);
    if (typeof p.body !== "string" || p.body.trim().length < 40) throw new Error(`${p.id} body 缺失或过短（收起卡片和搜索用）`);
    if (p.deepRead) checkDeep(p); else checkSkim(p);
    continue;
  }
  if (!p.id.startsWith("paper-")) throw new Error("论文 id 需以 paper- 开头：" + p.id);
  ids.add(p.id);
  for (const k of fiveQ) if (typeof p[k] !== "string" || p[k].trim().length < minLen[k]) throw new Error(`${p.id} 缺五问字段或过短：${k}`);
  if (!p.evidence || typeof p.evidence !== "object") throw new Error(`${p.id} 缺 evidence 对象（mainResult/baselines/metrics）`);
  for (const k of evKeys) if (typeof p.evidence[k] !== "string" || p.evidence[k].trim().length < 30) throw new Error(`${p.id} evidence.${k} 缺失或过短`);
  if (!/他们(证明|做到)了/.test(p.claim)) throw new Error(`${p.id} claim 需写成「他们证明了 / 做到了 X」的一句话`);
  if (!/Table \d+|Fig(ure)?\.? ?\d+|Tab\. ?\d+/.test(p.evidence.mainResult)) throw new Error(`${p.id} evidence.mainResult 需写明 Table/Figure 编号`);
  if (!Array.isArray(p.tags) || p.tags.length < 2 || p.tags.length > 4) console.warn(`提醒：${p.id} 标签数建议 2–4 个`);
  const old = stale.filter((k) => k in p);
  if (old.length) console.warn(`提醒：${p.id} 仍带旧字段 ${old.join(",")}，模板不再显示它们`);
  if (p.deepRead) {
    for (const k of deepExtra) {
      if (typeof p[k] !== "string" || p[k].trim().length < 60) throw new Error(`${p.id} 精读缺字段或过短：${k}`);
    }
  } else {
    if (typeof p.whyPicked !== "string" || p.whyPicked.trim().length < 8) {
      const msg = `${p.id} 缺 whyPicked（为什么入选，需写明命中的质量信号）`;
      if (newRules) throw new Error(msg);
      else console.warn("提醒：" + msg);
    }
  }
}
if (t24u) {
  const ups = data.papers.filter((p) => p.skim && p.skim.chase);
  if (data.papers.some((p) => p.skim) && ups.length < 1) console.warn("提醒：至少给最贴近研究的一篇新论文写 skim.chase（升级精读应追的问题）");
}
// 网站新增（docs/grokbot-interface.md 7.5 / 9）：周日的 aiWeekly，以及 highlights 只能指向论文和 AI 动态
if (data.aiWeekly !== undefined) {
  if (!Array.isArray(data.aiWeekly)) throw new Error("aiWeekly 必须是数组（周日一期 3–5 篇，没有够格的就不写这个字段）");
  if (data.aiWeekly.length < 3 || data.aiWeekly.length > 5) console.warn(`提醒：aiWeekly 应为 3–5 篇，当前 ${data.aiWeekly.length}`);
  const seen = new Set();
  for (const p of data.aiWeekly) {
    if (!p || typeof p.id !== "string" || !p.id.startsWith("aiw-")) throw new Error(`aiWeekly 的 id 需以 aiw- 开头：${p && p.id}`);
    if (seen.has(p.id)) throw new Error(`aiWeekly id 重复：${p.id}`);
    seen.add(p.id);
    checkSkim(p);
    if (p.deepRead) throw new Error(`${p.id} aiWeekly 不能设 deepRead（不占精读名额）`);
  }
}
{
  const okTargets = new Set([...data.papers, ...(data.aiWeekly || []), ...(data.labs || []), ...(data.industry || [])].map((x) => x && x.id));
  for (const h of data.highlights || []) {
    if (h && h.target && !okTargets.has(h.target)) console.warn(`提醒：highlights 的 target「${h.target}」不在论文 / aiWeekly / labs / industry 里，网站会直接不显示这一条`);
  }
}
function checkTable(tb, id) {
  if (!tb || typeof tb !== "object") return;
  if (!Array.isArray(tb.columns) || tb.columns.length < 2) throw new Error(`${id} table.columns 至少 2 列`);
  if (!Array.isArray(tb.rows) || tb.rows.length < 1) throw new Error(`${id} table.rows 不能为空`);
  tb.rows.forEach((row, i) => {
    if (!Array.isArray(row) || row.length !== tb.columns.length) throw new Error(`${id} table 第 ${i + 1} 行列数应为 ${tb.columns.length}，实际 ${Array.isArray(row) ? row.length : "非数组"}`);
    if (row.some((c) => typeof c !== "string")) throw new Error(`${id} table 单元格必须是字符串（数字从原文原样抄录，不要改写成估算）`);
  });
}
function checkChart(ch, id) {
  if (!ch || typeof ch !== "object") return;
  if (!Array.isArray(ch.bars) || ch.bars.length < 1) throw new Error(`${id} chart.bars 不能为空`);
  ch.bars.forEach((b, i) => {
    if (typeof b.label !== "string" || typeof b.display !== "string" || typeof b.value !== "number" || Number.isNaN(b.value)) {
      throw new Error(`${id} chart.bars[${i}] 需有 label、value（数字）、display`);
    }
  });
}
function checkClip(v, id) {
  if (!v || typeof v !== "object") return;
  if (typeof v.title !== "string" || !v.title.trim()) throw new Error(`${id} video.title 缺失`);
  if (typeof v.href !== "string" || !/^https?:\/\//.test(v.href)) throw new Error(`${id} video.href 必须是已打开过的 http(s) 链接（Canvas 无法嵌入 YouTube，只做外链卡片）`);
}
function checkImages(item, id) {
  if (item.images && !Array.isArray(item.images)) throw new Error(`${id} images 必须是数组`);
  if (Array.isArray(item.images)) {
    item.images.forEach((im, i) => {
      if (!im || typeof im.src !== "string" || typeof im.alt !== "string") throw new Error(`${id} images[${i}] 缺 src 或 alt`);
    });
  }
}
const storyKeys = ["labs","industry","platforms","business","politics","world"];
for (const k of storyKeys) for (const s of data[k] || []) {
  if (!s.id.startsWith(k + "-")) throw new Error(`${k} 条目 id 需以 ${k}- 开头：` + s.id);
  ids.add(s.id);
  checkTable(s.table, s.id);
  checkChart(s.chart, s.id);
  checkClip(s.video, s.id);
  checkImages(s, s.id);
}
if (newRules && data.politics.length === 0) console.warn("提醒：2026-11-30 起应有 3–5 条时事政治；当天确实没有可核实条目时可以留空，版块会被隐藏");
if (newRules && data.politics.length && (data.politics.length < 3 || data.politics.length > 5)) {
  console.warn(`提醒：时事政治建议 3–5 条，当前 ${data.politics.length}`);
}
for (const p of data.papers) {
  checkTable(p.table, p.id);
  checkChart(p.chart, p.id);
  checkClip(p.video, p.id);
  checkImages(p, p.id);
}
for (const h of data.highlights) if (h.target && !ids.has(h.target)) throw new Error("highlight.target 找不到：" + h.target);
function attachAssetFiles(data) {
  const dir = path.join(root, "assets", data.issueDate);
  const names = new Map();
  if (fs.existsSync(dir)) {
    for (const f of fs.readdirSync(dir)) {
      const ext = path.extname(f).toLowerCase();
      if (![".png", ".jpg", ".jpeg", ".webp", ".gif"].includes(ext)) continue;
      names.set(path.parse(f).name, f);
    }
  }
  const visit = (o) => {
    if (!o || typeof o !== "object") return;
    if (Array.isArray(o)) { o.forEach(visit); return; }
    if (typeof o.src === "string" && o.src.startsWith("asset:")) {
      const fn = names.get(o.src.slice("asset:".length));
      if (fn && !o.file) o.file = fn;
    }
    Object.values(o).forEach(visit);
  };
  visit(data);
}
attachAssetFiles(data);
const assets = new Set();
const walk = (o) => { if (o && typeof o === "object") { if (typeof o.src === "string") assets.add(o.src); Object.values(o).forEach(walk); } };
walk(data);
for (const a of assets) if (!/^asset:(paper|news)-\d+[a-z]?$/.test(a)) console.warn("提醒：图片引用不在固定槽位命名里：", a);
if (assets.size > 20) console.warn(`提醒：本页图片引用 ${assets.size} 张，Canvas 每页最多 20 张（含视频缩略图），请删减`);
const tpl = fs.readFileSync(path.join(root, "template.tsx"), "utf8");
const marker = "/*__BRIEF__*/ null as unknown as Brief";
if (!tpl.includes(marker)) throw new Error("模板里找不到数据占位符");
const out = tpl.replace(marker, JSON.stringify(data, null, 1));
const outPath = path.resolve(process.argv[3] || path.join(root, "page.canvas.tsx"));
fs.writeFileSync(outPath, out);
console.log("已生成", outPath, (out.length / 1024).toFixed(1) + " KB", "图片引用", assets.size);
