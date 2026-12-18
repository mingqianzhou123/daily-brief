/**
 * 每日资讯简报（杂志版）。同一个 Page 每天整页重写，不要另建。
 * 版式、组件和交互都在本模板里；每天只替换 BRIEF 数据（见 DESIGN.md）。
 * 构建：node scripts/build.mjs data/YYYY-MM-DD.json → page.canvas.tsx
 * 图片：点击或双击打开查看器，可滚轮 / 按钮 / 双指继续放大、拖动看细节；「打开原图」链到网站上的原分辨率文件。画布沙箱通常不允许把图片写入剪贴板，故查看器里用原图链接，正文图不再包在 button 里，以便右键/长按复制。
 */
import {
  Page,
  Section,
  Callout,
  Image,
  Segmented,
  Input,
  Toggle,
  Floating,
  BackToTop,
  TextLink,
  useGrokTheme,
  useState,
  useEffect,
  useMemo,
  useRef,
  Fragment,
} from "grok/canvas";
import type { CSSProperties, ReactNode, KeyboardEvent, MouseEvent, PointerEvent } from "grok/canvas";

/* ---------- 数据结构 ---------- */

type NewsKey = "labs" | "industry" | "platforms" | "business" | "politics" | "world";
type SectionId = "all" | "papers" | NewsKey | "videos";
type Glyph = "paper" | "robot" | "chip" | "play" | "bars" | "globe" | "spark" | "civic";

type BriefLink = { title: string; href: string; site?: string; date?: string };
type BriefImage = { src: string; ratio: string; alt: string; credit?: string; file?: string };
type BriefTable = { caption?: string; source?: string; columns: string[]; rows: string[][]; align?: ("start" | "end")[] };
type BriefChart = { caption?: string; bars: { label: string; value: number; display: string }[]; emphasis?: number };
type BriefClip = { title: string; href: string; site?: string; poster?: BriefImage; caption?: string };
type Highlight = { lead: string; title: string; detail: string; meta?: string; target?: string };
/* 2026-12-03 起（用户 t24u）：精读写 deep，泛读写 skim；旧期的五问字段保留可选，模板照旧渲染 */
type KV = { k: string; v: string };
type DeepFigure = { img: BriefImage; read: string };
type DeepBlock = { p?: string; steps?: KV[]; figure?: DeepFigure; table?: BriefTable; read?: string };
type DeepSection = { q: string; blocks: DeepBlock[] };
type DeepExperiment = {
  title: string;
  question: string;
  setup: string;
  observed: string;
  verdict: string;
  lookAgain?: string;
  notes?: KV[];
  table?: BriefTable;
  read?: string;
  figure?: DeepFigure;
};
type DeepFailure = { title: string; task: string; right: string; wrong: string; cause: string; lesson: string; figure?: DeepFigure; video?: BriefClip };
type DeepFollowup = { name: string; href?: string; kept: string; changed: string };
type DeepRead = {
  scope: string;
  twoThings: string[];
  opening: string[];
  method: DeepSection[];
  experiments: DeepExperiment[];
  failure: DeepFailure;
  takeaways: string[];
  lookHere: string;
  research?: string;
  history?: string;
  followups?: DeepFollowup[];
  corrections?: string[];
};
type Skim = {
  problem: string;
  change: string;
  result: string;
  value: string;
  qualifiers?: string[];
  verdict: string;
  chase?: string;
  signals?: string[];
  more?: KV[];
};
type Paper = {
  id: string;
  library?: unknown;
  short: string;
  title: string;
  orgs: string;
  claim?: string;
  delta?: string;
  mechanism?: string;
  evidence?: { mainResult: string; baselines: string; metrics: string };
  gap?: string;
  relevance?: string;
  body: string;
  tags: string[];
  pick?: boolean;
  deepRead?: boolean;
  whyPicked?: string;
  whyConsensus?: string;
  followups?: string;
  inHindsight?: string;
  deep?: DeepRead;
  skim?: Skim;
  image?: BriefImage;
  images?: BriefImage[];
  table?: BriefTable;
  chart?: BriefChart;
  video?: BriefClip;
  links: BriefLink[];
};
type Story = { id: string; title: string; body: string; links: BriefLink[]; image?: BriefImage; images?: BriefImage[]; table?: BriefTable; chart?: BriefChart; video?: BriefClip };
type Video = { title: string; detail: string };
type Brief = {
  issueDate: string;
  dateLabel: string;
  weekday: string;
  timezone: string;
  window: string;
  focus: string;
  cover?: BriefImage;
  highlights: Highlight[];
  callout: string;
  papersIntro: string;
  papersNote?: string;
  papers: Paper[];
  labs: Story[];
  industry: Story[];
  platforms: Story[];
  business: Story[];
  politics: Story[];
  world: Story[];
  videos: Video[];
  sources: string[];
};

