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
 "issueDate": "2026-12-08",
 "dateLabel": "2026年12月8日（星期二）",
 "weekday": "星期二",
 "timezone": "新加坡时间（Asia/Singapore，UTC+8）",
 "window": "新闻覆盖新加坡时间 12 月 7 日上午约 10:30 至 12 月 8 日上午约 11:00，入选条目都点开了原始报道或官方发布；FAR-1 的博客署 12 月 4 日，因其 arXiv 论文今天进入 cs.RO 列表而收入，正文已注明。AI 线索来自 aihot.news、HN 首页（约 10:50）和网页搜索；路透原文对抓取返回 401，未采用。美联社三条（英伟达证词、舒默、南部风暴）引用的是 Beloit Daily News 转载的 AP 新闻摘要页。论文部分：arXiv cs.RO 12 月 7 日（周一）新批次（61 篇新投稿 + 13 篇交叉投稿），三篇泛读逐篇读了 HTML 全文；精读 OpenVLA 读 v3 HTML 全文和附录 A–E，并打开 π0、FAST、RDT-1B、OpenVLA-OFT、LAPA、ECoT 核对图谱的边。平台：抖音热榜来自浏览器助手约 10:40–10:50 的只读抓取（未登录，只打开了 1 个话题详情）；小红书网页端没有热搜榜，只用了「猜你想搜」和推荐流卡片。",
 "focus": "今天的论文都在问「动作接口怎么设计」。精读 OpenVLA：一张图加一句指令在 Llama 2 里变成 7 个离散动作 token，它比 RT-2-X 强的地方在视觉和物理泛化，微调优势主要来自 OpenX 预训练、集中在多物体听指令的任务。泛读里 Ψ0.1 用一张预测的未来图像给人形 VLA 当中间目标，FAR 说明冻结视觉特征直接回归动作在已见任务上就够强，CURRY 只学视觉残差。AI 动态看千寻 Spirit v1.8 开源、亚马逊 FAR-1 和 AMD 收购 Robotec.ai。",
 "cover": {
  "src": "asset:paper-2",
  "ratio": "2035/956",
  "alt": "Ψ0.1 总览（arXiv:2612.06431 Figure 1）：predictor 把指令和当前观测变成一张未来图像，planner 把这张图变成全身动作，SONIC 控制器执行；左下是决定何时切换子任务的 subtask predictor，右下是同一观测在两个不同提示下预测出的未来图像",
  "credit": "arXiv:2612.06431 Figure 1（HTML 全文原图）",
  "file": "paper-2.png"
 },
 "highlights": [
  {
   "lead": "1",
   "title": "精读 OpenVLA：7 个动作 token 和两句结论的边界",
   "detail": "开箱评测 Bridge 70.6% 对 RT-2-X 50.6%；同结构不做 OpenX 预训练，Franka 微调从 67.2% 掉到 43.4%（Table 4、Table 7）。",
   "meta": "arXiv:2406.09246",
   "target": "paper-openvla"
  },
  {
   "lead": "2",
   "title": "Ψ0.1：先画出 2.4 秒后的画面，再让人形 VLA 照着走",
   "detail": "G1 真机消融：加入未来图像 3/20 → 11/20，完整模型 15/20；五段家务 30% 全程无协助，基线为 0（Table 1、Table 6）。",
   "meta": "arXiv:2612.06431",
   "target": "paper-psi01"
  },
  {
   "lead": "3",
   "title": "千寻 Spirit v1.8 开源：把 scaling 曲线本身当优化目标",
   "detail": "Moz1 零样本 970 次测试 40.4%，π0.5 为 12.0%；500 小时数据误差低于上一代 5,000 小时（官方报告）。",
   "meta": "千寻智能",
   "target": "labs-spirit"
  },
  {
   "lead": "4",
   "title": "AMD 收购 Robotec.ai，补机器人仿真和硬件在环测试",
   "detail": "华沙公司，条款未披露；距 AMD 完成收购 World Labs 约三周。",
   "meta": "AMD Newsroom",
   "target": "industry-amd-robotec"
  }
 ],
 "callout": "和你最相关：Ψ0.1 值得升级精读。它在 G1 + SONIC 上给出一个干净的消融：同一个 VLA 底座，只加「未来图像」输入就从 3/20 到 11/20，而用固定长度动作目标预训练时这张图几乎没被用上（Table 1）。做人形全身 VLA 时，可以借它的判据：中间目标有没有被策略真正读进去，要看换目标时动作会不会跟着变（Figure 6）。精读 OpenVLA 留给你一个对照：单臂 7 维、单图、5 Hz 的接口直接搬到人形上，推理频率和 token 数都会成为瓶颈。",
 "papersIntro": "今天的泛读从 arXiv cs.RO 12 月 7 日（周一）新批次里选了 3 篇，首屏按四问写：研究什么、改了什么、关键结果和条件、对你的阅读价值。精读按精读计划表走具身线的 OpenVLA，围绕两个问题：动作怎样变成 token，以及「胜过 RT-2-X」「胜过 Diffusion Policy」这两句话各自的边界。",
 "papers": [
  {
   "id": "paper-openvla",
   "deepRead": true,
   "short": "OpenVLA",
   "title": "OpenVLA: An Open-Source Vision-Language-Action Model",
   "orgs": "Stanford / UC Berkeley / TRI / Google DeepMind / Physical Intelligence / MIT（Moo Jin Kim、Karl Pertsch、Siddharth Karamcheti 等，通讯 Percy Liang、Chelsea Finn、Sergey Levine 等）",
   "body": "今天精读具身线的 OpenVLA（7B，开源权重、代码和数据配方）。只讲两件事：一张图加一句指令怎样在 Llama 2 里变成 7 个动作 token，以及「比 55B 的 RT-2-X 高 16.5 个点」和「微调胜过 Diffusion Policy」这两句话分别在哪些表里、在什么条件下成立。",
   "tags": [
    "VLA",
    "action tokenization",
    "fine-tuning",
    "real robot"
   ],
   "image": {
    "src": "asset:paper-1",
    "ratio": "2033/755",
    "alt": "OpenVLA 模型结构（arXiv:2406.09246 Figure 2）：左边输入一张图像和一句指令「Put eggplant in bowl」；图像同时进入 DinoV2 和 SigLIP 两个视觉编码器（①），特征拼接后经 MLP Projector（②）变成视觉 token；指令套进提示词「What should the robot do to {task}? A:」由 Llama Tokenizer 切成文本 token；两路 token 一起进入 Llama 2 7B（③），输出的动作 token 经 Action De-Tokenizer 还原成 7 维动作（Δx、Δθ、ΔGrip），送给机械臂执行",
    "credit": "arXiv:2406.09246 Figure 2（HTML 全文原图）",
    "file": "paper-1.png"
   },
   "images": [
    {
     "src": "asset:paper-1",
     "ratio": "2033/755",
     "alt": "OpenVLA 模型结构（arXiv:2406.09246 Figure 2）：左边输入一张图像和一句指令「Put eggplant in bowl」；图像同时进入 DinoV2 和 SigLIP 两个视觉编码器（①），特征拼接后经 MLP Projector（②）变成视觉 token；指令套进提示词「What should the robot do to {task}? A:」由 Llama Tokenizer 切成文本 token；两路 token 一起进入 Llama 2 7B（③），输出的动作 token 经 Action De-Tokenizer 还原成 7 维动作（Δx、Δθ、ΔGrip），送给机械臂执行",
     "credit": "arXiv:2406.09246 Figure 2（HTML 全文原图）",
     "file": "paper-1.png"
    },
    {
     "src": "asset:paper-1b",
     "ratio": "2034/1071",
     "alt": "OpenVLA 总览（arXiv:2406.09246 Figure 1）：用 Open X-Embodiment 的 970k 条机器人轨迹训练的 7B 开源 VLA，开箱即可控制多种机器人，并能通过参数高效微调适配新机器人",
     "credit": "arXiv:2406.09246 Figure 1（HTML 全文原图）",
     "file": "paper-1b.png"
    },
    {
     "src": "asset:paper-5",
     "ratio": "2017/831",
     "alt": "BridgeData V2 WidowX 评测结果（arXiv:2406.09246 Figure 3）：左侧灰底为平均成功率（RT-1-X 18.5、Octo 20.0、RT-2-X 50.6、OpenVLA 70.6），右侧按视觉、动作、物理、语义泛化和语言 grounding 五类分组，下方是每类的示例任务画面",
     "credit": "arXiv:2406.09246 Figure 3（HTML 全文原图）",
     "file": "paper-5.png"
    },
    {
     "src": "asset:paper-6",
     "ratio": "2014/507",
     "alt": "适配新机器人（arXiv:2406.09246 Figure 5）：Franka-Tabletop 和 Franka-DROID 上 7 个任务（每个 10–150 条示教），比较从头训练的 Diffusion Policy、Diffusion Policy (matched)、微调的 Octo、OpenVLA (scratch) 和 OpenVLA",
     "credit": "arXiv:2406.09246 Figure 5（HTML 全文原图）",
     "file": "paper-6.png"
    }
   ],
   "deep": {
    "scope": "材料范围：arXiv:2406.09246 v3 HTML 全文（Sec. 1–6、Figure 1–6、Table 1–2），附录 A–E（Table 4–12，含 BridgeData V2 与 Google robot 逐任务结果、Franka 微调逐任务结果、OpenX 与视觉编码器消融、量化、LIBERO）。图谱的边另外打开核对了 π0、FAST、RDT-1B、OpenVLA-OFT、LAPA、ECoT 的 HTML 全文中与 OpenVLA 相关的段落。没有跑代码，也没有复现。",
    "twoThings": [
     "一张 224×224 的图加一句指令，怎样在 Llama 2 7B 里变成 7 个离散动作 token，再变回机械臂的末端增量？哪些设计是沿用 RT-2，哪些是 OpenVLA 自己改的？",
     "「7B 比 55B 的 RT-2-X 高 16.5 个点」和「微调后比 Diffusion Policy 高 20.4 个点」这两句话，分别建立在哪些表上，又在哪些任务上不成立？"
    ],
    "opening": [
     "2024 年的 VLA 以 RT-2 / RT-2-X 为代表：把网页预训练的视觉语言模型直接微调成输出动作 token 的策略，泛化明显好于从头训练的 RT-1-X 和 Octo。但这些模型权重封闭，训练数据配比和细节不公开，也没有人系统研究过「拿到一个 VLA 之后，怎样便宜地把它微调到自己的机器人上」（Sec. 1）。对一个有一台 Franka 和几十条示教的实验室来说，最自然的做法仍然是从头训练 Diffusion Policy，因为根本拿不到可以微调的 VLA。",
     "作者押的注是：用开放的 VLM（Prismatic-7B：SigLIP + DINOv2 视觉编码器、Llama 2 7B 语言模型）照 RT-2 的方式离散化动作，在精心清洗过的 970k 条 Open X-Embodiment 轨迹上训练，就能得到一个比闭源 RT-2-X 小一个量级、又能在消费级 GPU 上用 LoRA 微调的通用策略。如果这个押注成立，实验里应该看到：开箱评测追平或超过 RT-2-X；在新机器人上微调后，在多物体、要听懂指令的任务上明显好于从头训练的方法；LoRA 和 4-bit 量化不掉点。"
    ],
    "method": [
     {
      "q": "一张图加一句「Put eggplant in bowl」进来，到 7 维动作出去，中间经过了哪些变换？",
      "blocks": [
       {
        "figure": {
         "img": {
          "src": "asset:paper-1",
          "ratio": "2033/755",
          "alt": "OpenVLA 模型结构（arXiv:2406.09246 Figure 2）：左边输入一张图像和一句指令「Put eggplant in bowl」；图像同时进入 DinoV2 和 SigLIP 两个视觉编码器（①），特征拼接后经 MLP Projector（②）变成视觉 token；指令套进提示词「What should the robot do to {task}? A:」由 Llama Tokenizer 切成文本 token；两路 token 一起进入 Llama 2 7B（③），输出的动作 token 经 Action De-Tokenizer 还原成 7 维动作（Δx、Δθ、ΔGrip），送给机械臂执行",
          "credit": "arXiv:2406.09246 Figure 2（HTML 全文原图）",
          "file": "paper-1.png"
         },
         "read": "怎么读这张图：从左下沿两条线往上读。图像那条线走 ①（DinoV2 和 SigLIP 并列，各自出特征后按通道拼接）→ ②（2 层 MLP 投影到 Llama 的词向量空间）；指令那条线先套进提示词，再由 Llama Tokenizer 切成 token。两条线在 ③ Llama 2 7B 汇合，右上角的 Action De-Tokenizer 把输出的 token 还原成连续动作。注意图里只有一张图像、没有本体状态和历史帧，这正是 Sec. 6 写的第一条限制。"
        }
       },
       {
        "steps": [
         {
          "k": "视觉编码",
          "v": "【原文结果】Prismatic 的视觉编码器约 600M 参数，由预训练的 SigLIP 和 DINOv2 组成，同一组图像 patch 分别过两个编码器，特征按通道拼接（Sec. 3.1）。【作者解释】加入 DINOv2 是为了更好的空间推理，这对机器人控制可能有帮助。输入分辨率 224×224；作者比较过 384×384，评测里没有差别但训练慢 3 倍（Sec. 3.4）。"
         },
         {
          "k": "投影与语言模型",
          "v": "【原文结果】2 层 MLP 把视觉特征映射到语言模型的输入空间，主干是 Llama 2 7B（Sec. 3.1）。Prismatic 本身是在 LLaVA 1.5 约 1M 条图文数据上微调出来的 VLM。"
         },
         {
          "k": "动作变成 token",
          "v": "【原文结果】每个动作维度单独离散成 256 个 bin，bin 宽按训练数据里该维动作第 1 到第 99 百分位均分；Llama tokenizer 只预留了 100 个特殊 token，不够用，于是照 RT-2 的做法直接覆盖词表里最少用的 256 个 token（Sec. 3.2）。"
         },
         {
          "k": "训练目标",
          "v": "【原文结果】标准的 next-token prediction，交叉熵只算在动作 token 上（Sec. 3.2）。训练时「正确答案」就是示教里那一步的动作离散后的 7 个整数。"
         },
         {
          "k": "部署",
          "v": "【原文结果】每一步输入当前一张图和指令，自回归地吐出 7 个动作 token，还原成末端位置、姿态增量和夹爪动作；bf16 推理占 15 GB 显存，在一张 RTX 4090 上约 6 Hz（Sec. 3.5）。没有 action chunking，也不读本体状态。"
         }
        ]
       },
       {
        "p": "【原文结果】和 RT-2 的差别集中在两处小改动和一处大改动。小改动：bin 的范围从最小值-最大值改成 1%–99% 分位，避免离群动作把区间撑大、浪费分辨率（Sec. 3.2）；数据上把 BridgeData V2 每条示教第一步记录的全零动作删掉，否则高表达力的 VLA 学会频繁输出全零动作、在评测中「卡住不动」（附录 C）。大改动是整个模型、代码和数据配方都公开。"
       }
      ]
     },
     {
      "q": "970k 条轨迹从哪里来？为什么要训 27 个 epoch、还要解冻视觉编码器？",
      "blocks": [
       {
        "p": "【原文结果】Open X-Embodiment 当时有 70 多个数据集、200 多万条轨迹。作者只保留至少有一个第三人称相机、单臂末端控制的操作数据集，统一输入输出空间；混合权重沿用 Octo 的启发式配比（多样性低的数据集降权或删掉）。DROID 曾以 10% 权重加入，但动作 token 准确率一直很低，最后三分之一训练里被拿掉（Sec. 3.3、附录 A）。"
       },
       {
        "p": "【原文结果】几个和 VLM 训练习惯相反的选择（Sec. 3.4）：一是解冻视觉编码器，作者发现冻结会明显变差；二是训练 27 个 epoch，真机表现一直涨到动作 token 准确率超过 95%；三是固定学习率 2e-5、不用 warmup。设计阶段先在 BridgeData V2 上做小规模试验：LLaVA 在 5 个语言 grounding 任务上平均比 IDEFICS-1 高 35 个点，Prismatic 又比 LLaVA 高约 10 个点。最终训练用 64 张 A100 跑 14 天，共 21,500 A100 小时，batch 2048（Sec. 3.5）。"
       },
       {
        "table": {
         "caption": "Table 10（附录 D.3）：冻结与微调视觉编码器（BridgeData V2，早期评测配置）",
         "source": "数字从论文原文抄录；两种设置都测过的任务上的平均成功率，部分冻结设置因接近 0 分且动作不稳定被中止",
         "columns": [
          "设置",
          "平均成功率"
         ],
         "rows": [
          [
           "冻结视觉编码器",
           "46.7%"
          ],
          [
           "微调视觉编码器",
           "80.0%"
          ]
         ],
         "align": [
          "start",
          "end"
         ]
        },
        "read": "怎么读这张表：这两个数字来自早期评测、初始配置与正文实验不同，作者自己说不能和别的 Bridge 实验直接比；它支持的只是「在这套数据量和这些任务上，冻结视觉编码器明显吃亏」，不能推出「VLA 一律不能冻结视觉」。今天泛读里的 FAR 在 LIBERO / RoboTwin 的已见任务上用冻结特征拿到高分，两者条件不同。"
       }
      ]
     }
    ],
    "experiments": [
     {
      "title": "实验一：开箱就用，7B 真的比 55B 的 RT-2-X 强吗？",
      "question": "OpenVLA 的提升来自「模型本身更好」，还是来自评测设置对它更有利？",
      "setup": "Figure 3 与附录 Table 4（BridgeData V2 WidowX，17 个任务 × 10 次 = 每个方法 170 次）、Figure 4 与 Table 6（Google robot，12 个任务 × 5 次 = 60 次）。所有方法用同一组初始状态做 A/B 评测（Sec. 5.1）。RT-1-X（35M）和 Octo（93M）从头训练，RT-2-X（55B）闭源、只能通过 API 调用。",
      "observed": "【原文结果】Bridge 平均成功率：RT-1-X 18.5%、Octo 20.0%、RT-2-X 50.6%、OpenVLA 70.6%；Google robot：33.3%、26.7%、78.3%、85.0%，后两者误差条重叠，作者把两者都加粗（Table 4、Table 6）。摘要里的「29 个任务高 16.5 个点」就是这两组合起来。",
      "verdict": "在这两套真机评测上，OpenVLA 至少追平 RT-2-X，优势主要在 Bridge；但它同时换了数据（970k 对 350k）、清洗方式和视觉编码器，这张表本身不能把优势归给任何一项。",
      "lookAgain": "【原文结果】RT-2-X 在 Bridge 上有一个不利条件：原始 Bridge 数据第一步是全零动作，RT-2-X 没清洗，部署时会卡住，作者只能改为每步取概率第二高的动作（附录 C）。【我的解读】Bridge 上 20 个点的差距里，有多少来自这个查询方式，论文没法拆开；Google robot 上两者差距在误差范围内。",
      "table": {
       "caption": "Table 4 / Table 6：开箱评测平均成功率（± StdErr）",
       "source": "数字从论文原文抄录；Bridge 每个方法 170 次，Google robot 每个方法 60 次",
       "columns": [
        "方法",
        "参数量",
        "BridgeData V2",
        "Google robot"
       ],
       "rows": [
        [
         "RT-1-X",
         "35M",
         "18.5 ± 2.7%",
         "33.3 ± 6.1%"
        ],
        [
         "Octo",
         "93M",
         "20.0 ± 2.6%",
         "26.7 ± 5.8%"
        ],
        [
         "RT-2-X",
         "55B",
         "50.6 ± 3.5%",
         "78.3 ± 5.4%"
        ],
        [
         "OpenVLA",
         "7B",
         "70.6 ± 3.2%",
         "85.0 ± 4.6%"
        ]
       ],
       "align": [
        "start",
        "end",
        "end",
        "end"
       ]
      },
      "read": "怎么读这张表：先看最后两行的 Bridge 列，差距 20 个点、误差条不重叠；再看 Google robot 列，85.0 ± 4.6 对 78.3 ± 5.4，误差条重叠。第二眼要修正第一眼：Bridge 那 20 个点还叠着附录 C 的查询方式问题，所以「比 RT-2-X 强」更稳妥的说法是「两套评测上不弱于它，Bridge 上明显更好」。",
      "figure": {
       "img": {
        "src": "asset:paper-5",
        "ratio": "2017/831",
        "alt": "BridgeData V2 WidowX 评测结果（arXiv:2406.09246 Figure 3）：左侧灰底为平均成功率（RT-1-X 18.5、Octo 20.0、RT-2-X 50.6、OpenVLA 70.6），右侧按视觉、动作、物理、语义泛化和语言 grounding 五类分组，下方是每类的示例任务画面",
        "credit": "arXiv:2406.09246 Figure 3（HTML 全文原图）",
        "file": "paper-5.png"
       },
       "read": "怎么读这张图：先看左边灰底的平均值，再横向看五类泛化。OpenVLA（红）在视觉（87.0 对 52.0）、物理（76.7 对 26.7）泛化上领先最多；语义泛化一栏 RT-2-X（绿）38.8 反而高于 OpenVLA 的 36.3，这是失败分析要看的地方。"
      }
     },
     {
      "title": "实验二：在新机器人上微调，什么时候比从头训练的 Diffusion Policy 好？",
      "question": "「OpenVLA 是微调新任务的好默认」到底靠的是 OpenX 预训练，还是只是模型大？在什么任务上它会输？",
      "setup": "Figure 5 与附录 Table 7：Franka-Tabletop（5 Hz，6 个任务，每个 10–150 条示教）和 Franka-DROID（15 Hz，擦桌子）。对照：从头训练的 Diffusion Policy（两帧历史、本体状态、action chunking、绝对坐标）、Diffusion Policy (matched)（单图、无本体、无 chunk，和 OpenVLA 输入输出一致）、微调的 Octo，以及 OpenVLA (scratch)：直接微调底座 Prismatic，不经过 OpenX 预训练（Sec. 5.2）。每个方法 129 次试验。",
      "observed": "【原文结果】Franka-Tabletop 平均：Diffusion Policy 48.5%、DP (matched) 43.4%、Octo 43.4%、OpenVLA (scratch) 43.4%、OpenVLA 67.2%；Franka-DROID：35.0%、26.7%、38.3%、21.7%、58.3%（Table 7）。逐任务看，单指令任务上 Diffusion Policy 更强：Put Carrot in Bowl 分布内 90% 对 70%，Pour Corn into Pot 分布内 100% 对 50%；多物体、要按指令选物体的 Move <object> onto Plate 分布内 25% 对 75%。",
      "verdict": "OpenVLA 的优势集中在多物体、需要语言 grounding 的任务；OpenVLA (scratch) 只有 43.4%，说明这部分优势主要来自 OpenX 机器人预训练，而不是 7B 底座本身。单一指令、要求动作精细平滑的任务，从头训练的 Diffusion Policy 仍然更好。",
      "lookAgain": "【原文结果】每个任务分布内只有 10–12 次、分布外 5–6 次试验（附录 B.3.1），单个任务的差距（例如 70% 对 90%）只差两次成功。【作者解释】作者把 Diffusion Policy 在精细任务上的优势归于 action chunking 和时间平滑，但论文没有给 OpenVLA 加 chunk 做对照。",
      "table": {
       "caption": "Table 7：Franka 微调实验平均成功率",
       "source": "数字从论文原文抄录；Franka-Tabletop 6 个任务、Franka-DROID 1 个任务",
       "columns": [
        "方法",
        "Franka-Tabletop（5 Hz）",
        "Franka-DROID（15 Hz）"
       ],
       "rows": [
        [
         "Diffusion Policy",
         "48.5 ± 4.9%",
         "35.0 ± 8.0%"
        ],
        [
         "Diffusion Policy (matched)",
         "43.4 ± 4.7%",
         "26.7 ± 7.5%"
        ],
        [
         "Octo（微调）",
         "43.4 ± 4.4%",
         "38.3 ± 8.5%"
        ],
        [
         "OpenVLA (scratch)",
         "43.4 ± 4.6%",
         "21.7 ± 6.6%"
        ],
        [
         "OpenVLA（微调）",
         "67.2 ± 4.0%",
         "58.3 ± 7.2%"
        ]
       ],
       "align": [
        "start",
        "end",
        "end"
       ]
      },
      "read": "怎么读这张表：先比最后两行，同一个 7B 结构，有没有 OpenX 预训练差 23.8 个点（Tabletop）和 36.6 个点（DROID），这是全文最干净的一组对照。再比第一行和最后一行：平均值 OpenVLA 赢，但要回到 Table 7 逐任务看，单指令任务 Diffusion Policy 赢、多指令任务 OpenVLA 赢，平均值把两种结论混在了一起。"
     },
     {
      "title": "实验三：LoRA 和 4-bit 量化真的不掉点吗？",
      "question": "省显存的代价是精度，还是推理速度？",
      "setup": "Table 1（Franka-Tabletop 两个任务，每种方法 33 次；注意这组实验用的是只有 SigLIP 编码器、预训练数据较小的 OpenVLA 变体，见 Sec. 5.3 脚注 4）与 Table 2（BridgeData V2 8 个代表任务，每种精度 80 次），以及附录 Table 11（阻塞式控制，排除推理速度的影响）。",
      "observed": "【原文结果】Table 1：全量微调 69.7 ± 7.2%（7,188.1M 可训练参数、163.3 GB 显存，需两卡 FSDP），只训最后一层 30.3 ± 6.1%，冻结视觉 47.0 ± 6.9%，sandwich 62.1 ± 7.9%，LoRA rank 32 为 68.2 ± 7.5%（97.6M 参数、59.7 GB），rank 64 同为 68.2%。Table 2：bf16 71.3 ± 4.8%（16.8 GB），int8 58.1 ± 5.1%（10.2 GB），int4 71.9 ± 4.7%（7.0 GB）。",
      "verdict": "LoRA 在这两个任务上追平全量微调；int8 掉点是因为在 A5000 上只能跑 1.2 Hz、偏离 5 Hz 采集时的系统动态，而不是精度损失本身。",
      "notes": [
       {
        "k": "为什么 int8 反而更差",
        "v": "【原文结果】int8 的量化开销让多数 GPU 上推理变慢；int4 显存传输减少，能跑到 3 Hz（Sec. 5.4）。换成阻塞式控制后三种精度为 70.0%、74.4%、68.8%，误差条重叠（Table 11）。"
       }
      ],
      "table": {
       "caption": "Table 1：参数高效微调（Franka-Tabletop，33 次 / 方法）",
       "source": "数字从论文原文抄录；* 为两卡 FSDP",
       "columns": [
        "策略",
        "成功率",
        "可训练参数（百万）",
        "显存（batch 16）"
       ],
       "rows": [
        [
         "全量微调",
         "69.7 ± 7.2%",
         "7,188.1",
         "163.3 GB*"
        ],
        [
         "只训最后一层",
         "30.3 ± 6.1%",
         "465.1",
         "51.4 GB"
        ],
        [
         "冻结视觉编码器",
         "47.0 ± 6.9%",
         "6,760.4",
         "156.2 GB*"
        ],
        [
         "Sandwich",
         "62.1 ± 7.9%",
         "914.2",
         "64.0 GB"
        ],
        [
         "LoRA r=32",
         "68.2 ± 7.5%",
         "97.6",
         "59.7 GB"
        ],
        [
         "LoRA r=64",
         "68.2 ± 7.8%",
         "195.2",
         "60.5 GB"
        ]
       ],
       "align": [
        "start",
        "end",
        "end",
        "end"
       ]
      },
      "read": "怎么读这张表：先看第三行，冻结视觉编码器只有 47.0%，和 Table 10 的结论一致；再看最后两行，LoRA 用 1.4% 的参数追平全量微调。第二眼要注意误差：33 次试验、± 7 个点左右，全量与 LoRA 的 1.5 个点差距远在噪声内，能说的是「没看出差别」。"
     }
    ],
    "failure": {
     "title": "失败与边界：语义泛化输给 RT-2-X，精细单任务输给 Diffusion Policy",
     "task": "BridgeData V2 的语义泛化任务：见过训练里没有的物体或网络概念，例如 Lift White Tape、Take Purple Grapes out of Pot、Move Skull into Drying Rack（附录 B.1.1、Table 4）。",
     "right": "【原文结果】在视觉、物理泛化和语言 grounding 上，OpenVLA 全面领先，能在干扰物中靠近正确物体、对齐末端朝向（Sec. 5.1）。",
     "wrong": "【原文结果】语义泛化平均 RT-2-X 38.8%、OpenVLA 36.3%（Figure 3）；单看 Lift White Tape，10 次里 RT-1-X 成功 3 次、Octo 0 次、RT-2-X 0 次、OpenVLA 1 次；Take Purple Grapes out of Pot 为 6、0、5、4 次（Table 4）。",
     "cause": "【作者解释】RT-2-X 用了更大规模的网页预训练，并且和网页数据联合微调（co-fine-tuning）以保住预训练知识，而 OpenVLA 只用机器人数据微调（Sec. 5.1）。这一解释没有被对照实验验证：论文没有训练「OpenVLA + co-training」版本，Sec. 6 也把「联合训练是否显著提升 VLA」列为未解决问题。【待验证】给 OpenVLA 加上网页数据联合微调后，语义泛化能否追上 RT-2-X，是最直接的检验。",
     "lesson": "这个案例帮你区分两类泛化：视觉 / 物理 / 指令 grounding 的提升可以来自更多更干净的机器人数据和视觉编码器，而认识机器人数据里没出现过的新物体、新概念，更依赖网页知识是否被保住。只看平均成功率会把这两类混在一起。",
     "figure": {
      "img": {
       "src": "asset:paper-6",
       "ratio": "2014/507",
       "alt": "适配新机器人（arXiv:2406.09246 Figure 5）：Franka-Tabletop 和 Franka-DROID 上 7 个任务（每个 10–150 条示教），比较从头训练的 Diffusion Policy、Diffusion Policy (matched)、微调的 Octo、OpenVLA (scratch) 和 OpenVLA",
       "credit": "arXiv:2406.09246 Figure 5（HTML 全文原图）",
       "file": "paper-6.png"
      },
      "read": "怎么读这张图：这是另一条边界。看前三个单指令任务（Put Carrot in Bowl、Pour Corn into Pot、Flip Pot Upright），从头训练的 Diffusion Policy 不输甚至更好；到后面多物体、多指令的任务，OpenVLA 和 Octo 才拉开差距。作者把精细任务上的差距归于 OpenVLA 没有 action chunking 和时间平滑（Sec. 5.2），这一点同样没有直接对照。"
     }
    },
    "takeaways": [
     "OpenVLA 相对 RT-2 一类 VLA 的核心进展，是把「VLM + 逐维 256 bin 的动作 token」做成了可复现、可微调的开源配方；在 BridgeData V2 和 Google robot 两套真机评测上它不弱于 55B 的 RT-2-X（70.6% 对 50.6%，85.0% 对 78.3%，后者误差重叠）。",
     "微调到新机器人时，它的优势主要来自 OpenX 机器人预训练（同结构不预训练 43.4% 对 67.2%），并集中在多物体、要听指令的任务；单指令精细任务和高频控制，从头训练的 Diffusion Policy 仍是更强的对照。"
    ],
    "lookHere": "去看附录 Table 7（Franka 微调逐任务结果）。带着这个问题：把 OpenVLA 赢的任务和输的任务分成两组，分组标准是不是正好是「单指令 / 多指令」？如果是，OpenVLA 的优势就是语言 grounding，而不是操作精度。",
    "research": "和你的人形 VLA 最具体的联系在动作接口上：OpenVLA 的动作是单臂 7 维末端增量、单张第三人称图像、无本体状态、5–15 Hz，每步自回归吐 7 个 token（Sec. 3.2、3.5、6）。迁到人形全身控制（例如 G1 的 29 个身体自由度加双手、50 Hz 级控制），要么像今天泛读的 Ψ0.1 那样让 VLA 只输出给全身控制器的指令，要么换成 chunk 化、连续或压缩的动作表示（FAST、OpenVLA-OFT 的做法）；直接照搬 7 个 token 的接口，推理频率和 token 数都会成为瓶颈。另一个可直接借用的是 Table 9 式的消融：同一底座只用单一数据集训练（OpenVLA-Bridge 45.6% 对 76.3%），用来量化自己的混合数据到底贡献多少。",
    "history": "OpenVLA 发表于 2024 年 6 月，处在 RT-2-X（闭源）和 Octo（开源但小、从头训练）之间：它给社区提供了一个可以下载、可以在单卡上 LoRA 微调的 7B VLA（作者在 Sec. 2 称自己是首个开源的通用 VLA），并把 OpenX 数据清洗、混合配比、训练轮数这些「配方」公开。之后很多 VLA 论文把它当作基线或底座（见图谱的边）。今天回头看，它的逐维离散动作和单步自回归输出已经被多数后续工作替换，但它的训练配方和「VLM 底座 + 机器人数据微调」的框架仍在沿用。",
    "followups": [
     {
      "name": "OpenVLA-OFT · Fine-Tuning Vision-Language-Action Models: Optimizing Speed and Success（arXiv:2502.19645）",
      "href": "https://arxiv.org/abs/2502.19645",
      "kept": "【原文结果】以 OpenVLA 为底座，研究它适配新机器人时的设计选择（Sec. I、IV）。",
      "changed": "【原文结果】把 OpenVLA 原来的自回归解码、离散动作和 next-token 目标，换成并行解码加 action chunking、连续动作和 L1 回归（Fig. 2、Sec. I），并在双臂 ALOHA 上做到 25 Hz 控制（Fig. 1）。"
     },
     {
      "name": "ECoT · Robotic Control via Embodied Chain-of-Thought Reasoning（arXiv:2407.08693）",
      "href": "https://arxiv.org/abs/2407.08693",
      "kept": "【原文结果】直接使用 OpenVLA 模型结构（Fig. 2 转载自 OpenVLA，Sec. 3），对照组是同样只用 Bridge V2 训练的 OpenVLA (Bridge)（Sec. 5.1）。",
      "changed": "【原文结果】在动作前先生成子任务、边界框、夹爪位置等推理 token，每步要预测的 token 从 OpenVLA 的 7 个增加到 350 个（Sec. 4.3）。"
     }
    ]
   },
   "links": [
    {
     "title": "arXiv:2406.09246",
     "href": "https://arxiv.org/abs/2406.09246",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文（v3）",
     "href": "https://arxiv.org/html/2406.09246v3",
     "site": "arXiv"
    },
    {
     "title": "项目页",
     "href": "https://openvla.github.io",
     "site": "GitHub Pages"
    }
   ],
   "library": {
    "id": "openvla",
    "short": "OpenVLA",
    "title": "OpenVLA: An Open-Source Vision-Language-Action Model",
    "year": 2024,
    "venue": "arXiv 2406.09246（v3）",
    "orgs": "Stanford / UC Berkeley / TRI / Google DeepMind / Physical Intelligence / MIT",
    "links": [
     {
      "title": "arXiv:2406.09246",
      "href": "https://arxiv.org/abs/2406.09246"
     },
     {
      "title": "HTML 全文 v3",
      "href": "https://arxiv.org/html/2406.09246v3"
     },
     {
      "title": "项目页",
      "href": "https://openvla.github.io"
     }
    ],
    "areas": [
     {
      "area": "vla",
      "sub": "vla-open"
     },
     {
      "area": "vla",
      "sub": "vla-token"
     }
    ],
    "whatItDoes": "在 Prismatic-7B（SigLIP + DINOv2 视觉编码器、Llama 2 7B）上，用清洗过的 970k 条 Open X-Embodiment 轨迹训练一个开源 VLA，开箱评测不弱于 55B 的 RT-2-X，并能用 LoRA 在单卡上微调到新机器人。",
    "mechanism": "单张 224×224 图像经两路视觉编码器、2 层 MLP 投影后与指令 token 一起进入 Llama 2；7 维动作每维按 1%–99% 分位离散成 256 个 bin，覆盖词表最后 256 个 token，用只算动作 token 的交叉熵训练，部署时每步自回归输出 7 个 token。",
    "keyResults": [
     {
      "text": "开箱评测平均成功率：BridgeData V2 上 RT-1-X 18.5%、Octo 20.0%、RT-2-X 50.6%、OpenVLA 70.6%；Google robot 上 33.3%、26.7%、78.3%、85.0%（后两者误差重叠）。",
      "loc": "Table 4、Table 6，Sec. 5.1"
     },
     {
      "text": "Franka 微调平均：Tabletop 上 Diffusion Policy 48.5%、OpenVLA (scratch) 43.4%、OpenVLA 67.2%；DROID 上 35.0%、21.7%、58.3%。单指令任务 Diffusion Policy 更好。",
      "loc": "Table 7，Sec. 5.2"
     },
     {
      "text": "LoRA r=32 用 97.6M 可训练参数达到 68.2%，全量微调 69.7%；int4 推理 71.9%（7.0 GB），bf16 71.3%（16.8 GB），int8 因只能跑 1.2 Hz 降到 58.1%。",
      "loc": "Table 1、Table 2，Sec. 5.3–5.4"
     },
     {
      "text": "去掉 OpenX、只用 Bridge 训练：76.3% → 45.6%；再去掉 DINOv2：40.6%。冻结视觉编码器 46.7%，微调 80.0%。",
      "loc": "Table 9、Table 10，附录 D"
     },
     {
      "text": "LIBERO 微调平均：Diffusion Policy 72.4%、Octo 75.1%、OpenVLA 76.5%。",
      "loc": "Table 12，附录 E"
     }
    ],
    "limitations": [
     {
      "label": "原文结果",
      "text": "只支持单张图像输入，没有本体状态和观测历史；推理约 6 Hz（RTX 4090），不足以支撑 ALOHA 这类 50 Hz 控制；多数测试任务成功率低于 90%。",
      "source": "Sec. 3.5、Sec. 6"
     },
     {
      "label": "原文结果",
      "text": "语义泛化（新物体、网络概念）平均 36.3%，低于 RT-2-X 的 38.8%。",
      "source": "Figure 3、Table 4"
     },
     {
      "label": "作者解释",
      "text": "语义泛化落后归因于没有和网页数据联合微调；精细任务落后归因于没有 action chunking 和时间平滑。两点都没有对照实验。",
      "source": "Sec. 5.1、Sec. 5.2"
     },
     {
      "label": "我的解读",
      "text": "与 RT-2-X 的 Bridge 对比里，RT-2-X 因数据未清洗只能取概率第二高的动作，这部分对差距的贡献无法从论文拆出；单任务真机试验只有 5–12 次。",
      "source": "附录 C、附录 B.3.1"
     }
    ],
    "openQuestions": [
     {
      "qid": "q-vit-small-data",
      "note": "OpenVLA 给出一个正例：在 Bridge 量级的机器人数据上，冻结 SigLIP / DINOv2 类视觉编码器平均 46.7%，微调 80.0%（Table 10）；但这是早期评测配置，且只比较了两个 Prismatic 底座。",
      "label": "原文结果"
     },
     {
      "qid": "q-cotrain-forgetting",
      "note": "OpenVLA 不做联合训练，语义泛化略低于联合训练的 RT-2-X（36.3% 对 38.8%）；作者把这归因于没有 co-training，但两者数据、规模、查询方式都不同，不能作为直接证据。",
      "label": "作者解释"
     },
     {
      "qid": "q-xemb",
      "note": "Table 9 是一个少见的受控消融：同一底座只用 Bridge 训练与用 OpenX 训练，8 个 Bridge 任务上 45.6% 对 76.3%；但只测了 WidowX 一个本体，语言 grounding 一类没有变化。",
      "label": "原文结果"
     },
     {
      "qid": "q-trials",
      "note": "Franka 微调每个任务分布内 10–12 次、分布外 5–6 次，单任务差距常常只差一两次成功。",
      "label": "原文结果"
     },
     {
      "qid": "q-infer-rate",
      "note": "int8 推理只有 1.2 Hz，偏离 5 Hz 的采集条件后成功率从 71.3% 降到 58.1%，阻塞式控制下差距消失（Table 2、Table 11）。",
      "label": "原文结果"
     }
    ],
    "newQuestions": {
     "q-infer-rate": {
      "area": "vla",
      "text": "部署时的推理频率和采集示教时的控制频率不一致，会让策略掉多少点？哪些任务对这种「系统动态变化」最敏感？"
     }
    },
    "borrow": "给自己的 VLA 或人形策略做评测时，照 OpenVLA 的 Table 9 和 Table 7 做两件事：一是同一底座只换训练数据（全部混合数据 / 只用目标数据集），量化混合数据的贡献；二是把任务按「单指令精细 / 多物体按指令选」分组报告，避免平均值把两类结论混在一起。前提：每组任务至少有十次以上真机试验。",
    "uncertain": [
     "摘要说 29 个任务上高 16.5 个点，正文按 Bridge 17 个、Google robot 12 个任务分别报告，本文没有自己重算合并值。",
     "Table 1 和 Table 2 用的是只含 SigLIP、预训练数据较小的变体（Sec. 5.3 脚注 4），不是最终的 DinoSigLIP 模型，结论能否直接套到最终模型，原文没有单独验证。",
     "map.json 里 pi0 → openvla、openvla → rt-2 两条虚线在 graph.json 里已经有核过的边，本次删除虚线、不重复加边。"
    ],
    "nodes": [
     {
      "id": "octo",
      "label": "Octo",
      "year": 2024,
      "area": "vla",
      "url": "https://arxiv.org/abs/2405.12213"
     },
     {
      "id": "fast",
      "label": "FAST",
      "year": 2025,
      "area": "vla",
      "url": "https://arxiv.org/abs/2501.09747"
     },
     {
      "id": "rdt-1b",
      "label": "RDT-1B",
      "year": 2024,
      "area": "vla",
      "url": "https://arxiv.org/abs/2410.07864"
     },
     {
      "id": "openvla-oft",
      "label": "OpenVLA-OFT",
      "year": 2025,
      "area": "vla",
      "url": "https://arxiv.org/abs/2502.19645"
     },
     {
      "id": "lapa",
      "label": "LAPA",
      "year": 2024,
      "area": "vla",
      "url": "https://arxiv.org/abs/2410.11758"
     },
     {
      "id": "ecot",
      "label": "ECoT",
      "year": 2024,
      "area": "sys2",
      "url": "https://arxiv.org/abs/2407.08693"
     },
     {
      "id": "siglip",
      "label": "SigLIP",
      "year": 2023,
      "area": "arch",
      "url": "https://arxiv.org/abs/2303.15343"
     },
     {
      "id": "dinov2",
      "label": "DINOv2",
      "year": 2023,
      "area": "arch",
      "url": "https://arxiv.org/abs/2304.07193"
     },
     {
      "id": "llava",
      "label": "LLaVA",
      "year": 2023,
      "area": "arch",
      "url": "https://arxiv.org/abs/2304.08485"
     },
     {
      "id": "lora",
      "label": "LoRA",
      "year": 2021,
      "area": "arch",
      "url": "https://arxiv.org/abs/2106.09685"
     }
    ],
    "edges": [
     {
      "source": "openvla",
      "target": "open-x",
      "type": "沿用",
      "reason": "训练数据取自 Open X-Embodiment，过滤为至少一个第三人称相机、单臂末端控制的操作数据集，共 970k 条轨迹。",
      "loc": "OpenVLA Sec. 3.3、附录 A",
      "label": "原文结果"
     },
     {
      "source": "openvla",
      "target": "octo",
      "type": "沿用",
      "reason": "数据混合权重沿用 Octo 的启发式配比（降权或删掉多样性低的数据集）。",
      "loc": "OpenVLA Sec. 3.3",
      "label": "原文结果"
     },
     {
      "source": "openvla",
      "target": "octo",
      "type": "作为基线",
      "reason": "开箱评测与 Franka 微调实验都以 Octo 为对照：Bridge 20.0% 对 70.6%，Franka-Tabletop 微调 43.4% 对 67.2%。",
      "loc": "OpenVLA Table 4、Table 7",
      "label": "原文结果"
     },
     {
      "source": "openvla",
      "target": "siglip",
      "type": "沿用",
      "reason": "视觉编码器由预训练 SigLIP 与 DINOv2 组成，同一组 patch 分别编码后按通道拼接。",
      "loc": "OpenVLA Sec. 3.1、Fig. 2",
      "label": "原文结果"
     },
     {
      "source": "openvla",
      "target": "dinov2",
      "type": "沿用",
      "reason": "在 SigLIP 之外拼接 DINOv2 特征；去掉 DINOv2 后 Bridge 8 任务从 45.6% 降到 40.6%（只用 Bridge 训练的版本）。",
      "loc": "OpenVLA Sec. 3.1、Table 9",
      "label": "原文结果"
     },
     {
      "source": "openvla",
      "target": "llava",
      "type": "沿用",
      "reason": "底座 Prismatic-7B 采用 LLaVA 式「视觉编码器 + MLP 投影 + LLM」结构，并在 LLaVA 1.5 数据混合上微调；设计阶段 LLaVA 底座在语言 grounding 任务上比 IDEFICS-1 高 35 个点。",
      "loc": "OpenVLA Sec. 3.1、Sec. 3.4",
      "label": "原文结果"
     },
     {
      "source": "openvla",
      "target": "lora",
      "type": "沿用",
      "reason": "用 LoRA（rank 32，作用于所有线性层）微调，97.6M 可训练参数达到 68.2%，全量微调 69.7%。",
      "loc": "OpenVLA Sec. 5.3、Table 1",
      "label": "原文结果"
     },
     {
      "source": "fast",
      "target": "openvla",
      "type": "改掉",
      "reason": "用 DCT 压缩的 FAST tokenizer 替换 OpenVLA 的逐维分箱；在高频 T 恤折叠数据上改造 OpenVLA（多图输入、1 秒 chunk）对比两种 tokenizer。",
      "loc": "FAST Fig. 2、Sec. VI-D",
      "label": "原文结果"
     },
     {
      "source": "rdt-1b",
      "target": "openvla",
      "type": "作为基线",
      "reason": "把 OpenVLA 作为最大的开源离散化 VLA 基线，与 ACT、Octo 一起在双臂任务上比较。",
      "loc": "RDT-1B Sec. 5.1、Table 3",
      "label": "原文结果"
     },
     {
      "source": "openvla-oft",
      "target": "openvla",
      "type": "改掉",
      "reason": "以 OpenVLA 为底座，把自回归解码、离散动作和 next-token 目标换成并行解码 + action chunking、连续动作和 L1 回归。",
      "loc": "OpenVLA-OFT Sec. I、Fig. 2",
      "label": "原文结果"
     },
     {
      "source": "lapa",
      "target": "openvla",
      "type": "作为基线",
      "reason": "真机实验中微调 OpenVLA 作对照；LAPA 不用动作标签预训练，在 3 个任务中 2 个上更好、抓放任务上落后。",
      "loc": "LAPA Sec. 4.2、Sec. 4.4、Table 2",
      "label": "原文结果"
     },
     {
      "source": "ecot",
      "target": "openvla",
      "type": "沿用",
      "reason": "直接以 OpenVLA 模型为策略主体，在动作前加入具身推理 token；对照组是同数据训练的 OpenVLA (Bridge)。",
      "loc": "ECoT Sec. 3、Fig. 2、Sec. 5.1",
      "label": "原文结果"
     }
    ]
   }
  },
  {
   "id": "paper-psi01",
   "short": "Ψ0.1：用未来图像操控人形 VLA",
   "pick": true,
   "title": "Ψ0.1: A Steerable Humanoid VLA Model for Long-Horizon Loco-Manipulation",
   "orgs": "USC Physical Superintelligence Lab、Texas A&M University、WorldEngine AI（Hongyi Jing、Jionghao Wang、Songlin Wei 等，Yue Wang 等）",
   "body": "先用图像世界模型预测 2.4 秒后的画面，再让 VLA 以「当前画面 + 未来画面」为条件输出动作，交给 SONIC 全身控制器在 Unitree G1 上实时执行。新物体、新布局下成功率明显高于 Cosmos3、DiT4DiT、Ψ0、GR00T N1.7；五段家务长程任务 10 次里 3 次全程无人协助。限定：真机每个设置 6–10 次，消融每任务 20 次。",
   "tags": [
    "humanoid",
    "VLA",
    "loco-manipulation",
    "world model"
   ],
   "image": {
    "src": "asset:paper-2",
    "ratio": "2035/956",
    "alt": "Ψ0.1 总览（arXiv:2612.06431 Figure 1）：predictor 把指令和当前观测变成一张未来图像，planner 把这张图变成全身动作，SONIC 控制器执行；左下是决定何时切换子任务的 subtask predictor，右下是同一观测在两个不同提示下预测出的未来图像",
    "credit": "arXiv:2612.06431 Figure 1（HTML 全文原图）",
    "file": "paper-2.png"
   },
   "skim": {
    "problem": "人形 VLA 遇到训练外的物体和布局时容易照搬示教轨迹、不听指令，世界模型泛化好但太慢，怎样兼得？",
    "change": "不让视频和动作一起生成，而是先单独预测一张未来图像，再把它作为 VLA 的额外输入，并用可变长度 action chunk 预训练让 VLA 学会读这张图。",
    "result": "Unitree G1 真机、SONIC 全身控制器、所有方法同样微调 40k 步：消融里加入未来图像让 Ψ0 底座从 3/20 升到 11/20（桌面）、4/20 到 9/20（全身），完整模型 15/20、16/20；五段家务全程无协助 30% 对基线 0%。",
    "value": "值得升级精读：直接回答「人形 VLA 怎样接一个可解释的中间目标」，对你做全身 loco-manipulation 的接口设计有参考。",
    "qualifiers": [
     "真机 Unitree G1 + Dex3-1 双手",
     "世界模型每 0.8 s 预测 2.4 s 后画面（RTX 5090）",
     "新设置每个 6 次、分布内 10 次",
     "长程任务有人工干预协议，失败阶段不计分"
    ],
    "verdict": "升级精读",
    "chase": "追这个问题：Table 1 里「固定长度 action 目标」（d）为什么完全吃不到未来图像的好处（10/20、9/20），而可变长度（e）就能（14/20、13/20）？去看 Sec. 3.3 的可变长度预训练定义、Figure 6 的腕部轨迹可视化，以及附录 I 的 Table 5：未来图像本身预测错时，planner 是不是会照着错图执行。",
    "signals": [
     "Insight",
     "证据扎实",
     "来源可信"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】三层结构：predictor 是基于 Cosmos3 生成塔的时间条件图像世界模型，按指令和时间间隔生成未来图像；planner 是改造过的 Ψ0 VLA，额外以未来图像为条件，并在预训练时让 action chunk 长度与未来图像的时间间隔挂钩；controller 用 SONIC 做全身控制并做实时 chunking（Sec. 3、Sec. 4.1）。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】长程家务（5 个任务各 40 条示教，示教里从没出现过完整串联）：全程无协助比例 Ψ0.1 30%，Ψ0、GR00T N1.7、DiT4DiT、Cosmos3 均为 0；Task Progress 84.8% 对 68.7%、67.0%、55.7%、72.2%（Table 6，每法 10 次）。摘要称新场景成功率比最强基线高 25%、跨任务衔接 Task Progress 高 43%（数字来自 Figure 4）。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】附录 I 的失败归因（Table 5）：未来图像模糊或选错物体、子任务选择在抓取失败后仍前进、动作偏离未来图像、执行中物体滑落；其中子任务选择错误后续不会被纠正。【我的解读】基线都从各自发布的权重微调同样步数，但没有报告各基线是否调过超参数。"
     }
    ]
   },
   "table": {
    "caption": "Table 1：planner 消融（20 次 / 任务，成功次数）",
    "source": "照 arXiv:2612.06431 Table 1 原文抄录；所有变体 VLM 冻结、只微调 action expert",
    "columns": [
     "变体",
     "VLM 预训练",
     "未来图像输入",
     "人形后训练",
     "桌面 PnP",
     "全身 PnP"
    ],
    "rows": [
     [
      "(a) Ψ0",
      "仅当前图，下一动作",
      "✗",
      "✗",
      "3/20",
      "4/20"
     ],
     [
      "(b) Qwen3-VL",
      "–",
      "✓",
      "✗",
      "9/20",
      "7/20"
     ],
     [
      "(c) Ψ0",
      "仅当前图，下一动作",
      "✓",
      "✗",
      "11/20",
      "9/20"
     ],
     [
      "(d) 本文",
      "当前 + 未来，固定长度",
      "✓",
      "✗",
      "10/20",
      "9/20"
     ],
     [
      "(e) 本文",
      "当前 + 未来，可变长度",
      "✓",
      "✗",
      "14/20",
      "13/20"
     ],
     [
      "(f) Ψ0.1",
      "当前 + 未来，可变长度",
      "✓",
      "✓",
      "15/20",
      "16/20"
     ]
    ],
    "align": [
     "start",
     "start",
     "start",
     "start",
     "end",
     "end"
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.06431",
     "href": "https://arxiv.org/abs/2612.06431",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文",
     "href": "https://arxiv.org/html/2612.06431v1",
     "site": "arXiv"
    },
    {
     "title": "项目页",
     "href": "https://psi-lab.ai/Psi01/",
     "site": "PSI Lab"
    }
   ]
  },
  {
   "id": "paper-far",
   "short": "FAR：冻结视觉特征直接回归动作",
   "title": "A Simple World Action Model",
   "orgs": "UC San Diego、Adobe（Haodong Li、Shaoteng Liu 等，Manmohan Chandraker 等）",
   "body": "把预训练视觉编码器完全冻结，只训一个小 Transformer 用 L1 损失一次回归出整个 action chunk，不做未来想象、不做迭代去噪。LIBERO 98.50%、RoboTwin 2.0 93.00%，和领先的 WAM 持平；G1 传送带抓杯 6 cm/s 时 12/20，FastWAM 和 π0.5 为 0/20。限定：任务 ID 条件、只测已见任务、短时程。注意和亚马逊的 FAR-1 不是一回事。",
   "tags": [
    "world model",
    "VLA",
    "benchmark"
   ],
   "image": {
    "src": "asset:paper-3",
    "ratio": "2034/445",
    "alt": "FAR 总览（arXiv:2612.07966 Figure 2）：冻结的预训练视觉模型从当前观测提取多层特征，从头训练的 action model（feature fuser、任务嵌入、带 AdaLN 的 action transformer、prediction head）在一次前向里回归出整个 action chunk",
    "credit": "arXiv:2612.07966 Figure 2（HTML 全文原图）",
    "file": "paper-3.png"
   },
   "skim": {
    "problem": "World action model 常用的下游视觉微调、未来画面想象、迭代动作去噪，在「已见任务上预测下一段动作」这个设定里是不是必需的？",
    "change": "去掉这三样：冻结 7 种预训练视觉编码器，只训动作头，L1 回归，一次前向出整个 chunk。",
    "result": "仿真里所有方法由作者在同一初始状态下重测：LIBERO 平均 98.50%（I-JEPA-H），LaWAM 98.80%、FasterWAM 98.75%、π0.5 97.90%；RoboTwin 2.0 93.00%（DINOv3-H+），ImageWAM 93.45%；Unitree G1 抓传送带上的杯子，6 cm/s 时 60% 对 FastWAM、π0.5 的 0%（各 20 次）。",
    "value": "收藏作参考：给 WAM 论文一个强而便宜的基线，也提醒评测只在已见任务上时，复杂机制可能测不出价值。",
    "qualifiers": [
     "任务 ID 条件，不是自然语言",
     "只测训练中见过的任务",
     "LIBERO-Long 96.00% 低于 LaWAM 的 98.00%",
     "真机为单一传送带抓取任务"
    ],
    "verdict": "收藏作参考",
    "signals": [
     "Insight",
     "可复用",
     "证据扎实"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】视觉模型提取当前观测的多层特征，feature fuser 压成 N 个视觉 token，与 H 个空白动作 token 拼接进带 RoPE 和 AdaLN（任务嵌入调制）的 action transformer，最后 H 个 token 经 head 输出动作；损失只有平均 L1（Sec. 3.1–3.2）。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】真机速度越快差距越大：FAR (I-JEPA-H) 在 3.0、4.5、6.0 cm/s 下 80%、70%、60%；作者用延迟解释：6.0 cm/s 时推理期间杯子移动约 0.29 cm，FastWAM 和 π0.5 为 3.39 cm 和 1.68 cm（Sec. 4.3）。硬件加速后 LIBERO 上中位延迟 5.70 ms（H100，不含 I/O）。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】作者自己写明不主张这些机制在所有任务上都不必要，尤其长时程（Sec. 4.2），局限是任务 ID、已见任务、短时程（Sec. 5）。【我的解读】和今天精读的 OpenVLA 对照着看：OpenVLA 在 Bridge 上冻结视觉编码器明显吃亏（46.7% 对 80.0%），两者设定（语言 vs 任务 ID、泛化评测 vs 已见任务）不同，不矛盾。"
     }
    ]
   },
   "table": {
    "caption": "Table 4：G1 传送带动态抓取（每个速度 20 次中的成功次数）",
    "source": "照 arXiv:2612.07966 Table 4 原文抄录",
    "columns": [
     "方法",
     "3.0 cm/s",
     "4.5 cm/s",
     "6.0 cm/s"
    ],
    "rows": [
     [
      "π0.5",
      "3/20",
      "0/20",
      "0/20"
     ],
     [
      "FastWAM",
      "15/20",
      "6/20",
      "0/20"
     ],
     [
      "FAR (DINOv3-H+)",
      "15/20",
      "11/20",
      "8/20"
     ],
     [
      "FAR (I-JEPA-H)",
      "16/20",
      "14/20",
      "12/20"
     ]
    ],
    "align": [
     "start",
     "end",
     "end",
     "end"
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.07966",
     "href": "https://arxiv.org/abs/2612.07966",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文",
     "href": "https://arxiv.org/html/2612.07966v1",
     "site": "arXiv"
    }
   ]
  },
  {
   "id": "paper-curry",
   "short": "CURRY：只学视觉残差的人形全身控制",
   "title": "CURRY: A Vision-Conditioned Residual Learning Framework for Agile Whole-Body Loco-Manipulation",
   "orgs": "香港科技大学、深圳河套学院（Zhixing Zhang、Yinhuai Wang 等，Ping Tan）",
   "body": "保留一个只跟踪参考动作、不看物体的本体感知 base policy，只用行为克隆学视觉相关的动作修正量。Isaac Gym 里和直接视觉 BC 成功率接近，但换到 MuJoCo 后残差版 7/10、10/10、4/10，直接 BC 三项都是 0/10。真机 G1 能搬箱子、和人互相抛接球，运球没成功。",
   "tags": [
    "humanoid",
    "WBC",
    "loco-manipulation",
    "sim2real"
   ],
   "image": {
    "src": "asset:paper-4",
    "ratio": "5557/2556",
    "alt": "CURRY 框架（arXiv:2612.06923 Fig. 2）：(1) 阶段一训练不看物体、只跟踪人体参考动作的 base policy；(2) 阶段二用特权物体状态训练 teacher；(3) 阶段三在 teacher 访问过的状态上记录两者的动作差，用行为克隆训练以深度图为输入的残差策略；(4) 直接部署到真机",
    "credit": "arXiv:2612.06923 Fig. 2（HTML 全文原图）",
    "file": "paper-4.png"
   },
   "skim": {
    "problem": "人形要靠第一视角深度图把握接触时机，又不能丢平衡；端到端视觉 RL 或蒸馏又贵又不稳，怎么办？",
    "change": "不学完整的 29 维动作，只学「特权 teacher 动作 − base policy 动作」这个视觉残差，用离线 teacher rollout 做行为克隆。",
    "result": "同一 teacher、同样 10,000 条 episode：Isaac Gym 中搬箱 / 抛接球 / 单手运球为 86.0% / 95.5% / 50.5%，直接视觉 BC 79.5% / 94.0% / 49.0%；跨仿真器到 MuJoCo（各 10 次）残差 7 / 10 / 4 次成功，直接 BC 全 0。",
    "value": "了解结论即可：「保留稳定的 base、只学残差」在跨仿真器时更稳，这是一个可以记住的对照；真机只有定性演示。",
    "qualifiers": [
     "仿真为主，真机无量化",
     "Visual RL / DAgger 在固定预算下几乎训不起来",
     "单手运球真机未成功",
     "Unitree G1，50 Hz，RealSense D435i 深度"
    ],
    "verdict": "了解结论即可",
    "signals": [
     "Insight",
     "证据扎实"
    ],
    "more": [
     {
      "k": "关键证据",
      "v": "【原文结果】Table II 还比较了视觉骨干：冻结的深度预训练 DeFM-ResNet18 最好，比 ImageNet ResNet18 在运球上高 17.5 个点。Visual RL 三项均为 0%，Visual DAgger 60.0% / 93.0% / 22.5%。"
     },
     {
      "k": "局限与判据",
      "v": "【作者解释】Visual DAgger、Visual RL 表现差归因于 224×224 深度图和大骨干在在线训练中的算力开销，在固定预算下难以收敛（Sec. IV-B）。【我的解读】这让这两个基线偏弱，残差 BC 的真正对手是直接视觉 BC，而两者在 Isaac Gym 里差距很小，差别主要体现在 Table III 每项 10 次的跨仿真器测试上。"
     }
    ]
   },
   "table": {
    "caption": "Table II / Table III：成功率",
    "source": "照 arXiv:2612.06923 Table II、Table III 原文抄录；Isaac Gym 为百分比，MuJoCo 为 10 次中的成功次数",
    "columns": [
     "方法",
     "搬箱",
     "抛接球",
     "单手运球"
    ],
    "rows": [
     [
      "Teacher（上限，Isaac Gym）",
      "88.5",
      "94.0",
      "79.5"
     ],
     [
      "Visual BC（Isaac Gym）",
      "79.5",
      "94.0",
      "49.0"
     ],
     [
      "Visual DAgger（Isaac Gym）",
      "60.0",
      "93.0",
      "22.5"
     ],
     [
      "残差 BC（Isaac Gym）",
      "86.0",
      "95.5",
      "50.5"
     ],
     [
      "Visual BC（MuJoCo）",
      "0/10",
      "0/10",
      "0/10"
     ],
     [
      "残差 BC（MuJoCo）",
      "7/10",
      "10/10",
      "4/10"
     ]
    ],
    "align": [
     "start",
     "end",
     "end",
     "end"
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.06923",
     "href": "https://arxiv.org/abs/2612.06923",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文",
     "href": "https://arxiv.org/html/2612.06923v1",
     "site": "arXiv"
    }
   ]
  }
 ],
 "labs": [
  {
   "id": "labs-spirit",
   "title": "千寻智能开源 Spirit v1.8：500 小时预训练数据的动作误差低于上一代用 5,000 小时",
   "body": "千寻智能（Spirit AI）12 月 7 日宣布全球开源具身基础模型 Spirit v1.8，权重和工具放在 GitHub 与 Hugging Face。官方技术博客把「数据的 scaling 曲线」当作优化目标：动作预测误差随预训练数据量的幂律指数从 v1.5 的 0.0278 提高到 0.0347，同等规模模型下 v1.8 用 500 小时数据的误差低于 v1.5 用 5,000 小时，数据加到 10 万小时仍未饱和。真机上，在自家 Moz1 机器人的 66 个未见场景、194 条指令（每条 5 次，共 970 次）零样本测试中成功率 40.4%，小米 Xiaomi-Robotics-1 为 16.0%、π0.5 为 12.0%；每个模型都先用同样数量的 Moz1 遥操作数据适配。迁到 Franka 单臂（预训练里 Franka 数据不足 1%）24 个任务平均 66.2%。限定：评测由公司自己设计和执行，v1.5 需要「220 万小时」才追平的说法是对拟合曲线的外推。",
   "image": {
    "src": "asset:news-1",
    "ratio": "3200/1840",
    "alt": "Spirit v1.5 与 v1.8 的评测动作 MSE 随预训练数据小时数变化的幂律拟合：v1.8（青色）在 500 小时到 10 万小时上整体低于 v1.5（灰色），灰色虚线是 v1.5 外推到约 219 万小时",
    "credit": "千寻智能 Spirit v1.8 技术博客原图",
    "file": "news-1.webp"
   },
   "links": [
    {
     "title": "Spirit v1.8: Improve the Curve Before Scaling the Data",
     "href": "https://www.spirit-ai.com/research/spirit-v1-8",
     "site": "千寻智能"
    },
    {
     "title": "Spirit AI Launches Spirit v1.8 to Make Every Hour of Robot Training Data Count",
     "href": "https://www.roboticstomorrow.com/news/2026/12/07/spirit-ai-launches-spirit-v18-to-make-every-hour-of-robot-training-data-count/27484/",
     "site": "RoboticsTomorrow",
     "date": "2026-12-07"
    },
    {
     "title": "GitHub：spirit-v1.8",
     "href": "https://github.com/Spirit-AI-Tech/spirit-v1.8",
     "site": "GitHub"
    }
   ]
  },
  {
   "id": "labs-far1",
   "title": "亚马逊 FAR 发布 62B 机器人「omni」底座 FAR-1，称已在约 500 台生产机器人上运行",
   "body": "亚马逊 Frontier AI & Robotics（FAR）发布机器人基础模型 FAR-1 的技术博客和技术报告（博客署 12 月 4 日，arXiv:2612.06623 今天出现在 cs.RO 的交叉投稿列表里）。FAR-1 共 62B 参数：约 1B 的视觉编码器加约 1B 的视觉解码器，以及 60B 的 decoder-only MoE「any-to-any」Transformer，文本、图像、分割、深度都可以作为输入和输出。官方称它在开放词汇分割、多视角深度、相机位姿估计上达到或超过 SAM 3、DepthAnything3 等专用模型，并在视觉理解、具身推理基准上明显超过 π0.5、π0.7、GR00T N1.7 等常用 VLA 的 VLM 底座；有只用 2B 视觉部分的 fast 模式和调用 MoE 的 thinking 模式。博客写明已和 Amazon Robotics 一起把 FAR-1 部署到约 500 台生产机器人，明年扩大一个数量级。限定：对比结果均为官方报告，权重未公开。",
   "links": [
    {
     "title": "FAR-1: a robotics-native omni model",
     "href": "https://far.amazon/blog/far-1-base",
     "site": "Amazon FAR",
     "date": "2026-12-04"
    },
    {
     "title": "arXiv:2612.06623 FAR-1: a robotics-native omni-model",
     "href": "https://arxiv.org/abs/2612.06623",
     "site": "arXiv"
    }
   ]
  },
  {
   "id": "labs-anthropic-rct",
   "title": "Anthropic 公布随机对照试验：免费给社科学者两个月 Claude Code，六个月后立项多 14%，论文没有变多",
   "body": "Anthropic 研究页和 Anthropic Institute 工作论文 2026-03（作者 Lyttelton、Massenkoff、Wilmers）12 月 7 日公布结果：1,208 名合格的定量社会科学研究者里，960 名尚未使用编码智能体的人被随机分组，400 人获得两个月免费 Claude Max（含 Claude Code），560 人为对照组，随访六个月；另有 248 名早期使用者只跟踪、不参与随机。实验组用 AI 做数据清洗（34% 对 25%）、分析（42% 对 35%）、稳健性检验（39% 对 28%）的比例更高，免费期后 31% 自费订阅（对照组 14%）；实验组新开的实证项目多 14%，但六个月内投稿或公开的论文没有显著增加，LLM 自动评分的质量与对照组持平。早期使用者产出更多，但不是随机分配的，只是描述性差异。限定：产出为自报，质量由 Claude Opus 5.5 打分。",
   "image": {
    "src": "asset:news-3",
    "ratio": "1200/630",
    "alt": "Anthropic 研究页「Can coding agents accelerate social science?」的分享配图",
    "credit": "Anthropic 官网原文配图",
    "file": "news-3.jpg"
   },
   "links": [
    {
     "title": "Can coding agents accelerate social science?",
     "href": "https://www.anthropic.com/research/social-science-rct",
     "site": "Anthropic",
     "date": "2026-12-07"
    },
    {
     "title": "Coding Agents in the Social Sciences（Working Paper 2026-03）",
     "href": "https://www.anthropic.com/research/working-papers/2026-03",
     "site": "Anthropic"
    },
    {
     "title": "Anthropic trial finds Claude Code sparked more projects, not more papers",
     "href": "https://thenextweb.com/news/anthropic-claude-code-social-scientists-trial-projects-not-papers",
     "site": "TNW",
     "date": "2026-12-07"
    }
   ]
  }
 ],
 "industry": [
  {
   "id": "industry-amd-robotec",
   "title": "AMD 收购华沙机器人仿真公司 Robotec.ai，补上数字孪生和硬件在环测试",
   "body": "AMD 12 月 7 日宣布收购波兰华沙的 Robotec.ai，交易条款未披露。Robotec.ai 做端到端的机器人与自动驾驶仿真：把开源和商用仿真工具串成一套，覆盖数字孪生、基于物理的仿真和硬件在环测试（把真实控制器接上仿真器、喂仿真的传感器数据）。AMD 嵌入式部门负责人 Salil Raje 说，收购后可以让客户在仿真里评估「哪些计算放在传感器和电机旁边、哪些放在中央」以及软件跑在不同 AMD 处理器上的表现。The Robot Report 提到，两家此前和 Liquid AI 合作过仓储机器人演示；这次收购距 AMD 完成对 World Labs 的收购约三周。对做 sim2real 的人：主流机器人仿真栈长期围绕 NVIDIA GPU（Isaac 系列），AMD 这次买的是测试与编排层，是否会和 World Labs 的 Marble 世界生成打通，官方还没说。",
   "image": {
    "src": "asset:news-2",
    "ratio": "1920/1080",
    "alt": "AMD 新闻稿「AMD Acquires Robotec.ai」的配图",
    "credit": "AMD Newsroom 原文配图",
    "file": "news-2.jpg"
   },
   "links": [
    {
     "title": "AMD Acquires Robotec.ai to Advance Physical AI and Robotics Simulation",
     "href": "https://newsroom.amd.com/news/amd-deal-advances-physical-ai-robotics-simulation/",
     "site": "AMD Newsroom",
     "date": "2026-12-07"
    },
    {
     "title": "AMD acquires robotics simulation developer Robotec.ai",
     "href": "https://www.therobotreport.com/amd-acquires-robotics-simulation-developer-robotec-ai/",
     "site": "The Robot Report",
     "date": "2026-12-07"
    }
   ]
  },
  {
   "id": "industry-interop-context",
   "title": "Notion 牵头，OpenAI、微软、英伟达签署「Interoperable Context」：技能、插件、文档要能跨智能体带走",
   "body": "Notion、OpenAI、微软和英伟达 12 月 7 日发布公开信并成立工作组 Interoperable Context，承诺扩大对「可互通上下文」标准的支持：已有标准就采用和扩展，没有就一起制定。信里点名的起点是 MCP、AGENTS.md、Agent Skills 和 Agent Plugins；可互通的对象包括多个智能体共用的知识库、一次编写到处复用的插件 / 技能 / 指令，以及一个智能体产出、另一个能接着用的文档。信里同时写明，对话历史、记忆、个性化和其他内部状态可以留在各自平台内。Bloomberg 最先报道，TNW 转述称 Notion 创始人赵伊恩说其智能体产生的数据已多于人类用户。限定：公开信没有附技术规范、时间表或治理结构，Anthropic（MCP、Agent Skills 的发起方）和谷歌不在签署名单上。",
   "image": {
    "src": "asset:news-4",
    "ratio": "2400/1260",
    "alt": "interoperable-context.org 的分享卡片",
    "credit": "Interoperable Context 官网原图",
    "file": "news-4.png"
   },
   "links": [
    {
     "title": "Interoperable Context（公开信）",
     "href": "https://interoperable-context.org/",
     "site": "interoperable-context.org",
     "date": "2026-12-07"
    },
    {
     "title": "Nvidia, OpenAI and Microsoft form an AI agent data group, Bloomberg reports",
     "href": "https://thenextweb.com/news/ai-agent-data-consortium-nvidia-openai-microsoft-notion-bloomberg",
     "site": "TNW",
     "date": "2026-12-07"
    }
   ]
  }
 ],
 "platforms": [
  {
   "id": "platforms-douyin",
   "title": "抖音热榜：外交部谴责巴基斯坦恐袭居首（1206.8 万），航展占三席，前 50 没有 AI 话题",
   "body": "浏览器助手约 10:40–10:50 SGT 读取的抖音热榜（未登录、只读）：置顶「习近平主持党外人士座谈会」（无热度），随后是「外交部强烈谴责巴基斯坦恐袭事件」1206.8 万、「第十六届中国航展」1140.4 万、「中国航展30年有何变化」1138.5 万、「歼35A飞行表演尾焰喷出马赫环」1138.0 万（前 3 名页面不显示序号，排序是按顺序推断的）。和科技、钱、个人信息沾边的有：第 10「美股三大股指收盘集体下跌」917.1 万、第 13「国家数据集团发布严正声明」912.3 万（新央企称有人冒用其名义开发 App 和网页，起点新闻那条视频 1757 赞、81 评，评论里在问「怎么识别？」）、第 39「年度好友报告能不能别这么准」770.9 万、第 31「最近掉发好严重」777.2 万。其余大多是初雪、冬季旅行和体育。前 50 里没有直接的 AI 或就业话题；除国家数据集团一条外，其他话题详情页因登录弹窗没有打开。",
   "links": [
    {
     "title": "抖音热榜",
     "href": "https://www.douyin.com/hot",
     "site": "抖音"
    }
   ]
  },
  {
   "id": "platforms-xhs",
   "title": "小红书：网页端仍拿不到热搜榜，「猜你想搜」是甲亢哥中国行和综艺 CP",
   "body": "小红书网页版 explore 页没有热搜入口（/hot、/trending 返回 404），浏览器助手只读到搜索框里 6 条个性化的「猜你想搜」：「高宇恒钱诗涵夯甜cp」「钱诗涵偏爱之恋」「甲亢哥中国行最新消息」「speed亚洲行」「德州游戏规则」「高宇恒中南大学」，没有热度值，不能当热榜用。首页推荐流（同样是个性化的）里和 AI、职场相关的笔记有：「刚从字节AI Infra实习离职，这段时间最大的感受……」968 赞、「具身智能就业，27届秋招大大大大大大大结果」28 赞、「加入 Amazon FAR 做机器人」28 赞；这些笔记没有打开，没有链接和评论。【猜测】甲亢哥中国行同时出现在抖音（多条上榜）和小红书推荐里，是这两天两边共同的流量话题。",
   "links": [
    {
     "title": "小红书 explore",
     "href": "https://www.xiaohongshu.com/explore",
     "site": "小红书"
    }
   ]
  },
  {
   "id": "platforms-hn",
   "title": "HN 首页：「Ask HN：学习是在浪费时间吗？」355 条评论，Tesla 与 SpaceX 终止合并 522 条评论",
   "body": "约 10:50 SGT 的 Hacker News 首页：Linux 内核两个安全漏洞分列第 1、3（408 分、171 分）；「Thank You HN: Six Years of Mathematics」693 分；「They are vibecoding in the field」457 分、266 评；「Ask HN: Is Learning a Waste of Time?」375 分、355 评；「Ask HN: Is AI \"Skill\" Irrelevant?」195 分、178 评；「P-256, Workhorse Elliptic Curve, Dies at 29」389 分；「Tesla and SpaceX end talks over merger」321 分、522 评，是首页评论最多的一条。和 AI 相关的讨论今天集中在「AI 时代还要不要学、学什么」，而不是某个新模型发布。",
   "links": [
    {
     "title": "Hacker News 首页",
     "href": "https://news.ycombinator.com/",
     "site": "Hacker News"
    }
   ]
  }
 ],
 "business": [
  {
   "id": "business-tesla-spacex",
   "title": "特斯拉与 SpaceX 终止合并谈判，原因包括估值；特斯拉股价当天收跌约 10%",
   "body": "特斯拉和 SpaceX 周一（美东 12 月 7 日）分别向 SEC 提交文件，称两家的特别委员会「未能就包括估值在内的条款达成一致」，终止潜在合并谈判，特斯拉特别委员会解散、顾问聘用终止；SpaceX 称将继续执行独立战略。CNBC 报道特斯拉当天常规交易收跌 10.36%，SpaceX 跌 2.89%；消息人士称谈判曾讨论给特斯拉 10%–30% 的溢价但谈不拢。马斯克持有 SpaceX 约 80% 投票权、特斯拉约 20%，合并需特斯拉股东批准。TechCrunch 提到，合并原本会把 SpaceX 的 AI、火箭、芯片、数据中心业务和特斯拉的自动驾驶、机器人（Optimus）放到一起，两家仍共同建设芯片厂 Terafab。",
   "image": {
    "src": "asset:news-5",
    "ratio": "1920/1080",
    "alt": "马斯克资料照片",
    "credit": "CNBC 原文配图（Getty Images / AFP）",
    "file": "news-5.jpg"
   },
   "links": [
    {
     "title": "SpaceX and Tesla terminate merger talks after valuation clash",
     "href": "https://www.cnbc.com/2026/12/07/spacex-and-tesla-terminate-merger-talks.html",
     "site": "CNBC",
     "date": "2026-12-07"
    },
    {
     "title": "Tesla, SpaceX call off merger over disagreements on valuation",
     "href": "https://techcrunch.com/2026/12/07/tesla-spacex-call-off-merger-over-disagreements-on-valuation/",
     "site": "TechCrunch",
     "date": "2026-12-07"
    }
   ]
  },
  {
   "id": "business-nvidia-china",
   "title": "国会公开证词：英伟达曾向中国监管方接受「不公开」条件以换取 Mellanox 收购获批",
   "body": "美联社 12 月 7 日报道，国会公开的英伟达首席法务 Tim Teter 证词记录显示，英伟达在收购以色列公司 Mellanox 时，为换取中国监管机构批准，接受了「不公开」的条件：承诺不把一项关键技术从 Mellanox 转移到美国（具体内容在文件中被涂黑），起因是中方官员威胁阻止交易。黄仁勋本周还要再次到国会接受质询。美联社同日的市场稿称，英伟达推迟提交季度报告，是周一拖累标普 500 下跌 1% 的最大权重股。这条接着前几天英伟达与中国关系风波，新的部分是证词原文公开。",
   "links": [
    {
     "title": "AP News Summary（Nvidia agreed to 'non public' conditions with China…）",
     "href": "https://www.beloitdailynews.com/news/national-news/ap-news-summary-at-6-59-a-m-est/article_f8f84ec1-a40c-5b74-a9aa-3d4903895f28.html",
     "site": "AP（Beloit Daily News 转载）",
     "date": "2026-12-07"
    }
   ]
  }
 ],
 "politics": [
  {
   "id": "politics-cpc-meeting",
   "title": "中共中央召开党外人士座谈会，就明年经济工作听取意见，习近平主持",
   "body": "新华社 12 月 7 日电，中共中央 12 月 4 日在中南海召开党外人士座谈会，就今年经济形势和明年经济工作听取各民主党派中央、全国工商联负责人和无党派人士代表的意见建议，习近平主持并讲话，李强、王沪宁、蔡奇、丁薛祥出席，李强通报今年经济工作情况并介绍明年经济工作的考虑。这类座谈会通常在年底中央经济工作会议前召开，是明年经济政策定调的前序环节。抖音热榜今天把它置顶。",
   "links": [
    {
     "title": "中共中央召开党外人士座谈会，习近平主持并发表重要讲话",
     "href": "https://www.thepaper.cn/newsDetail_forward_34645271",
     "site": "澎湃新闻（新华社）",
     "date": "2026-12-07"
    }
   ]
  },
  {
   "id": "politics-mfa-pakistan",
   "title": "外交部：中方强烈谴责巴基斯坦俾路支省矿区恐袭",
   "body": "外交部发言人毛宁 12 月 7 日在例行记者会上回答巴基斯坦记者提问时表示，中方强烈谴责 12 月 4 日至 5 日巴基斯坦俾路支省雷克迪克（Reko Diq）矿区遭受的恐怖袭击，对遇难者表示哀悼，向伤者和遇难者家属致以慰问，并称中方将一如既往支持巴基斯坦打击恐怖主义。新华社报道称袭击发生在北京时间 12 月 5 日凌晨，造成人员伤亡；据提问记者描述，遇难者包括外国工人和当地工人。这条在抖音热榜排第 1（1206.8 万）。袭击本身此前已有报道，今天的新进展是中方正式表态。",
   "links": [
    {
     "title": "外交部：中方强烈谴责巴基斯坦俾路支省恐怖袭击事件",
     "href": "https://www.xinhuanet.com/20261207/c35ccddf9a564b88bf0ac79f87d9624f/c.html",
     "site": "新华网",
     "date": "2026-12-07"
    }
   ]
  },
  {
   "id": "politics-schumer",
   "title": "舒默：民主党明年接掌参议院后，先推官员禁止炒股、恢复医保税收抵免、撤销关税",
   "body": "美联社 12 月 7 日报道，即将出任参议院多数党领袖的舒默在专访中说，民主党明年接掌参议院多数后，首批法案将围绕降低成本和反腐：禁止政府官员交易股票、恢复《平价医疗法案》保险计划的税收抵免、撤销特朗普的加征关税，并希望停止对伊朗的战争、压低油价。舒默前一天宣布不再竞选 2028 年连任。",
   "links": [
    {
     "title": "AP News Summary（Schumer says Democrats will launch majority with bills…）",
     "href": "https://www.beloitdailynews.com/news/national-news/ap-news-summary-at-6-59-a-m-est/article_f8f84ec1-a40c-5b74-a9aa-3d4903895f28.html",
     "site": "AP（Beloit Daily News 转载）",
     "date": "2026-12-07"
    }
   ]
  }
 ],
 "world": [
  {
   "id": "world-us-storms",
   "title": "美国南部强风暴：阿肯色州一场龙卷风损毁 200 多栋建筑，20 多人受伤",
   "body": "美联社 12 月 7 日报道，强风暴周日横扫美国南部：阿肯色州 Siloam Springs 的一场强龙卷风损毁或摧毁 200 多栋建筑，当地官员称 20 多人受伤、无人死亡；风暴继续向东影响阿拉巴马、佐治亚等州，亚特兰大暴雨造成一处停车场部分坍塌，气象部门周一调查佐治亚北部是否有龙卷风。",
   "links": [
    {
     "title": "AP News Summary（Swaths of the South picking up the pieces…）",
     "href": "https://www.beloitdailynews.com/news/national-news/ap-news-summary-at-6-59-a-m-est/article_f8f84ec1-a40c-5b74-a9aa-3d4903895f28.html",
     "site": "AP（Beloit Daily News 转载）",
     "date": "2026-12-07"
    }
   ]
  }
 ],
 "videos": [
  {
   "title": "「学习是在浪费时间吗？」程序员论坛 355 条评论吵翻了：AI 时代到底还要学什么",
   "detail": "切入点：Hacker News 今天首页的「Ask HN: Is Learning a Waste of Time?」375 分、355 条评论，旁边还有一条「AI 的 skill 还重要吗？」195 分、178 条评论，全球程序员在公开吵同一个焦虑。热点来源：HN 首页（约 10:50 SGT）。评论区在吵什么：今天没有逐条读评论，具体论点未核实，只能确认讨论热度。戳中的痛点：刚学会的东西几个月就被工具替代，学生和职场人不知道该不该继续花时间系统学习。和 AI 交叉：编码智能体让「会写」变便宜，但「判断对不对、知道问什么」没有变便宜。你的视角：你在剑桥读完 CS、在 NTU 做机器人研究，可以讲自己现在花时间学什么、不再学什么，以及判断标准。关键数字：375 分 / 355 评、195 分 / 178 评（HN 首页）。结构：1）开场：一条帖子问「学习是不是在浪费时间」，355 个人吵起来了 2）为什么这个问题今年突然变尖锐 3）我会继续学的三类东西：能帮我判断对错的、需要动手才懂的、和人打交道的 4）我已经不再死记的东西 5）结尾：留一个问题让观众在评论里答"
  },
  {
   "title": "「年度报告怎么这么准」：算法到底凭什么比你更懂你？",
   "detail": "切入点：抖音热榜第 39「年度好友报告能不能别这么准」770.9 万热度，年底各平台年度报告集中刷屏。热点来源：抖音热榜（约 10:40 SGT）。评论区在吵什么：话题页没有打开，评论未核实。戳中的痛点：被「看透」的爽感和不安同时存在：觉得被理解，又担心隐私和被操控。和 AI 交叉：年度报告背后是推荐和用户画像模型，用的是你每一次停留、点赞、转发；大模型让这种画像还能写成像朋友说话的文案。【猜测】具体平台用了哪些模型没有公开，视频里不要说成事实。你的视角：用做 AI 研究的人的视角，讲清楚「准」通常来自哪些行为数据，以及普通人能怎么管住自己的数据。关键数字：770.9 万（抖音热榜第 39）。结构：1）开场：你的年度报告准吗 2）它其实只看了你哪几类行为 3）为什么会有「被看透」的错觉：大量重复行为 + 好文案 4）你能做的三件事：查看和清理推荐偏好、关掉不需要的权限、别在意「标签」 5）结尾：反问观众最准的一句是什么"
  },
  {
   "title": "连央企都被冒名做 App：「国家数据集团」发声明后，普通人怎么识别假官方",
   "detail": "切入点：抖音热榜第 13「国家数据集团发布严正声明」912.3 万热度，新央企国家数据集团称有不法分子冒用其名义开发 App 和网页、文件印章均系伪造。热点来源：抖音热榜与起点新闻视频（1757 赞、81 评）。评论区在吵什么：有人第一次听说这家公司（「数据集团？第一次听说这个部门」），有人连问「怎么识别？怎么打击？怎么追回损失？」，也有人说要加重刑罚。戳中的痛点：越新、越像官方的名字越容易被冒用，普通人分不清真假。和 AI 交叉：【猜测】用 AI 生成官网、公文和宣传话术的成本更低，冒名做得更像；视频里只当作可能性讲，不说这次骗局用了 AI。你的视角：给出可操作的核验步骤，而不是渲染恐慌。关键数字：912.3 万（抖音热榜第 13）；视频 1757 赞、81 评。结构：1）开场：一家新央企刚成立，就有人冒它的名做 App 2）这类冒名骗局的共同套路 3）三步核验：查官方网站和官方公众号、查应用商店开发者主体、不在陌生链接里下载和付款 4）AI 让假的更像真的，所以要核验「来源」而不是「长相」 5）结尾：评论区回答「怎么识别」那位网友"
  }
 ],
 "sources": [
  "https://arxiv.org/abs/2406.09246",
  "https://arxiv.org/html/2406.09246v3",
  "https://openvla.github.io",
  "https://arxiv.org/html/2410.24164",
  "https://arxiv.org/html/2501.09747",
  "https://arxiv.org/html/2410.07864",
  "https://arxiv.org/html/2502.19645",
  "https://arxiv.org/html/2410.11758",
  "https://arxiv.org/html/2407.08693",
  "https://arxiv.org/list/cs.RO/new",
  "https://arxiv.org/html/2612.06431v1",
  "https://psi-lab.ai/Psi01/",
  "https://arxiv.org/html/2612.07966v1",
  "https://arxiv.org/html/2612.06923v1",
  "https://aihot.news/",
  "https://www.spirit-ai.com/research/spirit-v1-8",
  "https://www.roboticstomorrow.com/news/2026/12/07/spirit-ai-launches-spirit-v18-to-make-every-hour-of-robot-training-data-count/27484/",
  "https://far.amazon/blog/far-1-base",
  "https://arxiv.org/abs/2612.06623",
  "https://www.anthropic.com/research/social-science-rct",
  "https://www.anthropic.com/research/working-papers/2026-03",
  "https://thenextweb.com/news/anthropic-claude-code-social-scientists-trial-projects-not-papers",
  "https://newsroom.amd.com/news/amd-deal-advances-physical-ai-robotics-simulation/",
  "https://www.therobotreport.com/amd-acquires-robotics-simulation-developer-robotec-ai/",
  "https://interoperable-context.org/",
  "https://thenextweb.com/news/ai-agent-data-consortium-nvidia-openai-microsoft-notion-bloomberg",
  "https://www.douyin.com/hot",
  "https://www.xiaohongshu.com/explore",
  "https://news.ycombinator.com/",
  "https://www.cnbc.com/2026/12/07/spacex-and-tesla-terminate-merger-talks.html",
  "https://techcrunch.com/2026/12/07/tesla-spacex-call-off-merger-over-disagreements-on-valuation/",
  "https://www.beloitdailynews.com/news/national-news/ap-news-summary-at-6-59-a-m-est/article_f8f84ec1-a40c-5b74-a9aa-3d4903895f28.html",
  "https://www.thepaper.cn/newsDetail_forward_34645271",
  "https://www.xinhuanet.com/20261207/c35ccddf9a564b88bf0ac79f87d9624f/c.html"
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
