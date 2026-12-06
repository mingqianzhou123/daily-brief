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
 "issueDate": "2026-12-06",
 "dateLabel": "2026年12月6日（星期日）",
 "weekday": "星期日",
 "timezone": "新加坡时间（Asia/Singapore，UTC+8）",
 "window": "新闻覆盖新加坡时间 12 月 5 日上午约 10:45 至 12 月 6 日上午约 10:45（长虹鸿鹄 12 月 2 日发布、英文报道 12 月 5 日发出；巴西判决 11 月 25 日作出、本周公开），入选条目都点开了原始报道或官方发布。AI 线索来自 aihot.news、HN 首页（Algolia API，约 10:42）和网页搜索。论文部分：周末 arXiv 不发新批次，三篇泛读仍出自 12 月 4 日（周五）cs.RO 那一批（106 篇新投稿 + 交叉投稿共 175 条），选的是昨天没用过的，逐篇读了 HTML 全文；精读 RT-1 读 arXiv HTML v2 全文，并打开 Open X-Embodiment、SIMPLER 核对图谱的边。周日的「本周 AI 领域精选」4 篇，取自本周 HF 每日论文和 arXiv，逐篇读了全文。平台：抖音热榜来自浏览器助手 10:40 的抓取（状态 partial，第 1、2 位热度未获取）；小红书实时热搜没有拿到，今日热榜聚合页 2 天前更新，不作参考，只用了助手在发现页挖到的笔记和评论；抖音评论区数据未获取。今天交付晚于 10:30。",
 "focus": "今日精读 RT-1：35M 参数的 Transformer 怎样在 3 Hz 真机闭环里用离散动作跑 700 多条指令，以及「数据多样性比数据量重要」到底有多少证据；新论文三篇：编码智能体改写示教生成代码把学生策略训到接近特权脚本、ViCoL 用视频世界模型让策略不怕换机位、HuGEM 人形双粒度指令数据集。本周 AI 精选 4 篇。AI 动态：Anthropic 与 OpenAI 的密码学联合声明、地平线机器人基础模型三件套、Counterpoint 三季度人形出货。",
 "cover": {
  "src": "asset:paper-6",
  "ratio": "705/538",
  "alt": "RT-1 泛化评测场景（arXiv:2212.06817 Figure 4）：第一行为干扰物难度（易：0–5 个；中：9 个；难：9 个且目标被遮挡），第二行为背景（原环境、花纹桌布、新厨房），第三行为真实厨房的 L1、L2、L3 三级",
  "credit": "arXiv:2212.06817 Figure 4（HTML 全文原图）",
  "file": "paper-6.png"
 },
 "highlights": [
  {
   "lead": "1",
   "title": "精读 RT-1：离散动作 + 13 万条真机示教的 VLA 原型",
   "detail": "同一份数据上见过 / 没见过 97 / 76（Table 2）；换成连续高斯动作，困难干扰物从 64 掉到 0（Table 13）。",
   "meta": "arXiv:2212.06817",
   "target": "paper-rt1"
  },
  {
   "lead": "2",
   "title": "编码智能体改写示教生成代码，学生策略 34.5% → 98.0%",
   "detail": "13 个仿真设定平均接近特权脚本的 99.1%；但最终配方也加了示教数和训练时长，值得升级精读。",
   "meta": "arXiv:2612.06252",
   "target": "paper-adc"
  },
  {
   "lead": "3",
   "title": "Anthropic 与 OpenAI 联合声明：模型发现部分密码学弱点",
   "detail": "后量子标准不受影响；两家把自身迁移提前到 2027 年上半年，方法未公开。",
   "meta": "Anthropic",
   "target": "labs-crypto-joint"
  },
  {
   "lead": "4",
   "title": "Counterpoint：三季度人形出货超 1.6 万台",
   "detail": "智元 28.8%、宇树 26.1%、优必选 19.8%，前五约 85%；全年预计超 3.8 万台。",
   "meta": "The Robotics Media",
   "target": "industry-counterpoint-q3"
  }
 ],
 "callout": "和你最相关：Agentic Data Curation 值得升级精读。它把「示教数据哪里不好学」拆成停顿、策略不一致、重试、无容错余量、无恢复数据几类，并在 Three Piece Assembly 上只加噪声注入就从 22% 到 95%；但最终配方同时加了示教数和训练时长，读的时候要把这两件事分开。精读的 RT-1 留给评测设计一个习惯：把「干扰物数量」和「遮挡」分档报告，RT-1 在 9 个干扰物时 100%，目标被挡住才掉到 64%。",
 "papersIntro": "周末 arXiv 不发新批次，今天的泛读仍从 12 月 4 日（周五）cs.RO 那一批里补选昨天没用过的 3 篇，首屏按四问写：研究什么、改了什么、关键结果和条件、对你的阅读价值。精读按精读计划表走具身线的 RT-1，围绕两个问题展开：模型怎样在 3 Hz 闭环里跑得动、动作为什么离散化，以及「多样性比数据量重要」的证据有多强。周日另有「本周 AI 领域精选」4 篇，放在论文板块末尾。",
 "papers": [
  {
   "id": "paper-rt1",
   "deepRead": true,
   "short": "RT-1",
   "title": "RT-1: Robotics Transformer for Real-World Control at Scale",
   "orgs": "Robotics at Google / Everyday Robots / Google Research（Anthony Brohan、Noah Brown、Justice Carbajal、Yevgen Chebotar 等）",
   "body": "今天精读具身线的 RT-1：13 台机器人、17 个月采集的约 13 万条示教，训练一个 35M 参数的 Transformer 策略，把动作每维离散成 256 个 bin。只讲两件事：模型怎样在 3 Hz 闭环里跑得动（TokenLearner、48 个 token、非自回归的离散动作），以及「数据多样性比数据量重要」这个结论到底有多少证据。结尾接上 RT-2 和 Open X-Embodiment 各自沿用和改掉了什么。",
   "tags": [
    "VLA",
    "action tokenization",
    "data",
    "real robot"
   ],
   "image": {
    "src": "asset:paper-1",
    "ratio": "835/1380",
    "alt": "RT-1 整体结构（arXiv:2212.06817 Figure 3）：6 张 300×300 图像进入 FiLM 调制的 EfficientNet-B3（26 个 MBConv 块、16M 参数），指令经 Universal Sentence Encoder 编码后通过 FiLM 注入；每张图得到 9×9×512 的视觉-语言 token，TokenLearner 压到 8 个，6 张共 48 个 token，加位置编码后进入 8 层 decoder-only Transformer（19M 参数），输出 11 维离散动作（模式、手臂、底盘）",
    "credit": "arXiv:2212.06817 Figure 3（HTML 全文原图）",
    "file": "paper-1.png"
   },
   "images": [
    {
     "src": "asset:paper-1",
     "ratio": "835/1380",
     "alt": "RT-1 整体结构（arXiv:2212.06817 Figure 3）：6 张 300×300 图像进入 FiLM 调制的 EfficientNet-B3（26 个 MBConv 块、16M 参数），指令经 Universal Sentence Encoder 编码后通过 FiLM 注入；每张图得到 9×9×512 的视觉-语言 token，TokenLearner 压到 8 个，6 张共 48 个 token，加位置编码后进入 8 层 decoder-only Transformer（19M 参数），输出 11 维离散动作（模式、手臂、底盘）",
     "credit": "arXiv:2212.06817 Figure 3（HTML 全文原图）",
     "file": "paper-1.png"
    },
    {
     "src": "asset:paper-1b",
     "ratio": "3362/1638",
     "alt": "RT-1 数据多样性与数据量消融（arXiv:2212.06817 Table 7 所附图）：横轴为使用的数据比例，纵轴为成功率；蓝点为见过的任务，灰点为泛化；绿色箭头是减少数据量，紫色箭头是减少任务种类（只用 75% 的任务）",
     "credit": "arXiv:2212.06817 Table 7 所附图（HTML 全文原图）",
     "file": "paper-1b.png"
    },
    {
     "src": "asset:paper-5",
     "ratio": "2746/1118",
     "alt": "跨机器人数据混合（arXiv:2212.06817 Figure 6）：上为 Everyday Robots 上采集的 RT-1 数据，下为 Kuka 上采集的料箱抓取数据，二者一起训练 RT-1，再在 Everyday Robots 上做料箱抓取和教室两项评测",
     "credit": "arXiv:2212.06817 Figure 6（HTML 全文原图）",
     "file": "paper-5.png"
    },
    {
     "src": "asset:paper-6",
     "ratio": "705/538",
     "alt": "RT-1 泛化评测场景（arXiv:2212.06817 Figure 4）：第一行为干扰物难度（易：0–5 个；中：9 个；难：9 个且目标被遮挡），第二行为背景（原环境、花纹桌布、新厨房），第三行为真实厨房的 L1、L2、L3 三级",
     "credit": "arXiv:2212.06817 Figure 4（HTML 全文原图）",
     "file": "paper-6.png"
    }
   ],
   "deep": {
    "scope": "材料范围：arXiv:2212.06817 v2 HTML 全文（Sec. 1–7、Table 1–7、Figure 1–4，附录 B–D，含 Table 13 模型消融和 D.4–D.5 的解释）。图谱的边另外打开核对了 Open X-Embodiment（arXiv:2310.08864 Sec. IV、Fig. 3、Table I）和 SIMPLER（arXiv:2405.05941 Sec. I、Sec. V）的 HTML 全文，Octo（arXiv:2405.12213）只核对了对照对象。没有读 robotics_transformer 代码，也没有看项目页视频。",
    "twoThings": [
     "一个 35M 参数的 Transformer 怎样在真机上以 3 Hz 闭环出动作：图像和指令怎样变成 48 个 token，动作为什么要离散成 256 个 bin、又为什么不做自回归？",
     "「数据多样性比数据量重要」这句结论，Table 7 里到底是怎么比出来的，能推到多远？"
    ],
    "opening": [
     "场景是 Everyday Robots 的移动机械臂（7 自由度手臂、两指夹爪、可移动底盘）在办公室厨房里听语言指令做事：拿起可乐罐、把苹果放进抽屉、把海绵挪到薯片袋旁边。【原文结果】数据是 13 台机器人在 17 个月里通过 VR 遥操作采集的约 13 万条示教，Table 1 统计为 744 条指令、覆盖拿取、挪近、扶正、推倒、开关抽屉、放入和取出容器等技能（Sec. 5.2、附录 C.2）。作者要回答的是：在机器人上，像语言和视觉那样「大数据 + 大容量模型」的路线行不行，模型能不能既吸收这么多样的数据，又快到能在真机上实时控制（Sec. 1、Sec. 4）。",
     "作者押注的结构是：语言在一开始就注入视觉编码器（FiLM），图像 token 先压缩再进 Transformer，动作每维离散成 256 个 bin、一次全部输出。如果这条路成立，实验里应该看到三件事：见过的指令成功率很高；没见过的指令、干扰物和新背景上比同数据训练的基线明显更稳；多加别的数据源（仿真、另一种机器人）不伤原任务。【原文结果】Table 2：见过的任务 97%，没见过的 76%，干扰物 83%，背景 59%，同一份数据训练的 Gato（限到 37M）和 BC-Z 分别最高 72%、52%、47%、41%。"
    ],
    "method": [
     {
      "q": "一张图加一句指令进来，到一个 11 维动作出去，中间经过了哪些变换？",
      "blocks": [
       {
        "p": "【原文结果】输入是最近 6 帧 300×300 的 RGB 图像加一句自然语言指令（Sec. 5.1、Fig. 3）。指令先用 Universal Sentence Encoder 编成 512 维向量；图像进入 ImageNet 预训练的 EfficientNet-B3，在每个 MBConv 块后用 FiLM 层按指令做仿射调制，FiLM 的全连接层初始化为零，使训练开始时等同于没有调制，不破坏预训练权重。"
       },
       {
        "steps": [
         {
          "k": "图像-指令 tokenizer",
          "v": "EfficientNet-B3 加 FiLM 共 26 个 MBConv 块、16M 参数，每张图输出 9×9×512 的特征图，展平成 81 个视觉-语言 token（Sec. 5.1）。"
         },
         {
          "k": "TokenLearner",
          "v": "用一个小的注意力模块把每张图的 81 个 token 压成 8 个，6 帧共 48 个 token（Fig. 3）。【作者解释】TokenLearner 和跨帧复用已算好的图像 token，分别让推理加快 2.4 倍和 1.7 倍（Sec. 5.1）。"
         },
         {
          "k": "Transformer",
          "v": "48 个 token 加位置编码，进入 8 层自注意力的 decoder-only Transformer，19M 参数；整个模型约 35M 参数（Sec. 5.1）。"
         },
         {
          "k": "动作",
          "v": "11 维，手臂 7 维（x、y、z、roll、pitch、yaw、夹爪开合）、底盘 3 维（x、y、yaw），再加 1 维模式（控制手臂、控制底盘或结束本回合）。每一维在各自范围内均匀离散成 256 个 bin，用分类交叉熵训练，带因果掩码（Sec. 5.1）。"
         },
         {
          "k": "闭环",
          "v": "3 Hz 出一次动作，网络推理预算小于 100 ms；系统在采集状态后固定等待 280 ms（各环节观测到的最大延迟）再执行动作，以免频率抖动。一直运行到模型输出「结束」或到达时间上限（Sec. 5.1、附录 C.1）。"
         }
        ]
       },
       {
        "figure": {
         "img": {
          "src": "asset:paper-1",
          "ratio": "835/1380",
          "alt": "RT-1 整体结构（arXiv:2212.06817 Figure 3）：6 张 300×300 图像进入 FiLM 调制的 EfficientNet-B3（26 个 MBConv 块、16M 参数），指令经 Universal Sentence Encoder 编码后通过 FiLM 注入；每张图得到 9×9×512 的视觉-语言 token，TokenLearner 压到 8 个，6 张共 48 个 token，加位置编码后进入 8 层 decoder-only Transformer（19M 参数），输出 11 维离散动作（模式、手臂、底盘）",
          "credit": "arXiv:2212.06817 Figure 3（HTML 全文原图）",
          "file": "paper-1.png"
         },
         "read": "怎么读这张图：从左上角的 Instruction 出发，经 Universal Sentence Encoder 变成 512 维向量，再顺着那根竖线看它分成几支、在每个 MBConv 块后的 FiLM 处进入图像通路。右上角的 6 张图像自上而下穿过 MBConv 块，到 Vision-Language Tokens（9×9×512），TokenLearner 把每张图压成 8 个 token，最后 Tokenized Inputs 一栏写着 48 tokens × 512。再往下是 8 层 Self-Attention，底部的 Action 一栏标着 Mode、Arm、Base 三组，共 11 维离散动作。右侧的数字（16M、34k、19M 参数）就是推理成本集中在哪里的答案。"
        }
       }
      ]
     },
     {
      "q": "为什么动作要离散成 bin，而不是直接回归连续值，也不像语言模型那样一维一维自回归地吐？",
      "blocks": [
       {
        "p": "【原文结果】Table 13 的消融给出直接对照：把离散动作换成连续的高斯输出（MSE 损失、多元正态），见过的任务从 97% 降到 68%，没见过的从 76% 降到 43%，干扰物 83% 降到 37%，其中困难干扰物从 64% 降到 0（附录 D.4）。【作者解释】逐维离散能表示多峰的动作分布，高斯只能表示一个峰，示教数据越复杂多样，单峰假设越吃亏。"
       },
       {
        "p": "【原文结果】反过来，把各维动作改成自回归（后一维以前一维为条件，像 Gato 那样），见过的任务 85%、没见过 71%、干扰物 67%，都没有超过非自回归版本，推理时间从 15 ms 涨到 36 ms，所以最终版本不做自回归（Table 13、附录 D.4）。【我的解读】这里有一个没被单独检验的取舍：各维独立分类意味着一维内部可以多峰，但维度之间的相关性（例如 x 和 y 必须一起变）只能靠共享的 Transformer 表示隐式体现。论文没有给出维度间相关性出问题的失败案例，这一点只能算待查。"
       },
       {
        "table": {
         "caption": "Table 13：RT-1 模型结构消融（节选，%；推理时间为网络本身，单位 ms）",
         "source": "照 arXiv:2212.06817 Table 13 原文抄录；所有变体用同一份 RT-1 数据训练",
         "columns": [
          "模型",
          "见过",
          "没见过",
          "干扰物（全部）",
          "干扰物·难",
          "背景",
          "推理 ms"
         ],
         "rows": [
          [
           "RT-1（完整）",
           "97",
           "76",
           "83",
           "64",
           "59",
           "15"
          ],
          [
           "去掉大模型（缩小）",
           "89",
           "62",
           "77",
           "50",
           "53",
           "13.5"
          ],
          [
           "去掉 ImageNet 预训练",
           "84",
           "43",
           "60",
           "36",
           "41",
           "15"
          ],
          [
           "连续动作（高斯）",
           "68",
           "43",
           "37",
           "0",
           "35",
           "16"
          ],
          [
           "自回归动作",
           "85",
           "71",
           "67",
           "43",
           "65",
           "36"
          ],
          [
           "去掉历史（只用 1 帧）",
           "82",
           "62",
           "50",
           "14",
           "59",
           "15"
          ],
          [
           "去掉 Transformer",
           "86",
           "62",
           "67",
           "29",
           "59",
           "26"
          ],
          [
           "Gato（37M）",
           "65",
           "52",
           "43",
           "29",
           "35",
           "129"
          ],
          [
           "BC-Z",
           "72",
           "19",
           "47",
           "7",
           "41",
           "5.3"
          ]
         ],
         "align": [
          "start",
          "end",
          "end",
          "end",
          "end",
          "end",
          "end"
         ]
        },
        "read": "怎么读这张表：先看第一行当基准，再看「干扰物·难」这一列，掉得最狠的是连续动作（0）和去掉历史（14），说明离散动作和 6 帧历史主要在难场景里起作用。第二眼看「没见过」一列修正：掉得最多的是去掉 ImageNet 预训练（76 → 43），说明对新指令的泛化很依赖视觉预训练。最后看推理时间一列：Gato 129 ms、自回归 36 ms，都超出或吃掉了 3 Hz 闭环的大部分预算，RT-1 15 ms，BC-Z 5.3 ms 更快但泛化差得多。"
       }
      ]
     }
    ],
    "experiments": [
     {
      "title": "Table 2：RT-1 赢在哪，是模型还是数据？",
      "question": "要区分两种解释：RT-1 的成功率高，是因为它有 13 万条示教，还是在同一份数据上它的结构就更会泛化。",
      "setup": "Table 2（Sec. 6.2）：所有基线（Gato 限到 37M 参数、BC-Z、BC-Z XL）都用 RT-1 的数据重新训练，在同一套随机化场景里评测。见过的任务按技能加权平均；没见过的指令 Sec. 6.1 写 21 条、附录 D.1 写 53 条；干扰物和背景各有三个难度（附录 D.1、Figure 4）。全文共 3000 多次真机试验，但每个设置的试验次数没有逐项列出。",
      "observed": "【原文结果】RT-1 在四列都最高：97 / 76 / 83 / 59。差距最小的是见过的任务（BC-Z 72），最大的是干扰物（RT-1 83，次好 BC-Z 47）。BC-Z 在没见过的指令上只有 19%，BC-Z XL 加大容量后升到 43% 但见过的任务反而降到 56%。",
      "verdict": "在同一份数据上，RT-1 的结构在泛化和鲁棒性上明显优于这几个基线，「只是数据多」解释不了 Table 2；但基线都是作者在自家数据上重训的版本（Gato 被限到 37M，原版 1.2B），所以这是和「同等规模的别人结构」比，不是和各自原版比。",
      "lookAgain": "Sec. 6.1 写评测了「200 多个任务」、21 条没见过的指令，附录 D.1 写的是 744 个见过的任务和 53 条没见过的任务，两处数字不一致，引用时要说清楚用的是哪一处。",
      "table": {
       "caption": "Table 2：RT-1 与基线的总体成功率（%）",
       "source": "照 arXiv:2212.06817 Table 2 原文抄录；所有模型用同一份 RT-1 数据训练",
       "columns": [
        "模型",
        "见过的任务",
        "没见过的任务",
        "干扰物",
        "背景"
       ],
       "rows": [
        [
         "Gato",
         "65",
         "52",
         "43",
         "35"
        ],
        [
         "BC-Z",
         "72",
         "19",
         "47",
         "41"
        ],
        [
         "BC-Z XL",
         "56",
         "43",
         "23",
         "35"
        ],
        [
         "RT-1（本文）",
         "97",
         "76",
         "83",
         "59"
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
      "read": "怎么读这张表：先横着看 RT-1 一行，四列都最高；再竖着看「没见过的任务」一列，BC-Z 只有 19%，说明见过的任务好并不代表能泛化。第二眼对比 BC-Z 和 BC-Z XL：模型变大后没见过的任务上升、见过的任务下降，说明单纯加容量不能同时换来两者。",
      "figure": {
       "img": {
        "src": "asset:paper-6",
        "ratio": "705/538",
        "alt": "RT-1 泛化评测场景（arXiv:2212.06817 Figure 4）：第一行为干扰物难度（易：0–5 个；中：9 个；难：9 个且目标被遮挡），第二行为背景（原环境、花纹桌布、新厨房），第三行为真实厨房的 L1、L2、L3 三级",
        "credit": "arXiv:2212.06817 Figure 4（HTML 全文原图）",
        "file": "paper-6.png"
       },
       "read": "怎么读这张图：第一行从左到右是干扰物的易、中、难，注意难的那张里可乐罐被别的东西挡住了一部分；第二行是背景的三个难度，最右是完全没见过的新厨房；第三行是真实厨房的 L1、L2、L3。Table 2 的「干扰物」「背景」两列就是在前两行这样的场景里测的。"
      }
     },
     {
      "title": "Table 7：少一些任务种类，和少一半数据，哪个更伤？",
      "question": "要区分：泛化能力主要来自示教的条数，还是来自任务种类的覆盖。",
      "setup": "Table 7（Sec. 6.5）：一组按比例删减数据（保留全部任务，分别用 51%、37%、22% 的数据），另一组删掉 25% 的任务种类（数据量仍有 97%），其余设置不变，在见过、没见过、干扰物、背景上评测。每个设置只报告一次结果。",
      "observed": "【原文结果】只保留 75% 的任务、数据量 97% 时：见过 86、泛化平均 54；保留全部任务、数据量 51% 时：见过 71、泛化平均 50。数据量降到 22% 时见过的任务仍有 59%，但没见过的只剩 14%。【作者解释】删掉 25% 的任务对泛化的影响，和删掉 49% 的数据相当，所以数据多样性比数据量更重要。",
      "verdict": "在 RT-1 这份数据上，删任务种类对泛化的伤害确实和删一半数据相当；但只做了「删 25% 任务」这一个点，没有多档任务比例的曲线，也没有重复试验，所以它支持「多样性很重要」，不足以给出多样性和数据量之间的换算关系。",
      "lookAgain": "「删 25% 的任务」删的是哪些任务，会直接影响泛化测试里没见过的指令和它们的相似度；附录没有逐项列出被删的任务，这个变量没有被控制住。",
      "table": {
       "caption": "Table 7：数据量与任务多样性消融（%）",
       "source": "照 arXiv:2212.06817 Table 7 原文抄录；泛化平均为没见过、干扰物、背景三项的平均",
       "columns": [
        "任务比例",
        "数据比例",
        "见过",
        "泛化平均",
        "没见过",
        "干扰物",
        "背景"
       ],
       "rows": [
        [
         "100%",
         "100%",
         "97",
         "73",
         "76",
         "83",
         "59"
        ],
        [
         "100%",
         "51%",
         "71",
         "50",
         "52",
         "39",
         "59"
        ],
        [
         "100%",
         "37%",
         "55",
         "46",
         "57",
         "35",
         "47"
        ],
        [
         "100%",
         "22%",
         "59",
         "29",
         "14",
         "31",
         "41"
        ],
        [
         "75%",
         "97%",
         "86",
         "54",
         "67",
         "42",
         "53"
        ]
       ],
       "align": [
        "start",
        "end",
        "end",
        "end",
        "end",
        "end",
        "end"
       ]
      },
      "read": "怎么读这张表：把最后一行（75% 任务、97% 数据）和第二行（100% 任务、51% 数据）放在一起看，泛化平均分别是 54 和 50，这就是「删 25% 任务 ≈ 删 49% 数据」的来源。第二眼看第三、四行修正：数据从 37% 降到 22%，见过的任务反而从 55 升到 59，说明单次评测的噪声不小，几个点以内的差别不要过度解读。",
      "figure": {
       "img": {
        "src": "asset:paper-1b",
        "ratio": "3362/1638",
        "alt": "RT-1 数据多样性与数据量消融（arXiv:2212.06817 Table 7 所附图）：横轴为使用的数据比例，纵轴为成功率；蓝点为见过的任务，灰点为泛化；绿色箭头是减少数据量，紫色箭头是减少任务种类（只用 75% 的任务）",
        "credit": "arXiv:2212.06817 Table 7 所附图（HTML 全文原图）",
        "file": "paper-1b.png"
       },
       "read": "怎么读这张图：从右上角 100% 数据的两个点出发，绿色箭头指向左下，表示减少数据量时成功率怎样下降；紫色箭头几乎垂直向下，表示只减少任务种类（饼图标记的点，数据量仍接近 100%）时泛化掉得一样快甚至更快。蓝点是见过的任务，灰点是泛化。"
      }
     },
     {
      "title": "Table 4 与 Table 5：加仿真数据、加另一种机器人的数据，会不会伤原任务？",
      "question": "要区分：混入异质数据后，新能力的提升是不是以原任务变差为代价。",
      "setup": "Table 4（Sec. 6.3）：在全部真实数据外，加入 51.8 万条仿真里拿取新物体的成功轨迹（用附录 C.3 的 real2sim 方法从真机策略起步，再在仿真里做多任务强化学习得到，附录 D.2）。三列分别是真实物体、只在仿真里出现过的物体配见过的技能、仿真物体配没见过的技能；评测全部在真机上，只测拿取和挪近两类技能。Table 5、Figure 6：混入 20.9 万条 QT-Opt（强化学习智能体）在 Kuka 上收集的抓取数据（roll、pitch 置 0，指令统一为 pick anything，与 RT-1 数据按 2:1 混合），在 Everyday Robots 上评测教室场景和料箱抓取（Sec. 6.3、附录 D.2）。",
      "observed": "【原文结果】仿真：真实物体上 92 → 90，仿真物体见过的技能 23 → 87，没见过的技能 7 → 33。Kuka：教室场景 92 → 90，料箱抓取 22 → 39；只用 Kuka 料箱抓取数据训练、在 Everyday Robots 上评测，两项都是 0（Sec. 6.3）。",
      "verdict": "在这两个设定里，加异质数据只让原任务掉了 2 个点，同时在新物体或新场景上有大幅提升；但 Kuka 那组只测了抓取这一个技能，料箱抓取的绝对成功率仍只有 39%，不能推出「任意机器人数据都能直接混进来」。",
      "lookAgain": "「只用 Kuka 数据 0%」说明换了机器人形态后行为不能直接迁移，提升来自两种数据的组合，而 Everyday Robots 上从来没有料箱抓取的示教（Sec. 6.3）；另外 Kuka 数据来自强化学习智能体，动作分布和人类示教完全不同；料箱抓取一项共 72 次试验（附录 D.2），差距 17 个点在这个样本量下是否稳健，论文没有给区间。",
      "table": {
       "caption": "Table 4 与 Table 5：混入仿真数据和 Kuka 数据（%）",
       "source": "照 arXiv:2212.06817 Table 4、Table 5 原文抄录",
       "columns": [
        "训练数据",
        "评测一",
        "评测二",
        "评测三"
       ],
       "rows": [
        [
         "只用真实数据",
         "真实物体 92",
         "仿真物体·见过技能 23",
         "仿真物体·没见过技能 7"
        ],
        [
         "真实 + 仿真",
         "真实物体 90",
         "仿真物体·见过技能 87",
         "仿真物体·没见过技能 33"
        ],
        [
         "只用 Everyday Robots 数据",
         "教室 92",
         "料箱抓取 22",
         "—"
        ],
        [
         "Kuka + Everyday Robots",
         "教室 90",
         "料箱抓取 39",
         "—"
        ],
        [
         "只用 Kuka",
         "教室 0",
         "料箱抓取 0",
         "—"
        ]
       ],
       "align": [
        "start",
        "end",
        "end",
        "end"
       ]
      },
      "read": "怎么读这张表：每组先看第一列（原任务），两组分别只掉 2 个点（92 → 90）；再看后面几列（新物体、新场景），提升幅度从十几到六十多个点不等。最后一行的 0 提醒你：异质数据的价值依赖和本体数据一起训练。",
      "figure": {
       "img": {
        "src": "asset:paper-5",
        "ratio": "2746/1118",
        "alt": "跨机器人数据混合（arXiv:2212.06817 Figure 6）：上为 Everyday Robots 上采集的 RT-1 数据，下为 Kuka 上采集的料箱抓取数据，二者一起训练 RT-1，再在 Everyday Robots 上做料箱抓取和教室两项评测",
        "credit": "arXiv:2212.06817 Figure 6（HTML 全文原图）",
        "file": "paper-5.png"
       },
       "read": "怎么读这张图：左边两个框是两路训练数据，蓝框是 Everyday Robots 上的 RT-1 数据，红框是 Kuka 上的料箱抓取数据，两根箭头都进入中间的 RT-1；右边是评测，两项都在 Everyday Robots（最右的机器人）上做，其中料箱抓取这个场景只在 Kuka 数据里出现过。Table 5 的「料箱抓取 22 → 39」就是在测这种跨机器人的组合。"
      }
     }
    ],
    "failure": {
     "title": "最难的干扰物场景：9 个干扰物、目标被挡住时只有 64%",
     "task": "【原文结果】干扰物鲁棒性测三个任务（拿起可乐罐、把可乐罐扶正、把可乐罐挪到绿色薯片袋旁）。难度「难」是 9 个干扰物、场景更拥挤，且可乐罐被部分遮挡；训练数据里每个场景只有 0–4 个干扰物（附录 D.1、Figure 4、Figure 12）。",
     "right": "【原文结果】易和中两档（最多 9 个干扰物但可乐罐不被挡住），RT-1 都是 100%（Table 13）。",
     "wrong": "【原文结果】难档降到 64%；去掉 6 帧历史时只剩 14%，换成连续动作时是 0，Gato 29%，BC-Z 7%（Table 13）。真实厨房 L3（新物体或新位置，例如水槽旁）RT-1 也只有 50%（Table 3）。论文没有给出难档失败回合的逐个分析。",
     "cause": "【作者解释】历史帧主要影响对干扰物的泛化（附录 D.4）；RT-1 用 FiLM 早融合语言，让图像 token 只关注和指令相关的特征，作者认为这「可能」是 Gato 后融合在干扰物上差的原因（附录 D.5）。【待验证】遮挡下是看不到目标、认错目标，还是抓取动作失败，论文没有区分，所以这 36% 的失败里语义和物理各占多少不清楚。",
     "lesson": "这个边界帮读者区分两件事：干扰物「多」和目标「被挡住」不是同一种难度。RT-1 在数量上泛化得很好（9 个干扰物也是 100%），掉分发生在遮挡，而遮挡恰好是历史帧帮得最多的地方。读后续 VLA 时，先看它的干扰物测试有没有遮挡这一档。"
    },
    "takeaways": [
     "在同一份 13 万条真机示教上，FiLM 早融合、TokenLearner 压到 48 个 token、每维 256 个 bin 的非自回归离散动作这套组合，让 35M 参数的策略在见过的指令上 97%、没见过 76%，并且 15 ms 推理能放进 3 Hz 闭环（Table 2、Table 13）。",
     "Table 7 支持「任务多样性对泛化很重要」：删 25% 的任务种类，泛化平均和删 49% 的数据相当；但只有一个删任务的点、每个设置单次评测，不足以给出两者的换算关系。"
    ],
    "lookHere": "Table 13 加上附录 D.4 的那几段解释。带着这个问题去看：每一行消融各自只在哪一列掉分最多？离散动作和历史帧掉在「干扰物·难」，ImageNet 预训练掉在「没见过」，推理时间这一列又排除了哪些方案？",
    "research": "它在 VLA 谱系里是「动作离散化 + 大规模真机数据」的原型，也是图谱上 RT-2、Open X-Embodiment、SIMPLER 共同的起点。【原文结果】RT-2 沿用了 RT-1 的数据和每维 256 bin 的动作离散方式，把策略骨干换成网页预训练的 VLM（图谱已有边）；Open X-Embodiment 的 RT-1-X 用同样的网络结构在多机器人混合数据上训练，在小数据集上平均成功率比原方法或单独训练的 RT-1 高 50%（OXE Fig. 3），但在 Bridge 和 RT-1 原数据这类大数据集上欠拟合，不如单独训练的 RT-1（OXE Table I）；SIMPLER 以 RT 系列的 Google Robot 评测为原型搭仿真评测，并拿 RT-1 不同训练阶段的检查点检验仿真与真机的相关性（SIMPLER Sec. I、Sec. V）。【我的解读】对做人形全身 VLA 来说，最直接的启发有两条：一是动作表示要能表达多峰，RT-1 在这里用最简单的逐维 bin 就换来了困难场景上 64 对 0 的差距；二是评测设计里「干扰物数量」和「遮挡」要分开设档，否则成功率会把两种难度混在一起。",
    "history": "【原文结果】论文 2022 年 12 月挂上 arXiv，现行版本 v2。后来 RT-2 在自己的评测里重新测了 RT-1，见过的任务记为 92%（RT-2 附录 Table 4），低于本文的 97%，两者评测设置不同，不能直接比较。Open X-Embodiment 也报告了同结构 RT-1-X 在大数据集上欠拟合（OXE Table I）。【我的解读】今天回头看，「离散动作 token + Transformer」这条线被 RT-2、OpenVLA 等保留下来，而 ACT、Diffusion Policy、π0 等转向了连续动作块和扩散 / flow 动作头，图谱上 ACT 对 RT-1 的「改掉」边就是这个转向；两条路线在什么数据规模和任务类型下各自占优，需要对照各篇的原文实验，本文没有涉及。",
    "followups": [
     {
      "name": "RT-2: Vision-Language-Action Models Transfer Web Knowledge to Robotic Control（arXiv:2307.15818）",
      "href": "https://arxiv.org/abs/2307.15818",
      "kept": "【原文结果】沿用 RT-1 的机器人数据和动作协议：动作同为末端增量加夹爪，每维离散成 256 个 bin（RT-2 Sec. 3.2）。",
      "changed": "【原文结果】骨干从 ImageNet 预训练的 EfficientNet + Transformer 换成网页预训练的大型 VLM，动作直接写成文本 token，与网页数据联合微调；RT-2 附录 Table 4 中没见过的任务平均 62%，RT-1 为 32%。"
     },
     {
      "name": "Open X-Embodiment: Robotic Learning Datasets and RT-X Models（arXiv:2310.08864）",
      "href": "https://arxiv.org/abs/2310.08864",
      "kept": "【原文结果】RT-1-X 与 RT-1 网络结构相同：FiLM 调制的 EfficientNet 加 Transformer，输出离散的末端动作（OXE Sec. IV-B）。",
      "changed": "【原文结果】训练数据换成多机器人混合数据；小数据集上平均成功率比原方法或 RT-1 高 50%（Fig. 3），但在 Bridge 和 RT-1 原数据上 RT-1-X 欠拟合（Table I：Google Robot 73% 对 RT-1 的 92%），需要更大的 RT-2-X 才能吸收。"
     }
    ],
    "corrections": [
     "常见说法「RT-1 的输入是 15 帧图像历史」不准确：RT-1 论文 Sec. 5.1 和 Figure 3 写的是 6 帧；15 帧的说法见于 Open X-Embodiment 对 RT-1-X 的描述，二者不是同一设置。",
     "常见说法「RT-1 证明了数据多样性比数据量重要」说得过满：Table 7 只做了一个删任务比例（75%）、每个设置单次评测，能支持的是「在这份数据上删 25% 任务对泛化的影响和删一半数据相当」。"
    ]
   },
   "links": [
    {
     "title": "arXiv:2212.06817",
     "href": "https://arxiv.org/abs/2212.06817",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文（v2）",
     "href": "https://arxiv.org/html/2212.06817v2",
     "site": "arXiv"
    },
    {
     "title": "项目页",
     "href": "https://robotics-transformer1.github.io/",
     "site": "GitHub Pages"
    },
    {
     "title": "代码 google-research/robotics_transformer",
     "href": "https://github.com/google-research/robotics_transformer",
     "site": "GitHub"
    },
    {
     "title": "Open X-Embodiment HTML 全文（核对用）",
     "href": "https://arxiv.org/html/2310.08864",
     "site": "arXiv"
    },
    {
     "title": "SIMPLER HTML 全文（核对用）",
     "href": "https://arxiv.org/html/2405.05941",
     "site": "arXiv"
    }
   ],
   "library": {
    "id": "rt-1",
    "short": "RT-1",
    "title": "RT-1: Robotics Transformer for Real-World Control at Scale",
    "year": 2022,
    "venue": "arXiv 2212.06817（v2）",
    "orgs": "Robotics at Google / Everyday Robots / Google Research",
    "links": [
     {
      "title": "arXiv:2212.06817",
      "href": "https://arxiv.org/abs/2212.06817"
     },
     {
      "title": "HTML 全文 v2",
      "href": "https://arxiv.org/html/2212.06817v2"
     },
     {
      "title": "代码",
      "href": "https://github.com/google-research/robotics_transformer"
     }
    ],
    "areas": [
     {
      "area": "vla",
      "sub": "vla-token"
     },
     {
      "area": "vla",
      "sub": "vla-cross-embodiment"
     }
    ],
    "whatItDoes": "用 13 台机器人 17 个月采集的约 13 万条真机示教（744 条指令）训练一个 35M 参数的语言条件 Transformer 策略，在见过的指令上 97%、没见过 76%，并能吸收仿真和另一种机器人（Kuka）的数据而基本不伤原任务。",
    "mechanism": "6 帧图像经 FiLM 调制的 EfficientNet-B3（指令由 USE 编码、早融合）得到每帧 81 个 token，TokenLearner 压到 8 个，共 48 个 token 进 8 层 decoder-only Transformer；11 维动作每维离散成 256 个 bin，非自回归地一次输出，3 Hz 闭环。",
    "keyResults": [
     {
      "text": "同一份数据训练的对照：见过 / 没见过 / 干扰物 / 背景 = 97 / 76 / 83 / 59，Gato（37M）65 / 52 / 43 / 35，BC-Z 72 / 19 / 47 / 41。",
      "loc": "Table 2，Sec. 6.2"
     },
     {
      "text": "连续高斯动作替代离散 bin：见过 68、没见过 43、困难干扰物 0；自回归动作无提升且推理从 15 ms 增到 36 ms；去掉历史时困难干扰物 14。",
      "loc": "Table 13，附录 D.4"
     },
     {
      "text": "删 25% 任务（数据量仍 97%）泛化平均 54，保留全部任务、数据量 51% 时为 50。",
      "loc": "Table 7，Sec. 6.5"
     },
     {
      "text": "混入 51.8 万条仿真轨迹：仿真物体没见过的技能 7 → 33，真实物体 92 → 90；混入 Kuka 数据：料箱抓取 22 → 39，教室 92 → 90。",
      "loc": "Table 4、Table 5，附录 D.2"
     },
     {
      "text": "SayCan 长时程：Kitchen2 执行成功率 RT-1 67%，BC-Z 13%，Gato 0%。",
      "loc": "Table 6，Sec. 6.4"
     }
    ],
    "limitations": [
     {
      "label": "原文结果",
      "text": "模仿学习，性能上限是示教者；不能做出示教里没有的新动作，只能组合已有技能和物体；操作不够灵巧。",
      "source": "Sec. 7"
     },
     {
      "label": "原文结果",
      "text": "9 个干扰物且目标被遮挡时 64%，真实厨房 L3 为 50%；背景鲁棒性（59%）弱于干扰物。",
      "source": "Table 3、Table 13，Sec. 7"
     },
     {
      "label": "原文结果",
      "text": "消融与数据实验每个设置只报告一次结果，没有方差；每个设置的试验次数没有逐项列出。",
      "source": "Table 7、Table 13"
     },
     {
      "label": "我的解读",
      "text": "各维独立分类不显式建模维度间相关性，论文没有检验这一点。",
      "source": "Sec. 5.1、附录 D.4"
     }
    ],
    "openQuestions": [
     {
      "qid": "q-multimodal-needed",
      "note": "RT-1 的 Table 13 给出一个直接数据点：同一份多样的人类示教上，逐维离散（能多峰）比单峰高斯在困难干扰物上 64 对 0；但没有和 CVAE / 扩散类连续多峰方法比较。",
      "label": "原文结果"
     },
     {
      "qid": "q-attn-tokens",
      "note": "RT-1 用 TokenLearner 把 6 帧 × 81 个 token 压到 48 个，去掉 6 帧历史时困难干扰物从 64 降到 14，是「历史帧有用」的一个正例；前提是先把 token 压少。",
      "label": "原文结果"
     },
     {
      "qid": "q-new-skills",
      "note": "作者自己写明 RT-1 不能产生示教里没有的新动作（Sec. 7），这正是 RT-2 想用网页知识去补的那一块。",
      "label": "原文结果"
     },
     {
      "qid": "q-trials",
      "note": "全文 3000 多次真机试验，但每个设置的次数没有列出，Table 7 第三、四行出现数据更少、见过任务反而更高的情况（55 对 59）。",
      "label": "我的解读"
     }
    ],
    "newQuestions": {},
    "borrow": "设计或复现人形 VLA 的评测时，照 RT-1 附录 D.1 把泛化拆成「没见过的指令 / 干扰物数量 / 遮挡 / 背景 / 真实场景分级」几档分别报告，并在消融表里加一列推理时间。前提：有足够的真机试验预算，每档至少能报告试验次数。",
    "uncertain": [
     "Sec. 6.1 写评测了「200 多个任务」和 21 条没见过的指令，附录 D.1 写 744 个见过的任务和 53 条没见过的任务，本文按附录记录，两处不一致。",
     "附录 D.4 一处写模型从 35M 缩到 21M，另一处写从 31M 缩到 25M，原文自相矛盾。",
     "Octo 对比的是 RT-1-X 而不是 RT-1，所以 map.json 里 octo → rt-1 的虚线已删，没有写成边。",
     "Figure 12 图注与附录 D.1 对训练集干扰物数量的描述（2–4 个对 0–4 个）不一致，本文按 D.1 写 0–4。"
    ],
    "nodes": [
     {
      "id": "open-x",
      "label": "Open X-Embodiment",
      "year": 2023,
      "area": "data",
      "url": "https://arxiv.org/abs/2310.08864"
     },
     {
      "id": "simpler",
      "label": "SIMPLER",
      "year": 2024,
      "area": "eval",
      "url": "https://arxiv.org/abs/2405.05941"
     }
    ],
    "edges": [
     {
      "source": "rt-1",
      "target": "transformer",
      "type": "沿用",
      "reason": "RT-1 的策略主体是 8 层自注意力的 decoder-only Transformer（19M 参数），48 个图像-语言 token 加位置编码输入，带因果掩码训练。",
      "loc": "RT-1 Sec. 5.1、Fig. 3",
      "label": "原文结果"
     },
     {
      "source": "open-x",
      "target": "rt-1",
      "type": "沿用",
      "reason": "RT-1-X 与 RT-1 网络结构相同（FiLM 调制的 EfficientNet 加 Transformer，输出离散末端动作），只把训练数据换成多机器人混合数据；作者据此把小数据集上平均 50% 的提升归因于混合数据联合训练。",
      "loc": "Open X-Embodiment Sec. IV-B、Fig. 3",
      "label": "原文结果"
     },
     {
      "source": "open-x",
      "target": "rt-1",
      "type": "作为基线",
      "reason": "Table I 在 Bridge 和 RT-1 原数据上比较 RT-1、RT-1-X 和 RT-2-X：Google Robot 上 RT-1 92%、RT-1-X 73%，作者说明 RT-1-X 在大数据集上欠拟合。",
      "loc": "Open X-Embodiment Table I",
      "label": "原文结果"
     },
     {
      "source": "simpler",
      "target": "rt-1",
      "type": "作为基线",
      "reason": "SIMPLER 以 RT 系列的 Google Robot 评测为原型搭建仿真环境，并用 RT-1 收敛、15% 训练步、训练开始三个检查点检验仿真与真机成功率的相关性。",
      "loc": "SIMPLER Sec. I、Sec. V",
      "label": "原文结果"
     }
    ]
   }
  },
  {
   "id": "paper-adc",
   "short": "编码智能体整理训练数据",
   "pick": true,
   "title": "Agentic Data Curation: Coding Agents Can Train Policies to Privileged-Code Success Rates",
   "orgs": "UC Berkeley、NVIDIA（Xinyue Zhu、Shuangyu Xie、Kaiyuan Chen、Uksang Yoo、Yuke Zhu、Linxi Fan、Spencer Huang、Ken Goldberg）",
   "body": "让编码智能体（Claude Opus 5.5）反复修改「用特权脚本生成示教」的代码，把学生策略训到接近特权脚本本身的成功率。13 个仿真单任务设定平均从基准数据的 34.5% 升到 98.0%，真机两个任务 20/20、19/20。限定：最终配方同时改了示教数量和训练时长，收益不能全归于数据质量。",
   "tags": [
    "data",
    "imitation learning",
    "agent",
    "VLA"
   ],
   "image": {
    "src": "asset:paper-2",
    "ratio": "810/354",
    "alt": "Agentic Data Curation 总览（arXiv:2612.06252 Figure 1）：编码智能体先写出能拿到特权状态的脚本策略，再诊断用它生成的数据为什么训不出好学生策略，迭代修改数据生成代码，直到学生策略接近特权脚本的成功率",
    "credit": "arXiv:2612.06252 Figure 1（HTML 全文原图）",
    "file": "paper-2.png"
   },
   "skim": {
    "problem": "特权脚本能 97% 以上完成任务，为什么用它生成的示教训出来的学生策略只有 10–69%？",
    "change": "让编码智能体诊断学生失败的原因，并改写数据生成代码：去掉停顿、统一策略、加入恢复片段、注入噪声。",
    "result": "13 个仿真单任务设定（robomimic、RoboTwin、MimicGen、ALOHA、ManiSkill3、LIBERO 等）：平均 34.5% → 98.0%，特权脚本 99.1%；真机两项 20/20、19/20。",
    "value": "值得升级精读：直接回答「示教数据哪里不好学」，对自己采集人形数据有用。",
    "qualifiers": [
     "主要在仿真，每任务一次运行",
     "每单任务 200 个留出场景",
     "最终配方示教数最多加到 10 倍、训练时长最多 5 倍",
     "场景分布固定"
    ],
    "verdict": "升级精读",
    "chase": "追这个问题：98% 里有多少来自「数据变得更好学」，有多少只是数据更多、训练更久？去看 Table 5 列出的各任务最终配方（示教数最多 10 倍、训练最多 5 倍），再看 Three Piece Assembly 只加噪声注入那一步（22% → 95%）和 LIBERO 去停顿那一步（停住不动的比例 42% → 2%），这两处是在固定其他条件下改一个数据属性。",
    "signals": [
     "Insight",
     "证据扎实",
     "可复用"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】四个编码智能体各自写特权脚本，成功率都在 97% 以上，但用每个脚本的 1000 条示教训练 ACT，学生只有 10–69%（Fig. 2）。智能体总结出的问题包括：脚本中途停顿、同一任务用了多种不一致的策略、重试动作、几乎没有容错余量、没有从失误中恢复的数据。代码、数据和检查点已公开。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】Table 2：robomimic Square（BC-RNN）基准数据 69.0% → 最终 100%；Three Piece Assembly 11.5% → 97%；ALOHA Insertion（ACT）22.5% → 99.5%；SmolVLA 在 LIBERO-Long 71.4% → 93.6%；π0.5 在 RoboTwin 五个任务 47.6% → 96.8%。初始代码（智能体第一版）平均只有 31.4%，比基准数据还低。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】作者写明场景分布固定、每个任务只跑一次、主要在仿真。单任务每个设定在 200 个留出场景上评测，多任务每个任务 50 个。真机 Insert Plate、Tape in Drawer 各 20 次（Table 4）。"
     }
    ]
   },
   "table": {
    "caption": "Table 2：学生策略成功率（%，节选）",
    "source": "照 arXiv:2612.06252 Table 2 原文抄录；特权 = 特权脚本本身，基准数据 = 该基准原有的示教数据，NA 为原表未给出",
    "columns": [
     "设定（学生策略）",
     "特权脚本",
     "基准数据",
     "初始代码",
     "最终代码"
    ],
    "rows": [
     [
      "robomimic Square（BC-RNN）",
      "100",
      "69.0",
      "0.0",
      "100"
     ],
     [
      "Three Piece Assembly",
      "97",
      "11.5",
      "15.5",
      "97"
     ],
     [
      "RoboTwin Pick Dual Bottles（DP）",
      "99.2",
      "41.5",
      "85.5",
      "100"
     ],
     [
      "ALOHA Insertion（ACT）",
      "100",
      "22.5",
      "37",
      "99.5"
     ],
     [
      "Insert Plate",
      "99.4",
      "NA",
      "16",
      "95"
     ],
     [
      "SmolVLA · LIBERO-Long",
      "99.6",
      "71.4",
      "33.4",
      "93.6"
     ],
     [
      "π0.5 · RoboTwin 5 任务",
      "99.5",
      "47.6",
      "82.8",
      "96.8"
     ],
     [
      "单任务平均",
      "99.1",
      "34.5",
      "31.4",
      "98.0"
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
     "title": "arXiv:2612.06252",
     "href": "https://arxiv.org/abs/2612.06252",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文",
     "href": "https://arxiv.org/html/2612.06252v1",
     "site": "arXiv"
    }
   ]
  },
  {
   "id": "paper-vicol",
   "short": "换视角不换物理后果",
   "title": "The Camera Changes the Image, Not the Physics: Learning Robot Policies from View-Independent Consequences",
   "orgs": "MBZUAI（Tuan Van Vo、Anamika J H、Ian Reid）",
   "body": "相机位置一变，模仿学习策略就容易失败。ViCoL 用动作条件的视频世界模型预测「这个动作会造成什么后果」，要求不同视角下的动作后果一致，以此监督策略；测试时只跑策略。RoboCasa 新视角下 GR00T N1.6 从 47.4% 升到 60.3%，π0 从 14.6% 升到 39.2%。",
   "tags": [
    "VLA",
    "world model",
    "viewpoint robustness",
    "imitation learning"
   ],
   "image": {
    "src": "asset:paper-3",
    "ratio": "825/363",
    "alt": "ViCoL 训练流程（arXiv:2612.05956 方法图）：策略在不同视角下输出动作，动作条件视频世界模型预测执行后的结果，Consequence Teacher 与 Critic 比较这些结果来监督策略；测试时只运行策略本身",
    "credit": "arXiv:2612.05956 方法图（HTML 全文原图）",
    "file": "paper-3.png"
   },
   "skim": {
    "problem": "训练时只见过固定机位的策略，相机一挪就失败；能不能不靠多机位示教就学到不随视角变化的行为？",
    "change": "不让策略模仿多视角下的动作本身，而是用视频世界模型和评判器比较动作造成的后果，要求跨视角一致。",
    "result": "RoboCasa 24 任务 × 30 回合、随机 6D 相机偏移：π0 新视角 14.6% → 39.2%，GR00T N1.6 47.4% → 60.3%；Franka 真机新视角 10–16% → 38–54%（每组 50 次）。",
    "value": "收藏作参考：多相机人形平台换机位、头部晃动时可借这个思路。",
    "qualifiers": [
     "世界模型和评判器每个机器人设置训练一次",
     "每任务 50 条示教 + 一个随机渲染视角",
     "真机为单臂 Franka FR3",
     "主要对照为模仿微调"
    ],
    "verdict": "收藏作参考",
    "signals": [
     "证据扎实",
     "Insight"
    ],
    "more": [
     {
      "k": "关键证据",
      "v": "【原文结果】Table 2（标准视角 / 新视角）：DP 16.3 / 7.6 → 28.9 / 31.1；π0 42.0 / 14.6 → 51.7 / 39.2；GR00T N1.6 70.1 / 47.4 → 71.1 / 60.3。对照方法 AnyCamVLA + GR00T 66.8 / 53.8，X-WAM 78.5 / 52.1，Cosmos-Policy 58.2 / 20.4。出错状态比例：预训练 28.5%，模仿微调后 41.3%，ViCoL 16.1%。真机晃动相机：0–8% → 26–40%。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】视频世界模型和评判器需要针对每个机器人设置训练一次；仿真评测每个条件 720 回合。GR00T 在标准视角上只提升 1 个点（70.1 → 71.1），收益集中在新视角；X-WAM 标准视角更高（78.5），新视角低于 ViCoL。"
     }
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.05956",
     "href": "https://arxiv.org/abs/2612.05956",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文",
     "href": "https://arxiv.org/html/2612.05956v1",
     "site": "arXiv"
    }
   ]
  },
  {
   "id": "paper-hugem",
   "short": "HuGEM 人形双粒度指令数据",
   "title": "HuGEM: A Humanoid Manipulation Dataset with Paired Goal- and Execution-Level Instructions",
   "orgs": "韩国科学技术联合大学院大学（UST）、韩国电子通信研究院（ETRI）",
   "body": "Unitree G1 加 BrainCo 灵巧手采集的人形操作数据集：33,365 条示教、76.5 小时、4 类任务，每条同时配「要达成什么」的目标级指令和「怎么一步步做」的执行级指令。用 GR00T N1.7 实验，两种指令混合训练的模型在两种指令下都较稳。限定：评测规模小（40 个配置、24 次）。",
   "tags": [
    "humanoid",
    "dataset",
    "VLA",
    "language"
   ],
   "image": {
    "src": "asset:paper-4",
    "ratio": "409/221",
    "alt": "HuGEM 数据集概览（arXiv:2612.05026 图示摘要）：Unitree G1 人形机器人配 BrainCo 灵巧手，每条示教同时配一条目标级指令和一条执行级指令",
    "credit": "arXiv:2612.05026 图示摘要（HTML 全文原图）",
    "file": "paper-4.png"
   },
   "skim": {
    "problem": "人形机器人的语言指令有时说目标、有时说步骤，只用一种粒度训练的策略换一种说法会不会就失效？",
    "change": "同一批示教配对两种粒度的指令，比较只用一种、两种混合训练的 GR00T N1.7。",
    "result": "40 个配置、每个最多 3 次尝试：只用目标级训练的策略遇到执行级指令 70.0%，只用执行级训练的遇到目标级指令 27.5%；混合训练 85.0 / 82.5，加长训练的 M2 为 95.0 / 90.0。",
    "value": "了解结论即可：给人形 VLA 数据标注时，同时写两种粒度的指令成本低、收益明显。",
    "qualifiers": [
     "单平台 G1 + BrainCo 手",
     "VLM 冻结，只训动作部分",
     "M2 配对数和训练步数都翻倍",
     "评测 40 个配置 / 24 次"
    ],
    "verdict": "了解结论即可",
    "signals": [
     "可复用",
     "证据扎实"
    ],
    "more": [
     {
      "k": "关键证据",
      "v": "【原文结果】Table V 跨粒度任务成功率（目标级 / 执行级指令）：πS 92.5 / 70.0，πL 27.5 / 80.0，M1 85.0 / 82.5，M2 95.0 / 90.0。Table VI 指令遵循率：执行级指令下 πL 91.7，M1 62.5，M2 50.0，即混合训练后任务完成更高、但「按指令里的步骤做」反而下降。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】训练用 4 路 RGB 加 26 维关节状态，动作块长度 16，单一随机种子 42。M1 每条示教只配一种指令，M2 两种都用，训练对数翻倍，所以训练 18 万步（其余 9 万步），作者说明这是为了保持相同的遍数；M2 相对 M1 的提升因此同时包含「同一示教见过两种说法」和「更多梯度步」两个因素（Sec. IV-A）。"
     }
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.05026",
     "href": "https://arxiv.org/abs/2612.05026",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文",
     "href": "https://arxiv.org/html/2612.05026v1",
     "site": "arXiv"
    },
    {
     "title": "项目页",
     "href": "https://scholarchoi-yjchoi.github.io/HuGEM/",
     "site": "GitHub Pages"
    }
   ]
  }
 ],
 "aiWeeklyIntro": "本周从 HF 每日论文高赞和 arXiv 里挑具身以外、但对做机器人有直接借鉴的 4 篇：agent 框架该管多少、结构增益怎样做匹配对照、「先定位再回答」的中间输出是否真被用上、特权老师蒸馏的反直觉结果。每篇都读了全文，社区热度只作第一轮筛选。",
 "aiWeekly": [
  {
   "id": "aiw-freehand",
   "short": "Freehand：harness 管得越少越好",
   "title": "Freehand: The Bitter Lesson Comes to Agent Harnesses",
   "orgs": "Microsoft（Zezi Zeng、Yuke Zhao、Muzhao Tian 等）",
   "tags": [
    "agent",
    "harness",
    "evaluation"
   ],
   "image": {
    "src": "asset:paper-7",
    "ratio": "1204/392",
    "alt": "Freehand 与各家自带 harness 的对比示意（arXiv:2612.02442 Figure 1）",
    "credit": "arXiv:2612.02442 Figure 1（HTML 全文原图）",
    "file": "paper-7.png"
   },
   "skim": {
    "problem": "Codex、Claude Code、Gemini CLI 这类 harness 替模型预设了提示、工具、超时和记忆压缩，对前沿模型这些预设是帮忙还是束缚？",
    "change": "只给模型一个 shell、它自己的记忆和一个用量计，其余流程全部让模型自己决定。",
    "result": "5 个领域、3 个前沿模型家族、11 个设定里，都高于该模型的官方 harness，平均高 5.1 分、成本低 49%；换成较弱的模型，官方 harness 又重新领先。",
    "value": "对做具身的意义：机器人智能体框架里写死的技能库、重试和超时，也可能在模型变强后变成限制；评测时应把「框架」当作一个变量。",
    "qualifiers": [
     "较弱模型上结论反转",
     "作者为该 harness 的提出方",
     "评测在软件和智能体任务，不含机器人"
    ],
    "verdict": "收藏作参考",
    "signals": [
     "Insight",
     "证据扎实",
     "社区反响",
     "可复用"
    ],
    "more": [
     {
      "k": "关键证据",
      "v": "【原文结果】摘要：11 个设定全部超过各家官方 harness，平均 +5.1 分、成本 −49%；同条件重跑时其他 harness 慢 17–62%。还超过 OpenCode、Pi、DeepSeek Harness 和一个仍固定流程与超时的纯 bash harness。较弱模型上反转：例如 GPT-6 Sol 上 Codex 34.9 对 29.2，Sonnet 5.5 上 Claude Code 41.6 对 34.9。代码已开源（github.com/microsoft/FreeHand）。HF 每日论文 183 赞。"
     }
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.02442",
     "href": "https://arxiv.org/abs/2612.02442",
     "site": "arXiv"
    },
    {
     "title": "代码",
     "href": "https://github.com/microsoft/FreeHand",
     "site": "GitHub"
    }
   ]
  },
  {
   "id": "aiw-looptitan",
   "short": "LoopTitan：循环 MoE 的增益不来自参数复用",
   "title": "LoopTitan: What Does Parameter Revisit Buy a Mixture-of-Experts?",
   "orgs": "Texas A&M 大学（DATA Lab）",
   "tags": [
    "MoE",
    "architecture",
    "scaling"
   ],
   "skim": {
    "problem": "循环 MoE 让同一层参数在不同深度重复使用，报告的增益到底来自「参数复用」本身，还是网络形状、残差缩放等一起改掉的设计？",
    "change": "为每个循环模型配一个不复用参数、但形状等其他设计相同的对照，并预先登记预测。",
    "result": "AdamW 下循环带来 6.3 mBPB，不复用的对照也有 7.0，复用本身只贡献约 +0.7（在 ±2.1 的噪声带内）；只换用 Muon 优化器就有 23.6。",
    "value": "对做具身的意义：读 VLA 结构论文时，「新结构的增益」常和形状、优化器一起变，先找有没有这种匹配对照再信。",
    "qualifiers": [
     "语言模型预训练，不含机器人",
     "指标为 mBPB",
     "公开 17 个模型"
    ],
    "verdict": "了解结论即可",
    "signals": [
     "Insight",
     "证据扎实",
     "社区反响"
    ],
    "more": [
     {
      "k": "关键证据",
      "v": "【原文结果】网络形状的改变贡献约 4.5 mBPB；在 Muon 下循环的总增益只有 3.2。多访问一次的增益 11.5，略高于专家数翻倍的 9.3，但一个加深的对照就能拿到 10.4（约为前者的 90.2%）。作者公开 17 个模型，预测在实验前登记。HF 每日论文 109 赞。"
     }
    ]
   },
   "links": [
    {
     "title": "arXiv:2611.34821",
     "href": "https://arxiv.org/abs/2611.34821",
     "site": "arXiv"
    }
   ]
  },
  {
   "id": "aiw-grounding",
   "short": "视频推理：预测出的证据片段并没被真正用上",
   "title": "When Does Temporal Grounding Help Video Reasoning?",
   "orgs": "特伦托大学（Yan Shu、Thomas De Min、Moreno D’Incà 等）",
   "tags": [
    "video",
    "grounding",
    "evaluation",
    "RL"
   ],
   "image": {
    "src": "asset:news-9",
    "ratio": "864/320",
    "alt": "「删掉证据片段」测试示意（arXiv:2611.37452 引言图）：模型预测出支持答案的视频片段后，删掉这段与删掉同样长的随机片段，比较答案置信度的变化",
    "credit": "arXiv:2611.37452 引言图（HTML 全文原图）",
    "file": "news-9.png"
   },
   "skim": {
    "problem": "先预测证据片段再回答的视频推理模型，答案真的依赖它预测的片段吗？",
    "change": "提出 ReGAP：删掉预测片段与删掉等长随机片段，比较置信度变化，衡量「依赖程度」；并用 RelyGen 标注必要证据片段做训练。",
    "result": "10 个模型里 9 个对自己预测片段的依赖低于其预训练骨干；已有基准删掉证据后仍保留约 90% 准确率；只用 2 万条 RelyGen 数据训练，ReGAP 翻倍以上。",
    "value": "对做具身的意义：VLA 里「先输出子目标或关注区域再出动作」的设计，也该用删除对照检验动作是否真依赖它。",
    "qualifiers": [
     "视频问答，不含机器人",
     "依赖度指标为作者新提出",
     "只奖励答案的 RL 会削弱依赖"
    ],
    "verdict": "收藏作参考",
    "signals": [
     "Insight",
     "证据扎实",
     "可复用",
     "社区反响"
    ],
    "more": [
     {
      "k": "关键证据",
      "v": "【原文结果】把模型预测片段换成真实片段，他们的模型准确率 +22.6 / +21.4，已有模型只有 +1.6 / +3.4。训练分析：需要先做监督初始化把回答和定位绑在一起；之后只用定位奖励的 RL 同时提升依赖和准确率，奖励答案则削弱依赖。HF 每日论文 77 赞。"
     }
    ]
   },
   "links": [
    {
     "title": "arXiv:2611.37452",
     "href": "https://arxiv.org/abs/2611.37452",
     "site": "arXiv"
    }
   ]
  },
  {
   "id": "aiw-privopd",
   "short": "老师知道得越多，在线蒸馏的监督越不可靠",
   "title": "More Informed Teachers, Less Reliable Supervision: An Empirical Analysis of Privileged On-Policy Distillation for Retrieval-Augmented Generation",
   "orgs": "中国科学院大学 / 中国科学院自动化研究所（Shaoping Huang、Chenhui Hu、Zhuoran Jin 等）",
   "tags": [
    "distillation",
    "privileged teacher",
    "RAG"
   ],
   "image": {
    "src": "asset:news-10",
    "ratio": "1264/1684",
    "alt": "特权在线蒸馏的动机示意（arXiv:2611.36826 Figure 1）：给老师看标准答案或支持证据后，对学生自己生成的回答打分反而变得不可靠",
    "credit": "arXiv:2611.36826 Figure 1（HTML 全文原图）",
    "file": "news-10.png"
   },
   "skim": {
    "problem": "在线蒸馏时给老师看标准答案和证据，监督会不会更好？",
    "change": "系统比较老师只看答案、看证据加答案两种特权设置，分析老师对学生采样 token 的打分。",
    "result": "三个完整开发集、三个种子：加入证据并不稳定地带来提升；HotpotQA 上 Qwen3-14B LoRA 的 F1 只给答案 69.33±0.33，给证据加答案 67.28±0.29。",
    "value": "对做具身的意义：特权老师 → 学生（仿真里带真值状态的教师策略蒸馏给视觉学生）很常见，老师信息越多不一定越好，要看学生能否复现。",
    "qualifiers": [
     "文本 RAG 任务",
     "单一学生模型规模",
     "3 个种子"
    ],
    "verdict": "了解结论即可",
    "signals": [
     "Insight",
     "证据扎实",
     "可复用"
    ],
    "more": [
     {
      "k": "关键证据",
      "v": "【原文结果】诊断集上同样是只给答案更好（63.18 对 61.26）。【作者解释】作者用可达性、投影和兼容性三点解释这种反转：信息更多的老师更常选中正确回答，但可能给答案 token 分配「不兼容」的信用；在线蒸馏更新的是学生自己采样的 token，而不是老师的答案。只做奖励重缩放不够，答案空间投影和感知答案的选择只有在对准当前瓶颈时才有帮助（摘要）。"
     }
    ]
   },
   "links": [
    {
     "title": "arXiv:2611.36826",
     "href": "https://arxiv.org/abs/2611.36826",
     "site": "arXiv"
    }
   ]
  }
 ],
 "labs": [
  {
   "id": "labs-crypto-joint",
   "title": "Anthropic 与 OpenAI 发联合声明：未发布模型发现部分互联网密码学的弱点，两家把自身迁移提前到 2027 年上半年",
   "body": "Anthropic 官网 12 月 5 日发布与 OpenAI 的联合声明：两家各自尚未发布的模型发现了部分互联网密码学方案的弱点，问题出在这些方案依赖的底层数学上；NIST 的后量子密码标准不受影响，声明称目前没有迫在眉睫的威胁。两家已把发现报告给美国政府，美国政府 12 月 2 日的公告提到的就是这件事；两家都把自己系统的迁移提前到 2027 年上半年，但没有公开具体方法和时间表。HN 上这条声明 929 分、675 条评论，同时上首页的还有 OpenSSH 把默认生成的密钥类型改为 ECDSA NIST P-384 的提交（560 分）。AI Hot 转述 François Chollet 的说法：256 位及以下的椭圆曲线应视为不安全（只作线索，未核原帖）。昨天简报写的是 NSA 的迁移通知，今天的新信息是两家实验室第一次公开确认来源。对你的意义：实验室服务器和 Tailscale、SSH 这类工具用的密钥曲线值得关注后续官方迁移建议【我的解读】。",
   "image": {
    "src": "asset:news-1",
    "ratio": "2400/1260",
    "alt": "Anthropic 标志",
    "credit": "Anthropic 官网 og:image",
    "file": "news-1.jpg"
   },
   "links": [
    {
     "title": "Joint statement from Anthropic and OpenAI on recent advances in cryptography",
     "href": "https://www.anthropic.com/news/joint-statement-cryptography",
     "site": "Anthropic",
     "date": "2026-12-05"
    },
    {
     "title": "HN 讨论（929 分 / 675 评论）",
     "href": "https://news.ycombinator.com/item?id=50775641",
     "site": "Hacker News"
    },
    {
     "title": "OpenSSH：switch default key type generated to ECDSA NISTP384",
     "href": "https://github.com/openssh/openssh-portable/commit/5b63da24d393ec5f08ec4371e09b6",
     "site": "GitHub"
    },
    {
     "title": "CNN：AI companies' doomsday forecasts",
     "href": "https://www.cnn.com/2026/12/05/business/ai-companies-doomsday-forecasts-blind-spot",
     "site": "CNN",
     "date": "2026-12-05"
    }
   ]
  },
  {
   "id": "labs-horizon-trio",
   "title": "地平线发布机器人基础模型三件套：LoFT、HoloBrain-0.5、HoloMotion-2，称将开源",
   "body": "据 The Robotics Media（12 月 5 日，6 日更新）和盖世汽车报道，地平线（Horizon Robotics）发布三个机器人基础模型：感知侧的 LoFT、操作侧的 HoloBrain-0.5 和运动控制侧的 HoloMotion-2，分别对应「眼睛、大脑、小脑」。训练数据超过 1 万小时，其中真机 5,704.3 小时、仿真 3,470.3 小时、人类数据 831.9 小时，覆盖 15 种本体；在 30 个长时程任务上评测，Unitree G1 上取饮料任务 80%、叠衣服 85%（各 20 次）。HoloMotion-2 接受稀疏的时空目标作为输入。地平线表示会开源部分版本，并推出 HSD Together 合作计划。以上数字来自媒体转述，没有找到技术报告原文【待验证】。对你的意义：又一家把「感知 / 操作 / 全身运动」拆成三层模型的人形方案，HoloMotion-2 的稀疏目标接口和你关心的 loco-manipulation 接口设计直接相关；开源后值得看真机评测协议。",
   "links": [
    {
     "title": "Horizon Robotics unveils LoFT, HoloBrain-0.5 and HoloMotion-2",
     "href": "https://theroboticsmedia.com/article/horizon-robotics-loft-holobrain-holomotion-2-foundation-models",
     "site": "The Robotics Media",
     "date": "2026-12-05"
    },
    {
     "title": "Horizon Robotics launches trio of foundational models",
     "href": "https://autonews.gasgoo.com/articles/news/horizon-robotics-launches-trio-of-foundational-models-equipping-robots-with-eyes-brain-and-cerebellum-2128890409241477121",
     "site": "Gasgoo",
     "date": "2026-12-05"
    }
   ]
  }
 ],
 "industry": [
  {
   "id": "industry-counterpoint-q3",
   "title": "Counterpoint：三季度全球人形机器人出货超 1.6 万台，智元份额从上半年 43% 以上降到 28.8%",
   "body": "据 The Robotics Media 12 月 5 日转述 Counterpoint 数据，2026 年第三季度全球人形机器人出货超过 16,000 台，全年预计超过 38,000 台。厂商份额：智元 28.8%（上半年在 43% 以上）、宇树 26.1%、优必选 19.8%、加速进化 5.3%、银河通用 5.0%，前五合计约 85%。增长主要来自服务场景部署，物流场景预计 2027 年上半年放量；优必选全年指引 5,000 台，长隆采购约 1,000 台。报道还提到中国对足式机器人的出口许可管理 12 月 29 日起实施。对你的意义：头部集中、服务场景先放量，意味着真机评测和数据采集会越来越多发生在商业部署里；出口许可对海外实验室采购宇树等平台可能有影响【我的解读】。",
   "links": [
    {
     "title": "Humanoid robot shipments Q3 2026: Counterpoint",
     "href": "https://theroboticsmedia.com/article/humanoid-robot-shipments-q3-2026-counterpoint-agibot-unitree",
     "site": "The Robotics Media",
     "date": "2026-12-05"
    }
   ]
  },
  {
   "id": "industry-changhong-honghu",
   "title": "长虹发布家用人形机器人「鸿鹄」：1.74 米、56 千克，机载算力超 2000 TFLOPS",
   "body": "据 The Robotics Media 12 月 5 日报道，家电企业长虹 12 月 2 日发布人形机器人「鸿鹄」，定位家庭场景：身高 1.74 米、体重 56 千克、手臂伸展 720 毫米，机载算力超过 2000 TFLOPS；没有公布价格和量产时间。发布在 12 月 2 日，英文报道 12 月 5 日发出，此前的简报没有收录。对你的意义：家电厂商入场说明家庭场景的人形整机在变多，但目前公开的只有规格，没有任务演示数据可供评估【我的解读】。",
   "links": [
    {
     "title": "Changhong Honghu humanoid robot for the home",
     "href": "https://theroboticsmedia.com/article/changhong-honghu-humanoid-robot-home",
     "site": "The Robotics Media",
     "date": "2026-12-05"
    }
   ]
  }
 ],
 "platforms": [
  {
   "id": "platforms-douyin",
   "title": "抖音热榜：「隧道内起火应该怎么办」冲到第 3，福建隧道火灾持续发酵",
   "body": "浏览器助手 10:40 SGT 抓取的抖音热榜（第 1、2 位热度未获取）：第 3 位「隧道内起火应该怎么办」1161.8 万，第 4 位「我国电力装备提质出海」1078.2 万，第 14 位「当心\"流感\"谣言换马甲」778.9 万，第 20 位「刘晓艳来三角洲教四六级了」774.7 万，第 37 位「一个人孤独的自由」767.0 万，第 40 位「没天赋的我也在开花」766.4 万，第 50 位「疾风劲草全员掉进杀猪盘」764.6 万。前 50 里没有 AI 直接相关的条目。第 3 位对应福建宁德隧道火灾（见时事）。抖音评论区数据没有拿到。",
   "links": [
    {
     "title": "抖音热榜：隧道内起火应该怎么办",
     "href": "https://www.douyin.com/hot/2782384/%E9%9A%A7%E9%81%93%E5%86%85%E8%B5%B7%E7%81%AB%E5%BA%94%E8%AF%A5%E6%80%8E%E4%B9%88%E5%8A%9E",
     "site": "抖音"
    }
   ]
  },
  {
   "id": "platforms-xhs",
   "title": "小红书：今天没拿到实时热搜；发现页「硬件工程师进入失业倒计时」一帖 1040 赞、507 评",
   "body": "小红书实时热搜今天没有拿到；今日热榜聚合页上的「小红书‧热榜」标注为 2 天前更新，内容仍是旅行、美食和手工，不作参考。浏览器助手在发现页挖到一条 AI 与就业的高互动笔记：「硬件工程师进入失业倒计时了……」（作者五线草台班长，11 月 12 日发布），讲 Anthropic 用 Claude 设计电路板，1040 赞、507 条评论。高赞评论：「评论区好像以前的计算机的评论区」（176 赞），「对于老手来说能力放大，初级岗位就危险了。板子画完了还需要调试…」（165 赞），「其实还好，硬件要干的事很多，不只是layout。其实大部分在扯皮，协调，此外ai背不了锅」（68 赞）。相关笔记「转硬件的家人们...咱们也笑不出来了」766 赞、「月薪30k硬件测试，今天被优化了」211 赞。注意：笔记说「6 层板」，Anthropic 原文写的是扬声器电话那块板有 4 层铜（见选题 2）。",
   "links": [
    {
     "title": "硬件工程师进入失业倒计时了……",
     "href": "https://www.xiaohongshu.com/explore/6af576b3000000001803bce3",
     "site": "小红书"
    },
    {
     "title": "转硬件的家人们...咱们也笑不出来了",
     "href": "https://www.xiaohongshu.com/explore/6aee017400000000090216df",
     "site": "小红书"
    },
    {
     "title": "月薪30k硬件测试，今天被优化了",
     "href": "https://www.xiaohongshu.com/explore/69dfc912000000002102e424",
     "site": "小红书"
    }
   ]
  },
  {
   "id": "platforms-hn",
   "title": "HN 首页：「你的注意力值 10 万美元」登顶，密码学联合声明紧随其后",
   "body": "Hacker News 首页（Algolia API，12 月 6 日约 10:42 SGT）：第一是《Your attention costs $100k》（1059 分、445 评论），作者扒出 X 上几条「自然爆红」的 AI 产品发布其实由营销机构 Doomers AI 组织，起价从 10 万美元涨到 20 万美元；第二是 Anthropic 与 OpenAI 的密码学联合声明（929 分、675 评论）；还有 OpenSSH 默认密钥改为 ECDSA P-384（560 分）、LessWrong 长文《Anthropic is not living up to its ideals》（300 分、197 评论）和《Yes, P-256 is probably cooked》（232 分）。对你的意义：第一条直接关系到你做 X 和小红书的增长判断，见选题 1。",
   "links": [
    {
     "title": "Your attention costs $100k",
     "href": "https://tornikeo.com/your-attention-costs-100k/",
     "site": "tornikeo.com",
     "date": "2026-12-05"
    },
    {
     "title": "HN 讨论（1059 分 / 445 评论）",
     "href": "https://news.ycombinator.com/item?id=50772169",
     "site": "Hacker News"
    },
    {
     "title": "Anthropic is not living up to its ideals",
     "href": "https://www.lesswrong.com/posts/Drj97tmuiWF3e9Xya/anthropic-is-not-living-up-to-its-ideals",
     "site": "LessWrong"
    }
   ]
  }
 ],
 "business": [
  {
   "id": "business-brazil-youtube",
   "title": "巴西法院判谷歌赔 200 万雷亚尔、关停 14 个 YouTube「AI 假医生」频道",
   "body": "据 LatinAmerican Post 报道，圣保罗法官 Andrea de Abreu 在 11 月 25 日作出、本周公开的判决中，命令谷歌支付 200 万雷亚尔（约 35 万美元）集体损害赔偿，并关停 14 个由虚构医生向老年人兜售「疗法」的 YouTube 频道；谷歌可以上诉。争议最后集中在 118 个网址：谷歌称已下架 94 个、10 个属于其他平台，剩下 14 个只停了广告收入，认为整频道下架等于审查，法官则认定是有组织的欺诈。巴西卫生部 1 月 1 日至 7 月 10 日识别出 97 个此类账号，非营利组织 CTRL+Z 统计 29 个葡语频道累计至少 7000 万次播放。对你的意义：AI 生成的「专家人设」开始被法院按欺诈追责，平台不能只靠「停广告」免责，这对做 AI 口播的账号也是合规边界【我的解读】。",
   "image": {
    "src": "asset:news-8",
    "ratio": "900/600",
    "alt": "手机上的 YouTube 应用",
    "credit": "LatinAmerican Post 原文配图（EFE）",
    "file": "news-8.jpg"
   },
   "links": [
    {
     "title": "Brazil Sends Google the Bill for YouTube's Fake AI Doctors",
     "href": "https://latinamericanpost.com/business-and-finance/brazil-sends-google-the-bill-for-youtubes-fake-ai-doctors",
     "site": "LatinAmerican Post",
     "date": "2026-12-05"
    },
    {
     "title": "HN 讨论",
     "href": "https://news.ycombinator.com/item?id=50777949",
     "site": "Hacker News"
    }
   ]
  }
 ],
 "politics": [
  {
   "id": "politics-f16-hormuz",
   "title": "美军 F-16 在霍尔木兹海峡附近坠毁，伊朗军方称是被另一架美机击落",
   "body": "半岛电视台 12 月 5 日综合报道：一架美国空军 F-16 周五在霍尔木兹海峡附近坠入伊朗水域，美军中央司令部称飞行员在阿曼海岸附近紧急弹射后获救、状况良好，原因正在调查。周六伊朗联合军事指挥部称，防空系统数据显示该机是被另一架美军 F-16 击中；伊朗梅尔通讯社此前称是伊朗防空击落，随后撤回。CBS 援引美国官员称可能是地对空导弹，《华尔街日报》称飞行员由一艘无人艇在不到一小时内救起。特朗普说「可能被击中，也可能是飞机本身的问题」。同日伊朗革命卫队海军称在海峡扣押一艘美国无人艇，英国军情六处负责人在多哈论坛警告局势可能重新升级为战争。影响：美伊冲突已进入第 10 个月，调查结论将决定美方是否调整海峡周边行动。",
   "image": {
    "src": "asset:news-4",
    "ratio": "1920/1440",
    "alt": "从阿曼穆桑达姆看到的霍尔木兹海峡船只（12 月 2 日）",
    "credit": "Al Jazeera 原文配图（Reuters）",
    "file": "news-4.jpg"
   },
   "links": [
    {
     "title": "US F-16 aircraft downed near Hormuz: What happened and how?",
     "href": "https://www.aljazeera.com/news/2026/12/5/us-f-16-aircraft-downed-near-hormuz-what-happened-and-how",
     "site": "Al Jazeera",
     "date": "2026-12-05"
    },
    {
     "title": "Downing of U.S. F-16 near Strait of Hormuz under investigation as possible friendly fire",
     "href": "https://www.cbsnews.com/news/f-16-downed-strait-of-hormuz-pilot-rescued-iran/",
     "site": "CBS News",
     "date": "2026-12-05"
    }
   ]
  },
  {
   "id": "politics-france-visas",
   "title": "法国宣布 2027 年把发给俄罗斯人的旅游签证减半，并收紧俄外交官在申根区内的行动",
   "body": "据《海峡时报》转发的法新社报道，法国外长巴罗 12 月 5 日在爱沙尼亚边境城市纳尔瓦表示，法国将在 2025 年到 2027 年间把发给俄罗斯人的旅游签证数量减半，并加强对俄外交官在申根区内行动的检查：俄外交官从法国前往其他申根国家须先获法方批准。2025 年法国向俄罗斯人发放了 169,061 份短期签证（含旅游、商务和探亲），外交部没有公布其中旅游签证的单独数字。连接纳尔瓦与俄罗斯的友谊桥已于 12 月 1 日关闭至少六个月。影响：波罗的海国家一直警告俄公民在申根区流动带来的破坏和混合攻击风险，法国此举是对它们的表态，可能推动欧盟层面进一步收紧。",
   "image": {
    "src": "asset:news-5",
    "ratio": "1200/630",
    "alt": "法国外长巴罗在爱沙尼亚探访北约驻军",
    "credit": "The Straits Times 原文配图（AFP）",
    "file": "news-5.jpg"
   },
   "links": [
    {
     "title": "France to halve tourist visas for Russians",
     "href": "https://www.straitstimes.com/world/europe/france-to-halve-number-of-tourist-visas-to-russians",
     "site": "The Straits Times（AFP）",
     "date": "2026-12-05"
    },
    {
     "title": "La France va baisser de 50% le nombre de visas touristiques octroyés aux ressortissants russes",
     "href": "https://www.franceinfo.fr/monde/russie/la-france-va-baisser-de-50-le-nombre-de-visas-touristiques-octroyes-aux-ressortissants-russes_8316204.html",
     "site": "franceinfo"
    }
   ]
  },
  {
   "id": "politics-reko-diq",
   "title": "巴基斯坦俾路支省 Reko Diq 铜金矿遭武装袭击，8 人遇难含 3 名外籍人员",
   "body": "BBC 报道，巴基斯坦政府称武装分子袭击了俾路支省的 Reko Diq 铜金矿项目，造成 3 名外国人（1 名澳大利亚人、2 名南非人）和 5 名巴基斯坦人死亡，另有 14 人受伤、一些人被扣为人质；救援行动中 7 名袭击者被击毙，1 名士兵死亡，矿区 1000 多名员工撤离。俾路支解放阵线（BLF）宣称负责，称扣押了 46 名人质。巴基斯坦指责印度支持袭击背后的网络，印度称指控「毫无根据」。与巴政府共同持有该矿的巴里克矿业称 4 名员工和 4 名承包商遇难，Reko Diq 全部作业暂停。影响：Reko Diq 是全球最大的未开发铜金矿之一，袭击直接打击巴基斯坦吸引外资开发资源的计划，也让印巴紧张再添变量。",
   "image": {
    "src": "asset:news-6",
    "ratio": "1024/576",
    "alt": "Reko Diq 矿区袭击相关画面",
    "credit": "BBC News 原文配图",
    "file": "news-6.png"
   },
   "links": [
    {
     "title": "Three foreigners among eight killed in militant attack on Pakistan mine",
     "href": "https://www.bbc.com/news/articles/cm782xw1dw56o",
     "site": "BBC News",
     "date": "2026-12-05"
    }
   ]
  }
 ],
 "world": [
  {
   "id": "world-fujian-tunnel",
   "title": "福建宁德高速隧道货车起火致 26 人死亡，国务院将直接督办调查",
   "body": "法新社 12 月 5 日援引央视报道：12 月 4 日晚约 11:50，沈海高速福建宁德段吉坑隧道内一辆重型半挂车起火，车辆和人员被困，大部分遇难者是半挂车后方一辆大巴上的乘客（大巴载有约 40 人），死亡人数 26 人，另有 10 人送医，多为吸入浓烟受伤。初步调查显示货车轮胎在距隧道出口约 600 米处起火，引燃车上的编织袋等塑料制品，司机把车头与挂车分离后驶离。火在 5 日凌晨 5:25 扑灭，货车和大巴司机等 5 人被警方控制。应急管理部要求开展「深入排查」，国务院将直接督办调查。法新社称这是近年全球死亡人数最多的公路隧道火灾。抖音热榜第 3 位「隧道内起火应该怎么办」就是由此而来。",
   "links": [
    {
     "title": "China tunnel fire kills 26, world's deadliest in years",
     "href": "https://www.afp.com/en/china-tunnel-fire-kills-26-worlds-deadliest-years",
     "site": "AFP",
     "date": "2026-12-05"
    }
   ]
  },
  {
   "id": "world-hasan-execution",
   "title": "美军以枪决方式处决 2009 年胡德堡枪击案凶手哈桑，为 1961 年以来美军首次执行死刑",
   "body": "BBC 报道，美国陆军 12 月 5 日在得克萨斯州胡德堡以枪决方式处决尼达尔·哈桑，他在 2009 年枪杀 13 名手无寸铁的军人、打伤 32 人。56 岁的哈桑当地时间 13:17 被宣布死亡；行刑队 14 人均为志愿者，4 人实弹、9 人空包弹。这是 1961 年以来美军首次执行死刑，也是 1945 年以来美军首次枪决；最高法院在行刑前几分钟驳回了他的最后暂缓请求。55 名受害者及家属在场见证，媒体只有路透社和福克斯新闻各 1 名记者。特朗普政府此前称会直播行刑，后在批评声中取消。影响：军事死刑在美国重新启用，相关的「指挥影响」和死刑存废争议还会延续。",
   "image": {
    "src": "asset:news-7",
    "ratio": "1024/576",
    "alt": "胡德堡枪击案相关画面",
    "credit": "BBC News 原文配图（Reuters）",
    "file": "news-7.jpg"
   },
   "links": [
    {
     "title": "US military executes Fort Hood attacker by firing squad",
     "href": "https://www.bbc.com/news/articles/cv8e0507432jo",
     "site": "BBC News",
     "date": "2026-12-05"
    }
   ]
  }
 ],
 "videos": [
  {
   "title": "你刷到的「AI 爆款发布」，可能是花 20 万美元买的",
   "detail": "切入点：HN 今天第一的《Your attention costs $100k》（1059 分、445 条评论，12 月 5 日）：作者发现 X 上几条看起来自然爆红的 AI 产品发布，都列在营销机构 Doomers AI 的客户案例里，起价已从 10 万美元涨到 20 万美元。热点来源：tornikeo.com 原文、HN 首页。评论区在吵什么：HN 上在讨论付费推广和「自然热度」的边界，以及 X 的排序机制是否鼓励这种玩法；国内讨论未核实。戳中的痛点：做内容的人「为什么我的东西没人看」的挫败感，以及普通人分不清 AI 新品是真火还是买来的。和 AI 交叉：AI 创业公司融资和发布节奏越来越依赖社交平台的第一小时热度。你的视角：你自己在 X、小红书、抖音都做账号，可以讲清楚「首小时互动决定推荐」这套机制，并给出看懂一条爆款发布的三个检查点（是否标注付费合作、转发账号是否集中在同一小时、是否有一个可核验的单一卖点）。关键数字：起价 10 万 → 20 万美元；技术博主每千次浏览 40–50 美元；首小时投放给 80–100 个账号；HN 1059 分。结构：1）开场：你以为的「爆红」是排期好的 2）一次付费发布怎么运作：选卖点、订博主、分角度、压在一小时内 3）为什么 X 的排序让这招有效 4）普通人怎么识别 5）对创作者：没火不一定是内容不好，但也别去买"
  },
  {
   "title": "AI 自己画电路板了，硬件工程师真要失业？先看清 Anthropic 原文说了什么",
   "detail": "切入点：小红书发现页「硬件工程师进入失业倒计时了……」1040 赞、507 条评论，高赞评论「评论区好像以前的计算机的评论区」（176 赞）；相关笔记「转硬件的家人们...咱们也笑不出来了」766 赞。热点来源：小红书笔记（11 月 12 日发布，今天仍在发现页，不是 1–3 天内的新热点，时效性偏弱）；Anthropic 11 月 9 日研究文章。评论区在吵什么：一派认为老手被放大、初级岗位危险（165 赞），另一派认为硬件大部分时间在调试、协调和担责，「ai背不了锅」（68 赞）；海外同一话题的讨论热度今天没有核实。戳中的痛点：理工科就业焦虑，尤其是刚拿到硬件 offer 的应届生。和 AI 交叉：Anthropic 让 Claude Fable 5.2 从需求到原理图、布局布线、外壳和固件完整设计了三个设备，Diode 的工程师按 Claude 指示组装，电路没改就能工作。你的视角：做机器人硬件和研究的人最清楚「原型能用」和「能量产」之间的距离，可以拿原文自己写的局限来讲：没做电气验证、天线调试、热测试和认证，也不是为量产设计的；Anthropic 和 Diode 有商业合作。关键数字：3 个设备；扬声器电话的板子是 4 层铜（笔记说 6 层，与原文不符）；笔记 1040 赞、507 评。结构：1）开场：一条让硬件人睡不着的笔记 2）Anthropic 到底做了什么：三个设备、从需求到固件 3）原文自己承认的边界 4）评论区两派各说对了什么 5）初级工程师现在该补什么：调试、验证、和 AI 协作的流程"
  }
 ],
 "sources": [
  "https://arxiv.org/list/cs.RO/new",
  "https://arxiv.org/abs/2212.06817",
  "https://arxiv.org/html/2212.06817v2",
  "https://arxiv.org/html/2310.08864",
  "https://arxiv.org/html/2405.05941",
  "https://arxiv.org/html/2405.12213",
  "https://arxiv.org/html/2612.06252v1",
  "https://arxiv.org/html/2612.05956v1",
  "https://arxiv.org/html/2612.05026v1",
  "https://arxiv.org/html/2612.02442v1",
  "https://arxiv.org/html/2611.34821v1",
  "https://arxiv.org/html/2611.37452v1",
  "https://arxiv.org/html/2611.36826v1",
  "https://huggingface.co/papers",
  "https://aihot.news/",
  "https://hn.algolia.com/api/v1/search?tags=front_page",
  "https://www.anthropic.com/news/joint-statement-cryptography",
  "https://www.anthropic.com/research/claude-electronics-design",
  "https://theroboticsmedia.com/article/horizon-robotics-loft-holobrain-holomotion-2-foundation-models",
  "https://autonews.gasgoo.com/articles/news/horizon-robotics-launches-trio-of-foundational-models-equipping-robots-with-eyes-brain-and-cerebellum-2128890409241477121",
  "https://theroboticsmedia.com/article/humanoid-robot-shipments-q3-2026-counterpoint-agibot-unitree",
  "https://theroboticsmedia.com/article/changhong-honghu-humanoid-robot-home",
  "https://tornikeo.com/your-attention-costs-100k/",
  "https://latinamericanpost.com/business-and-finance/brazil-sends-google-the-bill-for-youtubes-fake-ai-doctors",
  "https://www.aljazeera.com/news/2026/12/5/us-f-16-aircraft-downed-near-hormuz-what-happened-and-how",
  "https://www.cbsnews.com/news/f-16-downed-strait-of-hormuz-pilot-rescued-iran/",
  "https://www.straitstimes.com/world/europe/france-to-halve-number-of-tourist-visas-to-russians",
  "https://www.bbc.com/news/articles/cm782xw1dw56o",
  "https://www.bbc.com/news/articles/cv8e0507432jo",
  "https://www.afp.com/en/china-tunnel-fire-kills-26-worlds-deadliest-years",
  "https://en.wikipedia.org/wiki/Portal:Current_events/December_2026",
  "https://www.xiaohongshu.com/explore/6af576b3000000001803bce3",
  "https://tophub.today/"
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