const BRIEF: Brief = {
 "issueDate": "2026-12-18",
 "dateLabel": "2026 年 12 月 18 日",
 "weekday": "星期五",
 "timezone": "新加坡时间 (UTC+8)",
 "window": "2026-12-16 10:30 – 2026-12-18 10:30 (SGT)（精读不受 48 小时限制）",
 "focus": "今天的论文主线是「特权蒸馏、实时 RUA 基准与人形搬箱」：精读经典特权蒸馏论文 RMA，把环境参数压成 8 维隐向量再蒸馏进 0.5 s 本体感知历史，盲走上油面和泥地实现毫秒级自适应；新论文里，HOI2ROI 冻结现成 HOI 生成器并改造 SONIC，让 G1 真机搬箱从 0/60 提到 53/60；RUABench 把物理时钟打开测实时 RUA，GPT-6.2 Astra 从离线 23.45 跌到实时 8.03；SkillGEM 在真机双臂展衣上靠意图-结果偏差自动挖技能，七件未见 T 恤 98/105。AI 动态看 Physical Intelligence 发布 π₁（融资 15 亿美元、估值 206 亿）、Anthropic 推 Claude Conjectures 以及 Arm 与 Anthropic 将 MHS 扩展到机器人。",
 "cover": {
  "src": "asset:paper-1",
  "ratio": "2031/1346",
  "alt": "RMA 方法总览（arXiv:2107.04034 PDF Fig. 2）：Phase 1 用特权环境参数 e_t 经编码器 μ 压成 8 维外在隐向量 z_t 训练基础策略 π；Phase 2 冻结 π，仅用最近 50 步（0.5 s）关节状态与动作历史训练自适应模块 φ 回归 z_t，部署时 100 Hz 基础策略与 10 Hz 自适应模块异步运行",
  "credit": "arXiv:2107.04034 PDF Fig. 2",
  "file": "paper-1.png"
 },
 "highlights": [
  {
   "lead": "1",
   "title": "精读 RMA：两阶段特权教师-学生蒸馏，0.5 s 本体感知历史撑起盲走毫秒级自适应",
   "detail": "环境因子压成 8 维隐向量 z_t，部署时 100 Hz 基础策略 + 10 Hz 自适应模块异步跑；A1 真机室内随机负载与湿滑油面自适应显著优于固定策略（PDF Fig. 2–4）。",
   "meta": "arXiv:2107.04034 · 蒸馏精读",
   "target": "paper-rma"
  },
  {
   "lead": "2",
   "title": "HOI2ROI：冻结 HOI 生成器 + 改造 SONIC，G1 真机搬箱从 0/60 提到 53/60",
   "detail": "围绕接触与物体状态补足跟踪器接口，只在刚性箱子上验证，但是目前最贴近人形 loco-manipulation 的实操改造思路（Table 3）。",
   "meta": "arXiv:2612.26246 · 升级精读",
   "target": "paper-hoi2roi"
  },
  {
   "lead": "3",
   "title": "RUABench：打开实时物理时钟后，GPT-6.2 Astra 从 23.45 跌到 8.03",
   "detail": "推理强度从 low 拉到 xhigh，离线涨到 38.82，实时只从 8.03 涨到 8.37——说明延迟本身吃掉了慢思考收益（Table 2、Fig. 8）。",
   "meta": "arXiv:2612.25287 · RUA 基准",
   "target": "paper-ruabench"
  },
  {
   "lead": "4",
   "title": "Physical Intelligence 发布 π₁ 并以 206 亿美元估值融资 15 亿美元",
   "detail": "把机器人动作当作与图像、语言并列的第一类模态预训练，连续物理任务时程接近 7 分钟（π0.7 为 39 秒）。",
   "meta": "Physical Intelligence / Forbes",
   "target": "labs-pi1"
  }
 ],
 "callout": "和你最相关：HOI2ROI 值得升级精读（已写 chase），它展示了一条「不从头训端到端策略，而是给现成运动跟踪器 SONIC 补物体/接触条件」的人形搬箱路线，G1 真机 53/60 对原版 0/60。精读的 RMA 则是你做人形全身控制和 sim2real 蒸馏绕不开的底座——把高维特权信息先压成低维瓶颈再做 on-policy 回归，读完对照今天的 RUABench（实时延迟吃掉推理深度），能把「底层 100 Hz 自适应控制」和「上层异步 RUA 调度」两层的时钟分工想得更透。",
 "papersIntro": "今天的精读计划给的是 SigLIP（只为读懂 VLA 而排的前置），按规则跳过；上期精读了 RUA 线的 Lento 1.0，今天改为按需精读蒸馏线的经典 RMA，围绕两个问题：部署时看不到环境参数，机器人怎样从 0.5 s 的本体感知历史里估计出来；特权教师蒸馏出的适应模块比域随机化和显式系统辨识多带来什么。新论文泛读 3 篇：RUA 实时基准 RUABench、从 agent 自身经验中发现技能的 SkillGEM、人形搬箱 loco-manipulation 的 HOI2ROI。可用的新批次是 12-16 和 12-17 两天的 arXiv 列表（周五的列表在出稿时还没发布）。",
 "papersNote": "今天没有 VLA / WAM 方向的论文卡。12-16 写过的 9 篇（Lento 1.0、Playing to Their Strengths、From My Robot to Yours、Democratizing Robot-Use Agents、Neso、RUIBench、Verifiable On-Policy Distillation、ECOS、P²-MOPD）和更早写过的 RUA（Fast-RUA、Robota-RSI、PyRUA-Coder、MobileRUA）都不重复。看过但没写卡的：StreamRUA（arXiv:2612.26902，只有仿真，且建立在冻结的 π0.5 之上）、ReOPD（arXiv:2612.26675，VLA 后训练，方向排除）、DAWN（arXiv:2612.23828，世界模型教师，方向排除）、EgoTrack（arXiv:2612.25410，WAM，方向排除）、Σ0（arXiv:2612.23701，VLA，方向排除）、RehearseBot（arXiv:2612.24939，只有仿真）、Explicit Intelligence（arXiv:2612.26639，有真机但对比计数少）、XR-Harness（arXiv:2612.26417）、FreeStrike（arXiv:2612.26546）、ExtendBFM（arXiv:2612.26057）；See2Push 和 Super Visual Mimic 在 12-16 已看过，仍只有仿真。HF Daily Papers 在这个时间窗内没有发现更突出的 RUA 或蒸馏论文。蒸馏方向本期没有过线的新论文，所以泛读里没有蒸馏新作，蒸馏由精读 RMA 覆盖。领域地图 A 档目前 110 篇，未超过 150。",
 "planSkip": {
  "skipped": "siglip",
  "reason": "reading_plan.py next 给出的是 SigLIP（为读懂 VLA 排的前置），按 12-15 起「不收 VLA / WAM」的规则跳过；不改 reading-queue.json 的顺序",
  "replacement": "rma"
 },
 "papers": [
  {
   "id": "paper-rma",
   "deepRead": true,
   "onDemand": true,
   "short": "RMA",
   "title": "RMA: Rapid Motor Adaptation for Legged Robots",
   "orgs": "UC Berkeley、CMU（Ashish Kumar、Zipeng Fu、Deepak Pathak、Jitendra Malik；RSS 2021）",
   "body": "今天的精读计划给的是 SigLIP（只为读懂 VLA 排的前置），按新规则跳过；上期 12-16 精读的是 RUA 线的 Lento 1.0，今天改读蒸馏线的经典 RMA。RMA 先在仿真里训练一个能看到摩擦、负载、地形等特权信息的「教师」基础策略，再用监督回归训练一个适应模块：只看最近 0.5 s 的状态和动作历史，估计出这些信息的 8 维潜在编码。Unitree A1 不经真机微调就能在泡沫、下台阶、油面和沙地等场景行走；仿真成功率 73.5%，接近能直接看到特权信息的 Expert 76.2%，去掉适应模块是 52.1%（Table II）。",
   "tags": [
    "蒸馏",
    "特权信息 teacher-student",
    "sim2real",
    "四足行走",
    "在线适应"
   ],
   "image": {
    "src": "asset:paper-1",
    "ratio": "2031/1346",
    "alt": "RMA 方法总览（arXiv:2107.04034 PDF Fig. 2，arXiv HTML 标为 Fig. 1）：A) 仿真训练分两阶段。Phase 1：特权环境参数 e_t（质量、质心、摩擦、地形高度、电机强度）经 Env Factor Encoder (μ) 压成潜变量 z_t，和当前状态 x_t、上一步动作 a_{t-1} 一起送进 Base Policy (π)，输出动作 a_t 到物理仿真；Phase 2：Adaptation Module (φ) 读最近 50 步（图上标 x_{t-51}…x_{t-1}）的状态和动作，预测 ẑ_t，绿色双向箭头 “Regress” 表示用 z_t 做回归目标，π 固定；红色标可训练模块。B) 部署：φ 以 10 Hz 从最近历史估计 ẑ_t，π 以 100 Hz 用 x_t、a_{t-1} 和最近一次 ẑ_t 出 12 个目标关节角；右侧是 A1 在户外落叶小路上的照片",
    "credit": "arXiv:2107.04034 PDF Fig. 2（从 PDF 高分辨率渲染裁出）",
    "file": "paper-1.png"
   },
   "images": [
    {
     "src": "asset:paper-1",
     "ratio": "2031/1346",
     "alt": "RMA 方法总览（arXiv:2107.04034 PDF Fig. 2，arXiv HTML 标为 Fig. 1）：A) 仿真训练分两阶段。Phase 1：特权环境参数 e_t（质量、质心、摩擦、地形高度、电机强度）经 Env Factor Encoder (μ) 压成潜变量 z_t，和当前状态 x_t、上一步动作 a_{t-1} 一起送进 Base Policy (π)，输出动作 a_t 到物理仿真；Phase 2：Adaptation Module (φ) 读最近 50 步（图上标 x_{t-51}…x_{t-1}）的状态和动作，预测 ẑ_t，绿色双向箭头 “Regress” 表示用 z_t 做回归目标，π 固定；红色标可训练模块。B) 部署：φ 以 10 Hz 从最近历史估计 ẑ_t，π 以 100 Hz 用 x_t、a_{t-1} 和最近一次 ẑ_t 出 12 个目标关节角；右侧是 A1 在户外落叶小路上的照片",
     "credit": "arXiv:2107.04034 PDF Fig. 2（从 PDF 高分辨率渲染裁出）",
     "file": "paper-1.png"
    },
    {
     "src": "asset:paper-1b",
     "ratio": "2035/1339",
     "alt": "RMA 室内真机结果（arXiv:2107.04034 PDF Fig. 3，HTML 标为 Fig. 2），每项 5 次试验，三行分别是 RMA、RMA w/o Adapt、A1 原厂控制器。左列照片与小表：Uneven Foam 成功率 80 / 0 / 20；Upward Incline 100 / 20 / 100；Mattress 100 / 0 / 100；右列：Step Down-15 100 / 0 / 60（图注正文写 80%，与表中 100 不一致）；Step Up-6 100 / 40 / 80；Step Up-8 60 / 0 / 20。底部 Payload Analysis：负载 0–12 kg 下的成功率、TTF、距离曲线，红线 RMA、绿线 RMA w/o Adapt、黑线 A1；绿线在 5 kg 附近成功率掉到 0，黑线从 8 kg 起明显下降，红线到 12 kg 仍保持较高",
     "credit": "arXiv:2107.04034 PDF Fig. 3（从 PDF 高分辨率渲染裁出）",
     "file": "paper-1b.png"
    },
    {
     "src": "asset:paper-5",
     "ratio": "2020/1620",
     "alt": "RMA 走油面塑料布时的适应过程（arXiv:2107.04034 PDF Fig. 4，HTML 标为 Fig. 3）：顶部四张照片是 A1 在铺了油的塑料布上行走，足端另套塑料；中间是四只脚（RL、RR、FL、FR）的接触时序，约 2 s 开始打滑、步态节奏被打乱（红色背景段），之后恢复；下面是膝关节力矩曲线，适应后幅值略高；最下面是适应模块估计的 ẑ 第 1、5 维（中值滤波），打滑后明显变化，恢复步态后没有回到原值。底部时间轴分为 Default Gait、Adaptation、Recovered Gait",
     "credit": "arXiv:2107.04034 PDF Fig. 4（从 PDF 高分辨率渲染裁出）",
     "file": "paper-5.png"
    }
   ],
   "links": [
    {
     "title": "arXiv:2107.04034",
     "href": "https://arxiv.org/abs/2107.04034",
     "site": "arXiv"
    },
    {
     "title": "项目页（含视频）",
     "href": "https://ashish-kmr.github.io/rma-legged-robots/",
     "site": "项目页"
    }
   ],
   "deep": {
    "scope": "材料范围：arXiv:2107.04034v1 的 PDF 全文（15 页，含补充材料 S1–S2、Algorithm 1–2、Fig. S2–S4）和 arXiv HTML 全文，逐段读；Table I、Table II 和 Fig. 3 的数字从 PDF 页面渲染图逐格核对。核对了三篇相关论文的原文：Lee et al. 2020（arXiv:2010.11251）、Real-World Humanoid Locomotion with RL（arXiv:2303.03381）、VP-Nav（arXiv:2112.02094）、A-RMA（arXiv:2205.15299）。没有跑代码。图号按 PDF 计：teaser Fig. 1、方法 Fig. 2、室内 Fig. 3、油面 Fig. 4；arXiv HTML 把 teaser 和方法图都标成 Fig. 1，室内是 Fig. 2，油面是 Fig. 3。",
    "twoThings": [
     "部署时看不到摩擦、负载、地形，机器人怎样在不到 1 s 内「猜」出它们？为什么猜的是 8 维潜在编码 z，而不是 17 维物理参数 e 本身？",
     "特权教师 + 监督蒸馏出的适应模块，到底比域随机化、系统辨识和「直接把历史喂给策略」多带来了什么？仿真 Table II 和真机 Fig. 3 分别能支持到哪一步？"
    ],
    "opening": [
     "Unitree A1 是一台约 12 kg 的四足机器人。让它在仿真里学会走路不难，难的是直接放到真机上：同一套关节指令，踩在泡沫、油面或背上压了 8 kg 时，实际动作会不一样，而机器人并不知道地面摩擦、负载或电机状态。常见做法有两类：域随机化，让一个策略对各种参数都「差不多能走」，代价是保守；或者到新环境里先收集几分钟数据再估计参数，可机器人还没学会在那里走，收集数据本身就容易摔倒（Sec. I）。",
     "RMA 的押注是：命令的动作和实际动作之间的偏差，本身就带着环境信息，类似卡尔曼滤波从观测历史里估计状态（Sec. I）。于是它把策略拆成两部分：基础策略 π 负责 100 Hz 出关节目标，但需要一个描述环境的 8 维向量 z；适应模块 φ 负责从最近 0.5 s 的状态-动作历史里估计 ẑ，以 10 Hz 更新。训练全在仿真里完成，部署到 A1 时不校准仿真、不在真机上微调。如果这个想法成立，实验里应该看到：加上 φ 之后，在训练没见过的软地面、台阶和负载上明显好于去掉 φ 的版本，并且接近一个「直接知道 z」的上限。"
    ],
    "method": [
     {
      "q": "一个真实样本：A1 从木地板踏上油面塑料布，接下来 3 秒发生了什么？",
      "blocks": [
       {
        "p": "【原文结果】论文在 Sec. V-D 和 PDF Fig. 4 里记录了这个样本：地面铺塑料布并倒油，机器人足端再套一层塑料。机器人以默认步态前进，大约 2 s 时开始打滑，步态节奏被打乱，随后进入适应阶段，最后恢复行走；作者报告油面 90% 的试验成功。下面沿这个样本，把一次控制周期里的数据流走一遍。"
       },
       {
        "figure": {
         "img": {
          "src": "asset:paper-1",
          "ratio": "2031/1346",
          "alt": "RMA 方法总览（arXiv:2107.04034 PDF Fig. 2，arXiv HTML 标为 Fig. 1）：A) 仿真训练分两阶段。Phase 1：特权环境参数 e_t（质量、质心、摩擦、地形高度、电机强度）经 Env Factor Encoder (μ) 压成潜变量 z_t，和当前状态 x_t、上一步动作 a_{t-1} 一起送进 Base Policy (π)，输出动作 a_t 到物理仿真；Phase 2：Adaptation Module (φ) 读最近 50 步（图上标 x_{t-51}…x_{t-1}）的状态和动作，预测 ẑ_t，绿色双向箭头 “Regress” 表示用 z_t 做回归目标，π 固定；红色标可训练模块。B) 部署：φ 以 10 Hz 从最近历史估计 ẑ_t，π 以 100 Hz 用 x_t、a_{t-1} 和最近一次 ẑ_t 出 12 个目标关节角；右侧是 A1 在户外落叶小路上的照片",
          "credit": "arXiv:2107.04034 PDF Fig. 2（从 PDF 高分辨率渲染裁出）",
          "file": "paper-1.png"
         },
         "read": "怎么读这张图：先看上半部分 A 的 Phase 1，左边 e_t 经 μ 变成 z_t 进入 π，这是只有仿真里才拿得到的特权通路；再看 Phase 2，左边换成历史窗口，φ 输出 ẑ_t，绿色 “Regress” 箭头指向 z_t，是监督学习的目标。下半部分 B 是部署：e_t 和 μ 都消失了，只剩 φ（10 Hz）和 π（100 Hz）两条异步支路。"
        }
       },
       {
        "steps": [
         {
          "k": "这一刻看到什么",
          "v": "【原文结果】策略只用本体感知：30 维状态 x_t = 12 个关节位置、12 个关节速度、躯干 roll/pitch、4 个二值足端接触（Sec. IV-A），再加 12 维上一步动作 a_{t-1}。没有相机、没有力传感器直接测摩擦。训练时仿真额外给出 17 维环境参数 e_t：质量和质心位置（3）、12 个电机强度、摩擦系数、脚下局部地形高度；部署时这些都拿不到。"
         },
         {
          "k": "适应模块估计 ẑ",
          "v": "【原文结果】φ 是 1-D CNN：先把每步状态和动作嵌入 32 维，再沿时间卷积（Sec. IV-B）。输入是最近 k=50 步、即 0.5 s 的历史，输出 8 维 ẑ_t（Sec. III-B）。在油面样本里，打滑后 ẑ 的第 1、5 维明显变化，步态恢复后仍保持新值（PDF Fig. 4）。【作者解释】这说明适应模块「检测到了打滑」，并且一直记得地面仍然滑。"
         },
         {
          "k": "基础策略出动作",
          "v": "【原文结果】π 是 3 层 MLP（隐藏层 128），输入 x_t、a_{t-1}、最近一次 ẑ_t，输出 12 个目标关节角，由 PD 控制器转成力矩，Kp=55、Kd=0.8，目标速度为 0（Sec. III-A、IV-A）。"
         },
         {
          "k": "什么时候拿到新估计",
          "v": "【原文结果】φ 约每 0.1 s（10 Hz）更新一次 ẑ，π 每 0.01 s（100 Hz）用「最近一次」的 ẑ 出动作，两者没有统一时钟（Sec. III-C）。【作者解释】异步执行实际不影响性能，因为 ẑ 在真实世界里变化相对不频繁。"
         }
        ]
       }
      ]
     },
     {
      "q": "Phase 1：特权教师怎样学会「按环境调整」？",
      "blocks": [
       {
        "p": "【原文结果】环境编码器 μ（3 层 MLP，256、128）把 17 维 e_t 压成 8 维 z_t，π 和 μ 用 PPO 端到端联合训练，15,000 次迭代，约 24 小时、12 亿步（Sec. III-A、IV-B）。因为 π 能看到 z，它不必对所有环境用同一种保守步态，而是可以针对当前摩擦、负载改变动作。"
       },
       {
        "p": "【原文结果】奖励鼓励以最高 0.35 m/s 前进，并惩罚侧移、做功、地面冲击、力矩抖动、动作幅度、关节速度、姿态倾斜、竖直加速度和足端打滑；惩罚项开始时乘一个小系数 k_0=0.03，按 k_{t+1}=k_t^0.997 逐渐加大，否则策略会学会原地不动甚至摔倒（Sec. III-A、补充 S1）。地形由分形地形生成器产生，不用参考轨迹或预设足端轨迹。"
       },
       {
        "table": {
         "caption": "Table I：环境参数的训练和测试范围",
         "source": "照 arXiv:2107.04034 Table I 抄录",
         "columns": [
          "参数",
          "训练范围",
          "测试范围"
         ],
         "rows": [
          [
           "Friction",
           "[0.05, 4.5]",
           "[0.04, 6.0]"
          ],
          [
           "Kp",
           "[50, 60]",
           "[45, 65]"
          ],
          [
           "Kd",
           "[0.4, 0.8]",
           "[0.3, 0.9]"
          ],
          [
           "Payload (kg)",
           "[0, 6]",
           "[0, 7]"
          ],
          [
           "Center of Mass (cm)",
           "[-0.15, 0.15]",
           "[-0.18, 0.18]"
          ],
          [
           "Motor Strength",
           "[0.90, 1.10]",
           "[0.88, 1.22]"
          ],
          [
           "Re-sample Probability",
           "0.004",
           "0.01"
          ]
         ]
        },
        "read": "怎么读这张表：测试范围每一项都比训练范围宽，仿真测试考的是范围外推；但真机上的泡沫、床垫、油面、沙地并不在这张表里，它们是训练中没建模的接触类型。最后一行是一个 episode 内每步重新采样环境参数的概率，测试时更频繁，所以仿真里环境会在行走途中变化。"
       }
      ]
     },
     {
      "q": "Phase 2：适应模块的「正确答案」从哪来，为什么要用 on-policy 数据？",
      "blocks": [
       {
        "p": "【原文结果】目标值是 Phase 1 的 μ(e_t)，也就是教师算出的 z_t；φ 用 MSE ‖ẑ_t − z_t‖² 做监督回归，Adam，1,000 次迭代，约 3 小时、8,000 万步（Sec. III-B、IV-B）。这就是 RMA 里的蒸馏：教师是能看到特权信息的 μ，学生是只能看历史的 φ，蒸馏的对象不是动作，而是教师内部的环境表示。"
       },
       {
        "p": "【原文结果】如果用教师 z_t 驱动 π 来收集历史，数据里只有走得很顺的轨迹；部署时 φ 的估计不可能完美，机器人会偏离这些轨迹。所以作者从随机初始化的 φ 开始，用 π 配合 φ 当前的 ẑ 滚动收集数据，再用真实 z_t 训练 φ，反复迭代直到收敛，并说明这类似 Ross et al. 的 DAgger [45]（Sec. III-B）。【作者解释】这样 φ 能见到足够多的「探索轨迹」，部署时更鲁棒。"
       },
       {
        "p": "【原文结果】为什么预测 z 而不是 e：作者指出 z 只编码「为了适应当前环境，行为该怎样改变」，不要求还原物理参数本身（Sec. III-B）。【作者解释】Sec. I 给了三点推测：φ 相当于学会了把一段历史映射到系统辨识问题的解；z 是低维非线性投影，能绕开参数互相抵消带来的不可辨识；训练覆盖的情况要能包住真机会遇到的情况。"
       },
       {
        "p": "【原文结果】为什么不直接训练一个吃历史的策略：作者说这样做 (a) 在仿真里步态不自然、性能差，(b) 在机载算力上只能跑 10 Hz，(c) 没有异步结构（Sec. III-C）。论文没有给这个对照的数字表。【我的解读】拆成两个模块后，高频控制回路保持很小，低频模块可以慢慢算历史，这是工程上很实用的一点，但「不拆就更差」目前只有作者的定性说法。"
       }
      ]
     }
    ],
    "experiments": [
     {
      "title": "Table II：仿真里，适应模块离「知道答案」的上限有多近",
      "question": "在测试范围更宽、环境途中会变的仿真里，ẑ 替代真实 z 损失多少？和域随机化、显式系统辨识、需要测试环境样本的 AWR 比怎样？",
      "setup": "按 Table I 的测试范围采样，测试时每步以 0.01 的概率重新采样环境参数；3 个随机初始化策略，每个 1,000 个 episode 取平均。Expert 直接用真实 z_t，是上限；Robust 是不输入 z 的域随机化策略；SysID 预测 ê_t 而不是 ẑ_t；AWR 用测试环境里的 40k 个样本离线优化 ẑ；RMA w/o Adapt 是去掉适应模块的基础策略（Table II、Sec. V）。",
      "observed": "【原文结果】成功率：Robust 62.4%、SysID 56.5%、AWR 41.7%、RMA w/o Adapt 52.1%、RMA 73.5%、Expert 76.2%。RMA 的 TTF 0.85、Reward 5.22、Distance 1.34 m，Expert 为 0.86、5.23、1.35 m。力矩 / 平滑度 / 地面冲击：RMA 500.00 / 92.85 / 4.27，Expert 485.07 / 85.56 / 3.90。",
      "verdict": "在这组仿真设置里，用历史估计的 ẑ 几乎追平直接给真实 z 的上限（73.5% 对 76.2%），比去掉适应模块高 21.4 个百分点；显式回归物理参数的 SysID（56.5%）没有超过域随机化（62.4%），和「不必还原物理参数」的设计一致。",
      "table": {
       "caption": "Table II：仿真测试结果（3 个随机种子 × 1,000 episodes）",
       "source": "照 arXiv:2107.04034 Table II 抄录",
       "columns": [
        "方法",
        "Success (%)",
        "TTF",
        "Reward",
        "Distance (m)",
        "Samples",
        "Torque",
        "Smoothness",
        "Ground Impact"
       ],
       "rows": [
        [
         "Robust [52, 40]",
         "62.4",
         "0.80",
         "4.62",
         "1.13",
         "0",
         "527.59",
         "122.50",
         "4.20"
        ],
        [
         "SysID [57]",
         "56.5",
         "0.74",
         "4.82",
         "1.17",
         "0",
         "565.85",
         "149.75",
         "4.03"
        ],
        [
         "AWR [41]",
         "41.7",
         "0.65",
         "4.17",
         "0.95",
         "40k",
         "599.71",
         "162.60",
         "4.02"
        ],
        [
         "RMA w/o Adapt",
         "52.1",
         "0.75",
         "4.72",
         "1.15",
         "0",
         "524.18",
         "106.25",
         "4.55"
        ],
        [
         "RMA",
         "73.5",
         "0.85",
         "5.22",
         "1.34",
         "0",
         "500.00",
         "92.85",
         "4.27"
        ],
        [
         "Expert",
         "76.2",
         "0.86",
         "5.23",
         "1.35",
         "0",
         "485.07",
         "85.56",
         "3.90"
        ]
       ]
      },
      "read": "怎么读这张表：先看 Success 一列的最后三行，w/o Adapt 52.1 → RMA 73.5 → Expert 76.2，这是「适应模块贡献」和「估计误差代价」；再看 Samples 一列，只有 AWR 需要 40k 个测试环境样本，而且成功率最低，作者解释是环境不断变化时 AWR 适应太慢。第二眼看最后三列：RMA 的力矩和平滑度略差于 Expert，说明估计误差主要体现在动作质量上，而不是成功率上。",
      "lookAgain": "【我的解读】RMA w/o Adapt 52.1% 低于 Robust 62.4%：去掉适应模块的基础策略是配合 z 训练的，本来就不是为「不知道环境」设计的，所以这个消融衡量的是「同一基础策略有没有 ẑ」，不能直接当作 RMA 相对域随机化的全部优势。Robust 与 RMA 的比较（62.4 对 73.5）更接近后者。"
     },
     {
      "title": "Fig. 3：室内真机，适应模块在哪些场景起作用",
      "question": "不校准、不微调直接上 A1，RMA 在训练没建模的软地面、台阶、斜坡和负载上，比 A1 原厂 MPC 控制器和去掉适应模块的版本好多少？",
      "setup": "每个方法每项 5 次试验；若某方法明显失败，只做两次就记为失败，以免损坏硬件。对照只有 A1 原厂控制器和 RMA w/o Adapt。台阶类任务只报成功率（PDF Fig. 3、Sec. V-A）。",
      "observed": "【原文结果】成功率（RMA / w/o Adapt / A1）：Uneven Foam 80 / 0 / 20，Upward Incline 100 / 20 / 100，Mattress 100 / 0 / 100，Step Down-15 100 / 0 / 60，Step Up-6 100 / 40 / 80，Step Up-8 60 / 0 / 20。负载曲线：A1 控制器从 8 kg 起下降；RMA w/o Adapt 负载超过 8 kg 后不再前进但很少摔倒；RMA 能背到 12 kg。",
      "verdict": "去掉适应模块后，在泡沫、床垫、下台阶和 8 kg 以上负载上都明显变差，说明适应模块在这些真机场景里起作用；但斜坡和床垫上 A1 原厂控制器也是 100%，RMA 的优势集中在软、滑、高台阶和大负载这些场景。",
      "table": {
       "caption": "PDF Fig. 3 室内真机成功率（%），每项 5 次",
       "source": "照 arXiv:2107.04034 PDF Fig. 3 表格抄录",
       "columns": [
        "场景",
        "RMA",
        "RMA w/o Adapt",
        "A1 控制器"
       ],
       "rows": [
        [
         "Uneven Foam",
         "80",
         "0",
         "20"
        ],
        [
         "Upward Incline",
         "100",
         "20",
         "100"
        ],
        [
         "Mattress",
         "100",
         "0",
         "100"
        ],
        [
         "Step Down-15",
         "100",
         "0",
         "60"
        ],
        [
         "Step Up-6",
         "100",
         "40",
         "80"
        ],
        [
         "Step Up-8",
         "60",
         "0",
         "20"
        ]
       ]
      },
      "read": "怎么读这张表：逐行比较第一列和第二列，看适应模块的贡献；再看第三列，A1 原厂控制器在 Incline 和 Mattress 上并不差。底部负载曲线看横轴 8 kg 以后：绿线成功率已经为 0，黑线下降，红线到 12 kg 仍较高。",
      "lookAgain": "【原文结果】Fig. 3 的图注写「steps down a height of 15cm with 80% success rate」，而同一张图的 Step Down-15 表格写 RMA 100；两处不一致，原文没有解释，这里两处都照录，不推断原因。另外每项只有 5 次，80% 和 100% 只差一次试验。",
      "figure": {
       "img": {
        "src": "asset:paper-1b",
        "ratio": "2035/1339",
        "alt": "RMA 室内真机结果（arXiv:2107.04034 PDF Fig. 3，HTML 标为 Fig. 2），每项 5 次试验，三行分别是 RMA、RMA w/o Adapt、A1 原厂控制器。左列照片与小表：Uneven Foam 成功率 80 / 0 / 20；Upward Incline 100 / 20 / 100；Mattress 100 / 0 / 100；右列：Step Down-15 100 / 0 / 60（图注正文写 80%，与表中 100 不一致）；Step Up-6 100 / 40 / 80；Step Up-8 60 / 0 / 20。底部 Payload Analysis：负载 0–12 kg 下的成功率、TTF、距离曲线，红线 RMA、绿线 RMA w/o Adapt、黑线 A1；绿线在 5 kg 附近成功率掉到 0，黑线从 8 kg 起明显下降，红线到 12 kg 仍保持较高",
        "credit": "arXiv:2107.04034 PDF Fig. 3（从 PDF 高分辨率渲染裁出）",
        "file": "paper-1b.png"
       },
       "read": "怎么读这张表：逐行比较第一列和第二列，看适应模块的贡献；再看第三列，A1 原厂控制器在 Incline 和 Mattress 上并不差。底部负载曲线看横轴 8 kg 以后：绿线成功率已经为 0，黑线下降，红线到 12 kg 仍较高。"
      }
     },
     {
      "title": "Fig. 4 与户外：适应模块估计的 ẑ 在变化时怎样动",
      "question": "ẑ 真的随环境变化而变化吗？户外训练没见过的地形上表现如何？",
      "setup": "油面样本：记录四足接触时序、膝关节力矩和 ẑ 的第 1、5 维（PDF Fig. 4）；补充材料 Fig. S3 记录行走中往背上扔 5 kg 负载的情况。户外结果来自 PDF Fig. 1 图注和 Sec. V-B。",
      "observed": "【原文结果】约 2 s 开始打滑后，ẑ 的两个分量随之变化；恢复后步态周期与原来相近，力矩幅值变大，ẑ 没有回到原值。负载实验中 ẑ 的第 2、7 维在负载落上时跳变，之后保持。户外：沙地、泥地、土路没有失败；徒步小道下楼梯 70%；水泥堆和碎石堆 80%；油面 90%。",
      "verdict": "这些曲线说明 ẑ 会响应打滑和负载变化，并在变化后保持，与「ẑ 编码环境」的说法相符；但论文没有给出 ẑ 各维与具体物理量的对应关系，所以只能说它是有用的内部表示，不能说某一维就是摩擦或负载。",
      "read": "怎么读这张图（PDF Fig. 4）：从上往下看。先看接触时序里约 2–3.5 s 的红色段，步态节奏乱了；再看力矩，恢复后峰值略高；最后看 ẑ 曲线，在同一时间段交叉变化，之后停在新的水平。",
      "figure": {
       "img": {
        "src": "asset:paper-5",
        "ratio": "2020/1620",
        "alt": "RMA 走油面塑料布时的适应过程（arXiv:2107.04034 PDF Fig. 4，HTML 标为 Fig. 3）：顶部四张照片是 A1 在铺了油的塑料布上行走，足端另套塑料；中间是四只脚（RL、RR、FL、FR）的接触时序，约 2 s 开始打滑、步态节奏被打乱（红色背景段），之后恢复；下面是膝关节力矩曲线，适应后幅值略高；最下面是适应模块估计的 ẑ 第 1、5 维（中值滤波），打滑后明显变化，恢复步态后没有回到原值。底部时间轴分为 Default Gait、Adaptation、Recovered Gait",
        "credit": "arXiv:2107.04034 PDF Fig. 4（从 PDF 高分辨率渲染裁出）",
        "file": "paper-5.png"
       },
       "read": "怎么读这张图（PDF Fig. 4）：从上往下看。先看接触时序里约 2–3.5 s 的红色段，步态节奏乱了；再看力矩，恢复后峰值略高；最后看 ẑ 曲线，在同一时间段交叉变化，之后停在新的水平。"
      }
     }
    ],
    "failure": {
     "title": "看不见的障碍：盲走在下楼和多腿被缠时会失败",
     "task": "【原文结果】户外徒步小道下楼梯、碎石和植被等场景（Sec. V-B、Sec. VI）。机器人只用本体感知，没有视觉。",
     "right": "【原文结果】在沙地、泥地、土路、高草和灌木上没有失败；下楼梯 70%、水泥堆和碎石堆 80% 成功（Fig. 1 图注、Sec. V-B）。",
     "wrong": "【原文结果】作者在结论中写：下楼时突然跌落，或岩石造成多条腿同时受阻这类较大扰动，有时会导致失败（Sec. VI）。",
     "cause": "【作者解释】本体感知只能在接触发生后才知道障碍，盲走无法提前看到台阶落差或障碍位置；要做真正可靠的行走机器人，需要加上机载视觉等外部感知（Sec. VI）。论文没有给出这些失败的分类计数。",
     "lesson": "这个案例把两类问题分开了：RMA 解决的是「接触之后怎样根据本体感知快速调整」，没有解决「接触之前怎样避开」。对人形 loco-manipulation 来说，搬箱子、上台阶同样需要提前看到地形和物体，适应模块只能补后一半。"
    },
    "takeaways": [
     "RMA 的蒸馏对象是教师的环境表示：特权教师把 17 维 e 压成 8 维 z，学生 φ 用最近 0.5 s 历史回归 z，而不是回归物理参数；仿真里 RMA 73.5%，Expert 76.2%，SysID 56.5%（Table II）。",
     "在 A1 真机上，不校准、不微调，适应模块在软地面、下台阶和大负载上带来明显提升（Fig. 3）；但机器人是盲的，每项只有 5 次试验，下楼和多腿受阻时仍会失败（Sec. VI）。"
    ],
    "lookHere": "PDF Fig. 2（方法总览，注意 HTML 标为 Fig. 1）、Table II（各基线与 Expert 上限）和 PDF Fig. 4（油面适应过程）。带着这个问题看：如果把 RMA 的结构搬到人形全身控制，特权信息 e 里应该放哪些量（负载、摩擦、外力、物体质量）？历史 0.5 s 够不够分辨搬起箱子前后的动力学变化？",
    "research": "RMA 是 sim2real 蒸馏的一个标准参照：教师看特权信息，学生看历史，蒸馏的是潜在表示而不是动作。对你做的人形 loco-manipulation，可借鉴的是「把变化较慢的环境信息交给低频模块，高频控制保持轻量」的拆分，以及用 on-policy 数据训练学生。迁移时需要仿真能给出的特权量、可靠的关节/IMU/足端接触信号，以及在人形上重新检查历史长度和更新频率；这些都要实验验证【待验证】。",
    "history": "【原文结果】RMA 发表于 RSS 2021（arXiv 2021-07-08）。作者把 Lee et al. 2020 称为真实世界 RL 足式行走里「最可比」的工作，并指出对方依赖预定义轨迹生成器和电机模型，而 RMA 不用参考轨迹（Sec. I）。相关工作里，域随机化被认为以最优性换鲁棒性，测试时优化潜变量的方法需要多次真实 rollout（Sec. II）。",
    "followups": [
     {
      "name": "VP-Nav: Coupling Vision and Proprioception for Navigation of Legged Robots（arXiv:2112.02094）",
      "href": "https://arxiv.org/abs/2112.02094",
      "kept": "沿用 RMA 的基础策略 + 适应模块，在仿真中训练适应模块估计环境外参，再迁移到真机（VP-Nav 方法部分）。",
      "changed": "基础控制器加入速度指令，支持不同速度下的步态切换；上层加视觉占据图、路径规划和安全模块，把行走策略当作导航系统的底层。"
     },
     {
      "name": "A-RMA: Adapting Rapid Motor Adaptation for Bipedal Robots（arXiv:2205.15299）",
      "href": "https://arxiv.org/abs/2205.15299",
      "kept": "前两个训练阶段与 RMA 相同：特权基础策略，再训练适应模块（A-RMA Fig. 2 图注）。",
      "changed": "增加第三阶段：固定适应模块，用 PPO 在不完美的 ẑ 上再微调基础策略；作者说这对 Cassie 双足在真机上的可靠表现很关键（Fig. 2 图注）。"
     }
    ],
    "corrections": [
     "图号容易混：PDF 中方法图是 Fig. 2、室内结果 Fig. 3、油面 Fig. 4；arXiv HTML 中方法图和 teaser 都标为 Fig. 1。",
     "Step Down-15：Fig. 3 表格为 RMA 100，图注写 80%，原文未解释。",
     "「RMA 不需要任何特权信息」不准确：训练的两个阶段都用到仿真里的特权信息，只是部署时不用。"
    ]
   },
   "library": {
    "id": "rma",
    "short": "RMA",
    "title": "RMA: Rapid Motor Adaptation for Legged Robots",
    "year": 2021,
    "venue": "RSS 2021",
    "orgs": "UC Berkeley、CMU",
    "links": [
     {
      "title": "arXiv:2107.04034",
      "href": "https://arxiv.org/abs/2107.04034"
     },
     {
      "title": "项目页",
      "href": "https://ashish-kmr.github.io/rma-legged-robots/"
     }
    ],
    "areas": [
     {
      "area": "humanoid",
      "sub": "humanoid-wbc"
     },
     {
      "area": "humanoid",
      "sub": "loco-whole-body"
     },
     {
      "area": "eval",
      "sub": "eval-generalization"
     }
    ],
    "whatItDoes": "四足机器人在线适应方法：仿真中训练能看到特权环境参数的基础策略，再把特权编码器的潜在表示蒸馏给只看 0.5 s 状态-动作历史的适应模块；部署到 Unitree A1 时不校准、不微调。",
    "mechanism": "Phase 1：μ 把 17 维 e_t 编码为 8 维 z_t，π(x_t, a_{t-1}, z_t) 用 PPO 联合训练。Phase 2：1-D CNN 适应模块 φ 从最近 50 步历史回归 z_t，用 MSE，数据由 π 配合当前 φ 的 ẑ 滚动收集（on-policy，类似 DAgger）。部署：φ 10 Hz、π 100 Hz 异步运行，π 输出 12 个目标关节角经 PD 控制。",
    "keyResults": [
     {
      "text": "仿真成功率 RMA 73.5%，Expert 76.2%，Robust 62.4%，SysID 56.5%，AWR 41.7%，RMA w/o Adapt 52.1%。",
      "loc": "Table II"
     },
     {
      "text": "室内真机成功率（RMA / w/o Adapt / A1）：Uneven Foam 80/0/20，Mattress 100/0/100，Step Up-8 60/0/20；Step Down-15 表格 100/0/60，图注写 80%。",
      "loc": "PDF Fig. 3"
     },
     {
      "text": "负载：RMA 能背到 12 kg，RMA w/o Adapt 超过 8 kg 后不再前进。",
      "loc": "PDF Fig. 3 图注"
     },
     {
      "text": "户外：沙、泥、土路无失败；下楼梯 70%；水泥堆和碎石堆 80%；油面 90%。",
      "loc": "PDF Fig. 1 图注、Sec. V-B、V-D"
     },
     {
      "text": "训练量：基础策略 15,000 次迭代、约 24 h、12 亿步；适应模块 1,000 次迭代、约 3 h、8,000 万步。",
      "loc": "Sec. IV-B"
     }
    ],
    "limitations": [
     {
      "label": "原文结果",
      "text": "只用本体感知，是盲走；下楼时突然跌落或多条腿被岩石阻挡时有时失败。",
      "source": "Sec. VI"
     },
     {
      "label": "原文结果",
      "text": "室内每项 5 次试验，明显失败的方法只做两次即记失败。",
      "source": "Sec. V-A"
     },
     {
      "label": "原文结果",
      "text": "Step Down-15 的表格（100）与图注（80%）不一致。",
      "source": "PDF Fig. 3"
     },
     {
      "label": "我的解读",
      "text": "「直接把历史喂给单个策略更差」只有定性描述，没有数字对照；RMA w/o Adapt 不是为无特权信息设计的策略。",
      "source": "Sec. III-C、Table II"
     }
    ],
    "openQuestions": [
     {
      "qid": "q-trials",
      "note": "室内每项 5 次，Fig. 3 表格与图注对 Step Down-15 不一致，小差距难以判断。",
      "label": "原文结果"
     },
     {
      "qid": "q-privileged-distill-humanoid",
      "note": "RMA 在四足上用本体感知历史估计 8 维潜在外参；人形 loco-manipulation 中手部负载、物体接触是否同样能从历史里估出来，需要验证。",
      "label": "待验证"
     }
    ],
    "newQuestions": {
     "q-privileged-distill-humanoid": {
      "area": "humanoid",
      "text": "特权教师到历史学生的蒸馏，在人形全身 loco-manipulation 里该蒸馏什么表示？负载、摩擦、外力和手中物体的动力学变化，能否像 RMA 那样从短时本体感知历史中估计出来？"
     }
    },
    "borrow": "做 sim2real 策略时，可以先训练能看特权信息的教师，再把教师的潜在表示蒸馏给看历史的学生，并用学生自己滚出的 on-policy 数据训练；部署时把低频估计模块和高频控制回路异步运行。评测时同时报去掉适应模块和特权上限，才能看出适应模块贡献多少、估计误差损失多少。",
    "uncertain": [
     "venue 按 arXiv 注释与领域常识记为 RSS 2021，未打开 RSS 论文集页面核对。",
     "Fig. S4 的极端泛化曲线没有数值表，未引用具体数值。",
     "「直接把历史输入单个策略」的对照没有给出数字。"
    ],
    "nodes": [
     {
      "id": "anymal-terrain",
      "label": "ANYmal 地形行走",
      "year": 2020,
      "area": "humanoid",
      "url": "https://arxiv.org/abs/2010.11251"
     },
     {
      "id": "humanoid-loco-rl",
      "label": "人形行走 RL",
      "year": 2023,
      "area": "humanoid",
      "url": "https://arxiv.org/abs/2303.03381"
     }
    ],
    "edges": [
     {
      "source": "rma",
      "target": "anymal-terrain",
      "type": "同一问题的不同路线",
      "reason": "两篇都用特权信息训练教师、再得到只靠本体感知的学生来做真实地形行走；RMA 把 Lee et al. 称为最可比的工作，但指出对方依赖预定义轨迹生成器和电机模型，RMA 不用参考轨迹，适应模块由历史回归潜在外参。",
      "loc": "RMA Sec. I、Sec. III-B",
      "label": "原文结果"
     },
     {
      "source": "humanoid-loco-rl",
      "target": "rma",
      "type": "同一问题的不同路线",
      "reason": "humanoid-loco-rl 把 RMA 列为用 TCN 特征显式回归环境属性的估计器方法，自己改为让因果 Transformer 从观测-动作历史中做上下文适应；它同样先训练可观测完整状态的教师，再用 KL 蒸馏加 RL 训练学生。",
      "loc": "humanoid-loco-rl Sec. 2（Related Work）、方法部分与 Fig. 7",
      "label": "我的解读"
     }
    ]
   }
  },
  {
   "id": "paper-ruabench",
   "short": "RUABench：推理时物理不停，GPT-6.2 Astra 离线 23.45 到实时 8.03",
   "title": "RUABench: A Real-Time Dynamic Manipulation Benchmark for Robot-Use Agents",
   "orgs": "清华大学、Striding AI、无问芯穹、NTU、NUS、PKU 等（RUABench Team）",
   "body": "RUABench 给 robot-use agent 加了实时约束：推理期间仿真物理继续推进，并设 Offline、Online-Slow（1/8 速）、Online-Medium（1/4 速）、Online-Real-Time 四档。73 个动态任务配置上，GPT-6.2 Astra 的子任务得分从 Offline 23.45 降到实时 8.03；把推理强度从 low 调到 xhigh，Offline 升到 38.82，实时只从 8.03 到 8.37。只有仿真，作者把上真机列为后续工作。",
   "tags": [
    "robot-use agent",
    "benchmark",
    "实时评测",
    "仿真"
   ],
   "image": {
    "src": "asset:paper-2",
    "ratio": "1577/666",
    "alt": "RUABench 实时运行与评测架构（arXiv:2612.25287 Figure 7）：(a) 单张共享 GPU 上把 200 Hz 物理与 20 Hz 相机/路径规划拆成两条队列，多个环境并发；(b) 非阻塞机器人桥，评测端独占冻结布局、计时门和结果打分器；(c) 被评测系统：robot-use agent 经 agentic harness 调用 observe、move_pose、wait、finish、set_hand、release 等原语，VLA 和 WAM 策略输出动作块；(d)–(g) 峰值时钟滞后从 788 ms 降到 29 ms（−96%），三项优化分别是切片式路径规划（−85% 帧延迟）、批量状态同步（−63% 步时）、选择性碰撞休眠（−93% 物理时间）",
    "credit": "arXiv:2612.25287 Figure 7（HTML 原图）",
    "file": "paper-2.png"
   },
   "images": [
    {
     "src": "asset:paper-2",
     "ratio": "1577/666",
     "alt": "RUABench 实时运行与评测架构（arXiv:2612.25287 Figure 7）：(a) 单张共享 GPU 上把 200 Hz 物理与 20 Hz 相机/路径规划拆成两条队列，多个环境并发；(b) 非阻塞机器人桥，评测端独占冻结布局、计时门和结果打分器；(c) 被评测系统：robot-use agent 经 agentic harness 调用 observe、move_pose、wait、finish、set_hand、release 等原语，VLA 和 WAM 策略输出动作块；(d)–(g) 峰值时钟滞后从 788 ms 降到 29 ms（−96%），三项优化分别是切片式路径规划（−85% 帧延迟）、批量状态同步（−63% 步时）、选择性碰撞休眠（−93% 物理时间）",
     "credit": "arXiv:2612.25287 Figure 7（HTML 原图）",
     "file": "paper-2.png"
    },
    {
     "src": "asset:paper-2b",
     "ratio": "1463/628",
     "alt": "RUABench 的执行协议对比（arXiv:2612.25287 Figure 6）：上栏 Serial Execution，策略 Observe → Infer 时环境 Waiting，执行完才继续；中栏 Serial Execution with Latency Replay，推理后在环境侧回放一段延迟再执行；下栏 Concurrent Execution (Ours)，策略推理期间环境那一行标着 “Physics keeps running”，推理结束后再 Execute",
     "credit": "arXiv:2612.25287 Figure 6（HTML 原图）",
     "file": "paper-2b.png"
    }
   ],
   "skim": {
    "problem": "RUA 推理慢，真实场景在它思考时仍在变化；现有基准多在推理时冻结仿真，看不出延迟怎样影响成败。",
    "change": "把仿真时间绑定到墙钟推理延迟，设四档节奏；推理期间物理照常推进，用冻结布局和评测端打分保证公平。",
    "result": "仿真 73 个配置、零样本 RPent 代码接口、默认 low 推理强度：GPT-6.2 Astra 子任务得分 Offline 23.45 → 实时 8.03，六模型降幅 56.3%–72.9%（Table 2）。",
    "value": "收藏作 RUA 实时性评测的参考，重点看推理强度消融和时间分配分析。",
    "qualifiers": [
     "只有仿真，作者将上真机列为后续工作",
     "Claude Opus 5.5 每个配置只测 1 个布局，其他模型 15 个",
     "默认 low 推理强度、同步逐轮调用",
     "得分为子任务部分得分（0–100），成功率很低"
    ],
    "verdict": "收藏作参考",
    "chase": "追这个问题：实时下降主要是推理慢，还是逐轮同步的 harness 让运动在每次调用时停下？先看 Sec. 6.5 和 Fig. 9（推理占在线时间 53.5%–87.1%，显式等待低于 4.0%），再看 Sec. 6.4 的 low 对 xhigh，判断异步思考或按紧急程度调节推理深度能补回多少。",
    "signals": [
     "Insight：实时节奏下离线排名会反转，深推理的优势几乎消失",
     "可复用：开源评测代码、harness 和实时仿真运行时",
     "证据扎实：同一布局配对评测，含推理强度消融和时间剖析"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】73 个配置覆盖家庭、物流、实验室三类场景，单臂/双臂 × 夹爪/灵巧手四种本体，五项能力：目标选择、精确执行、运动预测、反应控制、长程规划。在线三档的实时因子 ρ∈{1/8, 1/4, 1}；每个配置 15 个固定布局，按配置等权平均（Sec. 3、Sec. 5.1）。运行时把峰值时钟滞后从 788 ms 降到 29 ms（Fig. 7）。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】GPT-6.2 Astra 从 low 调到 xhigh：Offline 23.45 → 38.82，Online-Slow 16.23 → 29.32，Online-Medium 15.56 → 17.81，实时 8.03 → 8.37（Fig. 8 右）。实时档 GPT 得分 8.03、Claude 8.49，排名与 Offline 相反，但 Claude 只测单布局（Sec. 6.1）。六个低推理强度 agent 即使在 Offline 也没有完成任何一个长程规划任务（Sec. 6.3）。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】基线 agent 用同步逐轮循环，且只在仿真中评测；扩展到真机和分层双系统控制器是后续工作（Sec. 7）。【我的解读】Table 3 把 π0.5、GR00T N1.7、FastWAM 作为端到端策略对照，这里只把它们当作比较对象，不作为推荐阅读。"
     }
    ]
   },
   "table": {
    "caption": "Table 2：robot-use agent 排行榜，子任务得分 Score（0–100）与成功率 SR（%）",
    "source": "照 arXiv:2612.25287 Table 2 抄录；Claude Opus 5.5 因 API 限额每个配置只测 1 个布局",
    "columns": [
     "系统",
     "Offline SR",
     "Offline Score",
     "Slow Score",
     "Medium Score",
     "Real-Time SR",
     "Real-Time Score",
     "Overall Score"
    ],
    "rows": [
     [
      "GPT-6.2 Astra",
      "9.77",
      "23.45",
      "16.23",
      "15.56",
      "1.46",
      "8.03",
      "15.82"
     ],
     [
      "Claude Opus 5.5",
      "10.96",
      "22.32",
      "13.85",
      "14.70",
      "2.74",
      "8.49",
      "14.84"
     ],
     [
      "MiniMax-M4",
      "1.55",
      "8.70",
      "5.26",
      "3.90",
      "0.37",
      "2.36",
      "5.05"
     ],
     [
      "Qwen4-Max",
      "1.83",
      "8.11",
      "5.66",
      "3.90",
      "0.09",
      "2.49",
      "5.04"
     ],
     [
      "GLM-5.4",
      "1.00",
      "5.15",
      "3.09",
      "2.50",
      "0.18",
      "2.25",
      "3.25"
     ],
     [
      "DeepSeek-V4.1-Flash",
      "0.73",
      "3.75",
      "3.59",
      "2.59",
      "0.00",
      "1.54",
      "2.87"
     ]
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.25287",
     "href": "https://arxiv.org/abs/2612.25287",
     "site": "arXiv"
    },
    {
     "title": "项目页",
     "href": "https://ruabench.github.io/",
     "site": "项目页"
    },
    {
     "title": "代码 RLinf/RUABench",
     "href": "https://github.com/RLinf/RUABench",
     "site": "GitHub"
    }
   ]
  },
  {
   "id": "paper-skillgem",
   "short": "SkillGEM：从意图与结果的偏差里挖技能，未见 T 恤展开 93.3% 对 52.4%",
   "title": "SkillGEM: Agentic Skill Discovery through Action–Effect Mining – A Case Study on Real-World Robot Garment Manipulation",
   "orgs": "NUS、NTU、RoboScience（Lin Shao 等）",
   "body": "零样本 VLM agent 做真实衣物展开时，经常知道要做什么，却不知道怎么抓、怎么拉。SkillGEM 让 GPT-6 Astra agent 在一件源 T 恤上自主探索，记录每步执行前写下的意图，再由编码 agent 找出「意图之外」的意外效果，只保留能解决反复卡住状态的那些，写成 SKILL.md。技能库冻结后，在七件未见 T 恤上 98/105（93.3%），零样本基础 agent 55/105（52.4%）。",
   "tags": [
    "agentic skill discovery",
    "robot-use agent",
    "可变形物体",
    "双臂 xArm7"
   ],
   "image": {
    "src": "asset:paper-3",
    "ratio": "2042/854",
    "alt": "SkillGEM 总览（arXiv:2612.25417 Figure 3）：1 Autonomous Exploration，xArm7 在紫色 T 恤上按 rank-biased sampling 选动作，保存交互记录（动作前图像、意图、动作、动作后图像）；2 Failure Library，收集机器人反复卡住的状态；3 Surprising Interactions，意图是 “Pull the corner out”，但另一部分衣服也被展开（橙色圈），意图与结果不一致记为 surprise；4 Verify & Filter，只保留能解决某个失败状态的意外结果；5 Skill Consolidation，合并成 SKILL.md（When to use / How to act / When to stop），得到 Opposite pull、Make space、Unfold flap、Extend sleeve 四个技能",
    "credit": "arXiv:2612.25417 Figure 3（HTML 原图）",
    "file": "paper-3.png"
   },
   "images": [
    {
     "src": "asset:paper-3",
     "ratio": "2042/854",
     "alt": "SkillGEM 总览（arXiv:2612.25417 Figure 3）：1 Autonomous Exploration，xArm7 在紫色 T 恤上按 rank-biased sampling 选动作，保存交互记录（动作前图像、意图、动作、动作后图像）；2 Failure Library，收集机器人反复卡住的状态；3 Surprising Interactions，意图是 “Pull the corner out”，但另一部分衣服也被展开（橙色圈），意图与结果不一致记为 surprise；4 Verify & Filter，只保留能解决某个失败状态的意外结果；5 Skill Consolidation，合并成 SKILL.md（When to use / How to act / When to stop），得到 Opposite pull、Make space、Unfold flap、Extend sleeve 四个技能",
     "credit": "arXiv:2612.25417 Figure 3（HTML 原图）",
     "file": "paper-3.png"
    },
    {
     "src": "asset:paper-6",
     "ratio": "1552/1013",
     "alt": "SkillGEM 发现的四个技能示例（arXiv:2612.25417 Figure 9），每格左边是动作前、右边是动作后，蓝箭头为操作方向：(a) Opposite-side unfolding，从一侧拉扯让对侧也展开；(b) Make space，红色 × 标出不可行方向，改为向下拉出空间；(c) Folded-flap unfolding，拉开折叠的衣角；(d) Sleeve extension，把缩进的袖子向外拉出",
     "credit": "arXiv:2612.25417 Figure 9（HTML 原图）",
     "file": "paper-6.png"
    }
   ],
   "skim": {
    "problem": "零样本 VLM agent 展开衣物时，语义上知道目标，却难以选出能产生预期效果的抓取和动作，容易反复失败。",
    "change": "不更新模型，离线挖掘「意图与实际结果不一致」的交互，用反复卡住的失败库筛选，整理成按观察判断适用条件的 SKILL.md。",
    "result": "真机双臂 xArm7，只用一件源 T 恤采集技能并冻结：七件未见 T 恤 98/105（93.3%），零样本基础 agent 55/105（52.4%）；人工重置的难例 10/35 → 30/35（Fig. 8）。",
    "value": "收藏作 RUA 从自身经验积累技能的参考，重点看 Table 1 的两个消融。",
    "qualifiers": [
     "只做 T 恤展开，技能来自单件源衣物",
     "基础 agent 和编码 agent 都是 GPT-6 Astra（high）",
     "消融只在 G0 上各 5 次",
     "成功标准允许轻微局部褶皱"
    ],
    "verdict": "收藏作参考",
    "signals": [
     "证据扎实：真机、七件未见衣物、105 次/方法，并有组件消融",
     "Insight：把意图与结果的偏差当作技能发现信号",
     "可复用：技能以 SKILL.md 形式接回原 agent，不改控制接口"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】探索时基础 agent 给出排序候选和权重，按权重抽样，让排名靠后的动作也有机会执行；编码 agent 离线比较意图与结果，找出 surprise，再用失败库判断它能否解决卡住的状态，最后合并成写有 When to use / How to act / When to stop 的技能（Sec. 3、Fig. 3）。部署时每步只调用一次基础 agent，不重新分析历史。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】Table 1 在 G0 上每种 5 次、人工重置：No Discovery 1/5，去掉意图-结果挖掘（w/o A/E）1/5，去掉失败引导筛选（w/o Failure）2/5，完整 4/5；完整版技能库只有 4 个技能且都被调用过，两个消融版有 14–15 个。探索多样性：混合排序在 150 条记录预算下覆盖 6.60 个有用模式，只取第一名 5.85（Fig. 10）。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】7 次失败全部出现在较大的衣物上，其中 5 次在人工重置下（Sec. 4.2）。部署时单次模型请求延迟两次测量为 22.15 s 和约 28.0 s，不含机器人执行时间（App. A）。【我的解读】只在一类任务上验证，换到其他可变形物体或刚体操作是否同样有效还不知道；消融每组 5 次，差别只有一两次。"
     }
    ]
   },
   "table": {
    "caption": "Table 1：G0 上的技能发现消融，每种 5 次人工重置",
    "source": "照 arXiv:2612.25417 Table 1 抄录；Skills 为「被调用数 / 技能库大小」",
    "columns": [
     "变体",
     "Fail.",
     "A/E",
     "Skills",
     "Success",
     "Steps ↓",
     "IoU ↑"
    ],
    "rows": [
     [
      "No Discovery",
      "N",
      "N",
      "0/0",
      "1/5",
      "12.0",
      "0.52"
     ],
     [
      "w/o A/E",
      "Y",
      "N",
      "10/15",
      "1/5",
      "8.8",
      "0.56"
     ],
     [
      "w/o Failure",
      "N",
      "Y",
      "8/14",
      "2/5",
      "10.2",
      "0.68"
     ],
     [
      "Full SkillGEM",
      "Y",
      "Y",
      "4/4",
      "4/5",
      "5.2",
      "0.84"
     ]
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.25417",
     "href": "https://arxiv.org/abs/2612.25417",
     "site": "arXiv"
    },
    {
     "title": "项目页",
     "href": "https://whiteeurya.github.io/SkillGEM",
     "site": "项目页"
    },
    {
     "title": "代码与提示词 WhiteEurya/SkillGEM",
     "href": "https://github.com/WhiteEurya/SkillGEM/tree/main/prompts",
     "site": "GitHub"
    }
   ]
  },
  {
   "id": "paper-hoi2roi",
   "short": "HOI2ROI：冻结 HOI 生成器 + 会纠错的 SONIC，G1 真机搬箱 53/60",
   "pick": true,
   "title": "HOI2ROI: Toward Reliable Indoor Humanoid Loco-Manipulation from Generated Human-Object Interaction",
   "orgs": "DFKI、Swinburne、VinUniversity、TU Darmstadt 等（Jan Peters、Daniel Sonntag 等）",
   "body": "把现成的人体-物体交互（HOI）生成器和人形动作跟踪器 SONIC 直接串起来，在搬箱任务上拿不到箱子：生成动作有穿插、悬空，跟踪器还会漂移。HOI2ROI 不重训生成器，而是给 SONIC 加三样东西：不需训练的在线潜在引导、按生成器常见错误破坏参考动作后微调出的「识错」跟踪器、以及走路阶段仍用原始 SONIC 的门控。只在 OMOMO 地板搬箱数据上训练，仿真单房间拿起率 88.7%，G1 真机 53/60，直接串 SONIC 为 0/60。",
   "tags": [
    "humanoid",
    "loco-manipulation",
    "SONIC",
    "Unitree G1",
    "HOI 生成"
   ],
   "image": {
    "src": "asset:paper-4",
    "ratio": "2206/957",
    "alt": "HOI2ROI 方法图（arXiv:2612.26246 Figure 3）。上排：冻结的 HOI 生成器（CHOIS / HOI-FHLI）在扫描房间里生成人体-物体动作，重定向为 Unitree G1 的身体计划 m̂ 和物体计划 ô；门控 d_t<0.55 m 之前用原始 SONIC S 行走，接近箱子后切换到微调后的 SONIC S′=(E′, D′)，后者额外接收物体分支；紫色的在线潜在引导用计划与实际位置的偏差，沿标定好的基向量给 token 加修正 Δz。下排三个训练/标定步骤：1 随机潜在扰动，2 拟合偏差到潜变量的线性映射，以及 1 Mocap → G1、2 按生成器常见错误破坏参考计划、3 用 PPO 微调 SONIC",
    "credit": "arXiv:2612.26246 Figure 3（从 PDF 第 5 页 300 dpi 渲染裁出）",
    "file": "paper-4.png"
   },
   "images": [
    {
     "src": "asset:paper-4",
     "ratio": "2206/957",
     "alt": "HOI2ROI 方法图（arXiv:2612.26246 Figure 3）。上排：冻结的 HOI 生成器（CHOIS / HOI-FHLI）在扫描房间里生成人体-物体动作，重定向为 Unitree G1 的身体计划 m̂ 和物体计划 ô；门控 d_t<0.55 m 之前用原始 SONIC S 行走，接近箱子后切换到微调后的 SONIC S′=(E′, D′)，后者额外接收物体分支；紫色的在线潜在引导用计划与实际位置的偏差，沿标定好的基向量给 token 加修正 Δz。下排三个训练/标定步骤：1 随机潜在扰动，2 拟合偏差到潜变量的线性映射，以及 1 Mocap → G1、2 按生成器常见错误破坏参考计划、3 用 PPO 微调 SONIC",
     "credit": "arXiv:2612.26246 Figure 3（从 PDF 第 5 页 300 dpi 渲染裁出）",
     "file": "paper-4.png"
    },
    {
     "src": "asset:paper-7",
     "ratio": "1110/538",
     "alt": "HOI2ROI 真机执行（arXiv:2612.26246 Figure 6）：(a) 扫描房间的俯视图，橙色为计划行走路线、绿色为计划搬运路线，品红为 LiDAR SLAM 记录的实际执行轨迹，蓝色为箱子，浅绿为放下区域；(b) Unitree G1 在真实房间里双手抱着箱子行走的照片",
     "credit": "arXiv:2612.26246 Figure 6（从 PDF 第 7 页 300 dpi 渲染裁出）",
     "file": "paper-7.png"
    }
   ],
   "skim": {
    "problem": "现成 HOI 生成器能在三维场景里生成搬运动作，但直接交给 SONIC 跟踪会失败：动作有穿插和悬空，跟踪器走长路会漂移。",
    "change": "冻结生成器，改执行端：在线潜在引导让 SONIC 跟上计划、绕开障碍；按生成器的典型错误破坏参考来微调跟踪器；走路用原始 SONIC，接近箱子才切换。",
    "result": "仿真 HOI2ROI-Bench：拿起率单房间 88.7%、多房间 87.1%，直接用 SONIC 为 0%；G1 真机只用机载 LiDAR，两个场景共 60 次，拿起 53 次（88.3%），SONIC 0/60（Table 1、Table 3）。",
    "value": "值得升级精读，重点看 Table 2 的门控消融，以及真机失败的 7 次出在哪里。",
    "qualifiers": [
     "只做地板上的刚性箱子搬运",
     "假设已知箱子初始位姿",
     "真机 60 次，其中 10 次额外开启 LiDAR 避障",
     "计划一旦开始执行，中途失败不会重规划"
    ],
    "verdict": "升级精读",
    "chase": "追这个问题：收益主要来自「识错」微调，还是来自不让微调后的网络走路的门控？先看 Table 2：去掉增强，拿起率 88.7→79.5（单房间）、87.1→64.1（多房间）；去掉门控，30 cm 内送达率约减半，多房间跟踪误差 0.21→2.34 m。再看 App. G 的失败案例和真机逐任务结果 Table 5，确认真机上的 7 次失败属于哪一类。",
    "signals": [
     "证据扎实：仿真基准 + G1 真机 60 次 + 逐组件消融",
     "Insight：与其修生成器，不如让执行器学会容忍生成动作的错误",
     "可复用：HOI2ROI-Bench 覆盖 346 个任务、280 个重建场景"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】在线潜在引导：先用随机潜在扰动标定 SONIC token 空间的一组基，再用线性映射把计划偏差变成 token 修正，不需训练（Sec. 3.3、Fig. 3）。识错增强：把手和箱子位置按生成器常见错误破坏，再用 PPO 微调 SONIC（Sec. 3.4）。门控：手离箱子 0.55 m 以内才切换到微调后的 SONIC（Table 2 图注）。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】Table 1 单房间：OmniContact 拿起 49.7%、30 cm 内送达 12.6%；HOI2ROI 88.7% / 81.5%。去掉门控（w/o gate, avoid.）单房间拿起 51.1%，多房间跟踪误差 2.34 m（Table 2）。真机骨盆与参考轨迹的平均偏差 0.097 m，SONIC 为 0.201 m（Table 3）。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】只能在地板高度拿放箱子；假设已知物体初始位姿；避障用静态地图，不考虑行人；计划开始后即使抓取失败也会执行到底，重新规划需要几分钟（Sec. 6、App. G.1）。真机在执行前中止的试验（定位、规划失败等）不计入（App. E.5）。"
     }
    ]
   },
   "table": {
    "caption": "Table 1 节选：HOI2ROI-Bench 单房间与多房间结果",
    "source": "照 arXiv:2612.26246 Table 1 抄录；除 Fid. 外均为 %",
    "columns": [
     "方法",
     "单房间 Pick.",
     "单房间 ≤30 cm",
     "单房间 Fid. (m)",
     "多房间 Pick.",
     "多房间 ≤30 cm",
     "多房间 Fid. (m)"
    ],
    "rows": [
     [
      "SONIC [37]",
      "0.0",
      "0.0",
      "0.50",
      "0.0",
      "0.0",
      "0.70"
     ],
     [
      "ULTRA [20]",
      "7.4",
      "0.0",
      "0.93",
      "11.2",
      "0.0",
      "1.78"
     ],
     [
      "OmniContact [69]",
      "49.7",
      "12.6",
      "0.53",
      "42.1",
      "3.7",
      "1.81"
     ],
     [
      "SceneBot [8]",
      "8.8",
      "4.8",
      "0.74",
      "18.8",
      "12.1",
      "1.43"
     ],
     [
      "HOI2ROI",
      "88.7",
      "81.5",
      "0.12",
      "87.1",
      "69.6",
      "0.18"
     ]
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.26246",
     "href": "https://arxiv.org/abs/2612.26246",
     "site": "arXiv"
    }
   ]
  }
 ],
 "labs": [
  {
   "id": "labs-pi1",
   "title": "Physical Intelligence 发布 π₁：把机器人动作当作和图像、语言并列的「第一类模态」预训练，物理任务时程接近 7 分钟",
   "body": "Physical Intelligence 12 月 16 日发布新一代机器人基础模型 π₁，核心是「action-native multi-modal pre-training」：机器人动作不再只是接在 VLM 后面的输出头，而是和图像、视频、语言一起作为预训练的一种模态。架构是 Mixture of Transformers：VLM 作为理解骨干，generation expert 用 flow matching 同时生成动作和视频帧，value expert 预测价值函数，再用 advantage-conditioned RL 改进。公司借鉴 METR 的 Time Horizon 方法定义「physical task horizon」：在 300 多条程序生成的指令上跑了超过 1 万个 episode、600 小时评测，π₁ 的时程接近 7 分钟，8 个月前的 π0.7 是 39 秒，π0.5 是 8 秒；同一套任务上 GPT-6.2 Astra 为 32 秒、Fable 5.2 为 20 秒。消融实验里，换成同规模开源 VLM（Qwen3-VL）当骨干的常规 VLA 做法，长程任务每小时成功数只有 3.4，π₁ 为 9.8。视觉语言能力上，π₁ 在 38 个公开 benchmark 平均 71.2，低于 Gemini 4 Carbon 的 82.1 和 GPT-6.2 Astra 的 81.1；但在任务规划子集上 77.6，排第二，仅次于 Gemini 4 Carbon 的 78.3。对你的意义：这是「动作本身也是知识来源」路线的一个强样本，消融表能直接看出骨干预训练、推理、RL 和视频联合训练各自贡献多少，适合拿来对照 MMLab 的具身研究。",
   "image": {
    "src": "asset:news-1",
    "ratio": "1200/675",
    "alt": "π₁ 演示画面：机械臂夹爪在木砧板上切黄瓜片",
    "credit": "The Decoder 文章头图（Physical Intelligence 演示视频截图）",
    "file": "news-1.png"
   },
   "table": {
    "caption": "π₁ 消融：长程任务与短程任务的每小时成功数和任务进度",
    "source": "Physical Intelligence π₁ 博客消融图表（2026-12-16）",
    "columns": [
     "设置",
     "长程任务 每小时成功数",
     "长程任务 任务进度 (%)",
     "短程任务 每小时成功数",
     "短程任务 任务进度 (%)"
    ],
    "rows": [
     [
      "Off-the-shelf backbone（Qwen3-VL）",
      "3.4",
      "58.8",
      "36.4",
      "73.2"
     ],
     [
      "No reasoning",
      "6.5",
      "71.3",
      "41.7",
      "78.3"
     ],
     [
      "No RL",
      "—",
      "—",
      "44.8",
      "79.2"
     ],
     [
      "No video co-training",
      "—",
      "—",
      "44.0",
      "76.2"
     ],
     [
      "π₁",
      "9.8",
      "78.7",
      "49.9",
      "83.4"
     ]
    ],
    "align": [
     "start",
     "end",
     "end",
     "end",
     "end"
    ]
   },
   "links": [
    {
     "title": "π1: Expanding the Horizon of Physical Autonomy",
     "href": "https://www.pi.website/blog/pi1",
     "site": "Physical Intelligence",
     "date": "2026-12-16"
    },
    {
     "title": "@physical_int 发布帖（X）",
     "href": "https://x.com/physical_int/status/2133217799464165405",
     "site": "X",
     "date": "2026-12-16"
    },
    {
     "title": "Physical Intelligence reveals new robotic model π1, hitting a nearly seven-minute task horizon",
     "href": "https://the-decoder.com/physical-intelligence-reveals-new-robotic-model-π1-hitting-a-nearly-seven-minute-task-horizon/",
     "site": "The Decoder",
     "date": "2026-12-17"
    }
   ]
  },
  {
   "id": "labs-claude-conjectures",
   "title": "Anthropic 发布 Claude Conjectures：Claude agent 团队挖出数万条生物学候选发现，开放数百条并拿出最多 1 亿美元资助",
   "body": "Anthropic 12 月 17 日发布 Claude Conjectures：过去两个月，其分子生物学团队和成组的 Claude agent 一起检索公开基因组和蛋白质数据，得到「数万条」候选发现，现在把其中精选的数百条做成开放目录，并提供最多 1 亿美元资助给愿意做实验验证的科学家。目录里有按八个字母而非三个字母读取的遗传密码、人脑中此前被忽视的基因、天然存在的基因编辑工具等；公司内部已对其中四条拿到初步证据，包括新的 RNA 引导 DNA 切割酶家族 FRIDGE。每个入选项目首笔资助为 12 万美元现金（含最多 2 万美元间接费用），另加 10 万美元 Claude credits；Anthropic 同时开源了 agent 开发的蛋白结构比对工具 VIA-align。@AnthropicAI 的发布帖约 1.97 万赞、2,583 转发、838 条回复、326 万次展示；Hacker News 上 508 分、295 条评论。对你的意义：这是「AI for Science」从解题走向提出可检验假说的标志性案例，agent 分工（搜索、质疑、复现、打分）的流程也能对照机器人研究里的自动实验设计。",
   "image": {
    "src": "asset:news-2",
    "ratio": "2400/1260",
    "alt": "Claude Conjectures 官方分享图：蓝绿色马赛克底上写着 CLAUDE CONJECTURES",
    "credit": "Anthropic 官方分享图",
    "file": "news-2.jpg"
   },
   "links": [
    {
     "title": "Introducing Claude Conjectures",
     "href": "https://www.anthropic.com/conjectures",
     "site": "Anthropic",
     "date": "2026-12-17"
    },
    {
     "title": "@AnthropicAI 发布帖（X）",
     "href": "https://x.com/AnthropicAI/status/2133613460378243115",
     "site": "X",
     "date": "2026-12-18"
    },
    {
     "title": "Hacker News 讨论",
     "href": "https://news.ycombinator.com/item?id=50938868",
     "site": "Hacker News"
    }
   ]
  },
  {
   "id": "labs-mistral-5",
   "title": "Mistral 与 NVIDIA 合作发布开放权重 Mistral 5 Nano / Flash：Flash 在 AA 智能指数得 40.4，Nano 单张 Hopper 就能跑",
   "body": "Mistral AI 12 月 17 日发布 Mistral 5 系列预览版，官方昵称 NemoChonks，与 NVIDIA 及 Nemotron Coalition 合作预训练，由 Mistral 做后训练。Nano 为 95B 总参数、7B 激活，可在单张 NVIDIA Hopper GPU 上运行；Flash 为 422B 总参数、24B 激活，在 Artificial Analysis Intelligence Index 上得 40.4 分。Mistral 用自家 monorepo 中 200 个留出的已合并 PR 做编码评测，解决率从 Devstral 2 的 6%、10 月 Mistral Large 4 的 60% 提升到 Flash 的 77%。预览期 API 价格：Flash 每百万 token 输入 0.21 美元、输出 0.60 美元，Nano 分别为 0.105 和 0.30 美元；许可证为修改版 MIT，大公司或模型托管商商用受限。Hacker News 上这条 1,020 分、277 条评论。对你的意义：开源权重模型继续往「小激活参数、低成本」走，适合本地部署做机器人高层规划或数据标注；注意大部分数字是厂商自评。",
   "image": {
    "src": "asset:news-3",
    "ratio": "1200/720",
    "alt": "Mistral 5 官方分享图：浅绿色像素底上有两个像素风图标，一个橙色小生物、一个绿色马克杯",
    "credit": "Mistral AI 官方分享图",
    "file": "news-3.jpg"
   },
   "links": [
    {
     "title": "Mistral 5. Nano and Flash",
     "href": "https://mistral.ai/news/mistral-5/",
     "site": "Mistral AI",
     "date": "2026-12-17"
    },
    {
     "title": "Hacker News 讨论",
     "href": "https://news.ycombinator.com/item?id=50940325",
     "site": "Hacker News"
    }
   ]
  },
  {
   "id": "labs-inkling-interaction",
   "title": "Thinking Machines 开放 Inkling Interaction 试用：实时全双工交互模型，能边聊边把任务分给后台 agent",
   "body": "Thinking Machines Lab 12 月 17 日开放 Inkling Interaction 试用，延续它 5 月提出的「interaction models」思路：把交互能力做进模型本身，而不是靠外部脚手架。模型约 410B 总参数、11.6B 激活，始终在线，根据用户看到、说到、做到的内容决定何时插话或保持安静；还能把搜索、构建等任务分叉到并行输出流，再把结果合并回主对话。演示里它通过 MCP 实时调用工具控制一个小机器人，对两个人的对话和互动作出反应；全双工训练数据扩大了 4 倍，达到 400B token。Artificial Analysis 称其在 τ-Voice 2 上得 88.4%。目前可在 playground 试用，Interaction API 先开放给设计合作方。对你的意义：实时交互模型开始直接接机器人控制，和 computer-use agent 一样，是「边感知边行动」接口的一条路线。",
   "image": {
    "src": "asset:news-4",
    "ratio": "2400/1260",
    "alt": "Inkling Interaction 官方封面：一个人坐在客厅沙发旁的地板上用笔记本电脑，画面上有 INKLING INTERACTION 和 THINKING MACHINES 字样",
    "credit": "Thinking Machines Lab 官方封面图",
    "file": "news-4.jpg"
   },
   "links": [
    {
     "title": "Introducing Inkling Interaction",
     "href": "https://thinkingmachines.ai/news/inkling-interaction/",
     "site": "Thinking Machines Lab",
     "date": "2026-12-17"
    },
    {
     "title": "Thinking Machines launches its real-time AI model in limited preview",
     "href": "https://techcrunch.com/2026/12/17/thinking-machines-launches-its-real-time-ai-model-in-limited-preview-about-seven-months-after-first-showing-it/",
     "site": "TechCrunch",
     "date": "2026-12-17"
    }
   ]
  }
 ],
 "industry": [
  {
   "id": "industry-mhs-arm-anthropic",
   "title": "Arm 与 Anthropic 把 Model Hardware Standard 扩展到机器人和工业自动化，Universal Robots 演示让 AI agent 编写机械臂程序",
   "body": "12 月 16 日，Arm、Anthropic 和 HHMI Janelia 宣布把 Model Hardware Standard（MHS）从科研仪器扩展到机器人、工业自动化等 physical AI 场景。MHS 是让 AI agent 安全操作物理设备的规范，目前处于 research preview；Arm 贡献了 Device Connect，让授权 agent 能在网络中发现并操作大量不同厂商的设备。设备所有者决定哪些 agent 能连接、能请求哪些动作，设备自身执行安全限制。合作方包括 AWS（为 Strands Agents 加入 MHS 支持）、Infineon、NXP（在探索）、Oracle，以及 Universal Robots：后者已演示 agent 通过 MHS 编写机器人程序，并计划在 PolyScope X 中提供 agent 控制选项。三方正准备把标准开源。对你的意义：这是「agent 控制硬件」的接口标准化尝试，如果成为事实标准，机器人实验平台接入 LLM agent 的成本会明显下降。",
   "image": {
    "src": "asset:news-5",
    "ratio": "1601/900",
    "alt": "MHS 发布主视觉：深蓝色背景上流动的蓝紫色光带",
    "credit": "Arm Newsroom 官方配图",
    "file": "news-5.jpg"
   },
   "links": [
    {
     "title": "Arm and Anthropic join forces to connect AI agents to the physical world",
     "href": "https://newsroom.arm.com/news/arm-anthropic-model-hardware-standard",
     "site": "Arm Newsroom",
     "date": "2026-12-16"
    },
    {
     "title": "Model Hardware Standard and Arm",
     "href": "https://www.anthropic.com/news/model-hardware-standard-arm",
     "site": "Anthropic",
     "date": "2026-12-16"
    }
   ]
  },
  {
   "id": "industry-skydive-robotics",
   "title": "OpenAI Skydive 被大量用于控制机器人：社区清单收录项目从 174 个涨到 212 个",
   "body": "OpenAI 12 月 14 日推出电脑操作功能 Skydive 后，开发者很快把它接到机器人上。IT之家 12 月 17 日报道，开源清单 Awesome Skydive Robotics 当时收录了 174 个项目，覆盖机械臂、人形机器人、灵巧手，宇树科技、银河通用等国产机器人也在测试名单中。清单里最早的项目是北京大学 DAGroup 的 PyRUA-Skydive，以 15 Hz 把多路摄像头画面传给 Skydive，并借助深度信息把屏幕点击换算成三维位置；Tutor Intelligence 用双臂机器人约 66 秒完成积木装盒；还有团队控制仿真宇树 G1，37 秒把汽水罐放进抽屉。到 12 月 18 日上午 10:12（新加坡时间），该 GitHub 清单显示已收录「212 Skydive projects and demos」。对你的意义：通用电脑操作 agent 正在被当作现成的机器人高层控制器来试，速度快但缺少专门的动作数据和安全约束，适合做一期「通用 agent 能不能当机器人大脑」的口播。",
   "links": [
    {
     "title": "OpenAI 电脑操作 AI 工具 Skydive 破圈控制宇树机器人，37 秒把可乐放进抽屉",
     "href": "https://www.ithome.com/1/043/240.htm",
     "site": "IT之家",
     "date": "2026-12-17"
    },
    {
     "title": "Awesome Skydive Robotics（GitHub）",
     "href": "https://github.com/LambdaHumanoid/Awesome-skydive-robotics",
     "site": "GitHub",
     "date": "2026-12-18"
    }
   ]
  },
  {
   "id": "industry-robot-id-standard",
   "title": "《机器人产品标识码》国家标准发布，2027 年 2 月 1 日实施：20 位编码实现「一机一码」",
   "body": "中新网 12 月 17 日报道，国家市场监督管理总局公布，《机器人产品标识码》国家标准近日获批发布，将于 2027 年 2 月 1 日实施，通过「一机一码」赋予机器人数字身份。标识码采用 20 位字符编码：5 位制造商识别代码、7 位产品说明代码、6 位产品顺序号，以及由扩展位和校验码构成的 2 位其他字段。标识载体至少包括数字存储标识、供人识读标识、机器识读标识三种形式，机器人本体、外包装和随机文件都要标注。报道称，机器人产品类型多样、应用场景交叉，质量追溯和安全监管面临挑战，这是出台该标准的背景。对你的意义：继 12 月初工信部人形机器人强制国标之后，中国继续补齐机器人监管基础设施；「一机一码」也可能成为日后统计机器人出货和部署数据的基础。",
   "links": [
    {
     "title": "中国官方发布新国标赋予机器人数字身份",
     "href": "https://www.chinanews.com.cn/cj/2026/12-17/10750293.shtml",
     "site": "中新网",
     "date": "2026-12-17"
    }
   ]
  },
  {
   "id": "industry-xpeng-hk-rd",
   "title": "小鹏在香港成立研发中心，主攻机器人和通用智能，联动深圳、广州",
   "body": "IT之家 12 月 16 日报道，小鹏集团官方宣布在香港成立研发中心，目标打造小鹏最大的国际研发枢纽。该中心将联动深圳、广州，聚焦机器人与通用智能两大方向，主攻前沿基础研究和高端算法研发。报道回顾，何小鹏在今年 3 月的业绩电话会上表示，2026 年物理 AI 相关研发投入预计提升至 70 亿元；11 月科技日后他称对机器人业务「长期极度乐观、短期保持审慎」，认为机器人产业规模将超过汽车。对你的意义：车企把香港作为机器人和通用智能的国际研发据点，说明国内物理 AI 公司在争夺国际化研究人才，具身方向的就业和研究合作机会值得关注。",
   "links": [
    {
     "title": "小鹏集团官宣在香港成立研发中心：联动深圳、广州，主攻机器人和通用智能",
     "href": "https://www.ithome.com/1/042/826.htm",
     "site": "IT之家",
     "date": "2026-12-16"
    }
   ]
  },
  {
   "id": "industry-xsquare-xrzero-g1",
   "title": "自变量发布 XRZero-G1：用没有机器人参与的人类示范数据，做零样本全身移动操作",
   "body": "自变量机器人（X Square）12 月 17 日在 X 发布 XRZero-G1，主打「Zero-Shot Whole-Body Mobile Manipulation with Robot-Free Data」：不需要目标任务的机器人演示，就能把人类示范迁移到不同机器人本体上。官方称，相比 XRZero-G0，G1 的头部跟踪误差降低 54.4%、手部跟踪误差降低 33.3%，在评测的移动任务上吞吐量是机器人遥操作的 2 倍，并加入触觉和力感知、自动化数据处理。模型由 WALL-OSS-1.0 驱动，可学习从精细桌面操作到推车、铺床等全身任务。该帖互动不高，约 35 赞、3,236 次展示。对你的意义：从人类数据直接迁移到全身 loco-manipulation，正是你关注的方向；不过目前只有官方自报数字，没有论文或第三方评测。",
   "links": [
    {
     "title": "Introducing XRZero-G1（@XSquareRobot，X）",
     "href": "https://x.com/XSquareRobot/status/2133397168186851384",
     "site": "X",
     "date": "2026-12-17"
    }
   ]
  }
 ],
 "platforms": [
  {
   "id": "platforms-douyin",
   "title": "抖音热榜：G20 居前，「苹果收紧 Apple 账户限制」889.3 万排第 10",
   "body": "抖音热榜约 10:40（新加坡时间）未登录读取：置顶为「习近平主席的 G20 峰会时间」，第 2「卢拉回应拒绝签署 G20 宣言」1,152.1 万，第 4「海南自贸港发布‘成绩单’」1,074.1 万；前 50 名没有直接关于 AI 或职场的条目。科技与消费相关最高的是第 10「苹果收紧 Apple 账户限制」889.3 万（中国内地需绑定 +86 手机号、新增 90 天换区等待期，2027 年 1 月 21 日生效），陕视新闻单条视频 3,096 赞、1,646 评、8,865 转发，评论区集中在「为了看 X 推特，我才用美区账号」「切换账号可以吧？一个美区账号、一个国内账号」。另在 rebang.today 侧边栏，知乎热议「Deepseek v4.1 flash 1214 实测」「欧盟对 TikTok 罚 19.1 亿欧元」。",
   "links": [
    {
     "title": "抖音热榜",
     "href": "https://www.douyin.com/hot",
     "site": "抖音",
     "date": "2026-12-18"
    },
    {
     "title": "陕视新闻：苹果收紧 Apple 账户限制",
     "href": "https://www.douyin.com/video/7720435780951670394",
     "site": "抖音",
     "date": "2026-12-18"
    }
   ]
  },
  {
   "id": "platforms-xiaohongshu",
   "title": "小红书发现流：ICLR 2027 放榜、谷歌免费 Mac 操控与具身话题活跃（无公开热搜榜）",
   "body": "小红书网页端无公开热搜榜，且笔记详情页重定向提示扫码打开 App，无法读取评论区；tophub 的小红书节点已停更 8 天。从发现流（约 10:40 SGT 读取）看，AI 圈讨论集中在三类：一是 ICLR 2027 放榜（「惊天大瓜 ICLR 最低分接收 211 分数」146 赞、「快慢思考工作中稿 ICLR 2027」82 赞）；二是 AI 产品与算力（「谷歌凌晨三连炸！Mac 电脑操控免费」121 赞、「12.7 万颗 H200 已经批准销售」196 赞）；三是具身智能（「Skydive 带火了 Sharpa 的泄密视频」129 赞、「如果人形机器人也有 FSD？」83 赞、「在 π₁ 发布之前跟 Sergey Levine 聊了聊」61 赞）。",
   "links": [
    {
     "title": "小红书发现页",
     "href": "https://www.xiaohongshu.com/explore",
     "site": "小红书",
     "date": "2026-12-18"
    },
    {
     "title": "谷歌凌晨三连炸！Mac 电脑操控免费",
     "href": "https://www.xiaohongshu.com/explore/6b2358800000000006024371",
     "site": "小红书",
     "date": "2026-12-18"
    }
   ]
  },
  {
   "id": "platforms-x-astra-epstein",
   "title": "X 上最热的 AI 话题：开发者 @thijs 称用 GPT-6.3 Astra 复原 182 份被粉碎的 Epstein 文件，4.86 万赞",
   "body": "@thijs（斯坦福学生、前 OpenAI 机器人实习生 Thijs Simonian）12 月 17 日 10:45（新加坡时间）发帖称「I've recovered 182 shredded Epstein files」，帖子约 4.86 万赞、7,457 转发、855 条回复、420 万次展示。他在个人博客中写道，把司法部公开的 109 页碎片扫描 PDF 交给 GPT-6.3 Astra，切出 17,637 个碎片，最终在估计 9,772 个碎片中放置了 8,768 个，并公开 182 个拼合面板；FBI 实验室当年的 Matchmaker 软件估计复原率为 22.11%。此前他用碎纸机切碎四份文件再让模型复原的视频，据 The Verge 在 X 上有 5,170 万次观看。其他 AI 相关讨论：@AnthropicAI 发布 Claude Conjectures 约 1.97 万赞；@physical_int 发布 π₁ 约 1.56 万赞。X 的新闻聚合里还有「获奖短篇小说被 AI 检测器判为 AI 生成」「学生不用 AI 写代码作业遭反噬」「Ben Affleck 呼吁 AI 公司别再宣称 AI 有感知」等话题。",
   "links": [
    {
     "title": "@thijs：I've recovered 182 shredded Epstein files（X）",
     "href": "https://x.com/thijs/status/2133393147673882981",
     "site": "X",
     "date": "2026-12-17"
    },
    {
     "title": "Unshredding the Epstein Files",
     "href": "https://thijs.net/posts/epstein-files-unshredded",
     "site": "thijs.net",
     "date": "2026-12-16"
    },
    {
     "title": "People are going viral turning GPT-6.3 Astra into a surveillance machine",
     "href": "https://www.theverge.com/ai-artificial-intelligence/1058449/openai-gpt-astra-surveillance-machine",
     "site": "The Verge",
     "date": "2026-12-18"
    }
   ]
  },
  {
   "id": "platforms-bilibili",
   "title": "B 站：AI 数学争议与「碎纸机」视频热度高，「莱文特一夜间从巨星变为小丑」156.6 万播放",
   "body": "12 月 18 日上午用 B 站公开接口读取（综合热门前 100 条，加按播放量排序、限定 12 月 15 日中午以后发布的关键词搜索）。AI 相关热度最高的是「分析学爱好者」的「证明黎曼猜想的莱文特，一夜间从巨星变为小丑」：156.6 万播放、3.3 万赞、8,350 条评论（12 月 16 日 00:00 发布）；同一 UP 主另有「攻克黎曼猜想的莱文特，为何从新神变为了小丑？」18.8 万播放。碎纸机话题：「网易财经官方」「在GPT-6.3 Astra面前，碎纸机也守不住秘密了」100.9 万播放、2.9 万赞；「智东西」「爱泼斯坦碎纸文件 被GPT-6.3 Astra拼回来了！182份内容曝光」18.0 万播放（12 月 17 日）。AI 生成内容：「真誠最高」「女儿更新后变聪明了…【AI整活放映厅】」103.0 万播放、7.7 万赞，进入综合热门；「时命AIGC」宝可梦对战视频 271.2 万播放。机器人：「RT今日俄罗斯」「中国科学家研发可以吃的机器人」33.0 万播放；「钰子一」浙大博一学生自称解决 JEPA 23.4 万播放。",
   "links": [
    {
     "title": "证明黎曼猜想的莱文特，一夜间从巨星变为小丑",
     "href": "https://www.bilibili.com/video/BV1wbUMzKEy6",
     "site": "哔哩哔哩",
     "date": "2026-12-16"
    },
    {
     "title": "在GPT-6.3 Astra面前，碎纸机也守不住秘密了。",
     "href": "https://www.bilibili.com/video/BV11uU3z1EDg",
     "site": "哔哩哔哩",
     "date": "2026-12-16"
    },
    {
     "title": "女儿更新后变聪明了，聪明全用在偷看电视上【AI整活放映厅】",
     "href": "https://www.bilibili.com/video/BV1tPmUzDEVi",
     "site": "哔哩哔哩",
     "date": "2026-12-16"
    },
    {
     "title": "爱泼斯坦碎纸文件 被GPT-6.3 Astra拼回来了！ 182份内容曝光",
     "href": "https://www.bilibili.com/video/BV1vfm9zEEot",
     "site": "哔哩哔哩",
     "date": "2026-12-17"
    }
   ]
  },
  {
   "id": "platforms-hn",
   "title": "Hacker News：Anna's Archive 关停 3,863 分居首，「I don't want your Claude output」1,806 分、800 条评论",
   "body": "12 月 18 日 10:50（新加坡时间）读取 HN best 和首页：「The end of Anna's Archive」3,863 分、1,081 条评论；加拿大 Bill C-22 相关 2,437 分；「I don't want your Claude output」1,806 分、800 条评论，发帖人抱怨同事不断转发 Claude 生成的长文、让别人替他们核对，评论区延伸到公司里用 agent 代回复 Slack 消息的现象。AI 相关还有 Mistral 5 Nano and Flash 1,020 分、277 条评论；Gemini Titanium 738 分；「Tell HN: Opus5.5 safeguards trigger when asking about Huawei GPU, local models」716 分、328 条评论；Google 与 FTC 和解 618 分；Claude Conjectures 508 分、295 条评论；「Unshredding the Epstein Files」457 分、167 条评论；另有「Ask HN: How should I securely shred documents now?」33 分、98 条评论。π₁ 发布帖只有 46 分、7 条评论。",
   "links": [
    {
     "title": "Hacker News best",
     "href": "https://news.ycombinator.com/best",
     "site": "Hacker News"
    },
    {
     "title": "I don't want your Claude output",
     "href": "https://news.ycombinator.com/item?id=50927814",
     "site": "Hacker News"
    },
    {
     "title": "The end of Anna's Archive",
     "href": "https://news.ycombinator.com/item?id=50924202",
     "site": "Hacker News"
    }
   ]
  }
 ],
 "business": [
  {
   "id": "business-pi-funding",
   "title": "Forbes：Physical Intelligence 完成 15 亿美元融资，估值 206 亿美元，由 Avenir 和 Lux Capital 领投",
   "body": "Forbes 12 月 16 日援引知情人士报道，旧金山机器人 AI 公司 Physical Intelligence 完成 15 亿美元融资，估值 206 亿美元，由现有投资方 Avenir 和 Lux Capital 领投；今年早些时候其估值约为 115 亿美元。公司此前已从 Jeff Bezos、Thrive Capital、CapitalG 等处融资约 20 亿美元。Forbes 援引 PitchBook 数据称，机器人及 physical AI 初创公司 2026 年前九个月融资 504 亿美元，接近 2025 年全年的两倍；同类公司中，Skild AI 1 月融资 14 亿美元，估值超过 140 亿美元。Forbes 还提到，80 亿参数的 π₁ 是从零开始，用文本、图像、视频和遥操作真机数据训练的，公司目前仍以研究为主，通过与合作方部署来收集数据。对你的意义：具身基础模型公司的估值继续快速抬升，资本集中在「通用机器人大脑」而非单一硬件，这类融资节奏会影响实验室和企业的人才流向。",
   "links": [
    {
     "title": "Robot Startup Physical Intelligence Raises $1.5 Billion At $20.6 Billion Valuation",
     "href": "https://www.forbes.com/sites/annatong/2026/12/16/robot-startup-physical-intelligence-raises-15-billion-at-206-billion-valuation/",
     "site": "Forbes",
     "date": "2026-12-16"
    }
   ]
  },
  {
   "id": "business-nvidia-revenue-share",
   "title": "彭博：Nvidia 拟保留美国境外数据中心服务器所有权，按 GPU 每小时租金分成，先拿约 5 美元",
   "body": "IT之家 12 月 18 日援引彭博社报道，Nvidia 开始向云服务商提出新商业模式的定价方案：保留美国境外数据中心服务器的所有权，与云服务商按收入分成，并希望对方承诺未来数年按新模式使用 Vera Rubin 200 芯片。按提议，每小时租金中 Nvidia 先拿约 5 美元，约 5 至 8 美元之间的部分归云服务商，高于约 8 美元的部分再由双方分成。知情人士称条款尚未敲定；新模式适用于销往美国境外的 Vera Rubin 芯片，Nvidia 也在考虑对美国境内部分部署采用同样模式，某些情况下还可能保留回租权。对你的意义：如果落地，Nvidia 会从卖硬件变成算力基础设施的所有者和运营方，可能改变云厂商和研究机构租用高端 GPU 的成本结构。",
   "links": [
    {
     "title": "曝英伟达提出新商业模式：每块 GPU 每小时租金先拿走约 5 美元",
     "href": "https://www.ithome.com/1/043/823.htm",
     "site": "IT之家（援引彭博社）",
     "date": "2026-12-18"
    }
   ]
  },
  {
   "id": "business-nvidia-hf-neutral",
   "title": "Nvidia 承诺维持 Hugging Face 中立：近 130 亿美元收购引发外界担忧",
   "body": "IT之家 12 月 18 日援引彭博社报道，为打消外界对斥资近 130 亿美元收购 Hugging Face 的疑虑，Nvidia 承诺维持后者的中立性。Nvidia 企业 AI 产品副总裁 Justin Boitano 表示，如果破坏平台中立性，恰恰会损害自身看中的价值，「我们绝不会辜负这 1800 万用户的信任」。他解释收购逻辑是：更多人用上低成本 AI 模型后，算力需求最终会增长；Nvidia 会让平台保持完全开放，并与所有系统互通。Nvidia 9 月宣布收购计划后，部分业内人士和民间团体担心这会进一步巩固其在 AI 芯片市场的主导地位。对你的意义：Hugging Face 是机器人和具身研究发布模型、数据集的主要平台，中立承诺是否兑现，关系到开源生态能否继续跨硬件厂商使用。",
   "links": [
    {
     "title": "近 130 亿美元收购引外界疑虑，英伟达承诺将维持 Hugging Face 中立性",
     "href": "https://www.ithome.com/1/043/806.htm",
     "site": "IT之家（援引彭博社）",
     "date": "2026-12-18"
    }
   ]
  }
 ],
 "politics": [
  {
   "id": "politics-duterte-ousted",
   "title": "菲律宾参议院弹劾法庭认定副总统 Sara Duterte 有罪，将其罢免并终身禁止担任公职",
   "body": "BBC 报道，菲律宾参议院弹劾法庭 12 月 17 日（周四）认定副总统 Sara Duterte 聚敛来源不明财富罪名成立，投票将其罢免并禁止担任公职。20 名出席参议员中，15 票有罪，刚好达到定罪所需的三分之二门槛；4 票无罪，另有 1 票「mistrial」，按弃权计算。BBC 称，这是菲律宾首位经弹劾审判定罪而被罢免的副总统，也重创了她角逐 2028 年总统选举的计划，她目前是明显的领跑者。副总统职位空缺通常由总统从参众两院议员中提名继任者，并需两院确认。对你的意义：这是东南亚政局的重大变动，菲律宾 2028 年大选格局和杜特尔特家族的政治影响力都会受影响。",
   "image": {
    "src": "asset:news-6",
    "ratio": "1600/900",
    "alt": "菲律宾副总统 Sara Duterte 在讲台上发言的照片",
    "credit": "BBC News 文章主图",
    "file": "news-6.jpg"
   },
   "links": [
    {
     "title": "Sara Duterte ousted as Philippines vice-president and banned from politics",
     "href": "https://www.bbc.co.uk/news/articles/ck9d77qdlw15o",
     "site": "BBC News",
     "date": "2026-12-17"
    }
   ]
  },
  {
   "id": "politics-uk-lords",
   "title": "英国首相 Burnham 公布十年计划：废除上院，改为民选的「国家与地区参议院」，白金汉宫寻求保证",
   "body": "BBC 报道，英国首相 Andy Burnham 12 月 17 日公布一份 200 页的十年计划，承诺废除上议院（House of Lords），代之以民选的「senate of nations and regions」，并称要在本届议会立法、在下次大选时选出参议院，确保「每一票都算数」。白金汉宫罕见地表态，称正在寻求保证，确认上院在经验和立法审查方面的现有优势如何得到保留；Burnham 对 LBC 表示会认真对待王室的意见。反对党领袖 Kemi Badenoch 称该计划是「Christmas wish list」，没有解决福利开支和国防开支问题，会导致加税。Hacker News 上相关讨论 284 分、301 条评论。对你的意义：这是英国宪政层面的重大改革提议，也和英国政府近期在科技、社交媒体监管上的一系列动作处在同一个执政周期里。",
   "image": {
    "src": "asset:news-7",
    "ratio": "1600/900",
    "alt": "英国首相 Andy Burnham 手持文件在室内发表讲话",
    "credit": "BBC News 文章主图",
    "file": "news-7.jpg"
   },
   "links": [
    {
     "title": "House of Lords to be scrapped in Burnham's 10-year plan as Palace seeks assurances on details",
     "href": "https://www.bbc.co.uk/news/articles/c50mddrpy3j4o",
     "site": "BBC News",
     "date": "2026-12-17"
    },
    {
     "title": "Hacker News 讨论",
     "href": "https://news.ycombinator.com/item?id=50934614",
     "site": "Hacker News"
    }
   ]
  },
  {
   "id": "politics-epstein-override",
   "title": "美国国会推翻特朗普对 Epstein 文件法案的否决，众议院 415 比 5、参议院 98 比 1",
   "body": "BBC 报道，美国国会推翻了特朗普对一项要求公开更多已故性犯罪者 Jeffrey Epstein 相关文件的法案的否决，这是特朗普第二任期内首次被推翻否决；在他最后一刻否决后不到一天，法案即生效。特朗普辩称法案危及 Epstein 受害者的隐私，并可能让美国官员面临法律「攻击」；司法部长 Todd Blanche 暗示可能通过法律挑战阻止实施。众议院以 415 比 5 通过推翻否决，5 名反对者均为共和党人；参议院只有共和党参议员 Tommy Tuberville 投反对票，其余 98 名参议员赞成。法案生效后不久，三名 Epstein 幸存者代表其他受害者提起诉讼，要求在进一步公开文件前加强隐私保护。对你的意义：这是共和党控制的国会对总统的罕见两党一致反弹；同一周，有人用 GPT-6.3 Astra 拼接 Epstein 案中被粉碎的文件，让这件事在科技圈也引发大量讨论。",
   "image": {
    "src": "asset:news-8",
    "ratio": "1600/900",
    "alt": "美国总统特朗普在美国国旗前的照片",
    "credit": "BBC News 文章主图",
    "file": "news-8.jpg"
   },
   "links": [
    {
     "title": "New Epstein files bill becomes law after US Congress overrides Trump veto",
     "href": "https://www.bbc.co.uk/news/articles/cqj9mmre7v1mo",
     "site": "BBC News",
     "date": "2026-12-17"
    }
   ]
  },
  {
   "id": "politics-china-us-truce",
   "title": "中国商务部：中美经贸团队将落实贸易休战协议进一步延期，未透露延长期限",
   "body": "联合早报援引新华社报道，中国商务部新闻发言人黄玲 12 月 17 日在例行新闻发布会上表示，中美双方经贸团队将落实吉隆坡经贸磋商联合安排进一步延期，为双方企业提供稳定预期，但未透露具体延期期限。按吉隆坡安排，美国同意取消对华商品加征的 10% 芬太尼关税、继续暂停 24% 对等关税一年，并暂停出口管制「50% 穿透性规则」等措施；中国相应调整反制措施。双方 9 月已把安排延长两个月至明年 1 月 10 日；12 月 15 日习近平与特朗普在迈阿密会晤后，中方通稿没有提及延期。这是 12 月 16 日期习特会报道的后续进展。对你的意义：延期是否落地，直接影响包括 AI 芯片出口管制在内的中美科技经贸环境。",
   "links": [
    {
     "title": "中国商务部：中美将落实贸易休战协议进一步延期",
     "href": "https://www.zaobao.com.sg/news/china/story20261217-10168499",
     "site": "联合早报（援引新华社）",
     "date": "2026-12-17"
    }
   ]
  }
 ],
 "world": [
  {
   "id": "world-tiktok-eu-fine",
   "title": "欧盟对 TikTok 处以 19.1 亿欧元罚款，并要求其在欧盟停用无限滚动等「成瘾性」功能",
   "body": "BBC 报道，TikTok 被欧盟罚款 19.1 亿欧元（约 16 亿英镑），并被要求在欧盟移除无限滚动等「addictive features」，这是欧盟依据科技监管法律开出的迄今最大罚单。欧盟委员会认为这家中国企业未能处理与用户伤害相关的风险；负责技术事务的委员 Henna Virkkunen 称 TikTok「像老虎机一样运作」，未成年人也能全天 24 小时访问。委员会指出，自动播放和高度个性化推荐会强化过度和强迫性使用，而 TikTok 的屏幕时间限制等工具效果不佳。TikTok 表示强烈反对并将上诉，称这是「政治决定」；其欧盟用户为 1.89 亿。公司须在 2027 年 5 月前提交行动计划。对你的意义：平台设计本身首次被以如此规模处罚，短视频创作者需要留意欧盟后续对推荐机制的调整，这也会影响平台流量分配的讨论。",
   "links": [
    {
     "title": "TikTok fined €1.9bn and told to stop 'addictive features'",
     "href": "https://www.bbc.co.uk/news/articles/cqe8770kw60go",
     "site": "BBC News",
     "date": "2026-12-17"
    }
   ]
  },
  {
   "id": "world-annas-archive",
   "title": "Anna's Archive 宣布可能永久关闭：称因「疑似执法行动」失去服务器控制权",
   "body": "TorrentFreak 报道，影子图书馆搜索引擎 Anna's Archive 发布告别信息，称「由于看似是一次执法行动，我们被锁在服务器之外」，志愿团队平安，但没有服务器和数据访问权限就无法继续运营，「这很可能是 Anna's Archive 的终点」。目前没有版权方或执法机构声称为此事负责。过去一年该网站丢失了一系列域名，并在美国法院被判超过 3.4 亿美元的缺席判决；其麻烦始于约一年前宣布备份 Spotify（包括 8,600 万个音乐文件）之后。网站称大部分数据已由志愿者和「少数公司」备份。Hacker News 上「The end of Anna's Archive」3,863 分、1,081 条评论，是近期最高分之一。对你的意义：这类数据库长期与 AI 训练数据来源的争议相关，关停会影响研究者获取文献的灰色渠道，也再次引出训练数据版权问题。",
   "links": [
    {
     "title": "Anna's Archive Shuts Down Following Apparent Enforcement Action",
     "href": "https://torrentfreak.com/annas-archive-shuts-down-following-apparent-enforcement-action/",
     "site": "TorrentFreak",
     "date": "2026-12-17"
    },
    {
     "title": "Hacker News 讨论",
     "href": "https://news.ycombinator.com/item?id=50924202",
     "site": "Hacker News"
    }
   ]
  },
  {
   "id": "world-sg-canada-framework",
   "title": "新加坡与加拿大签署《经济伙伴关系框架》，锁定新兴科技、能源安全等六大方向",
   "body": "联合早报报道，新加坡总理兼财政部长黄循财在渥太华访问期间，于加拿大时间 12 月 16 日与加拿大总理卡尼交换已签署的《经济伙伴关系框架》，框架即日生效，但不具备法律约束力。框架涵盖六个方向：新兴科技、能源安全、粮食安全、双向投资与可持续金融、供应链韧性与无纸化贸易、公共服务合作；两国还在民用核能和避免双重课税方面取得突破。同日双方交换了《量子科学与技术合作备忘录》和《可持续金融谅解备忘录》，新加坡明年还将在渥太华设立驻加拿大最高专员公署。对你的意义：新加坡作为你目前工作和生活的地方，正在和更多「志同道合」国家搭建供应链和新兴科技合作，量子与 AI 相关科研合作可能随之增加。",
   "links": [
    {
     "title": "新加坡与加拿大签署《经济伙伴关系框架》 锁定六大方向深化合作",
     "href": "https://www.zaobao.com.sg/news/singapore/story20261217-10167720",
     "site": "联合早报",
     "date": "2026-12-17"
    }
   ]
  }
 ],
 "videos": [
  {
   "title": "GPT-6.3 Astra 把碎纸机「破解」了？4.86 万赞拼回 182 份 Epstein 碎纸文件，AI 正在重写物理隐私边界",
   "detail": "热点来源：海外大范围出圈——斯坦福学生 @thijs 12 月 17 日在 X 发帖称用 GPT-6.3 Astra 复原 182 份被粉碎的 Epstein 文件，4.86 万赞、7,457 转发、420 万次展示（https://x.com/thijs/status/2133393147673882981）；据 The Verge，他此前用碎纸机切碎四份文件再复原的视频在 X 播放 5,170 万次（https://www.theverge.com/ai-artificial-intelligence/1058449/openai-gpt-astra-surveillance-machine）；HN「Unshredding the Epstein Files」457 分、167 评（https://news.ycombinator.com/item?id=50930817）；YouTube 上 Dubibubi 相关视频 70.6 万播放（https://www.youtube.com/watch?v=C4vfiHGT9wY）。国内共鸣：B 站网易财经官方视频「在 GPT-6.3 Astra 面前，碎纸机也守不住秘密了」已达 100.9 万播放（https://www.bilibili.com/video/BV11uU3z1EDg）；抖音热榜前 50 未上榜、小红书网页端无法看评论（国内社媒评论区未核实）。评论区争论与痛点：一边是「以后连碎纸机、监控拍到笔杆晃动都不安全了」的隐私恐慌，一边是 The Verge 实测发现读唇和猜 PIN 基本失败、流传视频多来源不明的质疑。和 AI 交叉：视觉推理模型把高成本的人工取证变成了低成本自动化工具。你的独特视角（剑桥 CS / NTU 具身研究者）：拆解「拼碎纸」和「读唇/猜 PIN」为什么一个容易成功、一个容易翻车——前者有高信噪比的边缘几何约束可逐块验证，后者是欠定逆问题、极易幻觉。关键数字：4.86 万赞、5,170 万次播放、17,637 个碎片拼回 8,768 个（FBI 当年软件估计复原率 22.11%）、B 站 100.9 万播放。结构：1）开场：碎纸机一直以为是物理销毁，结果一个大学生用 AI 拼回 182 份文件 2）先泼冷水：The Verge 实测读唇和猜密码全翻车，哪些是真的、哪些是流量造假 3）技术拆解：为什么拼碎纸能成、读唇难成 4）普通人该怎么保护隐私，结尾问观众家里或公司还在用碎纸机吗。"
  },
  {
   "title": "苹果收紧中国内地 Apple ID 换区（+86 绑定 + 90 天等待期）：想用海外 AI 工具的普通人怎么办？",
   "detail": "热点来源：国内强热点——12 月 18 日抖音热榜第 10「苹果收紧 Apple 账户限制」热度 889.3 万（https://www.douyin.com/hot），陕视新闻 12-18 08:33 视频 3,096 赞、1,646 评、8,865 转发（https://www.douyin.com/video/7720435780951670394）；rebang.today 科技榜同步上榜。海外无对应讨论（属中国内地账户规则调整）。评论区在吵什么：一方面吐槽门槛变高（「是苹果针对中国内地，还是中国内地针对苹果！」），另一方面大量实用焦虑围绕外区 App 获取——高赞/代表性评论原话：「为了看 x 推特，我才用美区账号」「切换账号可以吧？一个美区账号。一个国内账号」。戳中痛点：大量国内学生、职场人和开发者靠美区/港区 Apple ID 下载海外 AI App（ChatGPT、Claude、Grok、Gemini 等），新规 2027 年 1 月 21 日生效，直接触及日常工具链。和 AI 交叉：从单纯的苹果账号规则，切到「2027 年国内用户如何低摩擦跟进全球第一梯队 AI 工具与信息差」。你的独特视角（剑桥 CS / 新加坡 NTU 研究者）：讲清「单号换区」和「多区独立账号」的区别，顺带盘点哪些海外 AI 能力已经可以在网页端/开源本地端替代，别为了装一个 App 焦虑。关键数字：抖音热榜第 10、889.3 万热度、8,865 次转发、90 天换区等待期、2027 年 1 月 21 日生效。结构：1）30 秒讲清苹果新规到底改了哪两条 2）评论区最关心的问题：已有美区号受不受影响 3）对国内 AI 用户真正的影响是什么 4）3 个稳妥的应对思路（网页端、开源本地、合规工具），结尾问大家最离不开哪个外区 AI App。"
  },
  {
   "title": "「I don't want your Claude output」冲上 HN 1,806 分：同事把 AI 写的两千字甩给你，职场正在爆发反 AI 垃圾长文潮",
   "detail": "热点来源：海外大范围讨论——Hacker News 帖子「I don't want your Claude output」冲上 1,806 分、800 条评论（https://news.ycombinator.com/item?id=50927814），集中引爆「AI slop 进入工作沟通」的反弹。国内讨论未核实（今天抖音热榜前 50 和小红书发现流未见对应热帖，但国内职场同样普遍存在 AI 生成周报/长邮件痛点）。评论区在吵什么：发帖者抱怨同事越来越习惯把 Claude 生成的大段文字直接转给自己，让接收方花 10 分钟去消化和核对；评论区还提到有员工把 Claude 或 Codex 直接接入 Slack 代回消息，导致团队信任感崩塌。戳中痛点：「你花 5 秒让 AI 生成 2,000 字，却要我花 10 分钟读完并找错」——AI 到底是在帮团队提效，还是把写作成本转嫁成了阅读成本？和 AI 交叉：AI 时代的新职场礼仪与信息密度焦虑。你的独特视角（剑桥 CS / NTU 研究者）：科研组会、审稿（刚放榜的 ICLR 2027 也在吵 AI 审稿和灌水）和职场沟通是同一件事——用 AI 压缩信息（给别人省时间）是礼貌，用 AI 膨胀字数（给别人加负担）是冒犯。关键数字：HN 1,806 分、800 条评论。结构：1）开场抛出这句扎心标题「我不想看你的 Claude 输出」 2）还原 HN 800 条评论里最真实的两个场景（AI 长邮件 + Slack 自动代回） 3）底层逻辑：为什么「发 AI 长文」本质是把认知成本甩锅给对方 4）给观众 3 条立即可用的 AI 职场沟通原则，结尾问大家有没有收到过一眼 AI 味的同事长消息。"
  }
 ],
 "sources": [
  "https://arxiv.org/abs/2107.04034",
  "https://ashish-kmr.github.io/rma-legged-robots/",
  "https://arxiv.org/abs/2612.25287",
  "https://ruabench.github.io/",
  "https://github.com/RLinf/RUABench",
  "https://arxiv.org/abs/2612.25417",
  "https://whiteeurya.github.io/SkillGEM",
  "https://github.com/WhiteEurya/SkillGEM/tree/main/prompts",
  "https://arxiv.org/abs/2612.26246",
  "https://www.pi.website/blog/pi1",
  "https://x.com/physical_int/status/2133217799464165405",
  "https://the-decoder.com/physical-intelligence-reveals-new-robotic-model-π1-hitting-a-nearly-seven-minute-task-horizon/",
  "https://www.anthropic.com/conjectures",
  "https://x.com/AnthropicAI/status/2133613460378243115",
  "https://news.ycombinator.com/item?id=50938868",
  "https://mistral.ai/news/mistral-5/",
  "https://news.ycombinator.com/item?id=50940325",
  "https://thinkingmachines.ai/news/inkling-interaction/",
  "https://techcrunch.com/2026/12/17/thinking-machines-launches-its-real-time-ai-model-in-limited-preview-about-seven-months-after-first-showing-it/",
  "https://newsroom.arm.com/news/arm-anthropic-model-hardware-standard",
  "https://www.anthropic.com/news/model-hardware-standard-arm",
  "https://www.ithome.com/1/043/240.htm",
  "https://github.com/LambdaHumanoid/Awesome-skydive-robotics",
  "https://www.chinanews.com.cn/cj/2026/12-17/10750293.shtml",
  "https://www.ithome.com/1/042/826.htm",
  "https://x.com/XSquareRobot/status/2133397168186851384",
  "https://x.com/thijs/status/2133393147673882981",
  "https://thijs.net/posts/epstein-files-unshredded",
  "https://www.theverge.com/ai-artificial-intelligence/1058449/openai-gpt-astra-surveillance-machine",
  "https://www.bilibili.com/video/BV1wbUMzKEy6",
  "https://www.bilibili.com/video/BV11uU3z1EDg",
  "https://www.bilibili.com/video/BV1tPmUzDEVi",
  "https://www.bilibili.com/video/BV1vfm9zEEot",
  "https://news.ycombinator.com/best",
  "https://news.ycombinator.com/item?id=50927814",
  "https://news.ycombinator.com/item?id=50924202",
  "https://www.forbes.com/sites/annatong/2026/12/16/robot-startup-physical-intelligence-raises-15-billion-at-206-billion-valuation/",
  "https://www.ithome.com/1/043/823.htm",
  "https://www.ithome.com/1/043/806.htm",
  "https://www.bbc.co.uk/news/articles/ck9d77qdlw15o",
  "https://www.bbc.co.uk/news/articles/c50mddrpy3j4o",
  "https://news.ycombinator.com/item?id=50934614",
  "https://www.bbc.co.uk/news/articles/cqj9mmre7v1mo",
  "https://www.zaobao.com.sg/news/china/story20261217-10168499",
  "https://www.bbc.co.uk/news/articles/cqe8770kw60go",
  "https://torrentfreak.com/annas-archive-shuts-down-following-apparent-enforcement-action/",
  "https://www.zaobao.com.sg/news/singapore/story20261217-10167720",
  "https://x.com/ChatGPTGoneWild/status/2132958077133734306",
  "https://news.ycombinator.com/item?id=50930817",
  "https://www.youtube.com/watch?v=C4vfiHGT9wY",
  "https://www.youtube.com/watch?v=1tyywaRhWck",
  "https://www.youtube.com/watch?v=GZ5yON9Bhpk",
  "https://x.com/fucksanremo/status/2133324124193956128",
  "https://x.com/eukindiogenes/status/2133305602663170454",
  "https://www.youtube.com/watch?v=BzDCEgr8Du0",
  "https://news.ycombinator.com/item?id=50945268",
  "https://www.douyin.com/hot",
  "https://www.douyin.com/video/7720435780951670394",
  "https://www.xiaohongshu.com/explore",
  "https://www.xiaohongshu.com/explore/6b2358800000000006024371"
 ]
};

