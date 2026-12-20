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
 "issueDate": "2026-12-20",
 "dateLabel": "2026 年 12 月 20 日",
 "weekday": "星期日",
 "timezone": "Asia/Singapore",
 "window": "2026-12-18 10:30 – 2026-12-20 10:30 (SGT)（精读不受 48 小时限制；本周 AI 精选回看过去一周）",
 "focus": "今天的论文主线是「基础 RL 底座、人形真机适配与无人值守 RUA」：按计划精读基础线 PPO，拆解为什么一阶裁剪比率替代了二阶信任域，并逐项对照上期 RMA 如何用 PPO 训 12 亿步策略；今日泛读里，URA 跨 61 个人形预训练世界–动作–价值模型，部署后仅需 5–10 分钟真机数据就把 G1 留出动作跟踪误差压低 5–21%；COHERE 在双臂真机上跑出 200.6 小时、311 条无人复位轨迹，让双系统 RUA 自己演化技能库；WISP 让 VLM agent 不靠梯度、仿真器或示教，直接在沙箱里写出灵巧手小网络权重。周日附 4 篇本周 AI 精选。AI 动态聚焦北京人形天轶 3.0 与 30 亿共生计划、Anthropic 限制 Claude 用于 LLM 预训练研究引发学界强烈反弹、Google Gemini Helium 与 Meta 开源 30B 多模态模型 Muse Glimmer 1.5。",
 "cover": {
  "src": "asset:paper-1",
  "ratio": "1958/875",
  "alt": "PPO Figure 1（arXiv:1707.06347）：左图 A>0 时 L^CLIP 在 r=1+ε 处封顶，右图 A<0 时在 r≤1−ε 处封顶，把二阶信任域约束化简为一阶裁剪目标",
  "credit": "arXiv:1707.06347 Figure 1（PDF 300 dpi 裁出）",
  "file": "paper-1.png"
 },
 "highlights": [
  {
   "lead": "1",
   "title": "精读 PPO：一阶裁剪目标如何替代二阶信任域，成为足式与人形 RL 的默认底座",
   "detail": "ε=0.2 在 7 个 MuJoCo 环境归一化得分 0.82 超过固定/自适应 KL 惩罚（Table 1）；逐项对照 RMA 补充材料 S1 的 PPO 配置（12 亿步、ε=0.2、GAE λ=0.95）。",
   "meta": "arXiv:1707.06347 · 基础线精读",
   "target": "paper-ppo"
  },
  {
   "lead": "2",
   "title": "URA：跨 61 个人形预训练世界–动作–价值模型，5–10 分钟真机数据让 G1 误差降 5–21%",
   "detail": "部署后保留世界模型和价值函数，用少量目标机 rollout 校准动力学并在想象 rollout 里适配自身 actor 及 GEAR-SONIC、ScaleBFM（Table 1）。",
   "meta": "arXiv:2612.29055 · 升级精读",
   "target": "paper-ura"
  },
  {
   "lead": "3",
   "title": "COHERE：200.6 小时无人值守真机运行，双系统 RUA 在无人工复位下演化技能库",
   "detail": "Executor 与 Resetter 交替驱动 System 1，异步 Writer/Reviewer 审校轨迹写回库；新 agent 用进化后库完成 10/10 任务（初始库 2/10）。",
   "meta": "arXiv:2612.27471 · RUA 泛读",
   "target": "paper-cohere"
  },
  {
   "lead": "4",
   "title": "Anthropic 宣布下一代 Opus 将限制用于 LLM 预训练研究，引发 HN 2,089 分与 X 强烈反弹",
   "detail": "Anthropic 称安全边界只面向外部 API/产品、内部研发不受限；同步市值单日涨 12% 首次突破 2 万亿美元，研究社区围绕「科学自由」激烈争论。",
   "meta": "Anthropic / Hacker News",
   "target": "labs-anthropic-safeguards-ai-research"
  }
 ],
 "callout": "和你最相关：URA 值得升级精读（已写 chase）——它在不靠特权输入的情况下用本体感知历史推断动力学（显式借鉴 RMA），并且把预训练的世界–价值模型留到部署后，用 5–10 分钟真机数据直接适配健康和老化的 G1，和人形 loco-manipulation / sim2real 贴合度最高。精读的 PPO 则把上期 RMA 的底层训练器补齐，两篇连读能把「并行采样时域 T、minibatch 与价值裁剪」对足式/人形训练稳定性的影响看透。周日本期还附 4 篇「本周 AI 领域精选」（在网站主页面论文区末尾展示）。",
 "papersIntro": "今天是周日，arXiv 最新一批是 12-18（周五）公布的列表，12-16、12-17 两批上期已经看过。今日新论文泛读 3 篇：RUA 在真实双臂机器人舰队上无人值守自我进化的 COHERE、用人形本体感知历史在真机上几分钟适配动作跟踪器的 URA、让 VLM agent 直接写灵巧手神经策略权重的 WISP。首屏按四问写：研究什么、改了什么、关键结果和条件、对你的阅读价值。",
 "papersNote": "本期没有 VLA / WAM 方向的论文卡。12-14、12-16、12-18 写过的论文都不重复。蒸馏方向本批没有过线的具身新论文：PhotoDAgger（arXiv:2612.28250）是自动驾驶，MCU 在线蒸馏（arXiv:2612.28663）把 DINOv3 蒸馏到无人机检测小模型，任务偏窄。FOCUS（arXiv:2612.29411）用可观测性筛选示教，但下游策略是微调的 π0.5，按 VLA 方向排除。看过但没写卡的：Native-RUA（arXiv:2612.28879，主要是 RoboDojo、RoboTwin、LIBERO 仿真结果，真机只有定性演示）、GrimoDex（arXiv:2612.28344，灵巧 RUA，只有 Bench2Dex 仿真）、HERON-WorldRUA（arXiv:2612.29099，RoboDojo 仿真）、PEAR-Go（arXiv:2612.29072，只有仿真，提升只有几个点）、AOE（arXiv:2612.28265，真机提升有限）、EgoCraft（arXiv:2612.29351，VLA）。领域地图 A 档目前 110 篇，未超过 150。",
 "papers": [
  {
   "id": "paper-ppo",
   "deepRead": true,
   "short": "PPO",
   "title": "Proximal Policy Optimization Algorithms",
   "orgs": "OpenAI（John Schulman、Filip Wolski、Prafulla Dhariwal、Alec Radford、Oleg Klimov）",
   "body": "今天精读 AI 基础线的 PPO，计划表里排它是因为 RMA 用 PPO 训练教师策略。只讲两件事：裁剪后的替代目标 L^CLIP 怎样让同一批 on-policy 数据可以被重复用 K 个 epoch，又不让策略一步走太远；以及 Table 1、Figure 3 和 Table 2 分别说明了什么——裁剪优于不加约束和 KL 惩罚，MuJoCo 上 PPO 在 7 个环境中的多数领先，Atari 上学得快但最终分数赢的游戏数不如 ACER。RMA 沿用的正是裁剪到 [0.8, 1.2] 的概率比和 GAE（RMA 补充材料 S1）。",
   "tags": [
    "foundation",
    "RL",
    "sim2real"
   ],
   "image": {
    "src": "asset:paper-1",
    "ratio": "1958/875",
    "alt": "PPO Figure 1（arXiv:1707.06347）：左图 A>0，横轴概率比 r，纵轴 L^CLIP，曲线从 0 线性上升，在 r=1+ε 处折成水平线；右图 A<0，曲线在 r≤1−ε 时为水平线，r 增大后向下倾斜。两图红点都在 r=1",
    "credit": "arXiv:1707.06347 Figure 1（PDF 以 300 dpi 渲染后裁出）",
    "file": "paper-1.png"
   },
   "images": [
    {
     "src": "asset:paper-1",
     "ratio": "1958/875",
     "alt": "PPO Figure 1（arXiv:1707.06347）：左图 A>0，横轴概率比 r，纵轴 L^CLIP，曲线从 0 线性上升，在 r=1+ε 处折成水平线；右图 A<0，曲线在 r≤1−ε 时为水平线，r 增大后向下倾斜。两图红点都在 r=1",
     "credit": "arXiv:1707.06347 Figure 1（PDF 以 300 dpi 渲染后裁出）",
     "file": "paper-1.png"
    },
    {
     "src": "asset:paper-1b",
     "ratio": "2000/950",
     "alt": "PPO Figure 3（arXiv:1707.06347）：7 个 MuJoCo 环境（HalfCheetah、Hopper、InvertedDoublePendulum、InvertedPendulum、Reacher、Swimmer、Walker2d，均 -v1）上 6 种算法训练 100 万步的学习曲线，横轴 0–1000000 步。图例：A2C 蓝、A2C + Trust Region 绿、CEM 红、PPO (Clip) 紫、Vanilla PG Adaptive 黄、TRPO 青",
     "credit": "arXiv:1707.06347 Figure 3（PDF 以 300 dpi 渲染后裁出）",
     "file": "paper-1b.png"
    },
    {
     "src": "asset:paper-1c",
     "ratio": "2000/537",
     "alt": "PPO Figure 4（arXiv:1707.06347）：Roboschool 3D 人形三个任务的 PPO 学习曲线，每个子图两条曲线。左 RoboschoolHumanoid-v0（0–50M 步，纵轴到约 4000）；中 RoboschoolHumanoidFlagrun-v0（0–100M 步）；右 RoboschoolHumanoidFlagrunHarder-v0（0–100M 步）",
     "credit": "arXiv:1707.06347 Figure 4（PDF 以 300 dpi 渲染后裁出）",
     "file": "paper-1c.png"
    },
    {
     "src": "asset:paper-1d",
     "ratio": "2000/500",
     "alt": "PPO Algorithm 1（Actor-Critic Style，arXiv:1707.06347）：外层 for iteration；内层 for actor=1..N：用 π_θold 在环境中跑 T 步，计算优势估计 Â1..ÂT；然后对 surrogate L 以 K 个 epoch、minibatch 大小 M ≤ NT 优化 θ；θold ← θ",
     "credit": "arXiv:1707.06347 Algorithm 1（PDF 以 300 dpi 渲染后裁出）",
     "file": "paper-1d.png"
    }
   ],
   "deep": {
    "scope": "材料范围：arXiv:1707.06347 v2（2017 年 8 月 28 日）PDF 全文 12 页，包括 Sec. 1–7、附录 A 超参数表（Table 3–5）和附录 B 的 49 个 Atari 游戏曲线（Figure 6）与分数表（Table 6）；公式以 PDF 页面图像核对。为写 research 和后续工作，另外打开核对了 RMA（arXiv:2107.04034）Sec. IV-B 与补充材料 S1、Algorithm 1，legged_gym / Rudin et al.（arXiv:2109.11978）Sec. 2.2 与附录 A.4，DeepMimic（arXiv:1804.02717）Sec. 4 与训练部分，A-RMA（arXiv:2205.15299）Fig. 2 图注。没有跑代码；Figure 3 没有数值表，只做定性描述。",
    "twoThings": [
     "同一批 on-policy 数据，为什么普通策略梯度只能更新一次，而 PPO 能拿来做 K 个 epoch 的 minibatch 更新？裁剪概率比 r_t(θ) 在优势为正和为负时分别截掉了什么？",
     "PPO 的「好」具体好在哪：Table 1 里裁剪、自适应 KL、固定 KL 的差距，Figure 3 里 PPO 与 TRPO 的对比，以及 Atari 上「学得快」和「最终分数高」两个指标给出不同赢家——这些证据各自能支持到哪一步？"
    ],
    "opening": [
     "设想在仿真里训练一个双足或四足策略：策略 π_θ 每一步看状态 s_t、输出动作 a_t，环境返回奖励。策略梯度方法反复做两件事：用当前策略采样一批轨迹，再朝「提高优势 Â_t 为正的动作概率、降低 Â_t 为负的动作概率」的方向更新（Eq. 1–2）。问题在于这批数据是旧策略 π_θold 采的，更新一步之后策略就变了，再用同一批数据继续更新，理论上不再成立。【作者解释】作者说，在同一批轨迹上对 L^PG 做多步优化「not well-justified」，经验上常导致破坏性的大幅策略更新（Sec. 2.1）。",
     "作者动手前最强的做法是 TRPO：最大化概率比 r_t(θ) = π_θ(a_t|s_t) / π_θold(a_t|s_t) 加权的优势，同时约束新旧策略的平均 KL 不超过 δ，用共轭梯度近似求解（Eq. 3–4）。【作者解释】作者指出 TRPO 实现相对复杂，而且和带噪声的结构（如 dropout）或参数共享（策略与价值函数共享，或与辅助任务共享）不兼容（Sec. 1）。PPO 押注的核心想法是：不用约束，而是改写目标函数本身——把 r_t 超出 [1−ε, 1+ε] 且让目标变好的那部分收益截掉，得到一个对未裁剪目标的悲观（下界）估计 L^CLIP（Eq. 7）。如果这个想法成立，实验里应该看到：同一批数据多轮更新不会崩，而且裁剪版本比不加约束、比 KL 惩罚都好。Table 1 正是在检验这一点。"
    ],
    "method": [
     {
      "q": "一次 PPO 迭代里，一批数据从采样到更新经历了什么？",
      "blocks": [
       {
        "p": "【原文结果】PPO 属于「采样—优化」交替的方法。Algorithm 1 的一次迭代：N 个并行 actor 各自用旧策略 π_θold 在环境里跑 T 步，得到 N·T 个样本；对每段轨迹计算优势估计 Â_1…Â_T；然后在这批数据上，用 minibatch 大小 M ≤ N·T、共 K 个 epoch 优化替代目标 L；最后令 θ_old ← θ，进入下一轮采样（Sec. 5，Algorithm 1）。"
       },
       {
        "steps": [
         {
          "k": "这一刻看到什么",
          "v": "【原文结果】MuJoCo 实验里策略是两层 64 单元、tanh 激活的全连接网络，输出高斯分布的均值，标准差是可学习的变量；策略和价值函数不共享参数（Sec. 6.1）。【我的解读】这里的策略只看当前状态，没有特权信息；后来 RMA 的教师策略则把特权环境参数编码成的 z_t 也放进输入（RMA Sec. IV-B）。"
         },
         {
          "k": "「正确答案」从哪来",
          "v": "【原文结果】没有监督标签。每个样本的训练信号是优势估计 Â_t：用学到的状态价值函数 V(s) 做方差缩减，作者举的例子是 GAE 和 A3C 的有限时域估计（Sec. 5）。截断版 GAE 为 Â_t = δ_t + (γλ)δ_{t+1} + … + (γλ)^{T−t−1} δ_{T−1}，其中 δ_t = r_t + γV(s_{t+1}) − V(s_t)；λ = 1 时退化为 A3C 的估计（Eq. 10–12）。"
         },
         {
          "k": "损失在鼓励什么",
          "v": "【原文结果】共享策略和价值网络时，最大化 L^CLIP+VF+S_t(θ) = Ê_t[ L^CLIP_t(θ) − c_1 L^VF_t(θ) + c_2 S[π_θ](s_t) ]，其中 L^VF 是 (V_θ(s_t) − V_t^targ)^2，S 是熵奖励，c_1、c_2 是系数（Eq. 9）。MuJoCo 实验不共享参数、不用熵奖励，所以 c_1、c_2 不起作用（Sec. 6.1）；Atari 实验用 c_1 = 1、c_2 = 0.01（Table 5）。"
         },
         {
          "k": "会改变结论的参数",
          "v": "【原文结果】MuJoCo：T = 2048，Adam 步长 3×10⁻⁴，K = 10 个 epoch，minibatch 64，γ = 0.99，λ = 0.95（Table 3）。Roboschool 人形：T = 512，K = 15，minibatch 4096，32 个 actor（locomotion）或 128 个（flagrun），Adam 步长按目标 KL 调整，动作分布的对数标准差从 −0.7 线性退火到 −1.6（Table 4）。Atari：T = 128，8 个 actor，K = 3，minibatch 32×8，裁剪参数 ε = 0.1×α，学习率 2.5×10⁻⁴×α，α 在训练中从 1 线性退火到 0（Table 5）。【我的解读】同一篇论文里 K 从 3 到 15、ε 从 0.1 到 0.2 都出现过，读后面的机器人论文时不能默认它们都用「PPO 默认超参」。"
         }
        ]
       },
       {
        "figure": {
         "img": {
          "src": "asset:paper-1d",
          "ratio": "2000/500",
          "alt": "PPO Algorithm 1（Actor-Critic Style，arXiv:1707.06347）：外层 for iteration；内层 for actor=1..N：用 π_θold 在环境中跑 T 步，计算优势估计 Â1..ÂT；然后对 surrogate L 以 K 个 epoch、minibatch 大小 M ≤ NT 优化 θ；θold ← θ",
          "credit": "arXiv:1707.06347 Algorithm 1（PDF 以 300 dpi 渲染后裁出）",
          "file": "paper-1d.png"
         },
         "read": "怎么读这张图：从上往下读。最外层是迭代；中间的 actor 循环只负责采样——每个 actor 用同一个旧策略跑 T 步并算优势，此时参数不变。关键在倒数第三行：优化的对象是 surrogate L（裁剪目标或 KL 惩罚目标），并且在同一批 N·T 个样本上跑 K 个 epoch，这就是 PPO 与「每个样本只更新一次」的普通策略梯度的区别。最后一行把 θ 记为新的 θ_old，下一批数据由更新后的策略采集，所以 PPO 仍然是 on-policy 方法。"
        }
       }
      ]
     },
     {
      "q": "裁剪替代目标 L^CLIP 到底截掉了什么？",
      "blocks": [
       {
        "p": "【原文结果】TRPO 最大化的替代目标来自 conservative policy iteration，记为 L^CPI(θ) = Ê_t[ r_t(θ) Â_t ]（Eq. 6）；不加约束地最大化它会导致过大的策略更新（Sec. 3）。PPO 提出 L^CLIP(θ) = Ê_t[ min( r_t(θ)Â_t, clip(r_t(θ), 1−ε, 1+ε)Â_t ) ]，ε 是超参数，例如 0.2（Eq. 7）。"
       },
       {
        "steps": [
         {
          "k": "Â_t > 0：这个动作比平均好",
          "v": "【原文结果】Figure 1 左图：r 从 0 增大时目标线性上升，到 r = 1+ε 之后变成水平线。也就是说，即使把这个好动作的概率提高到旧策略的 1+ε 倍以上，目标也不再增加，梯度为零。【我的解读】红点在 r = 1，是每次更新的起点。"
         },
         {
          "k": "Â_t < 0：这个动作比平均差",
          "v": "【原文结果】Figure 1 右图：r 小于 1−ε 时目标是水平线，r 超过 1−ε 后向下倾斜。把坏动作的概率压到旧策略的 1−ε 倍以下，不会再得到额外收益（Sec. 3，Figure 1）。"
         },
         {
          "k": "为什么取 min",
          "v": "【作者解释】取未裁剪项和裁剪项的最小值，使最终目标成为未裁剪目标的下界（悲观估计）：只有当概率比的变化会让目标变好时才忽略它，让目标变坏时仍然计入（Sec. 3）。在 θ_old 附近（r = 1）L^CLIP 与 L^CPI 一阶相同，离得越远差别越大。"
         },
         {
          "k": "一个样本走一遍",
          "v": "【说明性示例】假设某个样本 Â_t = +2，ε = 0.2。第 1 个 epoch 时 r = 1，这一项是 2。几轮更新后新策略把这个动作的概率提高到旧策略的 1.3 倍，未裁剪项是 2.6，裁剪项是 1.2×2 = 2.4，取 min 得 2.4；如果继续升到 1.5 倍，未裁剪项 3.0，但裁剪项仍是 2.4，min 仍是 2.4，这一项不再推动更新。反过来，如果更新把这个好动作的概率降到 0.7 倍，未裁剪项 1.4，裁剪项 0.8×2 = 1.6，取 min 得 1.4——目标变差的方向没有被截掉，仍有梯度把它拉回来。数字是为说明规则构造的，不是论文结果。"
         }
        ]
       },
       {
        "figure": {
         "img": {
          "src": "asset:paper-1",
          "ratio": "1958/875",
          "alt": "PPO Figure 1（arXiv:1707.06347）：左图 A>0，横轴概率比 r，纵轴 L^CLIP，曲线从 0 线性上升，在 r=1+ε 处折成水平线；右图 A<0，曲线在 r≤1−ε 时为水平线，r 增大后向下倾斜。两图红点都在 r=1",
          "credit": "arXiv:1707.06347 Figure 1（PDF 以 300 dpi 渲染后裁出）",
          "file": "paper-1.png"
         },
         "read": "怎么读这张图：左右两幅分开看。左图是优势为正的样本，沿横轴 r 从左往右看：曲线先是斜线，过了虚线 r = 1+ε 就变平，说明「把好动作的概率提得更高」在这里不再加分。右图是优势为负的样本，纵轴向下为正方向要注意：r 小于虚线 1−ε 时曲线是平的，往右越过 1−ε 后向下走，说明「坏动作概率没有被压下去」会被惩罚，「压得过低」不再加分。两幅图的红点都在 r = 1，即更新开始的位置。"
        }
       }
      ]
     },
     {
      "q": "裁剪和 KL 惩罚是什么关系？为什么作者最后选了裁剪？",
      "blocks": [
       {
        "p": "【原文结果】另一条路线是在目标里减去 β·KL[π_θold, π_θ]，并自适应调整 β：每次更新后算 d = Ê_t[KL]，若 d < d_targ/1.5 则 β ← β/2，若 d > d_targ×1.5 则 β ← β×2（Sec. 4，Eq. 8）。作者写明实验中 KL 惩罚不如裁剪目标，收录它是因为它是一个重要基线（Sec. 4）。【作者解释】TRPO 的理论其实支持惩罚形式而不是约束形式，但固定的 β 很难在不同问题上、甚至同一问题的不同训练阶段都合适（Sec. 2.2）。"
       },
       {
        "p": "【原文结果】Figure 2 在 Hopper-v1 的首个策略更新上，沿 θ_old 到 PPO 更新后参数的方向做线性插值，画出 KL、L^CPI、只裁剪不取 min 的项和 L^CLIP。更新后的策略与初始策略 KL 约 0.02，L^CLIP 恰好在这一点附近达到最大（Figure 2 图注）。【作者解释】作者据此说 L^CLIP 是 L^CPI 的下界，并对过大的策略更新施加惩罚（Sec. 3）。【我的解读】注意 L^CLIP 在越过最大值后会下降，所以它不是「更新越大越好」的目标；但它也不是硬约束，Figure 2 只展示了一次更新。"
       }
      ]
     }
    ],
    "experiments": [
     {
      "title": "Table 1：裁剪、KL 惩罚和不加约束，哪种替代目标最好",
      "question": "要区分两种解释：PPO 的收益来自「同一批数据多轮更新」本身；还是来自「裁剪」这种限制更新幅度的具体方式。",
      "setup": "7 个 MuJoCo 连续控制任务（HalfCheetah、Hopper、InvertedDoublePendulum、InvertedPendulum、Reacher、Swimmer、Walker2d，均为 -v1），每个训练 100 万步；每种设置在每个环境跑 3 个随机种子。每次运行取最后 100 个 episode 的平均回报，按环境平移缩放，使随机策略为 0、最好结果为 1，再对 21 次运行取平均（Sec. 6.1）。比较不加裁剪也不加惩罚、裁剪 ε ∈ {0.1, 0.2, 0.3}、自适应 KL d_targ ∈ {0.003, 0.01, 0.03}、固定 KL β ∈ {0.3, 1, 3, 10}；其余超参数见 Table 3。",
      "observed": "【原文结果】不加裁剪或惩罚 −0.39；裁剪 ε = 0.1 / 0.2 / 0.3 分别为 0.76 / 0.82 / 0.70；自适应 KL d_targ = 0.003 / 0.01 / 0.03 分别为 0.68 / 0.74 / 0.71；固定 KL β = 0.3 / 1 / 3 / 10 分别为 0.62 / 0.71 / 0.72 / 0.69（Table 1）。不加裁剪或惩罚得负分，是因为其中一个环境（half cheetah）的分数很低，比初始随机策略还差（Sec. 6.1）。作者还试过在对数空间裁剪，效果没有更好（Sec. 6.1）。",
      "verdict": "在这 7 个仿真任务、100 万步的设置下，裁剪 ε = 0.2 的归一化分数最高（0.82），高于自适应 KL 的最好值 0.74 和固定 KL 的最好值 0.72；不加任何限制的多轮更新会失败。这支持「需要限制更新幅度」，并且在这组对照里裁剪优于 KL 惩罚。",
      "lookAgain": "裁剪的三个 ε 之间也有差距（0.76、0.82、0.70），说明结果对 ε 有一定敏感性；每种设置只对 21 次运行取平均，表中没有给方差。归一化分数是相对的：1 对应的是这组实验里该环境的最好结果，不等于任务被解决。",
      "table": {
       "caption": "Table 1：连续控制基准上各替代目标与超参数设置的平均归一化分数",
       "source": "照 arXiv:1707.06347 Table 1 抄录；21 次运行（7 个环境 × 3 个种子）的平均；β 初始值为 1",
       "columns": [
        "algorithm",
        "avg. normalized score"
       ],
       "rows": [
        [
         "No clipping or penalty",
         "-0.39"
        ],
        [
         "Clipping, \u000f = 0.1",
         "0.76"
        ],
        [
         "Clipping, \u000f = 0.2",
         "0.82"
        ],
        [
         "Clipping, \u000f = 0.3",
         "0.70"
        ],
        [
         "Adaptive KL dtarg = 0.003",
         "0.68"
        ],
        [
         "Adaptive KL dtarg = 0.01",
         "0.74"
        ],
        [
         "Adaptive KL dtarg = 0.03",
         "0.71"
        ],
        [
         "Fixed KL, β = 0.3",
         "0.62"
        ],
        [
         "Fixed KL, β = 1.",
         "0.71"
        ],
        [
         "Fixed KL, β = 3.",
         "0.72"
        ],
        [
         "Fixed KL, β = 10.",
         "0.69"
        ]
       ],
       "align": [
        "start",
        "end"
       ]
      },
      "read": "怎么读这张表：先看第一行 −0.39，这是「同一批数据多轮更新但不限制幅度」的结果，低于随机策略的 0。再看第 2–4 行裁剪，最好是 ε = 0.2 的 0.82。然后和第 5–7 行自适应 KL（最好 0.74）、第 8–11 行固定 KL（最好 0.72）比：三种限制方式都远好于不限制，裁剪在这组设置下最高。第二眼注意：每种方式都挑了自己最好的超参数来比，所以这是各自调过参之后的比较。"
     },
     {
      "title": "Figure 3：MuJoCo 上 PPO 与 TRPO、A2C 等方法的比较",
      "question": "裁剪目标的 PPO 与它想简化的 TRPO，以及 A2C、CEM、自适应步长的普通策略梯度相比，样本效率如何？",
      "setup": "Figure 3：同样 7 个 MuJoCo 环境，训练 100 万步，比较 A2C、A2C + Trust Region、CEM、PPO (Clip)、Vanilla PG Adaptive、TRPO。对比方法是调过参的实现；PPO 用上一节的超参数，ε = 0.2（Sec. 6.2）。图中没有给出数值表。",
      "observed": "【原文结果】作者写道 PPO 在 7 个连续控制环境里的绝大多数上优于之前的方法（原文用词 almost all，Sec. 6.2）。【我的解读，来自曲线】紫色 PPO 曲线在 HalfCheetah、Hopper、Reacher、Walker2d 上终点明显高于其他曲线；在 InvertedPendulum 和 InvertedDoublePendulum 上，PPO、TRPO、A2C 等最后都接近同一上限；在 Swimmer 上，青色 TRPO 的终点高于紫色 PPO。",
      "verdict": "在这组 100 万步的 MuJoCo 比较里，PPO 在多数环境上的曲线高于或接近 TRPO，同时只用一阶优化；但作者的「almost all」本身留了例外，Swimmer 上 TRPO 的曲线更高。",
      "lookAgain": "Figure 3 没有数值表和种子数说明，曲线间差距的统计显著性无法从图上判断。InvertedDoublePendulum 上红色 CEM 和黄色 Vanilla PG 几乎停在 0 附近，说明这两个基线在该任务上基本没学会。",
      "figure": {
       "img": {
        "src": "asset:paper-1b",
        "ratio": "2000/950",
        "alt": "PPO Figure 3（arXiv:1707.06347）：7 个 MuJoCo 环境（HalfCheetah、Hopper、InvertedDoublePendulum、InvertedPendulum、Reacher、Swimmer、Walker2d，均 -v1）上 6 种算法训练 100 万步的学习曲线，横轴 0–1000000 步。图例：A2C 蓝、A2C + Trust Region 绿、CEM 红、PPO (Clip) 紫、Vanilla PG Adaptive 黄、TRPO 青",
        "credit": "arXiv:1707.06347 Figure 3（PDF 以 300 dpi 渲染后裁出）",
        "file": "paper-1b.png"
       },
       "read": "怎么读这张图：7 个子图各是一个环境，横轴是环境步数（到 100 万），纵轴是回报。先对照右下角图例找到紫色 PPO (Clip) 和青色 TRPO，逐个子图比较这两条；再看蓝色 A2C、绿色 A2C + Trust Region、红色 CEM、黄色 Vanilla PG Adaptive。重点看 HalfCheetah、Walker2d、Reacher 上紫色曲线领先多少，以及 Swimmer 上青色 TRPO 在终点高于紫色。"
      }
     },
     {
      "title": "Table 2 与 Table 6：Atari 上「学得快」和「最终分数高」的赢家不同",
      "question": "PPO 在离散动作的 Atari 上是否同样领先？领先的是学习速度还是最终性能？",
      "setup": "Arcade Learning Environment，PPO 与调过参的 A2C、ACER 比较，三者用与 A3C 相同的策略网络（Sec. 6.4）。两个指标：(1) 整个训练期间的平均 episode 回报（偏向学得快），(2) 训练最后 100 个 episode 的平均回报（偏向最终性能）。Table 2 统计每个算法在多少个游戏上获胜，胜负按三次试验的平均判定。附录 B 给出 49 个游戏的曲线（Figure 6）和最后 100 个 episode 的平均分（Table 6，40M 游戏帧即 10M 步之后）。",
      "observed": "【原文结果】指标 (1)：A2C 1、ACER 18、PPO 30、平局 0；指标 (2)：A2C 1、ACER 28、PPO 19、平局 1（Table 2）。作者的结论是：Atari 上 PPO 在样本复杂度上明显好于 A2C，与 ACER 相近，但简单得多（Sec. 1）。Table 6 中 PPO 分数明显高于另外两者的例子有 Kangaroo（45.3 / 50.0 / 9928.7，依次为 A2C / ACER / PPO）、Zaxxon（16.3 / 29.0 / 5008.7）、Enduro（0.0 / 0.0 / 758.3）；ACER 明显高于 PPO 的例子有 Gopher（1500.9 / 37802.3 / 2932.9）、DemonAttack（6639.1 / 38808.3 / 11378.4）、VideoPinball（19735.9 / 156225.6 / 37389.0）。",
      "verdict": "Atari 上 PPO 相对 A2C 在两个指标上都赢得更多游戏；相对 ACER，PPO 在「整个训练期间平均回报」上赢的游戏更多（30 对 18），在「最终 100 个 episode」上赢的游戏更少（19 对 28）。所以「PPO 在 Atari 上优于 ACER」只对学习速度这一指标成立。",
      "lookAgain": "【原文结果】按 Table 6 列出的均值逐个游戏比较最终分数，得到 A2C 1、ACER 27、PPO 19，Pong（ACER 与 PPO 同为 20.7）和 Venture（三者都是 0.0）并列最高；Table 2 指标 (2) 报的是 ACER 28、平局 1。原文没有解释这一处差异，这里不下结论。Table 6 的标题写的是「PPO and A2C」，但表中有 ACER 一列。",
      "table": {
       "caption": "Table 2：每个算法获胜的游戏数（胜负按三次试验的平均判定）",
       "source": "照 arXiv:1707.06347 Table 2 抄录",
       "columns": [
        "指标",
        "A2C",
        "ACER",
        "PPO",
        "Tie"
       ],
       "rows": [
        [
         "(1) avg. episode reward over all of training",
         "1",
         "18",
         "30",
         "0"
        ],
        [
         "(2) avg. episode reward over last 100 episodes",
         "1",
         "28",
         "19",
         "1"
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
      "read": "怎么读这张表：先横着看第一行，PPO 30 对 ACER 18，这是按整个训练过程平均回报计的胜场；再横着看第二行，ACER 28 对 PPO 19，换成最终性能后赢家反过来。两行的差别说明 PPO 的优势更多体现在前期学得快。A2C 两行都只有 1。"
     }
    ],
    "failure": {
     "title": "边界：Atari 的最终分数，以及探索困难的游戏",
     "task": "【原文结果】Atari 49 个游戏，PPO 与 A2C、ACER 比较最终性能，即训练最后 100 个 episode 的平均回报，40M 游戏帧之后（Sec. 6.4，Table 2，附录 B Table 6）。",
     "right": "【原文结果】按最终性能计，PPO 在 19 个游戏上获胜；Enduro 上 A2C 和 ACER 都是 0.0，PPO 为 758.3；Freeway 上 A2C 和 ACER 都是 0.0，PPO 为 32.5；MontezumaRevenge 上 A2C 0.0、ACER 0.3、PPO 42.0（Table 6）。",
     "wrong": "【原文结果】按最终性能计，ACER 在 28 个游戏上获胜，多于 PPO 的 19 个（Table 2）。Table 6 中差距较大的例子：PrivateEye 上 A2C 91.3、ACER 182.0、PPO 69.5；RoadRunner 32810.0 / 35466.0 / 25076.0；Seaquest 1714.3 / 1739.5 / 1204.5。Venture 上三者都是 0.0（Table 6）。",
     "cause": "【作者解释】作者只说 PPO 在样本复杂度上与 ACER 相近但简单得多（Sec. 1），没有分析为什么最终分数上 ACER 赢的游戏更多。【我的解读】ACER 标题是带经验回放的 actor-critic（参考文献 [Wan+16]），可以重复利用旧数据；PPO 每批数据用完即弃。这可能与最终性能差异有关【待验证】，论文没有做这个归因。Venture 三者都是 0，说明这个游戏对这三种方法都很难【我的解读】。",
     "lesson": "这个案例帮读者区分「样本效率」和「最终性能」：同一组实验，换一个汇总指标，赢家就可能换人。读机器人 RL 论文时，要看它报的是学习曲线、固定步数后的回报，还是最终收敛性能。"
    },
    "takeaways": [
     "PPO 的核心是把 TRPO 的约束换成目标函数里的裁剪：L^CLIP 对概率比 r_t 超出 [1−ε, 1+ε] 且让目标变好的部分不再给收益，从而允许同一批 on-policy 数据做 K 个 epoch 的 minibatch 更新，只需一阶优化（Eq. 7，Algorithm 1，Sec. 3、5）。在 7 个 MuJoCo 任务上，裁剪 ε = 0.2 的归一化分数 0.82，高于自适应 KL 最好的 0.74 和不加限制的 −0.39（Table 1）。",
     "PPO 的领先有条件：MuJoCo 上作者说它在 7 个环境里的绝大多数优于对比方法，但 Swimmer 上 TRPO 曲线更高（Figure 3）；Atari 上 PPO 按学习速度赢的游戏多于 ACER（30 对 18），按最终性能则少于 ACER（19 对 28）（Table 2）。后来机器人工作沿用的是裁剪目标和 GAE 这套训练流程，超参数会按任务改动。"
    ],
    "lookHere": "Figure 1 加 Table 1。带着这个问题去看：裁剪在 Â > 0 和 Â < 0 两侧分别在哪个 r 处变平？如果把 ε 从 0.2 改成 0.1 或 0.3，Table 1 的分数怎样变化？再对照 RMA 补充材料 S1，看它把概率比裁剪在 0.8 到 1.2 之间，对应这里的哪个 ε。",
    "research": "PPO 出现在机器人系统的「仿真训练器」这一层：它不是部署时的控制器，而是在大规模并行仿真里更新策略网络参数的优化算法。已精读的 RMA 就是这样用的。【原文结果】RMA 写明「We jointly train the base policy and the environment encoder network using PPO」（RMA Sec. IV-B，第 6 页），训练 15,000 次迭代，每次迭代收集 80,000 个状态-动作转移，平分为 4 个 minibatch，学习率 5e−4，约 24 小时、12 亿步。补充材料写得更细：损失是 surrogate policy loss 加 0.5 倍 value loss；「clip the action log probability ratios between 0.8 and 1.2」，即 ε = 0.2；把目标价值裁剪在对应旧价值的 0.8–1.2 倍范围内；不用熵正则，但把高斯动作标准差限制在大于 0.2；GAE 的 λ = 0.95、γ = 0.998；参考实现来自 RaisimGymTorch（RMA 补充材料 S1，第 12 页；Algorithm 1 中「Update π and µ using PPO」）。【我的解读】对你做人形全身控制，PPO 的接口是：奖励函数、观测（可以含特权信息）、并行环境数和每次更新的步数。RMA 额外加的价值裁剪和标准差下限不在 PPO 原文的 MuJoCo 设置里，读代码时要分清哪些是 PPO 本身、哪些是实现加的。",
    "history": "【原文结果】PPO 于 2017 年 7 月挂在 arXiv，v2 为 2017 年 8 月 28 日。作者把它定位为 TRPO（Schulman et al., 2015）的简化：保留替代目标，去掉 KL 约束和共轭梯度，改用裁剪目标加一阶优化（Sec. 1、2.2）；替代目标 L^CPI 来自 conservative policy iteration（Kakade & Langford, 2002，Sec. 3）；优势估计采用 GAE（Schulman et al., 2015）或 A3C 式有限时域估计（Sec. 5）。作者还提到同期工作 Heess et al. 用 PPO 的自适应 KL 版本学习 3D 机器人的 locomotion 策略（Sec. 6.3）。",
    "followups": [
     {
      "name": "RMA: Rapid Motor Adaptation for Legged Robots（arXiv:2107.04034）",
      "href": "https://arxiv.org/abs/2107.04034",
      "kept": "【原文结果】用 PPO 联合训练基础策略和环境因子编码器，裁剪概率比在 0.8 到 1.2 之间，用 GAE（λ = 0.95）（RMA Sec. IV-B，补充材料 S1、Algorithm 1）。",
      "changed": "【原文结果】策略输入加入特权环境参数的 8 维编码 z_t；损失加 0.5 倍价值损失；裁剪目标价值到旧价值的 0.8–1.2 倍；不用熵正则但限制动作标准差大于 0.2；γ = 0.998（补充材料 S1）。第二阶段的适应模块用监督回归训练，不用 PPO（Sec. IV-B）。"
     },
     {
      "name": "Learning to Walk in Minutes Using Massively Parallel Deep Reinforcement Learning（Rudin et al., arXiv:2109.11978）",
      "href": "https://arxiv.org/abs/2109.11978",
      "kept": "【原文结果】基于 PPO 的自定义实现，使用裁剪范围 0.2、GAE（Sec. 2.2，附录 A.4 Table 3）。",
      "changed": "【原文结果】所有运算和数据都放在 GPU 上，数千个机器人并行；因为并行数增大几个数量级，每个机器人每次更新只走较少步数，少于 25 个连续步（0.5 s）时难以收敛；minibatch 用到几万个样本；超时重置时对奖励做 bootstrap；学习率按 KL 自适应调整（Sec. 2.2.1–2.2.2，附录 A.4）。附录 A.4 的设置为 batch 98304（4096×24）、minibatch 24576、5 个 epoch、熵系数 0.01。"
     },
     {
      "name": "DeepMimic: Example-Guided Deep Reinforcement Learning of Physics-Based Character Skills（arXiv:1804.02717）",
      "href": "https://arxiv.org/abs/1804.02717",
      "kept": "【原文结果】策略用 PPO 的裁剪替代目标训练，策略和价值函数是两个独立网络（DeepMimic 第 5 页 TRAINING 部分）。",
      "changed": "【原文结果】奖励由模仿参考动作的项和任务目标项组成（DeepMimic 第 3 页），价值函数用多步回报 TD(λ) 训练（第 4 页）。"
     }
    ],
    "corrections": [
     "「PPO 用裁剪保证新旧策略的 KL 不超过某个值」不准确：裁剪作用在每个样本的概率比 r_t 上，而且只截掉让目标变好的一侧；它是悲观的替代目标，不是 KL 硬约束（Sec. 3，Figure 1）。",
     "「PPO 在 Atari 上优于 ACER」需要限定指标：按整个训练期间平均回报，PPO 赢 30 个游戏、ACER 18 个；按最后 100 个 episode，ACER 赢 28 个、PPO 19 个（Table 2）。",
     "Table 6 标题写「Mean final scores … of PPO and A2C」，但表中有 ACER 一列；另外按 Table 6 均值逐游戏比较，最终性能的胜场数与 Table 2 指标 (2) 相差 1，原文未解释。"
    ]
   },
   "links": [
    {
     "title": "arXiv",
     "href": "https://arxiv.org/abs/1707.06347",
     "site": "arXiv"
    },
    {
     "title": "PDF",
     "href": "https://arxiv.org/pdf/1707.06347",
     "site": "arXiv"
    }
   ],
   "library": {
    "id": "ppo",
    "short": "PPO",
    "title": "Proximal Policy Optimization Algorithms",
    "year": 2017,
    "venue": "arXiv 2017（v2）",
    "orgs": "OpenAI",
    "links": [
     {
      "title": "arXiv:1707.06347",
      "href": "https://arxiv.org/abs/1707.06347"
     }
    ],
    "areas": [
     {
      "area": "arch",
      "sub": "fnd-rl"
     }
    ],
    "whatItDoes": "一类策略梯度方法：交替用当前策略采样和优化替代目标，用裁剪的概率比限制每次更新，使同一批 on-policy 数据可以做多个 epoch 的 minibatch 随机梯度上升。",
    "mechanism": "r_t(θ) = π_θ(a_t|s_t)/π_θold(a_t|s_t)。L^CLIP = Ê[min(r_t Â_t, clip(r_t, 1−ε, 1+ε) Â_t)]，Â > 0 时 r 超过 1+ε、Â < 0 时 r 低于 1−ε 的部分不再增加目标，取 min 使它成为未裁剪目标的悲观下界。每次迭代 N 个 actor 各采 T 步，算 GAE 优势，K 个 epoch 优化 L^CLIP − c_1·价值误差 + c_2·熵。备选方案是自适应系数的 KL 惩罚。",
    "keyResults": [
     {
      "text": "7 个 MuJoCo 任务归一化分数：不加裁剪或惩罚 −0.39；裁剪 ε=0.1/0.2/0.3 为 0.76/0.82/0.70；自适应 KL 最好 0.74；固定 KL 最好 0.72。",
      "loc": "Table 1，Sec. 6.1"
     },
     {
      "text": "MuJoCo 100 万步比较中，作者称 PPO 在 7 个连续控制环境里的绝大多数上优于 TRPO、A2C、CEM 等；曲线显示 Swimmer 上 TRPO 终点更高。",
      "loc": "Sec. 6.2，Figure 3"
     },
     {
      "text": "Atari 胜场：整个训练期间平均回报 A2C 1 / ACER 18 / PPO 30 / 平 0；最后 100 个 episode A2C 1 / ACER 28 / PPO 19 / 平 1。",
      "loc": "Table 2，Sec. 6.4"
     },
     {
      "text": "Roboschool 3D 人形的前进、追旗、被方块击打并起身三个任务上给出 PPO 学习曲线（50M–100M 步），没有对比方法。",
      "loc": "Sec. 6.3，Figure 4"
     }
    ],
    "limitations": [
     {
      "label": "原文结果",
      "text": "Atari 上按最终性能计，ACER 获胜游戏数（28）多于 PPO（19）。",
      "source": "Table 2"
     },
     {
      "label": "原文结果",
      "text": "不加裁剪或惩罚、对同一批数据多轮更新时，归一化分数为 −0.39。",
      "source": "Table 1"
     },
     {
      "label": "原文结果",
      "text": "裁剪 ε 在 0.1、0.2、0.3 时分数为 0.76、0.82、0.70，对 ε 有一定敏感性。",
      "source": "Table 1"
     },
     {
      "label": "我的解读",
      "text": "Figure 3 只有曲线，没有数值和种子数；Table 1 也没有报方差。",
      "source": "Figure 3，Table 1"
     },
     {
      "label": "原文结果",
      "text": "Table 2 指标 (2) 与按 Table 6 均值逐游戏统计的胜场数不一致（ACER 28 对 27），原文未解释。",
      "source": "Table 2，附录 B Table 6"
     }
    ],
    "openQuestions": [
     {
      "qid": "q-privileged-distill-humanoid",
      "note": "RMA 的特权教师由 PPO 训练（RMA Sec. IV-B）；人形 loco-manipulation 中教师需要哪些特权观测、奖励怎样设计，PPO 本身不回答。",
      "label": "我的解读"
     },
     {
      "qid": "q-ppo-parallel-horizon",
      "note": "PPO 原文的每个 actor 采样长度在 MuJoCo 为 T=2048、Roboschool 为 512、Atari 为 128（Table 3–5）；legged_gym 把数千机器人并行后发现每个机器人少于 25 个连续步时难以收敛（legged_gym Sec. 2.2.1）。大规模并行下每个环境的采样长度怎样选，值得在人形训练中实测。",
      "label": "待验证"
     }
    ],
    "newQuestions": {
     "q-ppo-parallel-horizon": {
      "area": "arch",
      "text": "大规模并行仿真训练足式 / 人形策略时，PPO 每次更新中每个环境应连续采样多少步？并行环境数、采样长度和 GAE 所需的时序信息之间怎样取舍？"
     }
    },
    "borrow": "读机器人 RL 论文时，先核对它的 PPO 实现：ε 是多少、每次更新每个环境采多少步、K 个 epoch、是否共享策略和价值网络、是否加熵奖励、是否额外裁剪价值函数。PPO 原文自己在不同任务上就用了不同设置（Table 3–5），RMA 还加了价值裁剪和动作标准差下限。",
    "uncertain": [
     "Figure 3 的比较是看曲线得出的定性描述，原文没有数值表。",
     "Table 2 与 Table 6 胜场数的差异未找到原文解释。",
     "venue 记为 arXiv 2017，未查到正式会议出版信息。"
    ],
    "nodes": [
     {
      "id": "trpo",
      "label": "TRPO",
      "year": 2015,
      "area": "arch",
      "url": "https://arxiv.org/abs/1502.05477"
     },
     {
      "id": "gae",
      "label": "GAE",
      "year": 2015,
      "area": "arch",
      "url": "https://arxiv.org/abs/1506.02438"
     },
     {
      "id": "a3c",
      "label": "A3C",
      "year": 2016,
      "area": "arch",
      "url": "https://arxiv.org/abs/1602.01783"
     },
     {
      "id": "acer",
      "label": "ACER",
      "year": 2016,
      "area": "arch",
      "url": "https://arxiv.org/abs/1611.01224"
     },
     {
      "id": "legged-gym",
      "label": "Learning to Walk in Minutes",
      "year": 2021,
      "area": "humanoid",
      "url": "https://arxiv.org/abs/2109.11978"
     },
     {
      "id": "deepmimic",
      "label": "DeepMimic",
      "year": 2018,
      "area": "humanoid",
      "url": "https://arxiv.org/abs/1804.02717"
     }
    ],
    "edges": [
     {
      "source": "rma",
      "target": "ppo",
      "type": "沿用",
      "reason": "RMA 用 PPO 联合训练基础策略和环境因子编码器，把动作概率比裁剪在 0.8 到 1.2 之间（ε = 0.2），并用 GAE 估计优势。",
      "loc": "RMA Sec. IV-B，补充材料 S1、Algorithm 1",
      "label": "原文结果"
     },
     {
      "source": "ppo",
      "target": "trpo",
      "type": "改掉",
      "reason": "保留 TRPO 的替代目标，去掉 KL 约束和共轭梯度求解，改用裁剪概率比的替代目标和一阶优化；作者指出 TRPO 较复杂，且与 dropout、参数共享不兼容。",
      "loc": "PPO Sec. 1，Sec. 2.2，Sec. 3",
      "label": "作者解释"
     },
     {
      "source": "ppo",
      "target": "gae",
      "type": "沿用",
      "reason": "PPO 用截断版 GAE 计算优势估计，λ = 1 时退化为 A3C 的有限时域估计；实验中 λ = 0.95。",
      "loc": "PPO Sec. 5，Eq. 11–12，Table 3",
      "label": "原文结果"
     },
     {
      "source": "ppo",
      "target": "a3c",
      "type": "作为基线",
      "reason": "与 A2C（A3C 的同步版本）比较：MuJoCo 学习曲线和 Atari 胜场数中，PPO 多数情况下优于 A2C。",
      "loc": "PPO Sec. 6.2，Figure 3，Sec. 6.4，Table 2",
      "label": "原文结果"
     },
     {
      "source": "ppo",
      "target": "acer",
      "type": "作为基线",
      "reason": "Atari 上与 ACER 比较：按整个训练期间平均回报 PPO 胜场更多（30 对 18），按最后 100 个 episode ACER 胜场更多（28 对 19）。",
      "loc": "PPO Sec. 6.4，Table 2，附录 B Table 6",
      "label": "原文结果"
     },
     {
      "source": "legged-gym",
      "target": "ppo",
      "type": "沿用",
      "reason": "基于 PPO 的自定义实现，全部在 GPU 上运行；为数千机器人并行调整每个环境的采样步数和 minibatch 大小，并处理超时重置。",
      "loc": "legged_gym Sec. 2.2，Sec. 2.2.1–2.2.2，附录 A.4",
      "label": "原文结果"
     },
     {
      "source": "deepmimic",
      "target": "ppo",
      "type": "沿用",
      "reason": "角色技能策略用 PPO 的裁剪替代目标训练，策略网络和价值网络分开。",
      "loc": "DeepMimic 第 5 页 TRAINING（Our policies are trained with PPO using the clipped surrogate objective）",
      "label": "原文结果"
     }
    ]
   }
  },
  {
   "id": "paper-cohere",
   "short": "COHERE：五台双臂机器人无人值守 200.6 小时，重置机器人也在攒技能",
   "title": "Scaling Unattended Evolution of Robot-Use Agents in the Real World",
   "orgs": "浙江大学、Kinetix AI、东南大学、香港大学（Ping Luo）、上海交通大学（Ting Mao、Yanming Shao、Yao Mu、Ping Luo 等）",
   "body": "COHERE 让 robot-use agent 在真实双臂机器人上无人值守地自我进化：执行任务的 Executor 和负责复位场景的 Resetter 各有一个 System 2 规划器，共用一个写代码调工具的 System 1；后台的 Writer–Reviewer 异步地把完整 episode 轨迹蒸馏成技能和工具，写进多台不同机械臂共享的库。五台机器人共运行 200.6 小时、311 个 episode，无人工干预。换成新 agent 后，用初始库只完成 10 个日常任务中的 2 个，用进化后的库完成全部 10 个。",
   "tags": [
    "robot-use agent",
    "自我进化",
    "技能库",
    "真机",
    "双臂"
   ],
   "image": {
    "src": "asset:paper-2",
    "ratio": "4622/1788",
    "alt": "COHERE 总览（arXiv:2612.27471 Fig. 2）：顶层 Orchestrator 协调多台机器人；每台机器人上 Executor 和 Resetter 各有一个 System 2 Agent，轮流指挥同一个 System 1 Agent，System 1 调用共享的 Skill Library 和 Tool Library；右侧异步进化回路把 episode 轨迹交给 Writer，再由 Reviewer 审核后写回库",
    "credit": "arXiv:2612.27471 Figure 2（HTML 原图）",
    "file": "paper-2.png"
   },
   "images": [
    {
     "src": "asset:paper-2",
     "ratio": "4622/1788",
     "alt": "COHERE 总览（arXiv:2612.27471 Fig. 2）：顶层 Orchestrator 协调多台机器人；每台机器人上 Executor 和 Resetter 各有一个 System 2 Agent，轮流指挥同一个 System 1 Agent，System 1 调用共享的 Skill Library 和 Tool Library；右侧异步进化回路把 episode 轨迹交给 Writer，再由 Reviewer 审核后写回库",
     "credit": "arXiv:2612.27471 Figure 2（HTML 原图）",
     "file": "paper-2.png"
    },
    {
     "src": "asset:paper-2b",
     "ratio": "2170/581",
     "alt": "COHERE 真实机器人舰队（arXiv:2612.27471 Fig. 4）：五个围挡工位，每个工位有两只机械臂、顶部相机和桌面物体，两台 AgileX Piper X、两台 AgileX Piper、一台 ARX X5，共享一个技能与工具库",
     "credit": "arXiv:2612.27471 Figure 4（HTML 原图）",
     "file": "paper-2b.png"
    }
   ],
   "skim": {
    "problem": "RUA 真机自我进化卡在四处：每个 episode 要人工复位，单个 agent 同时规划又执行，推理时机器人干等，同步反思停机且只看到裁剪的记忆。",
    "change": "把执行和复位拆成两个 System 2 角色，共用一个 System 1，复位也算操作练习；技能和工具更新交给后台 Writer–Reviewer 异步完成，多台不同机械臂共享同一个库。",
    "result": "真机五个双臂工位共 200.6 小时、311 个 episode，无人工干预；库从 4 个运动原语和 2 个技能长到 37 个工具、53 个技能。新 agent 在同样 10 个任务上，用初始库完成 2 个，用进化后的库完成全部 10 个（Sec. IV-A、IV-B）。",
    "value": "收藏作 RUA 真机自我进化的设计参考，重点看复位如何变成练习、后台如何从轨迹提炼技能。",
    "qualifiers": [
     "只有桌面双臂平行夹爪，没有灵巧手",
     "10 个任务的对比没有给出每任务试验次数",
     "成功与否由 Resetter 按只有它能看到的验收标准判断",
     "Writer 和 Reviewer 用 GPT-6.3 Astra，技能推荐器用 Claude Haiku 5.5",
     "任务清单预先给定"
    ],
    "verdict": "收藏作参考",
    "signals": [
     "证据扎实：真实舰队 200.6 小时、311 个 episode 无人值守，并统计了跨三种机械臂的复用",
     "Insight：复位本身是操作任务，可以和执行共用 System 1，把停机时间变成练习",
     "来源可信：香港大学 Ping Luo 组参与"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】只有 Resetter 能看到验收标准，并由它判断 Executor 的尝试是否成功（Sec. III-B）。在线 agent 在 episode 中不改库；Writer 分析完整轨迹，工具改动要先过沙箱单元测试，再由 Reviewer 审核合并（Sec. III-C）。运行时沿用 FastRUA 的动作流水线，模型推理与 93.9% 的手臂运动时间重叠（Sec. III、IV-A）。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】137 次被接受的更新后，库有 37 个工具和 53 个技能；Writer 和 Reviewer 后台共工作 40.0 小时（Sec. IV-A）。System 1 在 103 个 episode 的复位和执行阶段都用到了进化出的工具，其中 100 个 episode 两个阶段至少共用一个（Sec. IV-A）。其他机械臂的 System 1 读过 51 个技能中的 44 个，调用过 33 个工具中的 29 个；跨本体调用占进化工具调用的 45.1%（Sec. IV-A）。零样本迁移只给了演示：从人类参考视频推断达芬奇桥的搭建顺序（Sec. IV-B）。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】动作流水线能在准静态操作中掩盖大部分模型延迟，但残余推理延迟仍不支持快速反应控制或动态操作；本体限于双臂平行夹爪（Sec. V）。【我的解读】核心能力对比只有「2 个对 10 个任务」这一组数字，没有重复次数，也没有拆开各个组件的消融，库的收益能归因到多少还说不清。"
     }
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.27471",
     "href": "https://arxiv.org/abs/2612.27471",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文",
     "href": "https://arxiv.org/html/2612.27471",
     "site": "arXiv"
    },
    {
     "title": "项目页",
     "href": "https://hydrofoooil.github.io/COHERE/",
     "site": "项目页"
    }
   ]
  },
  {
   "id": "paper-ura",
   "short": "URA：61 个人形预训练的世界–价值模型，5–10 分钟真机数据适配 SONIC、ScaleBFM",
   "title": "URA: Universal Real-World Adaptation for Humanoid Motion Tracking in Minutes",
   "orgs": "Galbot、山东大学、香港大学、中关村学院、上海交通大学、北京大学、清华大学（Haozhe Jia 等）",
   "body": "URA 在 61 个人形上预训练一个不需要特权信息的 World–Action–Value transformer，用本体感知历史和机器人物理描述符推断动力学。部署后只用几分钟真机 rollout 校准世界模型，再通过可微的想象 rollout 改进策略，既能改自己的 actor，也能改 GEAR-SONIC 和 ScaleBFM。健康和老化两台 Unitree G1 上，5–10 分钟数据让留出动作的全局跟踪误差在 12 组设置里全部下降 5–21%。",
   "tags": [
    "humanoid",
    "motion tracking",
    "sim2real",
    "真机适配",
    "Unitree G1"
   ],
   "image": {
    "src": "asset:paper-3",
    "ratio": "2622/615",
    "alt": "URA 方法总览（arXiv:2612.29055 Figure 2）：(a) 一个 transformer 分三种角色：context 读形态 token 和历史，world-model 预测下一状态，action 读参考动作并输出动作，右侧是注意力掩码；(b) 部署后的循环：try the motion → 用几分钟目标数据 refit world & value → improve policy",
    "credit": "arXiv:2612.29055 Figure 2（PDF 第 4 页 400 dpi 渲染裁出）",
    "file": "paper-3.png"
   },
   "images": [
    {
     "src": "asset:paper-3",
     "ratio": "2622/615",
     "alt": "URA 方法总览（arXiv:2612.29055 Figure 2）：(a) 一个 transformer 分三种角色：context 读形态 token 和历史，world-model 预测下一状态，action 读参考动作并输出动作，右侧是注意力掩码；(b) 部署后的循环：try the motion → 用几分钟目标数据 refit world & value → improve policy",
     "credit": "arXiv:2612.29055 Figure 2（PDF 第 4 页 400 dpi 渲染裁出）",
     "file": "paper-3.png"
    },
    {
     "src": "asset:paper-3b",
     "ratio": "2645/910",
     "alt": "URA teaser（arXiv:2612.29055 Figure 1）：顶部一排 60+ 人形、约 8,000 小时动作；左下仿真 G1 后空翻，适配前摔倒、适配后站稳；右下真实 G1 后空翻，适配前仰面倒地、适配后落地站起",
     "credit": "arXiv:2612.29055 Figure 1（PDF 第 2 页 400 dpi 渲染裁出）",
     "file": "paper-3b.png"
    }
   ],
   "skim": {
    "problem": "仿真训练的人形动作跟踪器到真机会因动力学差异掉精度；逐台调仿真成本高，基于模型的方法又常依赖真机拿不到的特权参数。",
    "change": "跨 61 个人形预训练不含特权输入的世界–动作–价值模型，靠本体感知历史推断动力学；部署后用少量真机数据校准，再经想象 rollout 改进自身或外部跟踪器。",
    "result": "真机两台 G1（健康、老化），每个设置约 5–10 分钟 rollout：12 组设置在留出动作上的全局误差 G-MPJPE 全部下降 5–21%，例如老化 G1 上 ScaleBFM 用单段行走适配后 56.6→44.5 cm（−21%）；局部误差只变化几个百分点（Table 1）。",
    "value": "值得升级精读，重点看世界模型校准和想象 rollout 怎样接到 SONIC 这类外部 tracker。",
    "qualifiers": [
     "真机只有动作跟踪，没有操作或 loco-manipulation",
     "真机主指标是全局跟踪误差，局部 MPJPE 改善很小",
     "老化 G1、单段行走适配时 ScaleBFM 局部 MPJPE 3.82→4.14 cm（+8%）",
     "后空翻只有定性展示，没有成功率",
     "真机适配在记录的 rollout 上离线更新"
    ],
    "verdict": "升级精读",
    "chase": "追这个问题：几分钟真机数据带来的收益，主要来自 61 个本体预训练的先验，还是来自在目标数据上校准世界模型这一步？先看 Table 3 和 Sec. 4.4：在同样更新预算下适配 ScaleBFM，61 本体模型的平均回报增益为 +0.0946，只用 G1 训练的模型为 +0.0030；再看世界模型冻结或从零训练时，G1 后空翻和 N1 慢跑都是 0/30。然后确认外部 tracker 接入需要哪些接口（关节目标、可微策略）。",
    "signals": [
     "证据扎实：两台真机 G1 共 12 组设置，另有仿真消融",
     "Insight：跨本体预训练的世界–价值模型可以作为现成 tracker 的通用适配引擎，单段行走数据就能改善其他动作",
     "可复用：同一引擎能接到 GEAR-SONIC、ScaleBFM 等输出关节目标的跟踪器"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】每轮适配先在记录的目标转移上拟合世界模型 20 步，再通过 32 步想象 rollout 更新策略和价值 30 步，学习率为预训练的 0.03 倍（Sec. 3.4）。预训练用 64 张 RTX 4090、约 8,000 机器人小时的重定向动作，覆盖 61 个人形设计（Sec. 4.1）。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】仿真磨损关节设定下，约 10 分钟目标 rollout 让留出的 HumanTracker 成功率从 58.8%、70.7%、72.5% 升到 82.1%、83.6%、86.8%（URA、ScaleBFM、SONIC，Table 2）。老化 G1 上的高难舞蹈专项 tracker，4 分钟 rollout 后全局误差 149→46.9 cm（−69%，Table 1）。61 本体模型比只用 G1 训练的模型，在练习前对磨损关节动力学的预测误差低 37.9%（Table 3）。"
     },
     {
      "k": "局限与判据",
      "v": "【我的解读】真机结果集中在跟踪误差，没有 loco-manipulation 任务；全局误差下降明显，但局部误差变化小，说明改善主要在漂移和摔倒这类全局行为上。论文里的 world model 指预测状态转移的动力学模型，用来做想象 rollout，不是生成未来画面的 WAM。"
     }
    ]
   },
   "table": {
    "caption": "Table 1：真机适配，健康与老化 Unitree G1 共 12 组设置（前 → 后，相对变化）",
    "source": "照 arXiv:2612.29055 Table 1 抄录；每个设置约 5–10 分钟真机 rollout；最后一行为高难舞蹈专项 tracker，非留出评测",
    "columns": [
     "机器人与适配数据",
     "策略",
     "MPJPE (cm)",
     "G-MPJPE (cm)",
     "Joint MAE (rad)"
    ],
    "rows": [
     [
      "Healthy G1, single walk",
      "ScaleBFM",
      "3.70 → 3.60 (−3%)",
      "51.5 → 47.9 (−7%)",
      "0.098 → 0.096 (−1%)"
     ],
     [
      "Healthy G1, single walk",
      "SONIC",
      "3.36 → 3.28 (−3%)",
      "64.6 → 59.8 (−7%)",
      "0.113 → 0.111 (−2%)"
     ],
     [
      "Healthy G1, LAFAN1",
      "ScaleBFM",
      "3.74 → 3.75 (±0%)",
      "50.8 → 41.4 (−19%)",
      "0.098 → 0.098 (−1%)"
     ],
     [
      "Healthy G1, LAFAN1",
      "SONIC",
      "3.53 → 3.37 (−5%)",
      "61.6 → 58.3 (−5%)",
      "0.116 → 0.110 (−6%)"
     ],
     [
      "Healthy G1, HumanTracker",
      "ScaleBFM",
      "3.73 → 3.58 (−4%)",
      "49.0 → 43.9 (−10%)",
      "0.098 → 0.096 (−2%)"
     ],
     [
      "Healthy G1, HumanTracker",
      "SONIC",
      "3.35 → 3.35 (±0%)",
      "69.4 → 58.2 (−16%)",
      "0.113 → 0.108 (−5%)"
     ],
     [
      "Aged G1, single walk",
      "ScaleBFM",
      "3.82 → 4.14 (+8%)",
      "56.6 → 44.5 (−21%)",
      "0.105 → 0.107 (+1%)"
     ],
     [
      "Aged G1, single walk",
      "SONIC",
      "4.11 → 4.00 (−3%)",
      "94.8 → 74.8 (−21%)",
      "0.134 → 0.133 (±0%)"
     ],
     [
      "Aged G1, LAFAN1",
      "ScaleBFM",
      "3.78 → 3.60 (−5%)",
      "51.1 → 44.8 (−12%)",
      "0.100 → 0.096 (−3%)"
     ],
     [
      "Aged G1, LAFAN1",
      "SONIC",
      "4.21 → 3.96 (−6%)",
      "90.9 → 81.9 (−10%)",
      "0.137 → 0.135 (−2%)"
     ],
     [
      "Aged G1, HumanTracker",
      "ScaleBFM",
      "3.96 → 3.56 (−10%)",
      "56.9 → 48.6 (−15%)",
      "0.111 → 0.100 (−10%)"
     ],
     [
      "Aged G1, HumanTracker",
      "SONIC",
      "4.23 → 4.14 (−2%)",
      "81.0 → 74.7 (−8%)",
      "0.138 → 0.145 (+5%)"
     ],
     [
      "Aged G1, hard dance †",
      "Specialist",
      "4.87 → 4.62 (−5%)",
      "149 → 46.9 (−69%)",
      "0.127 → 0.121 (−5%)"
     ]
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.29055",
     "href": "https://arxiv.org/abs/2612.29055",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文",
     "href": "https://arxiv.org/html/2612.29055",
     "site": "arXiv"
    },
    {
     "title": "项目页",
     "href": "https://ura-humanoid.github.io/",
     "site": "项目页"
    }
   ]
  },
  {
   "id": "paper-wisp",
   "short": "WISP：VLM agent 从零写灵巧手神经策略的权重，真机每任务 2–13 次 rollout",
   "title": "WISP: Dexterous Manipulation Policies from Scratch via Weight Space Programming",
   "orgs": "University of Michigan、Samsung Research America（Ziqian Wang、Haoyang Wu、Fan Yang、Dmitry Berenson）",
   "body": "WISP 让 VLM agent 设计一个小神经网络并直接写出它的权重。rollout 期间由这个网络用关节和指尖传感反馈控制灵巧手，VLM 不在控制回路里；两次 rollout 之间，agent 看相机画面和传感曲线来修改网络，不用梯度、示教、奖励或成功标签。仿真三个任务上，成功率和需要数万次以上 rollout 的 PPO 相差不超过 2.5 个百分点；真机六个任务每个用 2–13 次 rollout。",
   "tags": [
    "dexterous",
    "agent",
    "weight space programming",
    "真机"
   ],
   "image": {
    "src": "asset:paper-4",
    "ratio": "3146/1002",
    "alt": "WISP 流程（arXiv:2612.29333 Fig. 2），以拧螺丝刀为例：左侧 Between rollouts，任务描述进入 VLM agent，agent 在只含数学工具的沙箱里设计策略网络并算出 policy weights；右侧 During a rollout，小神经网络 Policy 接收 sensors 反馈并输出 act 控制灵巧手转螺丝刀；rollout 后相机画面和 sensor traces 回到 VLM agent 用于修改策略",
    "credit": "arXiv:2612.29333 Figure 2（PDF 第 3 页 450 dpi 渲染裁出）",
    "file": "paper-4.png"
   },
   "images": [
    {
     "src": "asset:paper-4",
     "ratio": "3146/1002",
     "alt": "WISP 流程（arXiv:2612.29333 Fig. 2），以拧螺丝刀为例：左侧 Between rollouts，任务描述进入 VLM agent，agent 在只含数学工具的沙箱里设计策略网络并算出 policy weights；右侧 During a rollout，小神经网络 Policy 接收 sensors 反馈并输出 act 控制灵巧手转螺丝刀；rollout 后相机画面和 sensor traces 回到 VLM agent 用于修改策略",
     "credit": "arXiv:2612.29333 Figure 2（PDF 第 3 页 450 dpi 渲染裁出）",
     "file": "paper-4.png"
    },
    {
     "src": "asset:paper-4b",
     "ratio": "1513/1440",
     "alt": "WISP teaser（arXiv:2612.29333 Fig. 1）：上方示意 VLM agent writes weights → Neural policy controls → Robot hand；下方真实灵巧手的六个任务：Align screwdriver、Align & thread nut、Remove bottle cap、Turn screwdriver、Rotate tennis ball、Spin tube",
     "credit": "arXiv:2612.29333 Figure 1（PDF 渲染裁出）",
     "file": "paper-4b.png"
    }
   ],
   "skim": {
    "problem": "VLM 直接逐步输出动作太慢，写代码的策略又只能靠显式规则应对接触变化；怎样让 VLM 的任务知识变成高频闭环的灵巧手控制。",
    "change": "不让 VLM 写控制代码，而是让它从零设计和修改一个小神经网络的结构和权重；执行时网络单独闭环控制，VLM 只在 rollout 之间根据画面和传感曲线修改网络。",
    "result": "仿真每个条件 10 个 session：网球旋转成功率 WISP 67.50%、代码策略 ASPIRE 38.75%、PPO 68.75%；真实灵巧手上每个任务 2–13 次 rollout（3.3–20 分钟），旋紧螺母、拧瓶盖、转网球各 30/30，对准螺丝刀只有 11/30（Table I、Table II）。",
    "value": "收藏作「agent 直接生成低层策略」这条路线的参考，注意它目前没有视觉输入，也容易过拟合。",
    "qualifiers": [
     "策略只输入关节和指尖传感，没有图像输入",
     "真机六个任务里两个成功率偏低：对准螺丝刀 11/30、转管子 17/30",
     "仿真网球任务平均旋转 9.71 rad，低于 PPO 的 17.59 rad",
     "PPO 需要 20,480–275,594 次 rollout"
    ],
    "verdict": "收藏作参考",
    "signals": [
     "Insight：让 agent 写神经策略的权重，而不是写规则代码，闭环反应可以覆盖没预料到的接触状态",
     "证据扎实：仿真与同一类代码策略 ASPIRE 和 PPO 对照，真机六任务各 30 次评测",
     "来源可信：密歇根大学 Dmitry Berenson 组"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】沙箱里只有构造网络和计算权重的基础数值工具，以及任务和硬件说明；网络结构和历史长度都由 agent 决定。作者观察到，首轮写出的策略动作看起来已接近最终策略，但还不能建立和维持所需接触，后续修改主要在修接触。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】仿真螺母 97.50% 对 ASPIRE 88.13%、PPO 100.00%；螺丝刀 88.13% 对 60.00%、87.50%。加扰动的网球任务：WISP 71.88%，ASPIRE 30.00%（Table I）。真机：对准螺丝刀 13 次 rollout、20 分钟、11/30；拧螺丝刀 11 次、15 分钟、26/30；对准并旋紧螺母 7 次、8 分钟、30/30；拧瓶盖 2 次、11 分钟、30/30；转网球 4 次、3.3 分钟、30/30；转管子 9 次、15 分钟、17/30（Table II）。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】策略容易过拟合设计时的条件；策略没有图像输入，物体位置等信息被固定写进权重，物体移动后无法适应（作者讨论的局限）。【我的解读】真机结果没有同条件的基线对照，只能说明 agent 能在少量 rollout 内写出可用策略，不能说明优于 RL 或代码策略。"
     }
    ]
   },
   "table": {
    "caption": "Table II：真机结果，rollout 数和时间为得到最终策略所需；固定策略后各做 30 次评测",
    "source": "照 arXiv:2612.29333 Table II 抄录",
    "columns": [
     "任务",
     "Rollouts",
     "Time (min)",
     "Success rate"
    ],
    "rows": [
     [
      "Align screwdriver",
      "13",
      "20",
      "11/30 (36.7%)"
     ],
     [
      "Turn screwdriver",
      "11",
      "15",
      "26/30 (86.7%)"
     ],
     [
      "Align and thread nut",
      "7",
      "8",
      "30/30 (100%)"
     ],
     [
      "Remove bottle cap",
      "2",
      "11",
      "30/30 (100%)"
     ],
     [
      "Rotate tennis ball",
      "4",
      "3.3",
      "30/30 (100%)"
     ],
     [
      "Spin tube",
      "9",
      "15",
      "17/30 (56.7%)"
     ]
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.29333",
     "href": "https://arxiv.org/abs/2612.29333",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文",
     "href": "https://arxiv.org/html/2612.29333",
     "site": "arXiv"
    }
   ]
  }
 ],
 "labs": [
  {
   "id": "labs-xhumanoid-tianyi3",
   "title": "北京人形发布轮式人形机器人天轶 3.0：单臂负载 11kg、MTBF 千小时级，并推出 5 年 30 亿元「共生计划」",
   "body": "12 月 19 日，北京人形机器人创新中心（X-Humanoid）在北京举行全球生态伙伴大会，发布第三代量产轮式人形机器人天轶 3.0，面向工业制造、物流仓储、电力运检和科研实验等场景。据 IT之家，天轶 3.0 单臂最高负载 11kg，全空间作业覆盖 2 米，平均无故障工作时间（MTBF）达到千小时级；具体小时数未披露。同期 CTO 唐剑发布 Pelican-VL 3.0、TG-WGI 和 Pelican-Unify 2.0：Pelican-VL 3.0 为百 B 级多模态模型，与 TG-WGI 组成分层 VLM+VLA 路线，TG-WGI 此前已登顶 NVIDIA RoboLab 机器人基础模型榜单；Pelican-Unify 2.0 对应世界模型路线。CEO 熊友军发布「共生计划」，计划 5 年投入 30 亿元生态资源，包括千台本体学术共创、十万 GPU 小时算力扶持等。对你的意义：国内具身公司开始把竞争从演示动作转向可靠性指标和本体、模型、开发者生态的打包交付，轮式人形走工业落地这条线和双足炫技形成对照，适合作为具身产业观察的切口。",
   "image": {
    "src": "asset:news-1",
    "ratio": "1672/941",
    "alt": "北京人形轮式人形机器人在明亮实验室中的产品图",
    "credit": "Pandaily 报道主图",
    "file": "news-1.png"
   },
   "links": [
    {
     "title": "北京人形发布最新款轮式人形机器人天轶 3.0，平均无故障工作时间达千小时级",
     "href": "https://finance.sina.com.cn/tech/digi/2026-12-19/doc-inkespas9545313.shtml",
     "site": "新浪科技（IT之家）",
     "date": "2026-12-19"
    },
    {
     "title": "X-Humanoid Unveils Wheeled Humanoid Robot for Industrial Work and Three Core Embodied AI Models",
     "href": "https://pandaily.com/x-humanoid-unveils-wheeled-humanoid-robot-embodied-ai-stack",
     "site": "Pandaily",
     "date": "2026-12-19"
    },
    {
     "title": "China's X-Humanoid unveils 3-billion-yuan five-year plan for embodied AI advancement in Beijing",
     "href": "https://www.globaltimes.cn/page/202612/1376545.shtml",
     "site": "Global Times",
     "date": "2026-12-19"
    }
   ]
  },
  {
   "id": "labs-anthropic-safeguards-ai-research",
   "title": "Anthropic 宣布扩大对 Claude 用于 AI 研究的限制：下一个 Opus 将屏蔽 LLM 预训练研究，内部模型不受限",
   "body": "Anthropic 联合创始人、Responsible Scaling Officer Sam McCandlish 12 月 18 日发文称，从下一个 Opus 模型开始，Claude 将屏蔽 LLM pretraining 研究，范围包括预训练数据、tokenizer、模型架构、optimizer 和 scaling，且不限模型规模。文章说，自 Claude Fable 5.2 起，公司还调整了公开模型的训练方式，放慢它们在 LLM 研发上的进步，目标是不让这些能力明显超过 Claude Opus 5.5 在这一领域的水平。屏蔽对所有用户默认生效且对用户可见，被屏蔽的工作可以改用更早的 Claude 模型继续；金融模型、推荐系统等非 LLM 的机器学习工作不在目标范围内，但官方承认可能误伤。内部研究模型不受这些限制，理由是公司内部发现的 compute multiplier 可以自行管控。文章明确把「不希望中国等威权政府借 Claude 缩小差距」列为动机之一。对你的意义：这直接关系到研究者还能不能用前沿闭源模型做训练方法、架构和 scaling 实验，也把「安全」和「限制竞争对手」绑在一起，社区随后的反弹见平台趋势板块。",
   "image": {
    "src": "asset:news-2",
    "ratio": "1200/630",
    "alt": "Anthropic 新闻分享图：彩色铅笔、手写公式和胶片计数器，下方写着 News",
    "credit": "Anthropic 官方分享图",
    "file": "news-2.jpg"
   },
   "links": [
    {
     "title": "Expanding our safeguards on AI research",
     "href": "https://www.anthropic.com/news/expanding-safeguards-ai-research",
     "site": "Anthropic",
     "date": "2026-12-18"
    },
    {
     "title": "@Sam_McCandlish 发布帖（X）",
     "href": "https://x.com/Sam_McCandlish/status/2134118897267728668",
     "site": "X",
     "date": "2026-12-19"
    },
    {
     "title": "Hacker News 讨论：Expanding our safeguards on AI research",
     "href": "https://news.ycombinator.com/item?id=50960304",
     "site": "Hacker News",
     "date": "2026-12-19"
    }
   ]
  },
  {
   "id": "labs-gemini-helium",
   "title": "Google 发布 Gemini Helium：默认思考档追平 Hydrogen 最高智能分，输出 token 少 40% 以上，演示一个周末训出会走路的实体机器人",
   "body": "Google 12 月 18 日发布面向高速、低成本、高并发任务的 Gemini Helium。官方称，在默认 thinking 设置下，Helium 达到 Gemini Hydrogen 的最高智能分，同时输出 token 少 40% 以上；内部实时编程测试中，medium thinking 的估计成本低 20% 到 30%，xhigh 下完成编程回合最快可快一倍。Artificial Analysis Intelligence Index v5.1 上，Helium 在 xhigh 得 55 分，Hydrogen 为 50 分。定价为每百万输入 token 1.50 美元、每百万输出 token 7.50 美元，上下文 100 万 token，已在 Gemini API、Google AI Studio、Gemini app 和 Google Search 推出。官方演示之一是在 Google Antigravity 中设计 CAD、规划树莓派接线，并训练一个 MuJoCo walking policy，一个周末内部署到会走路的实体 Chrome Dino 机器人上。对你的意义：便宜、快的模型被直接拿来做仿真到真机的小闭环，说明「用通用模型当机器人实验的工程助手」正在变成产品演示；HN 上该发布帖 811 分、660 条评论。",
   "image": {
    "src": "asset:news-3",
    "ratio": "1300/731",
    "alt": "Gemini Helium 官方博客封面",
    "credit": "Google 官方博客封面图",
    "file": "news-3.png"
   },
   "links": [
    {
     "title": "Gemini Helium: fast AI for high-volume workloads",
     "href": "https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-helium/",
     "site": "Google",
     "date": "2026-12-18"
    },
    {
     "title": "Hacker News 讨论：Gemini Helium",
     "href": "https://news.ycombinator.com/item?id=50953587",
     "site": "Hacker News",
     "date": "2026-12-19"
    }
   ]
  },
  {
   "id": "labs-muse-glimmer-15",
   "title": "Meta 以 Apache 2.0 开源 30B 多模态模型 Muse Glimmer 1.5：面向本地 agent 与编程，4-bit 版本面向 24/32GB 消费级硬件",
   "body": "Meta 在 Hugging Face 发布 Muse Glimmer 1.5，这是一个 30B 参数的 dense 多模态模型，另带约 1.8B 参数的 ViT-G/14 视觉编码器，支持文本、图像和视频输入，上下文超过 100 万 token，许可证为 Apache 2.0。模型卡称它在 Muse Glimmer 1.0 架构上加强了 agentic 和 coding 能力，并用 quantization-aware distillation 提供 INT4 和 NVFP4 两种 4-bit 权重，面向 24/32GB 消费级硬件。官方表中，Artificial Analysis Intelligence Index（v5.0.2）为 34，上一代 1.0 为 20，Qwen 3.8-27B 为 25；Terminal-Bench 4.1 为 34.9，对上一代的 0.5。HN 上该发布帖 743 分、235 条评论。对你的意义：可在单张消费级显卡上跑的开源权重模型，agent 和电脑操作分数跳升明显，适合作为实验室本地部署、以及机器人上层任务规划的候选；但表格是 Meta 自报，独立复现前不宜当成定论。",
   "image": {
    "src": "asset:news-4",
    "ratio": "1200/648",
    "alt": "Muse Glimmer 1.5 在 Hugging Face 的模型分享图",
    "credit": "Hugging Face 模型页分享图",
    "file": "news-4.png"
   },
   "table": {
    "caption": "Muse Glimmer 1.5 与对照模型的部分 benchmark（官方模型卡）",
    "source": "Hugging Face meta-models/Muse-Glimmer-1.5-30B 模型卡",
    "columns": [
     "Benchmark",
     "Muse Glimmer 1.5 (xhigh)",
     "Muse Glimmer 1.0 (high)",
     "Inkling 2 Mini (xhigh)",
     "Qwen 3.8-27B (xhigh)",
     "Qwen4-35B-A3B (xhigh)"
    ],
    "rows": [
     [
      "AA Intelligence Index (v5.0.2)",
      "34",
      "20",
      "20",
      "25",
      "—"
     ],
     [
      "Terminal-Bench 4.1",
      "34.9",
      "0.5",
      "5.6",
      "5.6",
      "21.2"
     ],
     [
      "DeepSWE v1.1",
      "74.1",
      "4.4",
      "48.2",
      "49.1",
      "63.0"
     ],
     [
      "OSWorld v2.1",
      "32.1",
      "1.9",
      "10.0",
      "22.4",
      "17.2"
     ]
    ],
    "align": [
     "start",
     "end",
     "end",
     "end",
     "end",
     "end"
    ]
   },
   "links": [
    {
     "title": "meta-models/Muse-Glimmer-1.5-30B",
     "href": "https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B",
     "site": "Hugging Face",
     "date": "2026-12-19"
    },
    {
     "title": "Hacker News 讨论：Muse Glimmer 1.5",
     "href": "https://news.ycombinator.com/item?id=50957517",
     "site": "Hacker News",
     "date": "2026-12-19"
    }
   ]
  }
 ],
 "industry": [
  {
   "id": "industry-engineai-t800-triple-flip",
   "title": "众擎 T800 展示原地前空翻三周和后空翻三周，公司称是全球首个完成双向 1080° 空翻的全尺寸量产人形机器人",
   "body": "深圳众擎机器人（EngineAI）12 月 18 日发布视频，T800 从静止站立起跳，先后完成后空翻三周和前空翻三周，每段都有实时和 4 倍慢放。CGTN 12 月 19 日报道，T800 身高 1.73 米，体重 75 至 85 公斤，公司称 12 月 16 日开始量产。Humanoids Daily 指出，公司称这是全尺寸量产人形机器人首次完成双向 1080° 空翻，但这一说法没有被独立验证，公司也没有说明动作如何训练。慢放中，前空翻落地后机器人向前倾并迈了一步才站稳。对你的意义：空翻展示的是高动态全身控制，和工厂里长时间稳定作业不是同一件事；口播时可以把「炫技」和「能不能连续干活」分开讲，避免把视频传播力当成落地能力。",
   "image": {
    "src": "asset:news-5",
    "ratio": "1280/720",
    "alt": "T800 人形机器人在空中翻转，背景是一排坐着的人形机器人",
    "credit": "CGTN 报道主图（EngineAI 视频截图）",
    "file": "news-5.jpg"
   },
   "links": [
    {
     "title": "Stunning triple aerial flip pulled off by China's T800 humanoid robot",
     "href": "https://news.cgtn.com/news/2026-12-19/Stunning-triple-aerial-flip-pulled-off-by-China-s-T800-humanoid-robot-1T0oODJY3zG/p.html",
     "site": "CGTN",
     "date": "2026-12-19"
    },
    {
     "title": "EngineAI's T800 Lands Standing Triple Flips, Backwards and Forwards",
     "href": "https://www.humanoidsdaily.com/news/engineai-t800-standing-triple-flips-forward-backward",
     "site": "Humanoids Daily",
     "date": "2026-12-19"
    }
   ]
  },
  {
   "id": "industry-rhoda-dva-production",
   "title": "Rhoda AI 称其 DVA 机器人已在一家德国大型车企的产线上正式投产，负责拆包轴承，但未公布成功率或人工干预率",
   "body": "Rhoda AI 创始人兼 CEO Jagdeep Singh 12 月 18 日在 X 上宣布，运行 Direct Video-Action（DVA）模型的机器人已在一家德国大型汽车制造商投入生产，为传动轴产线拆包滚珠轴承，并称这「不是试点、POC 或演示」。客户名称未公布，公司称将在新年披露；目前有多少台机器人在跑也没有说明。据 Humanoids Daily，这项工作包含十几个步骤，机器人要拆开箱子，把可变形的透明塑料和纸与轴承分开，再把轴承送到设备；未来几周还会增加机器人，直到覆盖产线全部产量。公司没有公布干预率、成功率、节拍或正常运行时间。对你的意义：从视频预训练走向产线，是具身公司最想证明的一步，但缺少可核对的可靠性数字时，只能把它当作公司自述，不能直接和有完成率、干预率的部署对比。",
   "image": {
    "src": "asset:news-6",
    "ratio": "1600/900",
    "alt": "双臂机器人从塑料袋中取出物料，放到前方的料箱里",
    "credit": "Humanoids Daily 报道主图",
    "file": "news-6.jpg"
   },
   "links": [
    {
     "title": "Rhoda AI Says Its Robot Is in Production at a German Automaker",
     "href": "https://www.humanoidsdaily.com/news/rhoda-ai-dva-production-german-automaker-ball-bearings",
     "site": "Humanoids Daily",
     "date": "2026-12-19"
    },
    {
     "title": "Rhoda AI News",
     "href": "https://www.rhoda.ai/news",
     "site": "Rhoda AI",
     "date": "2026-12-18"
    }
   ]
  },
  {
   "id": "industry-openai-etched-kernels",
   "title": "OpenAI 与 Etched 合作：模型在训练数据之外的芯片上，28 小时把 Kimi-K3 Gated MLA kernel 优化到 roofline 的 97%",
   "body": "OpenAI 12 月 18 日发布与芯片公司 Etched 的合作结果，称其模型可以为训练数据中没有的硬件架构自动编写和优化推理 kernel。给定 Etched 的编程模型和架构文档后，模型写出数值正确的 Kimi-K3 Gated MLA kernel，并在 28 小时内优化到 roofline 的 97%。在已经被工程师和 AI agent 优化过的 Kimi K3 2.8T 实现上，模型用 30 小时把单芯片 prefill 吞吐提高 14.2%，输出与原实现的 cosine similarity 高于 0.999。DeepSeek-V3.1 671B 的 decode 在并发 1、16、256 时分别提升 27%、49% 和 116%；Kimi KDA decode 在并发 8 时比工程师基线高 21.25%。对你的意义：kernel 优化正在变成模型可以闭环试错的任务，这会影响新芯片从发布到可用的时间；同时也说明「AI 做 AI 基础设施」的能力在加速，和 Anthropic 限制相关研究的争论是同一条线上的两端。",
   "image": {
    "src": "asset:news-7",
    "ratio": "1600/900",
    "alt": "OpenAI 与 Etched 合作文章的官方分享图",
    "credit": "OpenAI 官方分享图",
    "file": "news-7.png"
   },
   "table": {
    "caption": "OpenAI 模型在 Etched 硬件上的 kernel 优化结果",
    "source": "OpenAI《From better models to faster inference with Etched》（2026-12-18）",
    "columns": [
     "任务",
     "结果"
    ],
    "rows": [
     [
      "Kimi-K3 Gated MLA，从零编写",
      "28 小时达到 roofline 的 97%"
     ],
     [
      "Kimi K3 2.8T prefill（已有工程师优化基线）",
      "30 小时内单芯片吞吐 +14.2%"
     ],
     [
      "DeepSeek-V3.1 671B decode，并发 1 / 16 / 256",
      "+27% / +49% / +116%"
     ],
     [
      "Kimi KDA decode，并发 8",
      "相对工程师基线 +21.25%"
     ]
    ],
    "align": [
     "start",
     "start"
    ]
   },
   "links": [
    {
     "title": "From better models to faster inference with Etched",
     "href": "https://openai.com/index/faster-inference-with-etched/",
     "site": "OpenAI",
     "date": "2026-12-18"
    }
   ]
  },
  {
   "id": "industry-deepseek-3fs",
   "title": "DeepSeek 更新开源分布式文件系统 3FS 并首次公开系统论文：日均服务超过 100 万亿 token，推理缓存一周平均命中率 95.0% 至 97.6%",
   "body": "据 IT之家 12 月 19 日报道，DeepSeek 在 12 月 18 日更新 2025 年 2 月开源的分布式文件系统 3FS（Fire-Flyer File System），把 GitHub 默认分支切到 vnext，并发布一份 15 页系统论文。论文称 DeepSeek 日均服务超过 100 万亿 token，多套 3FS 集群合计存储约 1 EiB，其中约 100 PiB 用于推理缓存。在线推理方面，超过 10% 的请求上下文超过 15 万 token；团队用 300 台固态硬盘服务器做缓存池，单日读带宽峰值 10.8 TiB/s，单请求中位读延迟 14.7 毫秒。一周平均缓存命中率为 95.0% 至 97.6%，论文测算命中率从 95% 提到 99%，可为用户再节省约 57% 的输入成本。对你的意义：这是少见的、把大模型服务背后的存储规模和缓存命中率公开出来的材料，能用来解释为什么长上下文推理的成本不只取决于 GPU，也取决于 KV cache 能不能被留下来复用。",
   "links": [
    {
     "title": "DeepSeek 更新自研分布式文件系统 3FS，首次公开系统论文",
     "href": "https://www.ithome.com/1/044/502.htm",
     "site": "IT之家",
     "date": "2026-12-19"
    },
    {
     "title": "deepseek-ai/3FS",
     "href": "https://github.com/deepseek-ai/3FS",
     "site": "GitHub",
     "date": "2026-12-18"
    }
   ]
  }
 ],
 "platforms": [
  {
   "id": "platforms-hn-anthropic-backlash",
   "title": "Hacker News：Anthropic 限制 AI 研究引发反弹，「scientific freedom」帖 2,089 分居首，MITNC 许可证 1,715 分",
   "body": "12 月 20 日上午（新加坡时间）用 HN 接口复核：12 月 18 日 10:30 之后、超过 400 分的帖子里，AI 相关最高的是「Anthropic is becoming one of the greatest threats to scientific freedom」，2,089 分、731 条评论，链接到 @mark_k 的帖子。紧随其后的是「MIT + NO CLAUDE License (MITNC-1.0)」，1,715 分、411 条评论，GitHub 仓库 the-shop/mitnc 创建于 12 月 19 日，约 2,373 星，说明是在 MIT 式宽松条款之外排除 Anthropic。「Tell HN: Opus 5.5 refuses to work on any biology-adjacent code」1,146 分、378 条评论，发帖的生物医学博士后说，自己只是分析健康捐献者的稳态血细胞数据，会话却被标成 [bio]。Anthropic 官方公告帖本身 761 分、775 条评论。同期还有 Gemini Helium 811 分、Muse Glimmer 1.5 743 分、GPT-Live-1.2 473 分。",
   "links": [
    {
     "title": "Anthropic is becoming one of the greatest threats to scientific freedom",
     "href": "https://news.ycombinator.com/item?id=50965083",
     "site": "Hacker News",
     "date": "2026-12-19"
    },
    {
     "title": "MIT + NO CLAUDE License (MITNC-1.0)",
     "href": "https://news.ycombinator.com/item?id=50966598",
     "site": "Hacker News",
     "date": "2026-12-20"
    },
    {
     "title": "the-shop/mitnc",
     "href": "https://github.com/the-shop/mitnc",
     "site": "GitHub",
     "date": "2026-12-19"
    },
    {
     "title": "Tell HN: Opus 5.5 refuses to work on any biology-adjacent code",
     "href": "https://news.ycombinator.com/item?id=50968353",
     "site": "Hacker News",
     "date": "2026-12-20"
    }
   ]
  },
  {
   "id": "platforms-x-anthropic-nanda",
   "title": "X：@mark_k 批评 Anthropic 限制科学研究 2.94 万赞；DeepMind 可解释性负责人 Neel Nanda 宣布离职 8.04 万赞",
   "body": "@mark_k 12 月 19 日 15:31（新加坡时间）发帖，质问 Anthropic：如果 2017 年发明 Transformer 的 Google 研究者也担心科学发现传播的危险，Anthropic 就不会有今天，帖子约 2.94 万赞、4,905 转发、608 条回复、88.8 万次展示。@ylecun 12 月 19 日 22:30 回复「Time to declaude」，约 1.34 万赞、1,615 转发、55.9 万次展示。@NeelNanda5 12 月 19 日 03:43 发帖称当天从 Google 辞职，自己领导可解释性团队 3 年，认为领域没有走在及时解决 AI 安全和可解释性的轨道上，帖子约 8.04 万赞、1.46 万转发、1,542 万次展示。@Sam_McCandlish 宣布扩大研究限制的帖子约 1.01 万赞、8,437 条回复、1,401 万次展示，回复量高于点赞，说明争论集中在评论区。学习相关的窗口内帖子里，@jo_azyt 12 月 19 日问大学每年收 6 万美元、却让学生看教授念旧 PPT，而 AI tutor 能教完整内容，约 4,959 赞。",
   "links": [
    {
     "title": "@mark_k 批评 Anthropic 限制科学研究",
     "href": "https://x.com/mark_k/status/2134189805395120497",
     "site": "X",
     "date": "2026-12-19"
    },
    {
     "title": "@ylecun：Time to declaude",
     "href": "https://x.com/ylecun/status/2134295429923676256",
     "site": "X",
     "date": "2026-12-19"
    },
    {
     "title": "@NeelNanda5 宣布从 Google 辞职",
     "href": "https://x.com/NeelNanda5/status/2134011578966216936",
     "site": "X",
     "date": "2026-12-19"
    },
    {
     "title": "@Sam_McCandlish 宣布扩大 AI 研究限制",
     "href": "https://x.com/Sam_McCandlish/status/2134118897267728668",
     "site": "X",
     "date": "2026-12-19"
    },
    {
     "title": "@jo_azyt 谈大学学费与 AI tutor",
     "href": "https://x.com/jo_azyt/status/2134197044411826451",
     "site": "X",
     "date": "2026-12-19"
    }
   ]
  },
  {
   "id": "platforms-douyin-badminton-robot",
   "title": "抖音热榜：「王小羽vs羽毛球机器人」775.6 万排第 24；考研相关「2027考研开考」排第 26",
   "body": "抖音热搜榜接口 12 月 20 日 10:48（新加坡时间）读取，前 50 名以文体和天气为主。科技相关最靠前的是第 24「王小羽vs羽毛球机器人」7,756,048。学习相关有第 26「2027考研开考」7,745,320、第 38「今年考研政治难吗」7,705,111。tophub 首页收录的抖音视频榜第 1 是「当对手是AI羽毛球机器人，你们猜我能赢吗」，标注 27,876,078 次播放，但这是聚合页上的单条视频数据，不是热搜词热度。榜单上没有直接以大模型发布为标题的条目。",
   "links": [
    {
     "title": "抖音热搜榜接口",
     "href": "https://www.iesdouyin.com/web/api/v2/hotsearch/billboard/word/",
     "site": "抖音",
     "date": "2026-12-20"
    },
    {
     "title": "今日热榜首页",
     "href": "https://tophub.today/",
     "site": "tophub.today",
     "date": "2026-12-20"
    }
   ]
  },
  {
   "id": "platforms-xhs-embodied-burnout",
   "title": "小红书发现页：「三代禁止进入具身智能公司」1,459 赞、283 评论，一线从业者集体吐槽 sim2real 与 Demo 压力",
   "body": "小红书已登录发现页推荐流中，笔记「我家从我开始，三代禁止进入具身智能公司」（作者“我正在思考🤔”）获 1,459 赞、426 收藏、283 评论，吐槽仿真完美但真机摔倒、遥操数据采不停、展会前被催加动作。评论区最高赞「根本没下一代」（1,240 赞），一条反讽 VLA 微调到「固定光照、固定机位、固定物体初始位置录出一条成功 demo」的评论获 177 赞、回复「最后仅是个demo」获 52 赞。同页还出现 ICLR 2027 申请讨论、PhD 申请进度与 NTU 扩招吐槽，和你的自媒体受众与研究圈高度重叠。",
   "links": [
    {
     "title": "小红书笔记：三代禁止进入具身智能公司",
     "href": "https://www.xiaohongshu.com/explore/6b248890000000001100d6fc"
    }
   ]
  },
  {
   "id": "platforms-zhihu-weibo-baidu",
   "title": "知乎热榜：石宇奇 2-1 险胜羽龙 1 号机器人 178 万热度排第 7；「2026 年，具身真的走向智能了吗？」56 万排第 40",
   "body": "tophub.today 首页约 12 月 20 日上午读取的知乎热榜：第 3「如何评价 OpenAI 宣称攻克千禧年大奖难题「BSD 猜想」」305 万热度，该条的原始发布日期本次没有单独核实，可能早于窗口，仅作热榜记录。第 7「单打世界冠军石宇奇 2-1 险胜羽龙 1 号机器人，羽毛球机器人现在发展到了什么水平？」178 万热度。第 8 是北大数学教授用 AI 加快论文进度，141 万。第 35「怎么看 DeepSeek 回应用 Claude Code 跑分」57 万；第 36「Science 把 2026 年度科学突破授予「AI 改变数学」」57 万；第 40「2026 年，具身真的走向智能了吗？」56 万。微博热搜第 31「监控AI思考只剩3到12个月」18 万。百度实时热点第 32「在读博士“开盒”演员学历被打回本科」493.7 万；上午较早一次读取时，百度第 45 为「“国羽一哥”石宇奇2比1击败机器人」369.4 万，稍后再次读取的前 51 名中已不在榜。小红书网页端未登录时没有公开热搜，发现流也没有返回笔记标题，本次未能取得小红书热榜。",
   "links": [
    {
     "title": "今日热榜首页（知乎、微博、百度、抖音、B站聚合）",
     "href": "https://tophub.today/",
     "site": "tophub.today",
     "date": "2026-12-20"
    },
    {
     "title": "百度热搜",
     "href": "https://top.baidu.com/board?tab=realtime",
     "site": "百度",
     "date": "2026-12-20"
    },
    {
     "title": "“国羽一哥”石宇奇2比1逆转击败机器人",
     "href": "https://www.thepaper.cn/newsDetail_forward_34744396",
     "site": "澎湃新闻",
     "date": "2026-12-19"
    }
   ]
  },
  {
   "id": "platforms-bilibili-ai",
   "title": "B 站：综合热门里 AI 内容以整活和创作为主，「GPT6.3 Astra回答人应该怎样度过一生」40.0 万播放",
   "body": "12 月 20 日上午读取 B 站综合热门前 50：AI 相关多为生成内容，例如第 1「扎啤者联盟5」54.1 万播放、第 38《新念诗之王》AI MV 171.0 万播放、第 44「GPT6.3 Astra回答“人应该怎样度过一生？”」40.0 万播放、2.0 万赞、2,700 条评论。羽毛球机器人关键词按发布时间搜索，「【4k60帧】人机大战！石宇奇三局鏖战拿下羽球机器人」20,398 播放；更早检索到的王小羽「当对手是AI羽毛球机器人」BV1JyUYzwEMu 在 12 月 18 日 21:53 发布，当时检索列表为 39.4 万播放、1.77 万赞，今天视频详情接口返回 412，未能刷新。考研相关，「瑞评2027考研英语一难度」在关键词检索中为 48.0 万播放。",
   "links": [
    {
     "title": "B 站综合热门",
     "href": "https://www.bilibili.com/v/popular/all",
     "site": "哔哩哔哩",
     "date": "2026-12-20"
    },
    {
     "title": "当对手是AI羽毛球机器人",
     "href": "https://www.bilibili.com/video/BV1JyUYzwEMu",
     "site": "哔哩哔哩",
     "date": "2026-12-18"
    },
    {
     "title": "【4k60帧】人机大战！石宇奇三局鏖战拿下羽球机器人",
     "href": "https://www.bilibili.com/video/BV16bULzEETC",
     "site": "哔哩哔哩",
     "date": "2026-12-19"
    }
   ]
  },
  {
   "id": "platforms-reddit-codex-limits",
   "title": "Reddit / OpenAI 论坛：用户抱怨 ChatGPT 与 Codex 用量额度合并，随后有人称额度被重置；直接接口被拒，分数未能核实",
   "body": "Reddit 的 JSON 和 old.reddit 本次返回 403，帖子分数没有读到。经网页读取，r/ChatGPT 帖「Merging the ChatGPT and Codex limits is straight up bullshit」发布于约 1 天前，作者称合并之后一次 Codex 编程就会耗尽 5 小时窗口，订阅价格不变、可用量下降。OpenAI 开发者论坛 12 月 17 日有帖「Please Restore Separate ChatGPT and Codex Usage Limits」，早于本窗口起点，但讨论延续到 12 月 18–19 日。X 上 @NullNekoAI 12 月 20 日 00:35 称 Plus 用户截图显示聊天和 Codex 额度重新分开，495 赞；@testingcatalog 同日 06:06 称用量额度已按计划重置，359 赞。额度是否正式恢复，没有打开 OpenAI 官方说明核实。YouTube 美国科技趋势榜 12 月 19 日仍有碎纸文件复原视频，该话题上一期已做，不作为新选题。",
   "links": [
    {
     "title": "Merging the ChatGPT and Codex limits is straight up bullshit",
     "href": "https://www.reddit.com/r/ChatGPT/comments/1yo5170/merging_the_chatgpt_and_codex_limits_is_straight/",
     "site": "Reddit",
     "date": "2026-12-19"
    },
    {
     "title": "Please Restore Separate ChatGPT and Codex Usage Limits",
     "href": "https://community.openai.com/t/please-restore-separate-chatgpt-and-codex-usage-limits-i-want-to-stay-not-cancel/1434882",
     "site": "OpenAI Developer Community",
     "date": "2026-12-17"
    }
   ]
  }
 ],
 "business": [
  {
   "id": "business-lionsbot-series-b2",
   "title": "新加坡清洁机器人公司 LionsBot 获德国 Freudenberg 投资，完成 8440 万美元 Series B2",
   "body": "LionsBot 12 月 18 日宣布，德国 Freudenberg 集团投资其 8440 万美元 Series B2，资金将用于扩充自主清洁机器人产品线，并扩大研发和工程能力。公司称已有超过 8000 台机器人部署在 40 多个国家，客户场景包括 IKEA、Carrefour、英国 NHS 和法兰克福机场。Freudenberg 2025 年销售额超过 117 亿欧元，这笔投资让它获得自主清洁和 physical AI 方向的股权。LionsBot 的机器人在新加坡设计，子公司 Griffin Labs 从事具身智能和人形机器人研发，使用自研模型 Griffin Alpha。对你的意义：这是新加坡本土机器人公司拿到大型工业集团战略投资的案例，而且资金明确指向从清洁机器人走向更广的 physical AI，和你所在的新加坡具身生态直接相关。",
   "links": [
    {
     "title": "LionsBot Secures Freudenberg Backing in Series B2",
     "href": "https://www.lionsbot.com/news/series-b2-freudenberg-2026",
     "site": "LionsBot",
     "date": "2026-12-18"
    }
   ]
  },
  {
   "id": "business-anthropic-2t",
   "title": "Anthropic 股价单日上涨 12%，收盘市值首次超过 2 万亿美元，预计周一纳入 Nasdaq-100",
   "body": "CNBC 报道，Anthropic 在美东时间 12 月 18 日周五收盘上涨 12%，市值首次超过 2 万亿美元，此前经历了连续六个交易日上涨。公司 11 月 19 日在纳斯达克上市，上市首日市值为 1.8 万亿美元。报道称，Anthropic 将在周一开盘时纳入 Nasdaq-100，这可能推动了本周股价；自 11 月 25 日以来，它只有两个交易日下跌。Piper Sandler 周三给予 overweight 评级，目标价 170 美元。对你的意义：资本市场继续给头部模型公司很高定价，而这发生在 Anthropic 宣布限制 Claude 用于 AI 研究、社区强烈反弹的同一周，商业热度和开发者信任正在朝不同方向走。",
   "image": {
    "src": "asset:news-9",
    "ratio": "1920/1080",
    "alt": "Anthropic IPO 当天，Dario Amodei 与 Daniela Amodei 在纳斯达克现场",
    "credit": "CNBC 文章主图",
    "file": "news-9.jpg"
   },
   "links": [
    {
     "title": "Anthropic soars 12% to close above $2 trillion market cap for the first time",
     "href": "https://www.cnbc.com/2026/12/18/anthropic-stock-ipo-market-cap.html",
     "site": "CNBC",
     "date": "2026-12-18"
    }
   ]
  },
  {
   "id": "business-ai-agent-salary-premium",
   "title": "FT 报道程序员就业分化：英国招聘信息中提及 AI 智能体的高级软件工程师岗位，年薪中位数 11 万英镑，高出同类岗位 57%",
   "body": "IT之家 12 月 20 日援引英国《金融时报》报道，随着 AI 智能体进入编程，软件开发就业市场正在分化：能证明自己用 Claude Code 或 Codex 等工具提高效率的人，薪酬往往明显高于同行。Indeed 数据显示，英国招聘信息中提及 AI 智能体的高级软件工程师岗位，年薪中位数为 11 万英镑，比未提及该技术的同类岗位高 57%。在英国和美国，提及 AI 智能体的软件开发岗位占比从今年 1 月的 5% 升至 11 月的逾 12.5%，但职位空缺仍远低于 2022 年峰值。Indeed 经济学家表示，高级职位需求好于整体市场，初级从业者的前景则更严峻。对你的意义：这和你的观众里学生、转行者最关心的问题重合——会不会用 agent，正在变成薪酬分层的信号，而不是单纯的工具偏好。FT 原文页面本次未能打开，数字来自 IT之家对 FT 的转述。",
   "links": [
    {
     "title": "程序员就业市场出现分化，掌握 AI 智能体技能可获显著薪资溢价",
     "href": "https://www.ithome.com/1/044/675.htm",
     "site": "IT之家（援引 Financial Times）",
     "date": "2026-12-20"
    }
   ]
  }
 ],
 "politics": [
  {
   "id": "politics-romania-black-sea-drones",
   "title": "罗马尼亚总统指责俄罗斯用从克里米亚起飞的无人机袭击其水域内三艘货船，受损最重船只的土耳其船长据报失踪",
   "body": "BBC 12 月 19 日报道，罗马尼亚总统 Nicușor Dan 周六发表声明，称根据飞行路径，「毫无疑问」周五袭击罗马尼亚附近黑海三艘货船的无人机是从俄占克里米亚起飞的。袭击发生在靠近乌克兰边境的黑海西部，分三波进行，一波在上午，两波在下午。受损最重的是 Oris Sofi，其土耳其籍船长据报仍然失踪，轮机长称看到他为逃离火情跳海。报道说该地区近期已有 18 艘商船遇袭；俄罗斯否认针对乌克兰出口粮食和葵花籽油所依赖的这条海上通道上的商船。对你的意义：这是北约成员国水域内针对商船的袭击，关系到黑海航运安全和欧洲对俄乌战争外溢的判断，属于本周末最明确的安全升级之一。",
   "image": {
    "src": "asset:news-10",
    "ratio": "1200/675",
    "alt": "黑海货船遇袭相关新闻画面",
    "credit": "BBC News 文章主图",
    "file": "news-10.jpg"
   },
   "links": [
    {
     "title": "Romania accuses Russia of attacking three cargo ships in Nato country's waters",
     "href": "https://www.bbc.co.uk/news/articles/ck1wrwzzd1vxo",
     "site": "BBC News",
     "date": "2026-12-19"
    }
   ]
  },
  {
   "id": "politics-us-arms-israel",
   "title": "美国国务院确认将向包括以色列在内的四国出售 78 亿美元武器，民主党参议员和众议员指责政府绕过国会审查",
   "body": "BBC 12 月 19 日报道，美国国务院向 BBC 确认，美国将向包括以色列在内的四个国家出售 78 亿美元（约 61 亿英镑）武器；据美国媒体，另外三国是阿联酋、萨尔瓦多和格鲁吉亚。国务院称，这些武器用于补充以色列在对哈马斯、真主党及其他对手的军事行动中消耗的库存。参议院外交关系委员会民主党首席成员 Jeanne Shaheen 说，国务院无视她对此前被描述为 60 亿美元对以军售设置的长期搁置，并批评对方等到本届国会末期才推进。众议院外交事务委员会民主党首席成员 Gregory Meeks 表示，他担心武器会在黎巴嫩和加沙被用于违反国际法。国务院则称已依法充分咨询国会。对你的意义：国会即将进入假期，立法层面的反对很难拦住已经推进的军售，这会影响美国对以色列和中东局势的后续约束力。",
   "image": {
    "src": "asset:news-11",
    "ratio": "1200/675",
    "alt": "美国对以色列军售相关新闻画面",
    "credit": "BBC News 文章主图",
    "file": "news-11.jpg"
   },
   "links": [
    {
     "title": "Top Democrat 'outraged' by US plan to ship $6bn in arms to Israel",
     "href": "https://www.bbc.co.uk/news/articles/cqy7r713k6m4o",
     "site": "BBC News",
     "date": "2026-12-19"
    }
   ]
  },
  {
   "id": "politics-kyiv-car-bomb-suspect",
   "title": "乌克兰安全局称已锁定基辅汽车炸弹案嫌疑人：一名 66 岁「俄罗斯出生者」，炸死准将等三名军官",
   "body": "BBC 12 月 19 日报道，乌克兰国家安全局（SBU）称，已确定上周基辅一起汽车炸弹案的嫌疑人。SBU 说，该男子 66 岁，是「俄罗斯出生者」，在袭击前把汽车开到基辅，并在爆炸前离开乌克兰。爆炸造成准将 Serhiy Sirchenko、中校 Bogdan Kalyniuk、少校 Viktor Romaniuk 以及司机死亡；SBU 称这是俄罗斯设下的「陷阱」。SBU 没有公布嫌疑人姓名，并称其藏身国外，正在采取措施将其绳之以法；俄罗斯尚未回应。泽连斯基此前说，嫌疑人是一名「退休」军官，与战争没有关联，但与俄罗斯有诸多联系，案发时已先到波兰、再到白俄罗斯。对你的意义：针对高级军官的定点袭击发生在首都，说明战场之外的安全威胁仍在升级，也会影响乌克兰内部的安保和政治气氛。",
   "links": [
    {
     "title": "Ukraine says it has identified suspect in Kyiv car bomb that killed senior general",
     "href": "https://www.bbc.co.uk/news/articles/cm62p2r1109wo",
     "site": "BBC News",
     "date": "2026-12-19"
    }
   ]
  },
  {
   "id": "politics-japan-security-documents-protests",
   "title": "日本内阁通过新版「安保三文件」次日，东京国会议事堂前约 5 万人集会反对扩军",
   "body": "新华社东京 12 月 19 日电，据日本媒体报道，日本政府通过新版「安保三文件」的次日，多地民众举行集会，反对大幅增加防卫费。集会主办方统计，约 5 万人参加当天在东京国会议事堂前的集会；《朝日新闻》报道，约 900 人在大阪站附近集会。日本政府 18 日在内阁会议上通过新版文件，其中新版《防卫力量整备计划》将 2027 至 2031 财年防卫预算总额定为约 66.3 万亿日元，约合 2.75 万亿元人民币，较上一轮大幅增加。新闻联播 12 月 19 日还报道，韩国外交部和国防部 18 日分别召见日本驻韩使馆人员，抗议新版文件中的相关主张。对你的意义：防卫预算规模和周边国家的反应，是观察东亚安全环境的直接指标，也会影响地区科技与产业合作的政治背景。",
   "links": [
    {
     "title": "日本多地民众集会反对政府借新版“安保三文件”扩军",
     "href": "https://www.news.cn/20261220/4d1487a0e241463887ec6af8b94c40da/c.html",
     "site": "新华网",
     "date": "2026-12-19"
    }
   ]
  },
  {
   "id": "politics-waico-operational",
   "title": "世界人工智能合作组织在上海举行理事会全体会议，王毅宣布该组织正式投入实体化运行",
   "body": "新华社上海 12 月 19 日电，中共中央政治局委员、外交部长王毅当天出席世界人工智能合作组织理事会全体会议并致辞，表示该组织当天正式投入实体化运行。王毅称，这是人工智能领域建立的首个政府间国际组织。创始成员国及相关国际组织代表等 300 多人出席，会议审议通过理事会议事规则、秘书处工作条例和财务条例等，并任命首任秘书长。中方提出的务实举措包括支持成员国部署、训练主权大模型、建设高质量语料库、共建开源生态，以及为成员国人工智能发展提供融资和援助。IT之家援引央视称，截至今年 11 月已有 38 个创始成员国。对你的意义：全球 AI 治理正在从倡议进入有秘书处和议事规则的机构阶段，和美国实验室以安全为由限制研究能力的做法形成对照，适合放在国际 AI 治理的背景里讲。",
   "links": [
    {
     "title": "王毅出席世界人工智能合作组织理事会全体会议",
     "href": "https://www.news.cn/20261219/913af40c1a8d44ce97a7746645ae331d/c.html",
     "site": "新华网",
     "date": "2026-12-19"
    },
    {
     "title": "王毅宣布世界人工智能合作组织正式投入实体化运行",
     "href": "https://www.news.cn/world/20261219/6d3923a0c0cc4ed5b591158f602382fc/c.html",
     "site": "新华网",
     "date": "2026-12-19"
    },
    {
     "title": "王毅发布中方支持世界人工智能合作组织发展务实举措",
     "href": "https://www.news.cn/world/20261219/f0f0f8c505514fa59553a530fbba47a2/c.html",
     "site": "新华网",
     "date": "2026-12-19"
    }
   ]
  }
 ],
 "world": [
  {
   "id": "world-korea-ai-exam-cheating-death",
   "title": "韩国「考试达人」李镇宇被指用 AI 作弊，公开验证当天未现身，随后被发现死亡，警方认定为疑似自杀",
   "body": "BBC 12 月 19 日报道，韩国考试博主李镇宇曾在法律教育资格考试（LEET）中 70 题全对，后来有观众质疑他展示的试卷过于干净、缺少演算痕迹。面对作弊质疑，他宣布在多机位直播下参加当年高考，约 40 万人在线等待，但他没有出现。报道写道，他曾承认用微型摄像头拍摄题目，再把题目输入手机获取 AI 生成的答案，并向警方自首。11 月 19 日高考当天，警方和消防人员在首尔东部一家汽车旅馆找到他，认定死亡为疑似自杀。当局称今年高考至少抓到 6 名使用微型摄像头、手机或 AI 眼镜的考生，并承诺对今后的作弊者处以最长 10 年禁考等更严厉处罚。对你的意义：AI 作弊已经从课堂作业延伸到决定升学和职业资格的高利害考试，公平感受损会直接打击认真备考的人；国内今天正值 2027 考研开考，这个话题容易和观众的考试焦虑接上。",
   "links": [
    {
     "title": "South Korea exam guru suspected of AI cheating found dead",
     "href": "https://www.bbc.co.uk/news/articles/cwgklldrp8lko",
     "site": "BBC News",
     "date": "2026-12-19"
    }
   ]
  },
  {
   "id": "world-singapore-tertiary-ai",
   "title": "联合早报：新加坡高等学府应对 AI 带来的学习鸿沟，从停用 AI 检测、改考现场答辩，到调整课程与求职技能",
   "body": "《联合早报》12 月 20 日刊发报道，指当 AI 几秒钟就能交出完美作业时，顶尖学生借力会更强，过度依赖的学生则可能因为「外包」思维而退步，学习鸿沟随之拉大。报道以一名 22 岁商科学生为例：她大一时还不习惯甚至抗拒使用 AI，到大四已把用 AI 解释阅读材料、整理复习资料和生成演示文稿当成常态。她说，随着同学作业水平提高，评分标准也跟着调高，坚持不用 AI 会在效率和质量上落后。报道称，本地高等学府不再一味防堵，而是转向停用 AI 检测、改考现场答辩、淘汰过时课程和强化实战把关。正文其余部分在付费墙后，具体是哪所学校采取了哪项措施，本次未能逐条核对。对你的意义：你在新加坡高校体系里做研究，也面向正在读书的观众，这个转向说明评估方式本身在变，而不是只讨论要不要禁用 AI。",
   "links": [
    {
     "title": "大专教育迎大洗牌",
     "href": "https://www.zaobao.com.sg/news/singapore/story20261220-10159763",
     "site": "联合早报",
     "date": "2026-12-20"
    }
   ]
  },
  {
   "id": "world-ai-cyber-artex",
   "title": "BBC：AI 工具 Artex 被指推动网络安全进入「混乱阶段」，英国 ICO 称 2026 年网络事件报告量将创纪录",
   "body": "BBC 12 月 18 日报道，全球网络攻击出现前所未有的激增，主要原因之一被认为是新的 AI 黑客工具 Artex。报道称，Artex 能让低技能用户把聊天机器人变成可较少人工介入、持续自动发起攻击的工具；它在 2026 年 7 月由名为 Autumn-27 的开发者分享，原本面向安全专家加固系统，但很快被大量用于真实攻击。英国信息专员办公室（ICO）表示，截至 9 月的数月里收到 3270 起网络事件报告，只比 2023 年全年纪录少 49 起，并预计 2026 年报告量将是历年最高。安全公司 Horizon3 的 CEO 说，过去熟练黑客需要数天或数周的事，「现在几个小时就能完成」。对你的意义：agent 的速度和持续性正在降低攻击门槛，这和普通人、实验室账号安全都相关；文章发布时间是 12 月 18 日 08:32（新加坡时间），落在日历日 12 月 18 日，但早于上一期窗口结束的 10:30，且上一期未报道。",
   "links": [
    {
     "title": "How one AI tool is fuelling the 'chaos phase of cyber-security'",
     "href": "https://www.bbc.co.uk/news/articles/cm879zv1v791o",
     "site": "BBC News",
     "date": "2026-12-18"
    }
   ]
  }
 ],
 "videos": [
  {
   "title": "Anthropic 不让 Claude 帮人做大模型研究？HN 2,089 分吵「科学自由」，研究者的工具正在被收回",
   "detail": "热点来源：海外开发者圈集中爆发——HN「Anthropic is becoming one of the greatest threats to scientific freedom」2,089 分、731 条评论（https://news.ycombinator.com/item?id=50965083）；「MIT + NO CLAUDE License (MITNC-1.0)」1,715 分、411 条评论，仓库约 2,373 星（https://news.ycombinator.com/item?id=50966598）；「Tell HN: Opus 5.5 refuses to work on any biology-adjacent code」1,146 分（https://news.ycombinator.com/item?id=50968353）。X 上 @mark_k 2.94 万赞、88.8 万次展示（https://x.com/mark_k/status/2134189805395120497），@ylecun「Time to declaude」1.34 万赞（https://x.com/ylecun/status/2134295429923676256）。官方原文：https://www.anthropic.com/news/expanding-safeguards-ai-research 。国内共鸣：本次国内热榜没有同名条目，知乎有 DeepSeek 回应 Claude Code 跑分 57 万热度，只能说明国内仍在讨论模型工具，不能当成同一场争论。评论区在吵什么：一边认为实验室靠公开的 Transformer 等成果起家，现在却限制别人做预训练研究；一边接受安全理由，但反对内部模型不受限、以及误伤生物信息学代码。戳中痛点：已经把 Claude 当日常科研和写代码工具的人，担心下一代模型突然不能碰自己的课题，而且规则由公司单方面决定。和 AI 交叉：前沿模型开始按研究领域设限，工具可用性变成实验室政策问题。你的独特视角（剑桥 CS / NTU 具身研究者）：具身研究大量依赖 RL、数据和仿真代码，官方说下一个 Opus 多数 RL 和 kernel 工作暂不屏蔽，但未来可能扩大到 RL；可以讲清楚「被限制的是什么、没被限制的是什么」，以及开源权重模型为什么会成为备选。关键数字：HN 2,089 / 1,715 / 1,146 分；@mark_k 29,352 赞；官方帖 10,148 赞、8,437 条回复。结构：1）开场：一家靠公开研究长大的公司，宣布下一个模型不帮人做预训练研究 2）用官方原文划清限制范围 3）看 HN 和 X 上研究者为什么愤怒，包括生物学代码被误伤 4）给观众一个判断：哪些工作会受影响，开源模型能补上多少，结尾问大家会不会因此换工具。"
  },
  {
   "title": "世界冠军石宇奇先输 4:21，再 2:1 逆转羽毛球机器人：普通人还能打得过它吗？",
   "detail": "热点来源：国内热榜——12 月 20 日 10:48 抖音热搜第 24「王小羽vs羽毛球机器人」7,756,048（https://www.iesdouyin.com/web/api/v2/hotsearch/billboard/word/）；知乎热榜第 7 同一赛事 178 万热度（https://tophub.today/）；tophub 抖音视频榜第 1「当对手是AI羽毛球机器人，你们猜我能赢吗」标注 2,787.6 万次播放。B 站王小羽视频 BV1JyUYzwEMu 此前检索为 39.4 万播放、1.77 万赞，今日详情接口 412 未刷新。比赛事实：澎湃号 12 月 19 日报道，南京首届羽毛球机器人实战展演中，石宇奇以 4:21、21:13、23:21 逆转「羽龙一号」（https://www.thepaper.cn/newsDetail_forward_34744396）。海外对照：HN 过去 48 小时高分帖里没有羽毛球机器人，属于国内出圈、海外未形成对应讨论。评论区在吵什么：机器人首局 21:4 让人觉得人类要输，逆转后又变成「冠军也只是险胜」。戳中痛点：普通人会打球，但面对不知疲倦、落点稳定的机器，会产生「自己是不是已经被机器超过」的直观比较。和 AI 交叉：这是具身智能进入对抗性运动，而不只是表演动作。你的独特视角（剑桥 CS / NTU 具身研究者）：石宇奇指出机器人几乎没有明显弱点，短板是机械臂摆动有固定耗时，面对极快突击，以及人类的停顿、假动作和节奏变化；这对应感知、预测和全身控制的延迟，而不是「会不会打球」。关键数字：比分 4-21、21-13、23-21；抖音热搜第 24、775.6 万；知乎第 7、178 万热度。结构：1）开场用首局 4:21 制造反差 2）还原三局比分和石宇奇赛后说法 3）从具身角度解释机器人强在稳定和防守、弱在高速变线 4）回到普通人：它适合当陪练，不等于已经全面超过人类，结尾问观众敢不敢和它对打。"
  },
  {
   "title": "不用 AI 会不会在学习和考试里吃亏？新加坡高校改评估，韩国 AI 作弊案又把「公平」推到台前",
   "detail": "热点来源：海外讨论学习外包——X @jo_azyt 12 月 19 日发帖质疑大学每年 6 万美元学费与 AI tutor 的对比，4,959 赞、395 转发（https://x.com/jo_azyt/status/2134197044411826451）；@G_S_Bhogal 12 月 18 日转述约 2.7 万名学生的研究，称使用 AI 的学生作业分上升、考试分下降 18% 到 24%，780 赞（https://x.com/G_S_Bhogal/status/2133913500905075114），该研究原文未打开，数字只作为帖子转述。BBC 12 月 19 日报道韩国考试达人 AI 作弊案及当事人死亡（https://www.bbc.co.uk/news/articles/cwgklldrp8lko）。国内共鸣：12 月 20 日是 2027 考研开考日，抖音热搜第 26「2027考研开考」7,745,320、第 38「今年考研政治难吗」7,705,111。新加坡：《联合早报》12 月 20 日报道高校转向停用 AI 检测、改考现场答辩（https://www.zaobao.com.sg/news/singapore/story20261220-10159763），全文在付费墙后。评论区在吵什么：有人认为不用 AI 会在效率和成绩上落后，有人担心把思考外包后考试崩盘，也有人把矛头指向考试公平。戳中痛点：学生和考研党既怕不用 AI 吃亏，又怕自己其实没学会。和 AI 交叉：AI 同时改变了学习方式、评分标准和作弊手段。你的独特视角（剑桥 CS / NTU 研究者）：可以区分「用 AI 解释自己卡住的地方」和「把作业整段外包」，前者是反馈，后者会让练习消失；现场答辩之所以出现，是因为作业本身已经很难证明是谁完成的。关键数字：抖音考研词 774.5 万；@jo_azyt 4,959 赞；韩国高考当局称至少抓到 6 名使用微型摄像头、手机或 AI 眼镜的考生。结构：1）开场：考研当天，问一句不用 AI 是不是吃亏 2）用新加坡学生的变化说明「不用会落后」的压力 3）用韩国案件说明作弊和公平焦虑 4）给出三条可执行的用法：让 AI 提问、自己作答、用口述或闭卷检查是否真会，结尾问观众复习时会不会把 AI 的答案直接当自己的。"
  }
 ],
 "sources": [
  "https://aihot.news/",
  "https://aihot.news/all",
  "https://finance.sina.com.cn/tech/digi/2026-12-19/doc-inkespas9545313.shtml",
  "https://pandaily.com/x-humanoid-unveils-wheeled-humanoid-robot-embodied-ai-stack",
  "https://www.globaltimes.cn/page/202612/1376545.shtml",
  "https://www.anthropic.com/news/expanding-safeguards-ai-research",
  "https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-helium/",
  "https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B",
  "https://bostondynamics.com/blog/actions-and-agents-for-long-horizon-work/",
  "https://news.cgtn.com/news/2026-12-19/Stunning-triple-aerial-flip-pulled-off-by-China-s-T800-humanoid-robot-1T0oODJY3zG/p.html",
  "https://www.humanoidsdaily.com/news/engineai-t800-standing-triple-flips-forward-backward",
  "https://www.humanoidsdaily.com/news/rhoda-ai-dva-production-german-automaker-ball-bearings",
  "https://www.rhoda.ai/news",
  "https://openai.com/index/faster-inference-with-etched/",
  "https://openai.com/index/introducing-gpt-live-1-2",
  "https://www.ithome.com/1/044/502.htm",
  "https://github.com/deepseek-ai/3FS",
  "https://www.lionsbot.com/news/series-b2-freudenberg-2026",
  "https://www.cnbc.com/2026/12/18/anthropic-stock-ipo-market-cap.html",
  "https://www.ithome.com/1/044/675.htm",
  "https://www.bbc.co.uk/news/articles/ck1wrwzzd1vxo",
  "https://www.bbc.co.uk/news/articles/cqy7r713k6m4o",
  "https://www.bbc.co.uk/news/articles/cm62p2r1109wo",
  "https://www.news.cn/20261220/4d1487a0e241463887ec6af8b94c40da/c.html",
  "https://www.news.cn/20261219/913af40c1a8d44ce97a7746645ae331d/c.html",
  "https://www.news.cn/world/20261219/6d3923a0c0cc4ed5b591158f602382fc/c.html",
  "https://www.news.cn/world/20261219/f0f0f8c505514fa59553a530fbba47a2/c.html",
  "https://www.bbc.co.uk/news/articles/cwgklldrp8lko",
  "https://www.zaobao.com.sg/news/singapore/story20261220-10159763",
  "https://www.bbc.co.uk/news/articles/cm879zv1v791o",
  "https://news.ycombinator.com/item?id=50965083",
  "https://news.ycombinator.com/item?id=50966598",
  "https://news.ycombinator.com/item?id=50968353",
  "https://news.ycombinator.com/item?id=50960304",
  "https://github.com/the-shop/mitnc",
  "https://x.com/mark_k/status/2134189805395120497",
  "https://x.com/ylecun/status/2134295429923676256",
  "https://x.com/NeelNanda5/status/2134011578966216936",
  "https://x.com/Sam_McCandlish/status/2134118897267728668",
  "https://www.iesdouyin.com/web/api/v2/hotsearch/billboard/word/",
  "https://tophub.today/",
  "https://top.baidu.com/board?tab=realtime",
  "https://www.thepaper.cn/newsDetail_forward_34744396",
  "https://www.reddit.com/r/ChatGPT/comments/1yo5170/merging_the_chatgpt_and_codex_limits_is_straight/",
  "https://community.openai.com/t/please-restore-separate-chatgpt-and-codex-usage-limits-i-want-to-stay-not-cancel/1434882",
  "https://www.xiaohongshu.com/explore/6b248890000000001100d6fc"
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
