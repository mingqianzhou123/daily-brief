// 一次性：把 11-26 旧版 BRIEF 转成新数据结构
import fs from "fs";
const b = JSON.parse(fs.readFileSync("brief-1126.json", "utf8"));
const tags = {
  "paper-egoloaf": ["humanoid", "loco-manipulation", "VLA", "human video"],
  "paper-diffgr00t": ["humanoid", "WBC", "VLA", "world model"],
  "paper-bare": ["humanoid", "WBC", "RL"],
  "paper-dynamimic": ["humanoid", "WBC", "motion tracking", "world model"],
  "paper-omniact": ["VLA", "cross-embodiment"],
  "paper-drift": ["sim2real", "RL"],
  "paper-mirror": ["VLA", "benchmark"],
};
const pimg = {
  "paper-egoloaf": ["paper-1", "840/607", "EgoLoAF 论文 Figure 1：数据采集范式与真机结果总览", "arXiv:2611.32260 Figure 1"],
  "paper-diffgr00t": ["paper-2", "840/264", "DiffGR00T 论文 Fig. 3：4 个仿真评测任务的关键帧", "arXiv:2611.32665 Fig. 3"],
  "paper-bare": ["paper-3", "1559/879", "BARE 论文 Fig. 1：Unitree G1 针对不同身体部位的躲避动作", "arXiv:2611.32642 Fig. 1"],
  "paper-dynamimic": ["paper-4", "2028/1054", "DynaMimic 论文 Figure 1：A3 人形起身、侧手翻、跳箱", "arXiv:2611.32944 Figure 1"],
  "paper-omniact": ["paper-5", "2034/1103", "OmniAct 论文 Figure 1：程序化生成本体与跨本体策略总览", "arXiv:2611.33158 Figure 1"],
  "paper-drift": ["paper-6", "836/531", "DRIFT 论文 Fig. 4：仿真与真机中的 Pick-Cube、Peg-Insertion、Push-T", "arXiv:2611.31588 Fig. 4"],
  "paper-mirror": ["paper-7", "841/400", "RoboDojo-Mirror 论文 Figure 2：镜面扰动评测协议总览", "arXiv:2611.33010 Figure 2"],
};
const simg = {
  "labs-xpeng-iron": ["news-1", "6000/4000", "小鹏 AI Day 现场，IRON 人形机器人登台", "小鹏官网新闻稿配图"],
  "labs-black-ai": ["news-2", "1200/675", "Black AI 与 Incubate Fund 的种子轮宣传图", "MEKAWIRE 原文配图"],
  "industry-gpt6-protein": ["news-3", "1600/900", "OpenAI 文章题图：GPT-6 models demonstrate intrinsic protein-design capabilities", "OpenAI 原文题图"],
  "industry-mcp": ["news-4", "2400/1260", "Claude 文章题图：MCP 相关更新", "claude.com 原文题图"],
  "industry-ai-selloff": ["news-5", "1920/1080", "CNBC 报道配图：黄仁勋", "CNBC 原文配图（Getty Images）"],
  "business-lute": ["news-6", "1200/630", "Lute 种子轮公告题图", "lute.one 原文题图"],
  "business-physical-ai-funding": ["news-7", "1200/675", "INVEST NEWS GLOBAL 报道配图：仓储场景里的人形机器人", "INVEST NEWS GLOBAL 原文配图"],
  "world-tariffs": ["news-8", "1920/1005", "Reuters 报道配图", "Reuters 原文配图"],
  "world-megaspeed": ["news-9", "1920/1080", "CNBC 报道配图：手机屏幕上的 Megaspeed 标志", "CNBC 原文配图（Getty Images）"],
  "world-shenzhou24": ["news-10", "999/551", "新华网配图：神舟二十四号与空间站组合体", "新华网原文配图"],
  "world-sg-bonus": ["news-11", "1200/630", "The Straits Times 报道配图：新加坡街头人群", "The Straits Times 原文配图"],
};
const targets = ["paper-egoloaf", "labs-xpeng-iron", "world-tariffs", "business-lute"];
const out = {
  issueDate: "2026-11-26",
  dateLabel: b.dateLabel,
  weekday: "星期四",
  timezone: b.timezone,
  window: b.window,
  focus: b.focus,
  cover: { src: "asset:news-1", ratio: "6000/4000", alt: "小鹏 AI Day 现场，IRON 人形机器人登台", credit: "小鹏官网新闻稿配图" },
  highlights: b.highlights.map((h, i) => ({ ...h, target: targets[i] })),
  callout: b.callout,
  papersIntro: b.papersIntro,
  papers: b.papers.map((p) => {
    const im = pimg[p.id];
    return { ...p, tags: tags[p.id], pick: p.id === "paper-egoloaf" || p.id === "paper-diffgr00t",
      image: im ? { src: "asset:" + im[0], ratio: im[1], alt: im[2], credit: im[3] } : undefined };
  }),
};
for (const k of ["labs", "industry", "platforms", "business", "world"]) {
  out[k] = b[k].map((s) => {
    const im = simg[s.id];
    return { ...s, image: im ? { src: "asset:" + im[0], ratio: im[1], alt: im[2], credit: im[3] } : undefined };
  });
}
out.videos = b.videos;
out.sources = b.sources;
fs.writeFileSync("data/2026-11-26.json", JSON.stringify(out, null, 1));
console.log("ok", Object.keys(out));