/* ---------- 版块配置 ---------- */

const NEWS_KEYS: NewsKey[] = ["labs", "industry", "platforms", "business", "politics", "world"];
const META: Record<NewsKey | "papers" | "videos", { label: string; heading: string; glyph: Glyph; hue: number }> = {
  papers: { label: "论文", heading: "科研论文与学术动态", glyph: "paper", hue: 0 },
  labs: { label: "实验室", heading: "实验室与公司动态", glyph: "robot", hue: 1 },
  industry: { label: "产业", heading: "AI 产业与科技前沿", glyph: "chip", hue: 2 },
  platforms: { label: "平台", heading: "平台趋势", glyph: "play", hue: 2 },
  business: { label: "商业", heading: "创业与商业", glyph: "bars", hue: 1 },
  politics: { label: "时政", heading: "时事政治", glyph: "civic", hue: -1 },
  world: { label: "要闻", heading: "国内外要闻", glyph: "globe", hue: -1 },
  videos: { label: "选题", heading: "短视频选题", glyph: "spark", hue: 0 },
};

/* ---------- 小工具 ---------- */

function sectionOf(id: string): SectionId {
  if (id.startsWith("paper-")) return "papers";
  for (const k of NEWS_KEYS) if (id.startsWith(k + "-")) return k;
  return "all";
}

function hostOf(url: string): string {
  const m = url.match(/^https?:\/\/([^/]+)/);
  return m ? m[1].replace(/^www\./, "") : url;
}

function picsOf(x: { image?: BriefImage; images?: BriefImage[] }): BriefImage[] {
  const xs = x.images && x.images.length ? x.images.slice() : [];
  if (x.image && !xs.some((i: BriefImage) => i.src === x.image!.src)) xs.unshift(x.image);
  return xs;
}

function paperText(p: Paper): string {
  const out: string[] = [];
  if (p.skim) {
    const k = p.skim;
    out.push(k.problem, k.change, k.result, k.value, k.verdict, k.chase || "", (k.qualifiers || []).join(" "), (k.signals || []).join(" "));
    (k.more || []).forEach((x: KV) => out.push(x.k, x.v));
  }
  if (p.deep) {
    const d = p.deep;
    out.push(d.scope, d.twoThings.join(" "), d.opening.join(" "), d.lookHere, d.research || "", d.history || "", d.takeaways.join(" "));
    d.method.forEach((m: DeepSection) => {
      out.push(m.q);
      m.blocks.forEach((b: DeepBlock) => {
        out.push(b.p || "", b.read || "");
        (b.steps || []).forEach((x: KV) => out.push(x.k, x.v));
      });
    });
    d.experiments.forEach((x: DeepExperiment) => out.push(x.title, x.question, x.setup, x.observed, x.verdict, x.lookAgain || ""));
    out.push(d.failure.title, d.failure.task, d.failure.right, d.failure.wrong, d.failure.cause, d.failure.lesson);
  }
  return out.join(" ");
}

function matches(q: string, parts: string[]): boolean {
  if (!q) return true;
  const needle = q.toLowerCase();
  return parts.some((p) => p.toLowerCase().includes(needle));
}

function usePersisted(key: string): [string[], (id: string, on?: boolean) => void] {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) setIds(JSON.parse(raw) as string[]);
    } catch (err) {
      void err;
    }
  }, [key]);
  const set = (id: string, on?: boolean) =>
    setIds((prev: string[]) => {
      const has = prev.includes(id);
      const want = on === undefined ? !has : on;
      if (want === has) return prev;
      const next = want ? [...prev, id] : prev.filter((x: string) => x !== id);
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch (err) {
        void err;
      }
      return next;
    });
  return [ids, set];
}

function parseVideo(detail: string): { label: string; text: string; steps?: string[] }[] {
  const out: { label: string; text: string; steps?: string[] }[] = [];
  const re = /(切入点|关键数字|结构)：/g;
  const hits: { label: string; at: number; end: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(detail)) !== null) hits.push({ label: m[1], at: m.index, end: m.index + m[0].length });
  if (hits.length === 0) return [{ label: "思路", text: detail }];
  hits.forEach((h, i) => {
    const text = detail.slice(h.end, i + 1 < hits.length ? hits[i + 1].at : undefined).trim().replace(/；$/, "");
    if (h.label === "结构") {
      const steps = text.split(/\d）/).map((s: string) => s.trim().replace(/[；;]$/, "")).filter((s: string) => s.length > 0);
      out.push({ label: h.label, text, steps });
    } else out.push({ label: h.label, text });
  });
  return out;
}

/* ---------- 图标 ---------- */

function Icon({ name, size, color }: { name: Glyph | "star" | "starOn" | "check" | "chev" | "link"; size: number; color: string }) {
  const p = { fill: "none", stroke: color, strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none" }}>
      {name === "paper" ? (
        <g {...p}><path d="M7 3h7l4 4v14H7z" /><path d="M14 3v4h4" /><path d="M10 12h5M10 15h5M10 18h3" /></g>
      ) : name === "robot" ? (
        <g {...p}><rect x="5" y="8" width="14" height="11" rx="3" /><path d="M12 8V5" /><circle cx="12" cy="4" r="1" /><circle cx="9.5" cy="13" r="1.2" /><circle cx="14.5" cy="13" r="1.2" /><path d="M9.5 16.5h5" /></g>
      ) : name === "chip" ? (
        <g {...p}><rect x="7" y="7" width="10" height="10" rx="2" /><path d="M10 4v3M14 4v3M10 17v3M14 17v3M4 10h3M4 14h3M17 10h3M17 14h3" /></g>
      ) : name === "play" ? (
        <g {...p}><rect x="3.5" y="5.5" width="17" height="13" rx="3" /><path d="M10.5 9.5l4 2.5-4 2.5z" /></g>
      ) : name === "bars" ? (
        <g {...p}><path d="M5 19V13M10 19V9M15 19v-4M20 19V5" /><path d="M4 21h17" /></g>
      ) : name === "globe" ? (
        <g {...p}><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17" /><path d="M12 3.5c2.6 2.4 3.8 5.2 3.8 8.5s-1.2 6.1-3.8 8.5c-2.6-2.4-3.8-5.2-3.8-8.5S9.4 5.9 12 3.5z" /></g>
      ) : name === "spark" ? (
        <g {...p}><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path d="M18 16l.8 2.2L21 19l-2.2.8L18 22l-.8-2.2L15 19l2.2-.8z" /></g>
      ) : name === "civic" ? (
        <g {...p}><path d="M4 20h16" /><path d="M6 20V10l6-5 6 5v10" /><path d="M9 20v-5h6v5" /><path d="M12 5v3" /></g>
      ) : name === "star" || name === "starOn" ? (
        <path d="M12 3.8l2.5 5.1 5.6.8-4 3.9 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4-3.9 5.6-.8z" fill={name === "starOn" ? color : "none"} stroke={color} strokeWidth={1.6} strokeLinejoin="round" />
      ) : name === "check" ? (
        <g {...p}><circle cx="12" cy="12" r="8.5" /><path d="M8.3 12.3l2.5 2.5 4.9-5.2" /></g>
      ) : name === "chev" ? (
        <path d="M8 10l4 4 4-4" {...p} />
      ) : (
        <g {...p}><path d="M10 14l4-4" /><path d="M8.5 11.5l-2 2a3 3 0 004.2 4.2l2-2" /><path d="M15.5 12.5l2-2a3 3 0 00-4.2-4.2l-2 2" /></g>
      )}
    </svg>
  );
}

/* ---------- 页面 ---------- */

export default function App() {
  const t = useGrokTheme();
  const [section, setSection] = useState<SectionId>("all");
  const [tag, setTag] = useState<string>("全部");
  const [query, setQuery] = useState<string>("");
  const [onlyStar, setOnlyStar] = useState<boolean>(false);
  const [hideRead, setHideRead] = useState<boolean>(false);
  const [open, setOpen] = useState<string>("");
  const [lightbox, setLightbox] = useState<BriefImage | null>(null);
  const [lbScale, setLbScale] = useState<number>(1);
  const [lbPan, setLbPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [lbCopy, setLbCopy] = useState<string>("");
  const lbScaleRef = useRef(1);
  const lbPanRef = useRef({ x: 0, y: 0 });
  const lbDrag = useRef({
    dragging: false,
    moved: false,
    x: 0,
    y: 0,
    panX: 0,
    panY: 0,
    pointers: {} as Record<string, { x: number; y: number }>,
    startDist: 0,
    startScale: 1,
  });
  const [shot, setShot] = useState<Record<string, number>>({});
  const [fold, setFold] = useState<Record<string, boolean>>({});
  const [read, setRead] = usePersisted("daily-brief-read-" + BRIEF.issueDate);
  const [star, setStar] = usePersisted("daily-brief-star-" + BRIEF.issueDate);

  const LB_MIN = 1;
  const LB_MAX = 8;
  const clampLb = (n: number): number => Math.min(LB_MAX, Math.max(LB_MIN, Math.round(n * 100) / 100));
  const applyScale = (n: number) => {
    const v = clampLb(n);
    lbScaleRef.current = v;
    setLbScale(v);
    if (v <= 1) {
      lbPanRef.current = { x: 0, y: 0 };
      setLbPan({ x: 0, y: 0 });
    }
  };
  const applyPan = (x: number, y: number) => {
    const next = { x, y };
    lbPanRef.current = next;
    setLbPan(next);
  };
  const resetLbView = () => {
    applyScale(1);
    applyPan(0, 0);
  };
  const openLightbox = (img: BriefImage) => {
    resetLbView();
    setLbCopy("");
    setLightbox(img);
  };
  const originHref = (img: BriefImage): string =>
    img.file ? "https://daily-brief-csc.pages.dev/" + BRIEF.issueDate + "/assets/" + img.file : "";

  type WheelLike = { preventDefault: () => void; stopPropagation: () => void; deltaY: number };
  const onLbWheel = (e: WheelLike) => {
    e.preventDefault();
    e.stopPropagation();
    applyScale(lbScaleRef.current * (e.deltaY < 0 ? 1.15 : 1 / 1.15));
  };
  const onLbPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const d = lbDrag.current;
    d.pointers[String(e.pointerId)] = { x: e.clientX, y: e.clientY };
    const pts = Object.keys(d.pointers);
    if (pts.length >= 2) {
      const a = d.pointers[pts[0]];
      const b = d.pointers[pts[1]];
      d.startDist = Math.hypot(a.x - b.x, a.y - b.y);
      d.startScale = lbScaleRef.current;
      d.dragging = false;
    } else {
      d.dragging = true;
      d.moved = false;
      d.x = e.clientX;
      d.y = e.clientY;
      d.panX = lbPanRef.current.x;
      d.panY = lbPanRef.current.y;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onLbPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = lbDrag.current;
    if (!(String(e.pointerId) in d.pointers)) return;
    d.pointers[String(e.pointerId)] = { x: e.clientX, y: e.clientY };
    const ids = Object.keys(d.pointers);
    if (ids.length >= 2 && d.startDist > 0) {
      const a = d.pointers[ids[0]];
      const b = d.pointers[ids[1]];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      applyScale(d.startScale * (dist / d.startDist));
      return;
    }
    if (!d.dragging) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
    if (lbScaleRef.current > 1) applyPan(d.panX + dx, d.panY + dy);
  };
  const onLbPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = lbDrag.current;
    delete d.pointers[String(e.pointerId)];
    d.dragging = false;
    if (Object.keys(d.pointers).length < 2) d.startDist = 0;
  };
  const onLbDoubleClick = (e: MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (lbScaleRef.current > 1) resetLbView();
    else applyScale(2.5);
  };
  const copyLbHint = () => {
    const href = lightbox ? originHref(lightbox) : "";
    setLbCopy(
      href
        ? "画布沙箱无法把图片写入剪贴板。请点击「打开原图」，在新标签页里右键复制或另存。"
        : "画布沙箱无法把图片写入剪贴板。请在图上长按或右键试试；若没有「复制图片」，请到网站版操作。",
    );
  };

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: Event) => {
      const key = (e as unknown as { key?: string }).key;
      if (key === "Escape") setLightbox(null);
      else if (key === "+" || key === "=") applyScale(lbScaleRef.current * 1.25);
      else if (key === "-" || key === "_") applyScale(lbScaleRef.current / 1.25);
      else if (key === "0") resetLbView();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox]);

  const hue = (i: number): string => (i < 0 ? t.dataviz.other : t.dataviz.categorical[i % t.dataviz.categorical.length]);
  const tint = (i: number): string => hue(i) + t.dataviz.areaAlpha;
  const ease = `${t.motion.hover} ${t.motion.easing}`;

  const allIds = useMemo(
    () => [...BRIEF.papers.map((p: Paper) => p.id), ...NEWS_KEYS.flatMap((k: NewsKey) => (BRIEF[k] || []).map((s: Story) => s.id))],
    [],
  );
  const readCount = allIds.filter((id: string) => read.includes(id)).length;

  const tagCounts = useMemo(() => {
    const c: Record<string, number> = {};
    BRIEF.papers.forEach((p: Paper) => p.tags.forEach((g: string) => (c[g] = (c[g] || 0) + 1)));
    return Object.entries(c).sort((a, b) => b[1] - a[1]);
  }, []);

  const keep = (id: string, parts: string[]): boolean =>
    matches(query.trim(), parts) && (!onlyStar || star.includes(id)) && (!hideRead || !read.includes(id) || open === id);

  const papers = BRIEF.papers
    .filter((p: Paper) =>
      (tag === "全部" || p.tags.includes(tag)) &&
      keep(p.id, [p.short, p.title, p.body, p.claim || "", p.orgs, p.tags.join(" "), p.whyPicked || "", p.whyConsensus || "", p.followups || "", p.inHindsight || "", paperText(p)]),
    )
    .slice()
    .sort((a: Paper, b: Paper) => Number(!!b.deepRead) - Number(!!a.deepRead));
  const news: Record<NewsKey, Story[]> = {
    labs: [],
    industry: [],
    platforms: [],
    business: [],
    politics: [],
    world: [],
  };
  NEWS_KEYS.forEach((k: NewsKey) => {
    news[k] = (BRIEF[k] || []).filter((s: Story) => keep(s.id, [s.title, s.body, s.table ? s.table.caption || "" : ""]));
  });
  const videos = BRIEF.videos.filter((v: Video) => !onlyStar && matches(query.trim(), [v.title, v.detail]));
  const show = (id: SectionId): boolean => section === "all" || section === id;
  const visible =
    (show("papers") ? papers.length : 0) +
    NEWS_KEYS.reduce((n: number, k: NewsKey) => n + (show(k) ? news[k].length : 0), 0) +
    (show("videos") ? videos.length : 0);

  const toggleOpen = (id: string) => {
    if (open === id) {
      setOpen("");
      return;
    }
    setOpen(id);
    setRead(id, true);
  };

  const jump = (id: string) => {
    setSection("all");
    setQuery("");
    setTag("全部");
    setOnlyStar(false);
    setHideRead(false);
    setOpen(id);
    setRead(id, true);
    window.setTimeout(() => {
      const el = document.getElementById("card-" + id);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  };

  const resetFilters = () => {
    setSection("all");
    setQuery("");
    setTag("全部");
    setOnlyStar(false);
    setHideRead(false);
  };

  /* ----- 样式片段 ----- */
  const card = (active: boolean, dim: boolean): CSSProperties => ({
    border: `1px solid ${active ? t.border.strong : t.border.default}`,
    borderRadius: t.radius.xl,
    background: t.bg.base,
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
    transition: `border-color ${ease}, opacity ${ease}`,
    opacity: dim ? 0.78 : 1,
    scrollMarginTop: 16,
    minWidth: 0,
  });
  const chip = (on: boolean): CSSProperties => ({
    ...t.font.label,
    fontFamily: t.font.family,
    padding: "5px 11px",
    borderRadius: t.radius.full,
    border: `1px solid ${on ? t.fill.primary : t.border.default}`,
    background: on ? t.fill.primary : "transparent",
    color: on ? t.text.onPrimary : t.text.secondary,
    cursor: "pointer",
    transition: `background ${ease}, color ${ease}, border-color ${ease}`,
  });
  const tagPill: CSSProperties = {
    ...t.font.caption,
    padding: "2px 8px",
    borderRadius: t.radius.full,
    background: t.fill.secondary,
    color: t.text.secondary,
  };
  const iconBtn = (on: boolean): CSSProperties => ({
    ...t.font.label,
    fontFamily: t.font.family,
    display: "inline-flex",
    alignItems: "center",
    gap: 5,
    padding: "6px 10px",
    borderRadius: t.radius.md,
    border: "none",
    background: on ? t.fill.secondary : "transparent",
    color: on ? t.text.primary : t.text.tertiary,
    cursor: "pointer",
    transition: `background ${ease}, color ${ease}`,
  });
  const grid = (min: number): CSSProperties => ({
    display: "grid",
    gridTemplateColumns: `repeat(auto-fill, minmax(min(${min}px, 100%), 1fr))`,
    gap: 16,
    alignItems: "start",
  });
  const kicker = (i: number, label: string, extra?: string): ReactNode => (
    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", ...t.font.label, color: t.text.tertiary }}>
      <span style={{ width: 7, height: 7, borderRadius: 9999, background: hue(i), flex: "none" }} />
      <span style={{ color: t.text.secondary, fontWeight: t.weight.medium }}>{label}</span>
      {extra ? <span>{extra}</span> : null}
    </div>
  );

  const placeholder = (glyph: Glyph, i: number, label: string, height: number): ReactNode => (
    <div
      style={{
        height,
        background: `linear-gradient(135deg, ${tint(i)}, ${t.bg.subtle} 70%)`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        borderBottom: `1px solid ${t.border.subtle}`,
      }}
    >
      <Icon name={glyph} size={34} color={t.text.tertiary} />
      <span style={{ ...t.font.caption, color: t.text.tertiary }}>{label}</span>
    </div>
  );

  const actions = (id: string, isOpen: boolean): ReactNode => (
    <div style={{ display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap", marginTop: "auto", paddingTop: 10 }}>
      <button type="button" style={iconBtn(isOpen)} onClick={() => toggleOpen(id)} aria-expanded={isOpen}>
        <span style={{ display: "inline-flex", transform: isOpen ? "rotate(180deg)" : "none", transition: `transform ${ease}` }}>
          <Icon name="chev" size={16} color={isOpen ? t.text.primary : t.text.tertiary} />
        </span>
        {isOpen ? "收起" : "展开详情"}
      </button>
      <button type="button" style={iconBtn(read.includes(id))} onClick={() => setRead(id)} aria-pressed={read.includes(id)}>
        <Icon name="check" size={16} color={read.includes(id) ? t.text.primary : t.text.tertiary} />
        {read.includes(id) ? "已读" : "标为已读"}
      </button>
      <button type="button" style={iconBtn(star.includes(id))} onClick={() => setStar(id)} aria-pressed={star.includes(id)}>
        <Icon name={star.includes(id) ? "starOn" : "star"} size={16} color={star.includes(id) ? t.text.primary : t.text.tertiary} />
        {star.includes(id) ? "已收藏" : "收藏"}
      </button>
    </div>
  );

  const sourceList = (links: BriefLink[]): ReactNode => (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <span style={{ ...t.font.label, color: t.text.tertiary }}>来源</span>
      {links.map((l: BriefLink) => (
        <div key={l.href} style={{ display: "flex", gap: 8, alignItems: "baseline", flexWrap: "wrap", ...t.font.subtext }}>
          <TextLink href={l.href}>{l.title}</TextLink>
          <span style={{ ...t.font.label, color: t.text.tertiary }}>
            {[l.site || hostOf(l.href), l.date].filter(Boolean).join("，")}
          </span>
        </div>
      ))}
    </div>
  );

  const LABEL_RE = /【(原文结果|作者解释|我的解读|待验证|说明性示例)】/;
  const labelPill = (x: string): CSSProperties => ({
    ...t.font.caption,
    display: "inline-block",
    padding: "0 7px",
    marginRight: 4,
    borderRadius: t.radius.full,
    fontWeight: t.weight.medium,
    background: x === "待验证" ? t.fill.accentSubtle : x === "原文结果" ? t.fill.secondary : "transparent",
    color: x === "待验证" ? t.text.accentDeep : t.text.primary,
    border: x === "待验证" || x === "原文结果" ? "1px solid transparent" : `1px solid ${t.border.strong}`,
    verticalAlign: "1px",
  });
  const rich = (s: string): ReactNode =>
    s.split(LABEL_RE).map((x: string, i: number) =>
      i % 2 === 1 ? (
        <span key={"l" + String(i)} style={labelPill(x)}>
          {x}
        </span>
      ) : (
        <Fragment key={"t" + String(i)}>{x}</Fragment>
      ),
    );
  const bodyText = (s: string, clamp?: number): ReactNode => (
    <p
      style={{
        margin: 0,
        ...t.font.body1,
        color: t.text.secondary,
        ...(clamp
          ? { display: "-webkit-box", WebkitLineClamp: clamp, WebkitBoxOrient: "vertical", overflow: "hidden" }
          : {}),
      }}
    >
      {rich(s)}
    </p>
  );

  const zoomable = (img: BriefImage, height?: number, fit?: "cover" | "contain", showCredit?: boolean): ReactNode => (
    <div
      role="button"
      tabIndex={0}
      onClick={(e: MouseEvent<HTMLDivElement>) => {
        e.stopPropagation();
        openLightbox(img);
      }}
      onDoubleClick={(e: MouseEvent<HTMLDivElement>) => {
        e.stopPropagation();
        openLightbox(img);
      }}
      onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          openLightbox(img);
        }
      }}
      aria-label={"查看大图：" + img.alt}
      style={{
        display: "block",
        width: "100%",
        margin: 0,
        padding: 0,
        border: "none",
        background: "transparent",
        cursor: "zoom-in",
        textAlign: "left",
      }}
    >
      <Image
        src={img.src}
        alt={img.alt}
        ratio={img.ratio}
        height={height}
        fit={fit}
        caption={showCredit ? (img.credit ? "图源：" + img.credit + "。点击或双击放大，可在查看器中继续放大或打开原图。" : "点击或双击放大，可在查看器中继续放大或打开原图。") : undefined}
      />
    </div>
  );

  const thumbs = (id: string, pics: BriefImage[], sel: number): ReactNode =>
    pics.length > 1 ? (
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, padding: "0 16px 12px" }}>
        {pics.map((img: BriefImage, i: number) => (
          <button
            key={img.src + String(i)}
            type="button"
            onClick={(e: MouseEvent<HTMLButtonElement>) => {
              e.stopPropagation();
              setShot((prev: Record<string, number>) => ({ ...prev, [id]: i }));
            }}
            aria-label={"切换到第 " + String(i + 1) + " 张图"}
            aria-pressed={i === sel}
            style={{
              width: 56,
              height: 40,
              padding: 0,
              border: `1px solid ${i === sel ? t.border.strong : t.border.default}`,
              borderRadius: t.radius.sm,
              overflow: "hidden",
              background: t.bg.subtle,
              cursor: "pointer",
            }}
          >
            <Image src={img.src} alt={img.alt} ratio={img.ratio} height={40} fit="cover" />
          </button>
        ))}
      </div>
    ) : null;

  const dataTable = (tb: BriefTable): ReactNode => (
    <div style={{ borderTop: `1px solid ${t.border.subtle}`, paddingTop: 12, display: "flex", flexDirection: "column", gap: 8, overflowX: "auto" }}>
      {tb.caption ? <span style={{ ...t.font.label, color: t.text.primary, fontWeight: t.weight.semibold }}>{tb.caption}</span> : null}
      <table style={{ width: "100%", borderCollapse: "collapse", ...t.font.table, color: t.text.secondary }}>
        <thead>
          <tr>
            {tb.columns.map((c: string, i: number) => (
              <th
                key={c + String(i)}
                style={{
                  textAlign: tb.align && tb.align[i] === "end" ? "right" : i === 0 ? "left" : "right",
                  padding: "6px 8px",
                  borderBottom: `1px solid ${t.border.default}`,
                  color: t.text.tertiary,
                  fontWeight: t.weight.medium,
                  whiteSpace: "nowrap",
                }}
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tb.rows.map((row: string[], r: number) => (
            <tr key={r}>
              {row.map((cell: string, i: number) => (
                <td
                  key={i}
                  style={{
                    textAlign: tb.align && tb.align[i] === "end" ? "right" : i === 0 ? "left" : "right",
                    padding: "6px 8px",
                    borderBottom: `1px solid ${t.border.subtle}`,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {tb.source ? <span style={{ ...t.font.caption, color: t.text.tertiary }}>{tb.source}</span> : null}
    </div>
  );

  const dataBars = (ch: BriefChart): ReactNode => {
    const max = Math.max(...ch.bars.map((b: { value: number }) => b.value), 0) || 1;
    return (
      <div style={{ borderTop: `1px solid ${t.border.subtle}`, paddingTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
        {ch.caption ? <span style={{ ...t.font.label, color: t.text.primary, fontWeight: t.weight.semibold }}>{ch.caption}</span> : null}
        {ch.bars.map((b: { label: string; value: number; display: string }, i: number) => (
          <div key={b.label} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <span style={{ ...t.font.label, color: t.text.secondary }}>{b.label}</span>
              <span style={{ ...t.font.label, color: t.text.primary, fontVariantNumeric: "tabular-nums" }}>{b.display}</span>
            </div>
            <div style={{ height: 6, borderRadius: 9999, background: t.fill.secondary, overflow: "hidden" }}>
              <div
                style={{
                  height: "100%",
                  width: `${(b.value / max) * 100}%`,
                  background: i === ch.emphasis ? t.dataviz.categorical[0] : t.dataviz.singleSeriesRest,
                  borderRadius: 9999,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    );
  };

  const clipCard = (clip: BriefClip): ReactNode => (
    <div style={{ borderTop: `1px solid ${t.border.subtle}`, paddingTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
      <span style={{ ...t.font.label, color: t.text.primary, fontWeight: t.weight.semibold }}>演示视频</span>
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: t.radius.lg,
            background: tint(0),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flex: "none",
          }}
        >
          <Icon name="play" size={22} color={t.text.primary} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
          <TextLink href={clip.href}>{clip.title}</TextLink>
          <span style={{ ...t.font.caption, color: t.text.tertiary }}>{[clip.site || hostOf(clip.href), "在新页面打开"].join(" · ")}</span>
        </div>
      </div>
      {clip.caption ? <span style={{ ...t.font.caption, color: t.text.tertiary }}>{clip.caption}</span> : null}
      {clip.poster ? zoomable(clip.poster, 140, "cover", true) : null}
    </div>
  );

  /* ----- 论文卡片 ----- */
  const kvRow = (k: string, v: string, strong?: boolean): ReactNode => (
    <div key={k} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <span style={{ ...t.font.label, color: strong ? t.text.primary : t.text.tertiary, fontWeight: strong ? t.weight.semibold : t.weight.regular }}>{k}</span>
      {bodyText(v)}
    </div>
  );
  const ruleBlock = (key: string, children: ReactNode): ReactNode => (
    <div key={key} style={{ borderTop: `1px solid ${t.border.subtle}`, paddingTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
      {children}
    </div>
  );
  const blockTitle = (s: string): ReactNode => (
    <span style={{ ...t.font.label, color: t.text.primary, fontWeight: t.weight.semibold }}>{s}</span>
  );
  const deepFigure = (f: DeepFigure, key: string): ReactNode => (
    <div key={key} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ background: t.bg.subtle, borderRadius: t.radius.lg, padding: 8 }}>{zoomable(f.img, undefined, "contain", true)}</div>
      <span style={{ ...t.font.subtext, color: t.text.secondary }}>{rich(f.read)}</span>
    </div>
  );
  const howToRead = (s: string): ReactNode => (
    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <span style={{ ...t.font.label, color: t.text.primary, fontWeight: t.weight.semibold }}>怎么读这张表</span>
      {bodyText(s.replace(/^怎么读这张表：/, ""))}
    </div>
  );
  const h3 = (s: string): ReactNode => (
    <div style={{ ...t.font.heading3, color: t.text.primary, fontWeight: t.weight.semibold, marginTop: 6 }}>{s}</div>
  );
  const kicker2 = (s: string): ReactNode => (
    <span style={{ ...t.font.label, color: t.text.tertiary, letterSpacing: "0.06em" }}>{s}</span>
  );

  const deepArticle = (p: Paper, d: DeepRead): ReactNode => {
    const foldKey = p.id + ":history";
    const folded = !fold[foldKey];
    return (
      <div
        style={{
          flex: "1 1 100%",
          borderTop: `1px solid ${t.border.subtle}`,
          padding: "20px 20px 8px",
          display: "flex",
          flexDirection: "column",
          gap: 14,
          maxWidth: 880,
          width: "100%",
          boxSizing: "border-box",
          margin: "0 auto",
        }}
      >
        {kicker2("从具体研究问题切入")}
        {d.opening.map((x: string, i: number) => (
          <Fragment key={"o" + String(i)}>{bodyText(x)}</Fragment>
        ))}

        {d.method.map((m: DeepSection, mi: number) => (
          <Fragment key={"m" + String(mi)}>
            {ruleBlock("mh" + String(mi), <Fragment>{kicker2("方法 · 问题 " + String(mi + 1))}{h3(m.q)}</Fragment>)}
            {m.blocks.map((b: DeepBlock, bi: number) => (
              <Fragment key={"b" + String(mi) + "-" + String(bi)}>
                {b.p ? bodyText(b.p) : null}
                {b.steps ? (
                  <ol style={{ margin: 0, paddingLeft: 22, display: "flex", flexDirection: "column", gap: 10 }}>
                    {b.steps.map((x: KV) => (
                      <li key={x.k} style={{ ...t.font.body1, color: t.text.secondary }}>
                        <span style={{ ...t.font.label, color: t.text.primary, fontWeight: t.weight.semibold }}>{x.k}</span>
                        <div style={{ marginTop: 2 }}>{rich(x.v)}</div>
                      </li>
                    ))}
                  </ol>
                ) : null}
                {b.figure ? deepFigure(b.figure, "f" + String(mi) + "-" + String(bi)) : null}
                {b.table ? dataTable(b.table) : null}
                {b.read ? howToRead(b.read) : null}
              </Fragment>
            ))}
          </Fragment>
        ))}

        {d.experiments.map((x: DeepExperiment, xi: number) => (
          <Fragment key={"x" + String(xi)}>
            {ruleBlock("xh" + String(xi), <Fragment>{kicker2("实验 " + String(xi + 1) + " · 带你读表")}{h3(x.title)}</Fragment>)}
            {kvRow("要回答的问题", x.question, true)}
            {kvRow("对照怎么做", x.setup, true)}
            {x.table ? dataTable(x.table) : null}
            {x.read ? howToRead(x.read) : null}
            {kvRow("实际观察", x.observed, true)}
            {kvRow("能得出的判断", x.verdict, true)}
            {x.lookAgain ? kvRow("值得再看的一格", x.lookAgain, true) : null}
            {(x.notes || []).map((n: KV) => kvRow(n.k, n.v, true))}
            {x.figure ? deepFigure(x.figure, "xf" + String(xi)) : null}
          </Fragment>
        ))}

        {ruleBlock("fail", <Fragment>{kicker2("失败与边界")}{h3(d.failure.title)}</Fragment>)}
        {d.failure.figure ? deepFigure(d.failure.figure, "ff") : null}
        {kvRow("任务是什么", d.failure.task, true)}
        {kvRow("做对了哪一步", d.failure.right, true)}
        {kvRow("在哪一步出错", d.failure.wrong, true)}
        {kvRow("原因是解释还是验证过", d.failure.cause, true)}
        {kvRow("这个案例帮你区分什么", d.failure.lesson, true)}
        {d.failure.video ? clipCard(d.failure.video) : null}

        {ruleBlock("end", <Fragment>{kicker2("结尾")}{h3("组会上可以复述的判断")}</Fragment>)}
        <ol style={{ margin: 0, paddingLeft: 22, display: "flex", flexDirection: "column", gap: 8 }}>
          {d.takeaways.map((x: string, i: number) => (
            <li key={"tk" + String(i)} style={{ ...t.font.body1, color: t.text.secondary }}>
              {rich(x)}
            </li>
          ))}
        </ol>
        {kvRow("我应该亲自看哪里", d.lookHere, true)}
        {d.research ? kvRow("与你的研究", d.research, true) : null}

        {d.history || (d.followups && d.followups.length) || (d.corrections && d.corrections.length) ? (
          <div style={{ borderTop: `1px solid ${t.border.subtle}`, paddingTop: 10, display: "flex", flexDirection: "column", gap: 10 }}>
            <button
              type="button"
              onClick={() => setFold((prev: Record<string, boolean>) => ({ ...prev, [foldKey]: !prev[foldKey] }))}
              aria-expanded={!folded}
              style={{ ...iconBtn(!folded), alignSelf: "flex-start" }}
            >
              <span style={{ display: "inline-flex", transform: folded ? "none" : "rotate(180deg)", transition: `transform ${ease}` }}>
                <Icon name="chev" size={16} color={folded ? t.text.tertiary : t.text.primary} />
              </span>
              {folded ? "展开：历史定位、后续工作、本期更正" : "收起历史定位与更正"}
            </button>
            {folded ? null : (
              <Fragment>
                {d.history ? kvRow("历史定位", d.history, true) : null}
                {(d.followups || []).map((f: DeepFollowup) => (
                  <div key={f.name} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    {f.href ? <TextLink href={f.href}>{f.name}</TextLink> : blockTitle(f.name)}
                    {kvRow("沿用了什么", f.kept)}
                    {kvRow("改掉了什么", f.changed)}
                  </div>
                ))}
                {d.corrections && d.corrections.length ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {blockTitle("相对旧版的更正")}
                    <ul style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 6 }}>
                      {d.corrections.map((c: string, i: number) => (
                        <li key={"c" + String(i)} style={{ ...t.font.body1, color: t.text.secondary }}>
                          {rich(c)}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </Fragment>
            )}
          </div>
        ) : null}
        {p.video ? clipCard(p.video) : null}
        {sourceList(p.links)}
        {actions(p.id, true)}
      </div>
    );
  };

  const skimFirst = (k: Skim): ReactNode => (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {k.qualifiers && k.qualifiers.length ? (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ ...t.font.label, color: t.text.tertiary }}>限定</span>
          {k.qualifiers.map((q: string) => (
            <span key={q} style={{ ...tagPill, background: "transparent", border: `1px solid ${t.border.strong}`, color: t.text.primary }}>
              {q}
            </span>
          ))}
        </div>
      ) : null}
      {[
        { k: "研究什么", v: k.problem },
        { k: "改了什么", v: k.change },
        { k: "关键结果", v: k.result },
        { k: "阅读价值", v: k.value },
      ].map((x: KV) => (
        <div key={x.k} style={{ display: "flex", gap: 10, alignItems: "baseline" }}>
          <span style={{ ...t.font.label, color: t.text.tertiary, flex: "none", width: 56 }}>{x.k}</span>
          <span style={{ ...t.font.body1, color: t.text.secondary, minWidth: 0 }}>{rich(x.v)}</span>
        </div>
      ))}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <span
          style={{
            ...tagPill,
            fontWeight: t.weight.medium,
            background: k.verdict === "升级精读" ? t.fill.accentSubtle : t.fill.secondary,
            color: k.verdict === "升级精读" ? t.text.accentDeep : t.text.secondary,
          }}
        >
          建议：{k.verdict}
        </span>
        {k.signals && k.signals.length ? <span style={{ ...t.font.label, color: t.text.tertiary }}>入选信号：{k.signals.join(" · ")}</span> : null}
      </div>
    </div>
  );

  const paperCard = (p: Paper): ReactNode => {
    const isOpen = open === p.id;
    const isDeep = !!p.deepRead;
    const wide = isOpen || isDeep;
    const pics = picsOf(p);
    const picSel = Math.min(shot[p.id] || 0, Math.max(pics.length - 1, 0));
    const pic = pics[picSel];
    const legacy = !p.skim && !p.deep;
    const ev = p.evidence || { mainResult: "", baselines: "", metrics: "" };
    const fiveQ: { n: string; en: string; zh: string; v?: string; sub?: { k: string; v: string }[] }[] = [
      { n: "1", en: "Claim", zh: "他们声称了什么", v: p.claim },
      { n: "2", en: "Delta", zh: "比最强前作新在哪", v: p.delta },
      { n: "3", en: "Mechanism", zh: "为什么能 work", v: p.mechanism },
      {
        n: "4",
        en: "Evidence",
        zh: "哪个实验支撑",
        sub: [
          { k: "主结果", v: ev.mainResult },
          { k: "Baseline", v: ev.baselines },
          { k: "指标", v: ev.metrics },
        ],
      },
      { n: "5", en: "Gap", zh: "claim 和 evidence 的落差", v: p.gap },
    ];
    const deepOpen = isOpen && !!p.deep;
    return (
      <article
        key={p.id}
        id={"card-" + p.id}
        style={{ ...card(isOpen, read.includes(p.id) && !isOpen), gridColumn: wide ? "1 / -1" : undefined }}
      >
        <div
          style={wide ? { display: "flex", flexWrap: "wrap", alignItems: "stretch" } : { display: "flex", flexDirection: "column", flex: 1 }}
        >
          <div
            onClick={() => toggleOpen(p.id)}
            style={{
              cursor: "pointer",
              flex: wide ? "1 1 380px" : undefined,
              minWidth: 0,
              background: t.bg.subtle,
              borderRight: wide ? `1px solid ${t.border.subtle}` : undefined,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
            }}
          >
            {pic ? (
              isOpen ? (
                <div>
                  <div style={{ padding: 16 }}>{zoomable(pic, undefined, "contain", true)}</div>
                  {thumbs(p.id, pics, picSel)}
                </div>
              ) : (
                zoomable(pic, wide ? 240 : 190, "cover")
              )
            ) : (
              placeholder("paper", 0, p.short, isOpen ? 260 : wide ? 240 : 190)
            )}
          </div>
          <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 10, flex: wide ? "1.3 1 420px" : 1, minWidth: 0 }}>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              {isDeep ? (
                <span style={{ ...tagPill, background: t.fill.primary, color: t.text.onPrimary, fontWeight: t.weight.medium }}>今日精读</span>
              ) : p.pick ? (
                <span style={{ ...tagPill, background: t.fill.accentSubtle, color: t.text.accentDeep, fontWeight: t.weight.medium }}>今日重点</span>
              ) : null}
              {p.tags.map((g: string) => (
                <span key={g} style={tagPill}>
                  {g}
                </span>
              ))}
            </div>
            <div onClick={() => toggleOpen(p.id)} style={{ cursor: "pointer" }}>
              <div style={{ ...t.font.heading3, color: t.text.primary, fontWeight: t.weight.semibold }}>{p.short}</div>
              <div style={{ ...t.font.subtext, color: t.text.tertiary, marginTop: 4 }}>{p.title}</div>
            </div>
            {legacy && !isDeep && p.whyPicked ? (
              <div style={{ ...t.font.subtext, color: t.text.tertiary }}>为什么入选：{p.whyPicked}</div>
            ) : null}

            {p.skim ? skimFirst(p.skim) : null}
            {p.skim && isOpen ? (
              <Fragment>
                <div style={{ ...t.font.label, color: t.text.secondary }}>{p.orgs}</div>
                {p.skim.chase ? ruleBlock("chase", kvRow("如果升级精读，追这个问题", p.skim.chase, true)) : null}
                {(p.skim.more || []).map((x: KV) => ruleBlock(x.k, kvRow(x.k, x.v, true)))}
                {p.table ? dataTable(p.table) : null}
                {p.chart ? dataBars(p.chart) : null}
                {p.video ? clipCard(p.video) : null}
                {sourceList(p.links)}
              </Fragment>
            ) : null}

            {p.deep ? (
              <Fragment>
                {isOpen ? <div style={{ ...t.font.label, color: t.text.secondary }}>{p.orgs}</div> : null}
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <span style={{ ...t.font.label, color: t.text.primary, fontWeight: t.weight.semibold }}>读完要真正学会的两件事</span>
                  <ol style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 4 }}>
                    {p.deep.twoThings.map((x: string, i: number) => (
                      <li key={"tt" + String(i)} style={{ ...t.font.body1, color: t.text.secondary }}>
                        {x}
                      </li>
                    ))}
                  </ol>
                </div>
                {isOpen ? (
                  <span style={{ ...t.font.subtext, color: t.text.tertiary }}>{p.deep.scope}</span>
                ) : (
                  bodyText(p.body, 4)
                )}
              </Fragment>
            ) : null}

            {legacy && isOpen ? (
              <Fragment>
                <div style={{ ...t.font.label, color: t.text.secondary }}>{p.orgs}</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  {fiveQ.map((q) => (
                    <div key={q.en} style={{ borderTop: `1px solid ${t.border.subtle}`, paddingTop: 12, display: "flex", flexDirection: "column", gap: 6 }}>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "baseline" }}>
                        <span style={{ ...t.font.label, color: t.text.primary, fontWeight: t.weight.semibold }}>{q.n} · {q.en}</span>
                        <span style={{ ...t.font.label, color: t.text.tertiary }}>{q.zh}</span>
                      </div>
                      {q.v ? bodyText(q.v) : null}
                      {q.sub
                        ? q.sub.map((x) => (
                            <div key={x.k} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                              <span style={{ ...t.font.label, color: t.text.tertiary }}>{x.k}</span>
                              {bodyText(x.v)}
                            </div>
                          ))
                        : null}
                    </div>
                  ))}
                  {isDeep
                    ? [
                        { k: "为什么成了共识", v: p.whyConsensus },
                        { k: "后来建立在它之上的重要工作", v: p.followups },
                        { k: "现在回头看的局限或过时之处", v: p.inHindsight },
                      ]
                        .filter((x: { k: string; v?: string }) => !!x.v)
                        .map((x: { k: string; v?: string }) => (
                          <div key={x.k} style={{ borderTop: `1px solid ${t.border.subtle}`, paddingTop: 12, display: "flex", flexDirection: "column", gap: 6 }}>
                            <span style={{ ...t.font.label, color: t.text.primary, fontWeight: t.weight.semibold }}>{x.k}</span>
                            {bodyText(x.v || "")}
                          </div>
                        ))
                    : null}
                  {p.relevance ? (
                    <div style={{ borderTop: `1px solid ${t.border.subtle}`, paddingTop: 12, display: "flex", flexDirection: "column", gap: 6 }}>
                      <span style={{ ...t.font.label, color: t.text.primary, fontWeight: t.weight.semibold }}>与你的研究</span>
                      {bodyText(p.relevance)}
                    </div>
                  ) : null}
                  {p.table ? dataTable(p.table) : null}
                  {p.chart ? dataBars(p.chart) : null}
                  {p.video ? clipCard(p.video) : null}
                </div>
                {sourceList(p.links)}
              </Fragment>
            ) : null}
            {legacy && !isOpen ? bodyText(p.body, 4) : null}
            {deepOpen ? null : actions(p.id, isOpen)}
          </div>
          {deepOpen && p.deep ? deepArticle(p, p.deep) : null}
        </div>
      </article>
    );
  };

  /* ----- 新闻卡片 ----- */
  const storyCard = (k: NewsKey, s: Story, featured: boolean): ReactNode => {
    const isOpen = open === s.id;
    const m = META[k];
    const site = s.links[0] ? s.links[0].site || hostOf(s.links[0].href) : "";
    const wide = isOpen || featured;
    const pics = picsOf(s);
    const picSel = Math.min(shot[s.id] || 0, Math.max(pics.length - 1, 0));
    const pic = pics[picSel];
    return (
      <article
        key={s.id}
        id={"card-" + s.id}
        style={{ ...card(isOpen, read.includes(s.id) && !isOpen), gridColumn: wide ? "1 / -1" : undefined }}
      >
        <div style={wide ? { display: "flex", flexWrap: "wrap" } : { display: "flex", flexDirection: "column", flex: 1 }}>
          <div
            onClick={() => toggleOpen(s.id)}
            style={{ cursor: "pointer", flex: wide ? "1 1 340px" : undefined, minWidth: 0, background: t.bg.subtle }}
          >
            {pic ? (
              isOpen ? (
                <div>
                  <div style={{ padding: 16 }}>{zoomable(pic, undefined, "contain", true)}</div>
                  {thumbs(s.id, pics, picSel)}
                </div>
              ) : (
                zoomable(pic, wide ? 240 : 170, "cover")
              )
            ) : (
              placeholder(m.glyph, m.hue, site || m.label, wide ? 240 : 170)
            )}
          </div>
          <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 10, flex: wide ? "1.2 1 380px" : 1, minWidth: 0 }}>
            {kicker(m.hue, m.label, site)}
            <div
              onClick={() => toggleOpen(s.id)}
              style={{ cursor: "pointer", ...(featured && !isOpen ? t.font.heading2 : t.font.heading3), color: t.text.primary, fontWeight: t.weight.semibold }}
            >
              {s.title}
            </div>
            {isOpen ? (
              <Fragment>
                {bodyText(s.body)}
                {s.table ? dataTable(s.table) : null}
                {s.chart ? dataBars(s.chart) : null}
                {s.video ? clipCard(s.video) : null}
                {sourceList(s.links)}
              </Fragment>
            ) : (
              bodyText(s.body, featured ? 4 : 3)
            )}
            {actions(s.id, isOpen)}
          </div>
        </div>
      </article>
    );
  };

  /* ----- 选题卡片 ----- */
  const videoCard = (v: Video, i: number): ReactNode => {
    const id = "video-" + i;
    const isOpen = open === id;
    const parts = parseVideo(v.detail);
    const hook = parts.find((x) => x.label === "切入点");
    return (
      <article key={id} id={"card-" + id} style={{ ...card(isOpen, false), padding: 20, gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: t.radius.lg,
              background: tint(0),
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flex: "none",
            }}
          >
            <Icon name="play" size={20} color={t.text.primary} />
          </div>
          <span style={{ ...t.font.label, color: t.text.tertiary }}>选题 {i + 1}</span>
        </div>
        <div onClick={() => setOpen(isOpen ? "" : id)} style={{ cursor: "pointer", ...t.font.heading3, color: t.text.primary, fontWeight: t.weight.semibold }}>
          {v.title}
        </div>
        {isOpen ? (
          parts.map((x) => (
            <div key={x.label} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ ...t.font.label, color: t.text.tertiary, fontWeight: t.weight.medium }}>{x.label}</span>
              {x.steps ? (
                <ol style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 6 }}>
                  {x.steps.map((st: string, j: number) => (
                    <li key={j} style={{ ...t.font.body1, color: t.text.secondary }}>
                      {st}
                    </li>
                  ))}
                </ol>
              ) : (
                bodyText(x.text)
              )}
            </div>
          ))
        ) : (
          bodyText(hook ? hook.text : v.detail, 3)
        )}
        <div style={{ marginTop: "auto" }}>
          <button type="button" style={iconBtn(isOpen)} onClick={() => setOpen(isOpen ? "" : id)} aria-expanded={isOpen}>
            <span style={{ display: "inline-flex", transform: isOpen ? "rotate(180deg)" : "none", transition: `transform ${ease}` }}>
              <Icon name="chev" size={16} color={isOpen ? t.text.primary : t.text.tertiary} />
            </span>
            {isOpen ? "收起" : "看完整结构"}
          </button>
        </div>
      </article>
    );
  };

  const totalNews = NEWS_KEYS.reduce((n: number, k: NewsKey) => n + (BRIEF[k] || []).length, 0);
  const sectionOptions = [
    { value: "all" as SectionId, label: "全部" },
    { value: "papers" as SectionId, label: "论文", count: BRIEF.papers.length },
    ...NEWS_KEYS.filter((k: NewsKey) => (BRIEF[k] || []).length > 0).map((k: NewsKey) => ({ value: k as SectionId, label: META[k].label, count: (BRIEF[k] || []).length })),
    { value: "videos" as SectionId, label: "选题", count: BRIEF.videos.length },
  ];
  const [mm, dd] = BRIEF.issueDate.slice(5).split("-");

  return (
    <Page
      title="每日资讯简报"
      summary={`${BRIEF.dateLabel}，重点看 ${BRIEF.focus}。点卡片看详情，可标记已读和收藏。`}
      width="wide"
      lang="zh-Hans"
    >
      {/* ===== Hero ===== */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(340px, 100%), 1fr))",
          gap: 28,
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 14, minWidth: 0 }}>
          <span style={{ ...t.font.subtext, color: t.text.tertiary }}>
            {BRIEF.weekday}，{BRIEF.timezone}
          </span>
          <div
            style={{
              fontFamily: t.font.family,
              fontSize: 76,
              lineHeight: "76px",
              letterSpacing: "-0.03em",
              fontWeight: t.weight.semibold,
              color: t.text.primary,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {Number(mm)}
            <span style={{ color: t.text.tertiary, fontWeight: t.weight.regular }}>/</span>
            {Number(dd)}
          </div>
          <div style={{ ...t.font.body1, color: t.text.secondary }}>
            {BRIEF.papers.some((p: Paper) => p.deepRead)
              ? `今天 ${BRIEF.papers.filter((p: Paper) => !p.deepRead).length} 篇新论文、${BRIEF.papers.filter((p: Paper) => p.deepRead).length} 篇精读、${totalNews} 条动态、${BRIEF.videos.length} 个视频选题。`
              : `今天 ${BRIEF.papers.length} 篇论文、${totalNews} 条动态、${BRIEF.videos.length} 个视频选题。`}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, maxWidth: 360 }}>
            <div style={{ display: "flex", justifyContent: "space-between", ...t.font.label, color: t.text.tertiary }}>
              <span>阅读进度</span>
              <span style={{ fontVariantNumeric: "tabular-nums" }}>
                {readCount} / {allIds.length}
                {star.length ? `，收藏 ${star.length}` : ""}
              </span>
            </div>
            <div style={{ height: 6, borderRadius: 9999, background: t.fill.secondary, overflow: "hidden" }}>
              <div
                style={{
                  height: "100%",
                  width: `${allIds.length ? (readCount / allIds.length) * 100 : 0}%`,
                  background: hue(0),
                  borderRadius: 9999,
                  transition: `width ${ease}`,
                }}
              />
            </div>
          </div>
        </div>
        {BRIEF.cover ? (
          <div style={{ borderRadius: t.radius.xl, overflow: "hidden", minWidth: 0 }}>
            {zoomable(BRIEF.cover, 300, "cover")}
            {BRIEF.cover.credit ? (
              <div style={{ ...t.font.caption, color: t.text.tertiary, marginTop: 6 }}>
                {BRIEF.cover.alt}。图源：{BRIEF.cover.credit}。点击查看大图。
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* ===== 今日要点 ===== */}
      <Section heading="今天先看这几件" id="highlights">
        <div style={{ ...grid(250), alignItems: "stretch" }}>
          {BRIEF.highlights.map((h: Highlight, i: number) => {
            const sec = h.target ? sectionOf(h.target) : "all";
            const m = sec !== "all" && sec !== "videos" ? META[sec] : META.papers;
            return (
              <button
                key={i}
                type="button"
                onClick={() => (h.target ? jump(h.target) : undefined)}
                style={{
                  textAlign: "left",
                  fontFamily: t.font.family,
                  border: `1px solid ${t.border.default}`,
                  borderRadius: t.radius.xl,
                  background: t.bg.base,
                  padding: 18,
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                  cursor: h.target ? "pointer" : "default",
                  height: "100%",
                  transition: `border-color ${ease}`,
                }}
              >
                <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                  <span style={{ ...t.font.metric, color: t.text.tertiary, fontVariantNumeric: "tabular-nums" }}>{h.lead}</span>
                  {kicker(m.hue, m.label)}
                </div>
                <span style={{ ...t.font.body1, color: t.text.primary, fontWeight: t.weight.medium }}>{h.title}</span>
                <span style={{ ...t.font.subtext, color: t.text.secondary }}>{h.detail}</span>
                {h.meta ? <span style={{ ...t.font.label, color: t.text.tertiary, marginTop: "auto" }}>{h.meta}</span> : null}
              </button>
            );
          })}
        </div>
        <Callout lead="和你最相关">{BRIEF.callout}</Callout>
      </Section>

      {/* ===== 筛选栏 ===== */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 16,
          alignItems: "center",
          padding: "14px 16px",
          borderRadius: t.radius.xl,
          background: t.bg.subtle,
        }}
      >
        <div style={{ flex: "1 1 240px", minWidth: 0 }}>
          <Input value={query} onChange={(v: string) => setQuery(v)} placeholder="搜索标题、正文、标签，例如 G1、VLA、关税" />
        </div>
        <Toggle label="只看收藏" value={onlyStar} onChange={(v: boolean) => setOnlyStar(v)} />
        <Toggle label="隐藏已读" value={hideRead} onChange={(v: boolean) => setHideRead(v)} />
      </div>

      {visible === 0 ? (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", ...t.font.body1, color: t.text.secondary }}>
          <span>当前筛选下没有条目。</span>
          <button type="button" style={chip(false)} onClick={resetFilters}>
            清除筛选
          </button>
        </div>
      ) : null}

      {/* ===== 论文 ===== */}
      {show("papers") && papers.length + (tag !== "全部" ? 1 : 0) > 0 ? (
        <Section heading={META.papers.heading} id="papers">
          <div style={{ ...t.font.subtext, color: t.text.secondary }}>{BRIEF.papersIntro}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {[["全部", BRIEF.papers.length] as [string, number], ...tagCounts].map(([g, n]) => (
              <button key={g} type="button" style={chip(tag === g)} onClick={() => setTag(g)} aria-pressed={tag === g}>
                {g}
                <span style={{ marginLeft: 6, opacity: 0.6, fontVariantNumeric: "tabular-nums" }}>{n}</span>
              </button>
            ))}
          </div>
          {papers.length > 0 ? (
            <div style={grid(330)}>{papers.map((p: Paper) => paperCard(p))}</div>
          ) : (
            <div style={{ ...t.font.subtext, color: t.text.tertiary }}>这个标签下没有符合当前筛选的论文。</div>
          )}
          {BRIEF.papersNote ? (
            <div style={{ ...t.font.subtext, color: t.text.secondary }}>{BRIEF.papersNote}</div>
          ) : null}
        </Section>
      ) : null}

      {/* ===== 新闻各版块 ===== */}
      {NEWS_KEYS.map((k: NewsKey) =>
        show(k) && news[k].length > 0 ? (
          <Section key={k} heading={META[k].heading} id={k}>
            <div style={grid(300)}>
              {news[k].map((s: Story, i: number) => storyCard(k, s, i === 0 && news[k].length > 1 && !!s.image && open !== s.id))}
            </div>
          </Section>
        ) : null,
      )}

      {/* ===== 选题 ===== */}
      {show("videos") && videos.length > 0 ? (
        <Section heading={META.videos.heading} id="videos">
          <div style={grid(300)}>{videos.map((v: Video, i: number) => videoCard(v, BRIEF.videos.indexOf(v) >= 0 ? BRIEF.videos.indexOf(v) : i))}</div>
        </Section>
      ) : null}

      {/* ===== 抓取范围与来源 ===== */}
      <Section heading="抓取范围与全部来源" id="sources" collapsible defaultOpen={false}>
        {bodyText(BRIEF.window)}
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {BRIEF.sources.map((u: string) => (
            <div key={u} style={{ ...t.font.subtext }}>
              <TextLink href={u}>{hostOf(u)}</TextLink>
              <span style={{ ...t.font.caption, color: t.text.tertiary, marginLeft: 8, wordBreak: "break-all" }}>{u.replace(/^https?:\/\/(www\.)?[^/]+/, "")}</span>
            </div>
          ))}
        </div>
      </Section>

      <BackToTop label="回到顶部" />
      {lightbox ? (
        <Floating edge="top" align="center">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={lightbox.alt}
            style={{
              background: t.bg.base,
              border: `1px solid ${t.border.strong}`,
              borderRadius: t.radius.xl,
              padding: 12,
              width: "100%",
              maxWidth: 1100,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span style={{ ...t.font.label, color: t.text.secondary }}>
                {"查看原图 · " + String(Math.round(lbScale * 100)) + "%"}
              </span>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 4 }}>
                <button type="button" style={iconBtn(false)} onClick={() => applyScale(lbScaleRef.current / 1.25)} aria-label="缩小">
                  缩小
                </button>
                <button type="button" style={iconBtn(false)} onClick={() => applyScale(lbScaleRef.current * 1.25)} aria-label="放大">
                  放大
                </button>
                <button type="button" style={iconBtn(false)} onClick={resetLbView}>
                  重置
                </button>
                <button type="button" style={iconBtn(false)} onClick={copyLbHint}>
                  复制图片
                </button>
                {originHref(lightbox) ? <TextLink href={originHref(lightbox)}>打开原图</TextLink> : null}
                <button type="button" style={iconBtn(false)} onClick={() => setLightbox(null)}>
                  关闭
                </button>
              </div>
            </div>
            {lbCopy ? <span style={{ ...t.font.caption, color: t.text.secondary }}>{lbCopy}</span> : null}
            <div
              onWheel={onLbWheel}
              onPointerDown={onLbPointerDown}
              onPointerMove={onLbPointerMove}
              onPointerUp={onLbPointerUp}
              onPointerCancel={onLbPointerUp}
              onDoubleClick={onLbDoubleClick}
              style={{
                overflow: "hidden",
                maxHeight: 640,
                cursor: lbScale > 1 ? "grab" : "zoom-in",
                touchAction: "none",
                background: t.bg.subtle,
                borderRadius: t.radius.md,
              }}
            >
              <div
                style={{
                  transform: "translate(" + String(lbPan.x) + "px, " + String(lbPan.y) + "px) scale(" + String(lbScale) + ")",
                  transformOrigin: "center center",
                }}
              >
                <Image src={lightbox.src} alt={lightbox.alt} ratio={lightbox.ratio} fit="contain" />
              </div>
            </div>
            <span style={{ ...t.font.caption, color: t.text.tertiary }}>
              {(lightbox.credit ? "图源：" + lightbox.credit + "。" : "") + "滚轮或按钮放大，拖动查看细节，双击切换缩放，Esc 关闭。"}
            </span>
          </div>
        </Floating>
      ) : null}
      <Floating edge="bottom" align="center" bar>
        <Segmented options={sectionOptions} value={section} onChange={(v: SectionId) => setSection(v)} />
      </Floating>
    </Page>
  );
}
