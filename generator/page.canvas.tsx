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
 "issueDate": "2026-12-10",
 "dateLabel": "2026年12月10日（星期四）",
 "weekday": "星期四",
 "timezone": "新加坡时间（Asia/Singapore，UTC+8）",
 "window": "新闻覆盖新加坡时间 12 月 9 日上午约 10:30 至 12 月 10 日上午约 11:15，入选条目都点开了原始报道或官方发布。AI 线索来自 aihot.news（API，24 小时窗口）、HN 首页（约 10:50）和网页搜索；美联社和路透原文对抓取返回验证页或空页，未采用，美国国会一条改用众议院拨款委员会新闻稿和 Courthouse News。论文部分：arXiv cs.RO 12 月 9 日（周三）新批次（周四批次抓取时尚未发布），三篇泛读逐篇读了 HTML 全文；精读 GR00T N1 读 v2 HTML 全文和附录，并打开 DreamGen、EgoScale、MimicGen、LAPA 和 GR00T 2 白皮书核对图谱的边。平台：抖音热榜来自聚合页今日热榜（约 10:36）；小红书网页端没有热搜榜，用推荐流和站内搜索打开的笔记（约 10:35–10:55，只读）。",
 "focus": "今天的论文围绕「人形全身任务到底有多难」和「robot-use agent 的 harness 能不能自己进化」。精读 GR00T N1：冻结的 Eagle-2 加按本体拆开的 flow-matching DiT，平均优势主要来自与预训练最近的 GR-1 任务，数据金字塔四层各自贡献多少论文没有回答。泛读里 HumanoidDojo 用 SONIC 做底层、40 个任务最好也只有 30.8%，Robota-RSI 不训权重只改 harness 把 Opus 5.5 从 9.1% 拉到 49.4%，Motion Atlas 主张按「预测的执行结果」选指令。AI 动态看 Skild AI 的真机 RL 后训练和 World Mechanics 的物理 AI 可解释性融资。",
 "cover": {
  "src": "asset:paper-2",
  "ratio": "4800/2772",
  "alt": "HumanoidDojo 总览（arXiv:2612.11989 Figure 1）：公寓、办公室、零售、工业四个仿真环境里的 40 个人形 loco-manipulation 任务，加上灵巧手、触觉和真机子集",
  "credit": "arXiv:2612.11989 Figure 1（HTML 全文原图）",
  "file": "paper-2.jpg"
 },
 "highlights": [
  {
   "lead": "1",
   "title": "精读 GR00T N1：双系统人形 VLA 的结构，和「数据金字塔」没回答的问题",
   "detail": "100 条示教平均 45.0% 对 Diffusion Policy 33.4%，差距集中在 GR-1（50.0 对 32.7）；真机 10% 数据 42.6% 接近基线全量 46.4%（Table 2、Table 3）。",
   "meta": "arXiv:2503.14734",
   "target": "paper-gr00t-n1"
  },
  {
   "lead": "2",
   "title": "HumanoidDojo：SONIC 底层上的 40 个全身任务，最好的策略平均 30.8%",
   "detail": "Xiaomi-Robotics-1 30.8%、Fast-WAM 27.0%、π0.5 21.5%、GR00T N1.7 1.9%；耦合 loco-manipulation 一档几乎全为 0（Table 1、Table 2）。",
   "meta": "arXiv:2612.11989",
   "target": "paper-humanoiddojo"
  },
  {
   "lead": "3",
   "title": "Robota-RSI：权重不动，让编码 agent 改 harness",
   "detail": "RoboDojo 34 个配置 Opus 5.5 9.1%→49.4%，直接迁移给 GPT-6.2 Astra 40.0%→65.3%；全部来自仿真（Table 1、Table 4）。",
   "meta": "arXiv:2612.13193",
   "target": "paper-robota-rsi"
  },
  {
   "lead": "4",
   "title": "Skild AI FlowDPG：真机 RL 后训练，AirPods 组装 64%→92%",
   "detail": "两台 Franka 一小时不间断装 25 个耳机盒；离线 RL 88%、在线 RL 92%，不用 DAgger 人工纠偏数据（官方博客）。",
   "meta": "Skild AI",
   "target": "labs-skild-flowdpg"
  }
 ],
 "callout": "和你最相关：HumanoidDojo 值得升级精读。它的底层控制器就是 SONIC，而且把任务按「基础 / 扩展 / 耦合」分档，耦合一档（必须边走边操作）里 6 个微调策略在办公室环境的成功率全是 0、进度分却还有 12–30（Table 2），正好能拆出全身协调卡在哪个阶段。精读的 GR00T N1 给你一个对照：它自己在局限里写只做短时域桌面操作，后续版本 GR00T N1.7 在 HumanoidDojo 上平均 1.9%；而 Figure 11 那个「后训练丢掉换手能力」的探针，可以直接搬到你的人形后训练评测里。",
 "papersIntro": "今天的泛读从 arXiv cs.RO 12 月 9 日（周三）新批次里选了 3 篇，首屏按四问写：研究什么、改了什么、关键结果和条件、对你的阅读价值。精读按精读计划表走具身线的 GR00T N1，围绕两个问题：图像、指令和关节状态怎样变成 16 步动作块，以及数据金字塔四层各自的贡献。",
 "papersNote": "同批次里还看了 FlashRUA（arXiv:2612.13580）：单一作者，LIBERO 只测 10 个任务、每任务 1 次试验，证据不够，未选入。",
 "papers": [
  {
   "id": "paper-gr00t-n1",
   "deepRead": true,
   "onDemand": false,
   "short": "GR00T N1：双系统人形 VLA 和「数据金字塔」",
   "title": "GR00T N1: An Open Foundation Model for Generalist Humanoid Robots",
   "orgs": "NVIDIA（署名 NVIDIA，附录列出核心贡献者；Research Leads 为 Linxi \"Jim\" Fan、Yuke Zhu）",
   "body": "今天精读具身线的 GR00T N1（NVIDIA，2.2B 参数的人形 VLA）。只讲两件事：一张图、一句指令和关节状态怎样经过冻结的 Eagle-2 和按本体拆开的 flow-matching DiT 变成 16 步动作块；以及「数据金字塔」四层数据各自贡献了多少，论文的表能回答哪些、不能回答哪些。",
   "tags": [
    "VLA",
    "humanoid",
    "flow matching",
    "synthetic data"
   ],
   "image": {
    "src": "asset:paper-1",
    "ratio": "2029/1052",
    "alt": "GR00T N1 模型结构（arXiv:2503.14734 Figure 3）：左上一张图像经 Vision Encoder、一句指令经 Text Tokenizer 进入冻结的 Eagle-2 VLM；机器人状态 q_t 经 State Encoder、加噪的动作块 a_t…a_{t+H−1} 经 Action Encoder（绿色为按本体区分的模块）；它们进入 N 层 DiT 块（交替的 Cross-Attention 读 VLM 特征、Self-Attention 处理状态与动作 token），再经 Action Decoder 输出动作，K 次迭代后送给人形机器人执行",
    "credit": "arXiv:2503.14734 Figure 3（HTML 全文原图）",
    "file": "paper-1.png"
   },
   "images": [
    {
     "src": "asset:paper-1",
     "ratio": "2029/1052",
     "alt": "GR00T N1 模型结构（arXiv:2503.14734 Figure 3）：左上一张图像经 Vision Encoder、一句指令经 Text Tokenizer 进入冻结的 Eagle-2 VLM；机器人状态 q_t 经 State Encoder、加噪的动作块 a_t…a_{t+H−1} 经 Action Encoder（绿色为按本体区分的模块）；它们进入 N 层 DiT 块（交替的 Cross-Attention 读 VLM 特征、Self-Attention 处理状态与动作 token），再经 Action Decoder 输出动作，K 次迭代后送给人形机器人执行",
     "credit": "arXiv:2503.14734 Figure 3（HTML 全文原图）",
     "file": "paper-1.png"
    },
    {
     "src": "asset:paper-1b",
     "ratio": "2032/1256",
     "alt": "GR00T N1 的数据金字塔（arXiv:2503.14734 Figure 1）：底层是网页数据和人类视频（量大、与机器人本体最远），中层是仿真数据和用视频生成模型做出的神经轨迹，顶层是真机数据（量最少、与本体最近）",
     "credit": "arXiv:2503.14734 Figure 1（HTML 全文原图）",
     "file": "paper-1b.png"
    },
    {
     "src": "asset:paper-5",
     "ratio": "1520/229",
     "alt": "预训练模型的双手交接（arXiv:2503.14734 Figure 11）：指令「Pick up red apple and place it into the basket」，苹果放在两只手的左边；六帧中左手抓起苹果、递给右手，右手放进篮子",
     "credit": "arXiv:2503.14734 Figure 11（HTML 全文原图）",
     "file": "paper-5.png"
    },
    {
     "src": "asset:paper-6",
     "ratio": "1200/1440",
     "alt": "神经轨迹示例（arXiv:2503.14734 Figure 5）：用微调过的图生视频模型，从真实初始帧出发、换一句新指令生成的 GR-1 机器人操作视频序列",
     "credit": "arXiv:2503.14734 Figure 5（HTML 全文原图）",
     "file": "paper-6.png"
    }
   ],
   "links": [
    {
     "title": "arXiv:2503.14734",
     "href": "https://arxiv.org/abs/2503.14734",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文（v2）",
     "href": "https://arxiv.org/html/2503.14734v2",
     "site": "arXiv"
    },
    {
     "title": "代码与权重（Isaac-GR00T）",
     "href": "https://github.com/NVIDIA/Isaac-GR00T",
     "site": "GitHub"
    }
   ],
   "deep": {
    "scope": "材料范围：arXiv:2503.14734 v2 HTML 全文（Sec. 1–6、Figure 1–12、Table 1–5）和附录（Table 6 训练超参、Table 7 预训练数据统计、神经轨迹与 DexMimicGen 生成细节）。图谱的边另外打开核对了 DreamGen（arXiv:2505.12705）Sec. 2.3 与 Table 1、EgoScale（arXiv:2602.16710）Sec. 2.3、MimicGen 与 LAPA 的摘要页，以及 NVIDIA GR00T 2 白皮书 PDF。没有跑代码，也没有复现。",
    "twoThings": [
     "一张 224×224 的图、一句指令和人形的关节状态进来，怎样在 2.2B 参数里变成 120 Hz 的 16 步动作块？哪部分照搬 π0、ACT 和 LAPA，哪部分是 GR00T N1 为「多种本体混在一起训」专门加的？",
     "「数据金字塔」里四类数据（真机 3,288.8 小时、人类视频 2,517.0 小时、仿真 1,742.6 小时、神经轨迹 827.3 小时）到底各贡献了多少？论文里有哪些表能回答这个问题，哪些不能？"
    ],
    "opening": [
     "2025 年初的通用操作策略大多在机械臂数据上训练：π0 用 flow matching 输出动作块，OpenVLA 把动作离散成 token，Open X-Embodiment 汇集了几十种单臂和双臂数据。人形机器人的问题更尖锐：真机遥操作数据少（GR00T 团队自己采的 GR-1 数据只有 88.4 小时，Table 7），而且每家人形的关节数、手型和相机位置都不同，数据彼此成了「孤岛」（Sec. 1）。",
     "作者押的注是：把网页数据、人类第一人称视频、仿真轨迹、视频生成模型「做出来」的神经轨迹和真机数据摆成一座金字塔，用潜在动作（latent action）和逆动力学模型（IDM）给没有动作的视频补上伪动作，再用一个双系统 VLA（VLM 当 System 2、扩散 Transformer 当 System 1）加按本体区分的输入输出层统一训练。如果押注成立，应该看到：同样 100 条示教时它在三套仿真基准上都好于从头训练的 Diffusion Policy；真机上只用 10% 数据也接近基线用全量数据的水平；加入神经轨迹后有可量化的增益。"
    ],
    "method": [
     {
      "q": "图像、指令和关节状态进来，到 16 步动作出去，中间经过了哪些模块？",
      "blocks": [
       {
        "figure": {
         "img": {
          "src": "asset:paper-1",
          "ratio": "2029/1052",
          "alt": "GR00T N1 模型结构（arXiv:2503.14734 Figure 3）：左上一张图像经 Vision Encoder、一句指令经 Text Tokenizer 进入冻结的 Eagle-2 VLM；机器人状态 q_t 经 State Encoder、加噪的动作块 a_t…a_{t+H−1} 经 Action Encoder（绿色为按本体区分的模块）；它们进入 N 层 DiT 块（交替的 Cross-Attention 读 VLM 特征、Self-Attention 处理状态与动作 token），再经 Action Decoder 输出动作，K 次迭代后送给人形机器人执行",
          "credit": "arXiv:2503.14734 Figure 3（HTML 全文原图）",
          "file": "paper-1.png"
         },
         "read": "怎么读这张图：分上下两层读。上层是 System 2：图像和指令进 Eagle-2 VLM，右上的雪花表示预训练后冻结（附录 Table 6 细化为文本部分冻结、视觉编码器仍训练）。下层是 System 1：绿色的 State Encoder、Action Encoder、Action Decoder 是按本体各自一套的 MLP，中间灰色的 DiT 块在所有本体之间共享。两层之间只有一条线：VLM 的特征通过 Cross-Attention 进入 DiT。底部虚线的「K iterations」是 flow matching 的积分步数，K=4。"
        }
       },
       {
        "steps": [
         {
          "k": "视觉与语言（System 2）",
          "v": "【原文结果】VLM 是 NVIDIA 的 Eagle-2，由 SmolLM2 语言模型和 SigLIP-2 图像编码器组成；图像按 224×224 编码，经 pixel shuffle 后每帧 64 个 token（Sec. 2.1）。【原文结果】取的不是最后一层，而是 LLM 第 12 层的中间特征，作者称这样推理更快、下游成功率也更高。在 L40 上 System 2 约 10 Hz。"
         },
         {
          "k": "按本体区分的编码器",
          "v": "【原文结果】每种本体有自己的 MLP，把不同维度的状态和动作投到同一个嵌入维度；动作编码器同时编码扩散时间步（Sec. 2.1）。这是它能把 GR-1 人形、单臂、双臂和「LAPA 潜在动作」放进同一个模型训练的关键接口。"
         },
         {
          "k": "动作生成（System 1）",
          "v": "【原文结果】DiT 交替使用自注意力（状态与加噪动作 token 之间）和交叉注意力（读 VLM 特征），用 flow matching 训练；动作块长度 H=16，写明「as in Zhao et al. 2023」（即 ACT）；训练时时间步 τ 按 Beta 分布采样，写明「as in Black et al. 2024」（即 π0）。推理用 K=4 步前向 Euler 积分，在 L40 上生成一个 16 步动作块约 63.9 ms，动作以 120 Hz 输出（Sec. 2.1）。"
         },
         {
          "k": "规模与训练",
          "v": "【原文结果】GR00T-N1-2B 共 2.2B 参数，其中 VLM 1.34B（Sec. 2.1）。预训练约 5 万个 H100 GPU 小时，batch 16,384、20 万步；后训练 batch 128 或 1024、2 万到 6 万步（Sec. 3.1、附录 Table 6）。预训练还加了一个辅助的物体检测损失，用 OWL-v2 给出的目标框监督（Sec. 2.3）。"
         }
        ]
       },
       {
        "p": "【我的解读】和 π0 比，结构上最大的差别不在 flow matching 本身，而在两点：一是 VLM 和动作模块之间只通过交叉注意力连接、VLM 的语言部分冻结，π0 则是 VLM 与 action expert 在同一个 Transformer 里做注意力混合；二是状态和动作的输入输出层按本体拆开，共享的只有中间的 DiT。这个拆法让新本体只需要加一对 MLP，但论文没有做「共享 vs 拆开」的对照，所以它对跨本体迁移有多大帮助，原文没有回答。"
       }
      ]
     },
     {
      "q": "没有动作标签的人类视频和生成视频，怎样变成能训练动作模块的数据？",
      "blocks": [
       {
        "figure": {
         "img": {
          "src": "asset:paper-1b",
          "ratio": "2032/1256",
          "alt": "GR00T N1 的数据金字塔（arXiv:2503.14734 Figure 1）：底层是网页数据和人类视频（量大、与机器人本体最远），中层是仿真数据和用视频生成模型做出的神经轨迹，顶层是真机数据（量最少、与本体最近）",
          "credit": "arXiv:2503.14734 Figure 1（HTML 全文原图）",
          "file": "paper-1b.png"
         },
         "read": "怎么读这张图：从下往上，数据量递减、与机器人本体的距离递近。GR00T N1 的贡献主要在中间一层：用仿真（DexMimicGen）和视频生成（神经轨迹）去「填」顶层真机数据和底层人类视频之间的缺口。看图时对照附录 Table 7 的小时数：底层人类视频 2,517.0 小时，中层仿真 1,742.6 小时加神经轨迹 827.3 小时，顶层真机 3,288.8 小时（其中 Agibot-Alpha 一家就有 1,979.4 小时）。"
        }
       },
       {
        "steps": [
         {
          "k": "潜在动作（LAPA）",
          "v": "【原文结果】在视频帧对上训练 VQ-VAE：编码器看当前帧和未来帧，输出潜在动作；解码器用当前帧加潜在动作重建未来帧。预训练时把编码器输出的连续嵌入当动作目标，整套潜在动作被当作一种单独的「LAPA 本体」（Sec. 2.2，引 Ye et al. 2025）。人类视频全部走这条路。"
         },
         {
          "k": "神经轨迹",
          "v": "【原文结果】在 88 小时内部遥操作数据上用 LoRA 微调 WAN2.1-I2V-14B，从真实初始帧出发、换一句新指令生成视频，共约 827 小时、约 30 万条轨迹；生成 1 秒视频在 L40 上要 2 分钟，总计约 10.5 万 L40 GPU 小时。再用多模态 LLM 过滤不符合指令的视频并重写描述，动作由 IDM 或 LAPA 补标（Sec. 2.2、Sec. 3.2）。"
         },
         {
          "k": "仿真轨迹",
          "v": "【原文结果】用 DexMimicGen 从少量人工示教自动扩增：预训练用了 54 万条（每对容器 1 万条），共生成 78 万条、约 6,500 小时，用时 11 小时（Sec. 3.2）。"
         }
        ]
       },
       {
        "p": "【作者解释】作者把这三条路线看作同一件事：把数据金字塔中间层填厚，让模型在不增加真机遥操作的情况下见到更多「指令 × 场景 × 动作」的组合。【待验证】预训练数据里四类数据的配比和采样权重，正文和附录都没有给出具体数值，所以无法从论文判断哪一层对最终成功率贡献最大。"
       }
      ]
     }
    ],
    "experiments": [
     {
      "title": "实验一：100 条示教时，三套仿真基准上是否都好于从头训练？",
      "question": "GR00T N1 的预训练换来的，是每个基准都涨，还是集中在跟预训练数据最像的 GR-1 任务上？",
      "setup": "Sec. 4.3 与 Table 2、附录 Table 4：RoboCasa（24 个厨房任务，单臂 Franka）、DexMimicGen 跨本体套件（9 个任务，含双臂 Panda 和 GR-1）、GR-1 Tabletop（24 个任务）。每个任务 100 条示教，每个设置 100 次试验，取最后 5 个 checkpoint 中的最高分（Sec. 4.2，沿用 RoboCasa 协议）。基线 BC-Transformer 和 Diffusion Policy 都是从头训练。",
      "observed": "【原文结果】平均成功率 BC-Transformer 26.4%、Diffusion Policy 33.4%、GR00T-N1-2B 45.0%；分基准看，GR-1 上 50.0% 对 32.7%，差距最大，RoboCasa 上 32.1% 对 25.6%，只高 6.5 个点（Table 2）。Table 4 的数据量曲线：300 条示教时 RoboCasa 49.6 对 43.2，GR-1 49.3 对 40.4。",
      "verdict": "差距主要在 GR-1 人形任务上，那正是预训练里有 1,742.6 小时同类仿真数据的场景；在与预训练分布较远的 RoboCasa 上提升小得多。「平均高 11.6 个点」这个说法把两种情况混在了一起。",
      "lookAgain": "【原文结果】Table 4 里 100 条示教时 DexMG 平均 GR00T 58.5、Diffusion Policy 46.9，与 Table 2 的 66.5、56.1 对不上，论文没有解释。逐任务也有反常：Box Cleanup 100 条示教 29.4，低于 30 条时的 33.3；Lift Tray 100 条 77.5，高于 300 条的 65.7（Table 4）。【我的解读】「取最后 5 个 checkpoint 的最高分」会放大单次波动，这些反常说明单个格子的差距里噪声不小。",
      "table": {
       "caption": "Table 2：三套仿真基准平均成功率（每任务 100 条示教）",
       "source": "照 arXiv:2503.14734 Table 2 抄录；平均按任务数加权（24 + 9 + 24 = 57 个任务）",
       "columns": [
        "方法",
        "RoboCasa",
        "DexMG",
        "GR-1",
        "平均"
       ],
       "rows": [
        [
         "BC Transformer",
         "26.3%",
         "53.9%",
         "16.1%",
         "26.4%"
        ],
        [
         "Diffusion Policy",
         "25.6%",
         "56.1%",
         "32.7%",
         "33.4%"
        ],
        [
         "GR00T-N1-2B",
         "32.1%",
         "66.5%",
         "50.0%",
         "45.0%"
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
      "read": "怎么读这张表：先看 GR-1 列，50.0 对 32.7，这是最大的差距；再看 RoboCasa 列，只差 6.5 个点。最后一列平均是按任务数加权的，所以 9 个任务的 DexMG 权重很小。第二眼去对附录 Table 4：同一设置下 DexMG 的数字变成 58.5 和 46.9，表间不一致要记在心里。"
     },
     {
      "title": "实验二：真机 GR-1 上，只用 10% 数据能追上基线的全量吗？",
      "question": "「低数据也能学会」这句话在哪些真机任务上成立，在哪些任务上不成立？",
      "setup": "Sec. 4.4 与 Table 3、附录 Table 5：GR-1 人形，四类任务（Pick-and-Place、Articulated、Industrial、Coordination），每任务 10 次试验、按阶段给部分分（Machinery Packing 只做 5 次，按 30 秒内放进箱子的零件数计分）。比较全量数据和 10% 子采样数据，基线是从头训练的 Diffusion Policy。",
      "observed": "【原文结果】平均成功率：Diffusion Policy 10% 数据 10.2%、全量 46.4%；GR00T 10% 数据 42.6%、全量 76.8%（Table 3）。分任务看，10% 数据的 GR00T 在 Machinery Packing 上 8.0% 低于同为 10% 的 Diffusion Policy 20.0%；Cylinder Handover 20.0%，远低于全量 Diffusion Policy 的 76.5%（Table 5）。",
      "verdict": "「10% 数据接近基线全量」在平均意义上成立（42.6 对 46.4），优势集中在抓放和铰接物体；工业类精细任务上低数据的 GR00T 并不占优。每格 10 次、部分计分，单任务差 10–20 个点可能就是一两次试验。",
      "lookAgain": "【原文结果】Dark Cabinet 上 GR00T 10% 数据 86.6%，反而高于全量的 69.7%；Wooden Chest 也是 72.9% 对 63.2%（Table 5）。【我的解读】这类「数据更少反而更好」的格子，加上每格只有 10 次，提示真机表里的单任务数字不宜过度解读，应主要看四类平均。",
      "table": {
       "caption": "Table 3：真机 GR-1 四类任务平均成功率",
       "source": "照 arXiv:2503.14734 Table 3 抄录；每任务 10 次试验（Machinery Packing 5 次），部分计分",
       "columns": [
        "方法",
        "Pick-and-Place",
        "Articulated",
        "Industrial",
        "Coordination",
        "平均"
       ],
       "rows": [
        [
         "Diffusion Policy（10% 数据）",
         "3.0%",
         "14.3%",
         "6.7%",
         "27.5%",
         "10.2%"
        ],
        [
         "Diffusion Policy（全量）",
         "36.0%",
         "38.6%",
         "61.0%",
         "62.5%",
         "46.4%"
        ],
        [
         "GR00T-N1-2B（10% 数据）",
         "35.0%",
         "62.0%",
         "31.0%",
         "50.0%",
         "42.6%"
        ],
        [
         "GR00T-N1-2B（全量）",
         "82.0%",
         "70.9%",
         "70.0%",
         "82.5%",
         "76.8%"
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
      "read": "怎么读这张表：先比第二行和第三行，这是「低数据 GR00T 对全量基线」：Pick-and-Place 和 Articulated 上 GR00T 更高，Industrial 上 31.0 远低于 61.0。再比最后两行，全量时四类都领先。Industrial 这一列是需要精细接触的任务，预训练在这里帮得最少。"
     },
     {
      "title": "实验三：神经轨迹和潜在动作，到底带来多少增益？",
      "question": "视频生成模型做出来的「假数据」能不能当真数据用？伪动作用 LAPA 还是 IDM 标更好？",
      "setup": "Sec. 4.4「Post-training w/ Neural Trajectories」与 Figure 9：RoboCasa 三个数据量（每任务 30、100、300 条），每任务加 3,000 条神经轨迹联合训练；真机只做 10% 数据的低数据设置，8 个任务（Pick-and-Place 见过的物体和 Industrial），每任务加 100 条神经轨迹。",
      "observed": "【原文结果】RoboCasa 上联合训练平均提升 +4.2、+8.8、+6.8 个点（30、100、300 条），真机 8 个任务平均 +5.8 个点（Sec. 4.4）。LAPA 标注只在 30 条的低数据设置略好于 IDM，数据量到 100、300 条时 IDM 拉开差距；真机只用了 IDM 标注。",
      "verdict": "神经轨迹在这几组设置里都有正增益，量级是 4–9 个点；但只在 RoboCasa 单一基准和真机低数据设置上测过，没有在 GR-1 仿真套件或真机全量数据上测，也没有给出单次试验的方差。",
      "lookAgain": "【作者解释】IDM 随数据增多更准，所以伪动作和真实动作越接近、正迁移越强（Sec. 4.4）。【我的解读】这说明神经轨迹的价值取决于补标动作的质量，而 IDM 本身要用真机数据训练，它更像「放大已有真机数据」，不是替代真机数据。",
      "figure": {
       "img": {
        "src": "asset:paper-6",
        "ratio": "1200/1440",
        "alt": "神经轨迹示例（arXiv:2503.14734 Figure 5）：用微调过的图生视频模型，从真实初始帧出发、换一句新指令生成的 GR-1 机器人操作视频序列",
        "credit": "arXiv:2503.14734 Figure 5（HTML 全文原图）",
        "file": "paper-6.png"
       },
       "read": "怎么读这张图：每一行是同一个真实初始帧、换一句新指令后生成的一段视频。看手和物体的接触：生成视频里物体能被拿起、放下，但动作是 IDM 事后反推的，图里看不出接触力和抓取是否物理可行，这正是 Sec. 4.6 局限里说的「遵守物理规律」的难点。"
      }
     }
    ],
    "failure": {
     "title": "失败与边界：后训练把预训练学会的「左手递右手」丢掉了",
     "task": "真机 GR-1，指令「Pick up the red apple and place it in the basket」（后训练基准里的任务之一），但故意把苹果放在两只手的左边，右手够不到（Sec. 4.5、Figure 11）。",
     "right": "【原文结果】只预训练、没有后训练的 GR00T-N1-2B 用左手抓起苹果、交给右手、再放进篮子，动作更抖但完成了（Figure 11）。同样的预训练模型在两个专门设计的真机泛化任务上分别成功 11.5/15（76.6%，左手递右手放上货架）和 11/15（73.3%，新物体放进没见过的容器）（Sec. 4.3）。",
     "wrong": "【原文结果】在这个场景下，后训练过的模型失败（Sec. 4.5）。论文没有给出这一场景的试验次数和成功率，只有定性描述。",
     "cause": "【作者解释】后训练数据全部只用右手，没有任何换手动作，所以后训练后的策略失去了这个能力（Sec. 4.5）。【我的解读】这是「后训练遗忘」的一个具体实例：预训练里学到的双手协调，在窄分布的单任务后训练后被覆盖。论文没有测试混入少量预训练数据或冻结更多层能否保住这一能力。【待验证】在你的人形 loco-manipulation 上，后训练若只用单一走位和单手示教，预训练里的全身协调是否同样会丢，可以用同一个「故意放到另一侧」的探针来测。",
     "lesson": "这个案例帮你区分两种泛化：一种是后训练基准上的成功率（Table 3 里 76.8%），一种是预训练带来的、基准里没测的行为（换手、新物体）。后训练分数高并不代表后者还在；评测时要专门设计偏离后训练分布的探针任务。",
     "figure": {
      "img": {
       "src": "asset:paper-5",
       "ratio": "1520/229",
       "alt": "预训练模型的双手交接（arXiv:2503.14734 Figure 11）：指令「Pick up red apple and place it into the basket」，苹果放在两只手的左边；六帧中左手抓起苹果、递给右手，右手放进篮子",
       "credit": "arXiv:2503.14734 Figure 11（HTML 全文原图）",
       "file": "paper-5.png"
      },
      "read": "怎么读这张图：从左往右六帧。第 2 帧左手抓起苹果，第 3–4 帧双手在身体中线附近交接，第 5 帧右手把苹果放进篮子。这是预训练模型的表现；后训练模型在同一摆放下失败，图里没有给出。"
     }
    },
    "takeaways": [
     "GR00T N1 的结构可以概括为「冻结语言部分的 VLM 第 12 层特征 + 按本体拆开输入输出的 flow-matching DiT」：动作块 H=16 沿用 ACT、时间步 Beta 采样沿用 π0、K=4 步积分约 63.9 ms 一块；真正新的接口是用 MLP 按本体拆开状态和动作，再把 LAPA 潜在动作当作一种额外的本体。",
     "数据金字塔的效果在论文里只被部分量化：预训练整体的效果有 Table 2、3 的对照，神经轨迹有 +4.2 到 +8.8 个点的消融（Figure 9），但真机、人类视频、仿真三层各自贡献多少、配比怎么定，没有任何去掉某一层的对照；平均优势主要来自与预训练分布最近的 GR-1 任务。"
    ],
    "lookHere": "去看附录 Table 4 的 DexMimicGen 九个任务，把 100 条示教那一列和 Table 2 的 DexMG 列对照（58.5 对 66.5）。带着这个问题：两张表用的是不是同一批 checkpoint 或同一种取最高分的方式？如果不是，「100 条示教时全面领先」这句话还剩多少。",
    "research": "【我的解读】和你的人形 loco-manipulation 直接相关的有三点。第一，GR00T N1 的局限写明只做短时域桌面操作，下一步才是长时域 loco-manipulation（Sec. 4.6）；今天泛读的 HumanoidDojo 用 SONIC 当底层，GR00T N1.7 在 40 个任务上平均成功率只有 1.9%（HumanoidDojo Table 1），说明这条路线从桌面搬到全身移动操作还有很大差距，但那是后续版本，不是本文的 N1。第二，按本体拆 MLP 的接口可以直接借：如果你要把 G1 的上身操作数据和全身数据混训，可以把「上身 + 底层控制器指令」和「全身关节」当成两种本体，各一对 MLP。第三，Figure 11 的换手探针是一个便宜的评测设计：后训练前后各测一次偏离示教分布的摆放，就能看出预训练能力有没有被覆盖。",
    "history": "【原文结果】按本文 Sec. 5 的梳理：GR00T N1 的直接前身是两条线。一条是 VLA：RT-2、OpenVLA 用离散动作 token，π0 用 flow matching 的 action expert，本文沿用 π0 的时间步编码和 Beta 分布（Sec. 2.1）。另一条是数据扩增：MimicGen / DexMimicGen 在仿真里把少量示教扩成大量轨迹，LAPA 从无标注视频里学潜在动作，本文把两者和视频生成模型的神经轨迹放进同一个预训练。之后的 DreamGen 直接用 GR00T N1 做下游策略、沿用其伪动作标注流程（DreamGen Sec. 2.3、Table 1），EgoScale 的架构也写明与 GR00T N1 相似（EgoScale Sec. 2.3）。",
    "followups": [
     {
      "name": "DreamGen（arXiv:2505.12705，NVIDIA 等）",
      "href": "https://arxiv.org/abs/2505.12705",
      "kept": "【原文结果】沿用 GR00T N1 的伪动作标注（「following GR00T N1」）和视频世界模型生成轨迹的思路，下游策略直接用 GR00T N1（DreamGen Sec. 2.3、Table 1）。",
      "changed": "【原文结果】把神经轨迹从「后训练里加一点」变成主角：用视频世界模型为新动词、新环境生成数据，研究只靠生成数据能否泛化到没有遥操作数据的行为。"
     },
     {
      "name": "EgoScale（arXiv:2602.16710）",
      "href": "https://arxiv.org/abs/2602.16710",
      "kept": "【原文结果】架构与 GR00T N1 相似，保留按本体区分的 MLP 适配层（EgoScale Sec. 2.3）。",
      "changed": "【原文结果】把数据金字塔底层的人类第一人称视频放大到两万小时以上，并报告人类动作预测损失与数据量的对数线性关系，而不是像 GR00T N1 那样用 LAPA 潜在动作间接使用人类视频。"
     }
    ],
    "corrections": [
     "图谱里原先画了一条 GR00T 2 → GR00T N1 的虚线。打开 NVIDIA 的 GR00T 2 白皮书只看到对 GR00T N1.7 的提及和「从 GR00T 1 翻到 2」的说法，没有找到对 N1 论文的引用或具体沿用说明，这条边今天删除，记入 uncertain。",
     "「GR00T N1 用 SigLIP」这个说法要加限定：它用的是 Eagle-2 内部的 SigLIP-2 图像编码器（Sec. 2.1），与精读计划表前置里的 SigLIP（arXiv:2303.15343）是同一家族的后续版本，不是同一个模型。"
    ]
   },
   "library": {
    "id": "gr00t-n1",
    "short": "GR00T N1",
    "title": "GR00T N1: An Open Foundation Model for Generalist Humanoid Robots",
    "year": 2025,
    "venue": "arXiv 2503.14734（v2）",
    "orgs": "NVIDIA",
    "links": [
     {
      "title": "arXiv:2503.14734",
      "href": "https://arxiv.org/abs/2503.14734"
     },
     {
      "title": "HTML 全文 v2",
      "href": "https://arxiv.org/html/2503.14734v2"
     },
     {
      "title": "代码",
      "href": "https://github.com/NVIDIA/Isaac-GR00T"
     }
    ],
    "areas": [
     {
      "area": "vla",
      "sub": "vla-flow"
     },
     {
      "area": "vla",
      "sub": "vla-cross-embodiment"
     },
     {
      "area": "data",
      "sub": "data-mixture"
     }
    ],
    "whatItDoes": "面向人形的双系统 VLA：冻结语言部分的 Eagle-2 VLM 提供第 12 层特征，按本体拆开输入输出 MLP 的 flow-matching DiT 生成 16 步动作块；预训练混合真机、人类视频（LAPA 潜在动作）、DexMimicGen 仿真和视频生成的神经轨迹。",
    "mechanism": "System 2：Eagle-2（SmolLM2 + SigLIP-2），224×224 图像每帧 64 token，取 LLM 第 12 层特征，约 10 Hz。System 1：DiT 交替自注意力与读 VLM 特征的交叉注意力，flow matching 训练，H=16、τ 按 Beta 分布采样，K=4 步 Euler，约 63.9 ms 一块、120 Hz 输出。状态与动作编解码器按本体各一套 MLP；无动作视频用 VQ-VAE 潜在动作（当作 LAPA 本体）或 IDM 补标。",
    "keyResults": [
     {
      "text": "三套仿真基准、每任务 100 条示教：平均 BC-T 26.4%、Diffusion Policy 33.4%、GR00T 45.0%；GR-1 上 50.0% 对 32.7%，RoboCasa 上 32.1% 对 25.6%。",
      "loc": "Table 2，Sec. 4.3"
     },
     {
      "text": "真机 GR-1 四类任务平均：Diffusion Policy 10% 数据 10.2%、全量 46.4%；GR00T 10% 数据 42.6%、全量 76.8%（每任务 10 次）。",
      "loc": "Table 3、Table 5"
     },
     {
      "text": "神经轨迹联合训练：RoboCasa 30/100/300 条示教分别 +4.2、+8.8、+6.8 个点，真机 8 个任务 +5.8 个点；LAPA 只在 30 条时略好于 IDM。",
      "loc": "Sec. 4.4，Figure 9"
     },
     {
      "text": "预训练模型真机泛化：左手递右手 11.5/15（76.6%），新物体放进没见过的容器 11/15（73.3%）。",
      "loc": "Sec. 4.3，Figure 8"
     }
    ],
    "limitations": [
     {
      "label": "原文结果",
      "text": "只做短时域桌面操作，长时域 loco-manipulation 留给后续；合成数据仍难以生成多样、反事实又符合物理的轨迹。",
      "source": "Sec. 4.6"
     },
     {
      "label": "原文结果",
      "text": "后训练只用右手数据后，预训练学会的左手递右手能力丢失。",
      "source": "Sec. 4.5，Figure 11"
     },
     {
      "label": "待验证",
      "text": "附录 Table 4 中 100 条示教的 DexMG 平均（GR00T 58.5、DP 46.9）与 Table 2（66.5、56.1）不一致，论文未解释。",
      "source": "Table 2、Table 4"
     },
     {
      "label": "我的解读",
      "text": "没有去掉某一层数据（人类视频、仿真、神经轨迹）的预训练对照，四类数据的配比和贡献无法从论文判断；平均优势主要来自与预训练分布最近的 GR-1 任务。",
      "source": "Table 2、Table 7"
     }
    ],
    "openQuestions": [
     {
      "qid": "q-xemb",
      "note": "GR00T N1 混了 GR-1、单臂、双臂和 LAPA 潜在动作，但没有去掉跨本体数据的受控对照；RoboCasa（单臂）上只比从头训练高 6.5 个点。",
      "label": "我的解读"
     },
     {
      "qid": "q-data-weight",
      "note": "预训练数据金字塔四层共 8,375.7 小时，论文没有给出采样权重，也没有逐层消融。",
      "label": "原文结果"
     },
     {
      "qid": "q-trials",
      "note": "真机每任务 10 次、部分计分，Machinery Packing 只做 5 次；Dark Cabinet 上 10% 数据 86.6% 高于全量 69.7%。",
      "label": "原文结果"
     },
     {
      "qid": "q-cotrain-forgetting",
      "note": "Figure 11 是后训练遗忘的一个直接例子：只用右手数据后训练，换手能力消失；论文没有测混入预训练数据能否保住。",
      "label": "作者解释"
     },
     {
      "qid": "q-synthetic-data",
      "note": "神经轨迹在 RoboCasa 和真机低数据设置上 +4–9 个点，增益随 IDM 质量变化；高数据量真机与 GR-1 仿真套件上没有测。",
      "label": "原文结果"
     }
    ],
    "newQuestions": {
     "q-synthetic-data": {
      "area": "data",
      "text": "视频生成的神经轨迹和仿真扩增轨迹，在真机数据已经较多时还有没有增益？伪动作质量（IDM / 潜在动作）和增益之间是什么关系，有没有固定真机数据量的受控对照？"
     }
    },
    "borrow": "做人形策略后训练时可以照搬两样：一是 Figure 11 式的「偏离示教分布的探针」，后训练前后各测一次换手、换侧摆放，单独报告；二是按本体拆输入输出 MLP 的接口，把上身操作数据和全身数据当两种本体混训。报结果时避免它在 Table 2 的做法：平均按任务数加权会掩盖分布远近不同的基准，要分基准报，并说明取最高 checkpoint 的方式。",
    "uncertain": [
     "GR00T 2 → GR00T N1 的虚线已删除：GR00T 2 白皮书只提到 GR00T N1.7 和「从 GR00T 1 翻到 2」，没有找到对 N1 论文的引用或具体沿用说明。",
     "SigLIP 节点：GR00T N1 用的是 Eagle-2 内部的 SigLIP-2，不是 arXiv:2303.15343 的 SigLIP，本期不画 gr00t-n1 → siglip 的边。",
     "MimicGen 这条边依据 Sec. 2.2 / 3.2 引用 Mandlekar et al. 2023 并使用其后续 DexMimicGen；DexMimicGen 论文本身没有单独打开。",
     "Table 2 与 Table 4 的 DexMG 数字不一致，精读里两处都按原文抄录。"
    ],
    "nodes": [
     {
      "id": "mimicgen",
      "label": "MimicGen",
      "year": 2023,
      "area": "data",
      "url": "https://arxiv.org/abs/2310.17596"
     },
     {
      "id": "dreamgen",
      "label": "DreamGen",
      "year": 2025,
      "area": "wam",
      "url": "https://arxiv.org/abs/2505.12705"
     },
     {
      "id": "egoscale",
      "label": "EgoScale",
      "year": 2026,
      "area": "data",
      "url": "https://arxiv.org/abs/2602.16710"
     },
     {
      "id": "flow-matching",
      "label": "Flow Matching",
      "year": 2022,
      "area": "arch",
      "url": "https://arxiv.org/abs/2210.02747"
     }
    ],
    "edges": [
     {
      "source": "gr00t-n1",
      "target": "diffusion-policy",
      "type": "作为基线",
      "reason": "仿真三套基准和真机 GR-1 都以从头训练的 Diffusion Policy 为主要基线：100 条示教平均 33.4% 对 45.0%，真机全量 46.4% 对 76.8%。",
      "loc": "GR00T N1 Sec. 4.3，Table 2、Table 3",
      "label": "原文结果"
     },
     {
      "source": "gr00t-n1",
      "target": "lapa",
      "type": "沿用",
      "reason": "潜在动作沿用 LAPA 的 VQ-VAE 做法（引 Ye et al. 2025），预训练时把潜在动作当作一种单独的「LAPA 本体」，人类视频全部用它补标。",
      "loc": "GR00T N1 Sec. 2.2 Latent Actions",
      "label": "原文结果"
     },
     {
      "source": "gr00t-n1",
      "target": "mimicgen",
      "type": "沿用",
      "reason": "仿真轨迹用 MimicGen 系列的 DexMimicGen 从少量人工示教自动扩增，预训练用 54 万条（共生成 78 万条、约 6,500 小时）。",
      "loc": "GR00T N1 Sec. 2.2、Sec. 3.2",
      "label": "原文结果"
     },
     {
      "source": "gr00t-n1",
      "target": "pi0",
      "type": "沿用",
      "reason": "动作编码器同时编码扩散时间步，训练时 τ 按 Beta 分布采样，原文写明「as in Black et al. 2024」（π0）；同样用 flow matching 生成动作块。",
      "loc": "GR00T N1 Sec. 2.1",
      "label": "原文结果"
     },
     {
      "source": "gr00t-n1",
      "target": "act-aloha",
      "type": "沿用",
      "reason": "一次生成 H=16 步的动作块，原文写明「as in Zhao et al. 2023」（ACT 的 action chunking）。",
      "loc": "GR00T N1 Sec. 2.1",
      "label": "原文结果"
     },
     {
      "source": "gr00t-n1",
      "target": "flow-matching",
      "type": "沿用",
      "reason": "动作模块用 flow matching 损失训练（引 Lipman et al.），推理用 K=4 步前向 Euler 积分。",
      "loc": "GR00T N1 Sec. 2.1",
      "label": "原文结果"
     },
     {
      "source": "dreamgen",
      "target": "gr00t-n1",
      "type": "沿用",
      "reason": "伪动作标注流程写明「following GR00T N1」，下游策略直接用 GR00T N1 训练和评测。",
      "loc": "DreamGen Sec. 2.3、Table 1",
      "label": "原文结果"
     },
     {
      "source": "egoscale",
      "target": "gr00t-n1",
      "type": "沿用",
      "reason": "策略架构写明与 GR00T N1 相似，保留按本体区分的 MLP 适配层。",
      "loc": "EgoScale Sec. 2.3",
      "label": "原文结果"
     }
    ]
   }
  },
  {
   "id": "paper-humanoiddojo",
   "short": "HumanoidDojo：40 个人形全身任务，最好的策略平均 30.8%",
   "pick": true,
   "title": "HumanoidDojo: A Comprehensive Humanoid Loco-Manipulation Benchmark for Whole-Body Coordination and Long-Horizon Tasks",
   "orgs": "29 位作者（Erxin Guo、Jiaxu Kang、Yucheng Huang 等，末位作者 Shuo Yang；arXiv HTML 正文未列单位）",
   "body": "G1 + SONIC 底层控制器的人形 loco-manipulation 基准：4 个仿真环境 40 个任务、三档难度，另有灵巧手、触觉和 4 个真机任务，附 2,800 条全身遥操作示教。7 个策略里最好的 Xiaomi-Robotics-1 平均成功率 30.8%，GR00T N1.7 只有 1.9%；最难的「耦合 loco-manipulation」一档几乎全是 0。",
   "tags": [
    "humanoid",
    "loco-manipulation",
    "benchmark",
    "SONIC"
   ],
   "image": {
    "src": "asset:paper-2",
    "ratio": "4800/2772",
    "alt": "HumanoidDojo 总览（arXiv:2612.11989 Figure 1）：四个评测设置——HumanoidDojo-Main 在公寓、办公室、零售、工业四个仿真环境里共 40 个任务（BLM / ELM / CLM 三档难度），HumanoidDojo-Dex 用 20 自由度灵巧手做 4 个全身灵巧任务，HumanoidDojo-Tac 在 8 个任务上比较有无触觉，HumanoidDojo-Real 是 4 个真机任务；附 2,800 条全身遥操作示教",
    "credit": "arXiv:2612.11989 Figure 1（HTML 全文原图）",
    "file": "paper-2.jpg"
   },
   "images": [
    {
     "src": "asset:paper-2",
     "ratio": "4800/2772",
     "alt": "HumanoidDojo 总览（arXiv:2612.11989 Figure 1）：四个评测设置——HumanoidDojo-Main 在公寓、办公室、零售、工业四个仿真环境里共 40 个任务（BLM / ELM / CLM 三档难度），HumanoidDojo-Dex 用 20 自由度灵巧手做 4 个全身灵巧任务，HumanoidDojo-Tac 在 8 个任务上比较有无触觉，HumanoidDojo-Real 是 4 个真机任务；附 2,800 条全身遥操作示教",
     "credit": "arXiv:2612.11989 Figure 1（HTML 全文原图）",
     "file": "paper-2.jpg"
    },
    {
     "src": "asset:paper-2b",
     "ratio": "1800/1242",
     "alt": "HumanoidDojo-Real 的四个真机任务（arXiv:2612.11989 真机任务总览图）：RW1 走到抽屉前拉开、取出毛绒玩具；RW2 从桌上拿起靠垫、搬到椅子上；RW3 拿起瓶子、转身、踩垃圾桶脚踏丢掉；RW4 跪下取玩具、放进桌上篮子再提起篮子。每行四帧，机器人是带吊线的 G1 人形",
     "credit": "arXiv:2612.11989 HumanoidDojo-Real 任务图（HTML 全文原图）",
     "file": "paper-2b.png"
    }
   ],
   "skim": {
    "problem": "现有人形基准多测单个技能或技能串联，缺少「边走边操作、全身协调、长时域」一起考的统一评测。",
    "change": "G1 + SONIC 仿真，40 个任务分三档难度，含灵巧手、触觉和真机子集，同协议评 VLA、WAM 和 agent 共 7 种策略。",
    "result": "平均成功率最高 Xiaomi-Robotics-1 30.8%、Fast-WAM 27.0%、π0.5 21.5%；耦合一档在办公室环境全为 0（Table 1、2）。",
    "value": "最贴你的方向：它用的底层正是 SONIC，CLM 一档给出了「全身耦合」到底难在哪的分任务证据，适合当你方法的目标基准。",
    "qualifiers": [
     "主结果全在仿真（Isaac Sim 渲染、另接物理引擎），每任务 20 回合",
     "每任务约 50 条示教、每个策略微调 4 万步",
     "真机每任务试验次数正文没写，从 20% 的步长看可能是 5 次【待验证】",
     "GPT-6-Astra 是 agent 式调用，与微调过的 VLA 不是同一种训练条件"
    ],
    "verdict": "升级精读",
    "chase": "追这个问题：Table 2 里 CLM（耦合 loco-manipulation）一档成功率几乎为 0，但办公室环境的进度分 PS 还有 12–30，策略到底卡在哪一个阶段？去看附录 Table 7 的 129 个阶段定义和 Table 11 的逐任务 SR / PS，把 CLM 任务里「走到位」和「边走边持物」两类阶段的得分分开；再对照 Table 5：触觉在 Dex3-1 上平均 8.1→9.6%，在 Wuji 手上反而 17.9→11.9%，为什么同一个信号对两种手方向相反。",
    "signals": [
     "证据扎实",
     "可复用",
     "与你的底层控制器一致"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】三档难度：BLM（基础）、ELM（扩展）、CLM（耦合，移动和操作必须同时进行）。环境为公寓、办公室、零售、工业（Sec. 3.1）。底层用 SONIC 全身控制器，渲染用 Isaac Sim、物理另接引擎；2,800 条示教约每任务 50 条，每个策略微调 4 万步，每任务评 20 回合（Sec. 4）。评分同时报成功率 SR 和按阶段加权的进度分 PS，40 个任务共 129 个阶段（附录 Table 7）。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】Table 3：6 个微调策略共 4,800 回合成功 893 次；Xiaomi-Robotics-1 成功 246/800，π0.5 成功回合平均 1,748.1 步（35.0 秒）最短。Table 5 触觉：Dex3-1 平均 8.1→9.6%，Wuji 17.9→11.9%（S01 11.7→1.7、S02 52.5→40.0）。Table 6 真机平均：π0.5、Xiaomi-Robotics-1、XR-1 都是 20.0%，Ψ0 10.0%，GR00T N1.7 0.0%。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】主结果只在仿真，真机只有 4 个任务、只报成功率。【我的解读】GR00T N1.7 平均 1.9%、而在其他基准（例如 LocoManiLab）上表现不差，差距可能来自微调设置与动作接口适配，不一定是模型本身；判断前要看它在本基准里的输入输出是怎么接到 SONIC 上的【待验证】。没有多种子重复，单格差 5 个点约等于 20 回合里的 1 次。"
     }
    ]
   },
   "table": {
    "caption": "Table 1 / Table 3：HumanoidDojo-Main 40 个任务的平均结果",
    "source": "照 arXiv:2612.11989 Table 1（平均列）和 Table 3 抄录；每个策略 40 任务 × 20 回合 = 800 回合；GPT-6-Astra 为 agent 式调用，不在 Table 3",
    "columns": [
     "策略",
     "平均 SR",
     "平均 PS",
     "成功 / 回合"
    ],
    "rows": [
     [
      "Xiaomi-Robotics-1",
      "30.8",
      "44.0",
      "246/800"
     ],
     [
      "Fast-WAM",
      "27.0",
      "38.1",
      "216/800"
     ],
     [
      "π0.5",
      "21.5",
      "36.0",
      "172/800"
     ],
     [
      "XR-1",
      "18.5",
      "28.5",
      "148/800"
     ],
     [
      "Ψ0",
      "12.0",
      "23.0",
      "96/800"
     ],
     [
      "GPT-6-Astra（agent）",
      "4.8",
      "15.0",
      "—"
     ],
     [
      "GR00T N1.7",
      "1.9",
      "7.6",
      "15/800"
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
     "title": "arXiv:2612.11989",
     "href": "https://arxiv.org/abs/2612.11989",
     "site": "arXiv"
    },
    {
     "title": "项目页",
     "href": "https://humanoiddojo.github.io/",
     "site": "项目页"
    },
    {
     "title": "代码",
     "href": "https://github.com/HumanoidDojo/HumanoidDojo-Benchmark",
     "site": "GitHub"
    }
   ]
  },
  {
   "id": "paper-robota-rsi",
   "short": "Robota-RSI：模型权重不动，让编码 agent 改 harness",
   "pick": true,
   "title": "Robota-RSI: Toward Unified Harness Pre-Training, Consolidation, and Post-Training for Robot-Use Agents",
   "orgs": "NVIDIA（Yunze Liu、Jing Wang、Jin Cao、Haonan Ge 等；Yuke Zhu、Linxi \"Jim\" Fan、Song Han；通讯作者 Han Cai）",
   "body": "robot-use agent 的另一条路线：控制器模型权重不动，由编码 agent 根据执行反馈反复改写 harness 的指令和工具，分预训练、整合、后训练三阶段。RoboDojo 34 个配置上 Opus 5.5 从 9.1% 到 49.4%，直接迁移给 GPT-6.2 Astra 从 40.0% 到 65.3%；全部数字来自仿真。",
   "tags": [
    "robot-use agent",
    "harness",
    "tool use",
    "self-improvement"
   ],
   "image": {
    "src": "asset:paper-3",
    "ratio": "2038/1281",
    "alt": "Robota-RSI 总览（arXiv:2612.13193 Figure 1）：中间是由 Robota-RSI 进化出的共享 Robota-Harness（预训练 → 整合 → 后训练三阶段，供冻结的 LLM 控制器调用），左侧输入任务指令、头部与双腕 RGB 和机器人状态，右侧输出 carry、stand_up、press 等原生工具调用；下方四格分别是 RoboDojo 上 Opus 5.5 从 9.1% 到 38.5% 再到 49.4%、跨模型迁移（PEAR 2.1→24.4%、Astra 40.0→65.3%）、RoboWild 后训练进度 0.293 / 0.392 / 0.488，以及 YAM 双臂真机上的麻将和拼 Logo 演示",
    "credit": "arXiv:2612.13193 Figure 1（HTML 全文原图）",
    "file": "paper-3.png"
   },
   "images": [
    {
     "src": "asset:paper-3",
     "ratio": "2038/1281",
     "alt": "Robota-RSI 总览（arXiv:2612.13193 Figure 1）：中间是由 Robota-RSI 进化出的共享 Robota-Harness（预训练 → 整合 → 后训练三阶段，供冻结的 LLM 控制器调用），左侧输入任务指令、头部与双腕 RGB 和机器人状态，右侧输出 carry、stand_up、press 等原生工具调用；下方四格分别是 RoboDojo 上 Opus 5.5 从 9.1% 到 38.5% 再到 49.4%、跨模型迁移（PEAR 2.1→24.4%、Astra 40.0→65.3%）、RoboWild 后训练进度 0.293 / 0.392 / 0.488，以及 YAM 双臂真机上的麻将和拼 Logo 演示",
     "credit": "arXiv:2612.13193 Figure 1（HTML 全文原图）",
     "file": "paper-3.png"
    }
   ],
   "skim": {
    "problem": "robot-use agent 的成败很大程度取决于 harness（工具和提示），但每个任务都手工调 harness，经验没法跨任务、跨模型复用。",
    "change": "冻结控制器，让编码 agent 按执行反馈改写一个共享 harness，再把常用工具序列整合成带检查和恢复的原生技能。",
    "result": "RoboDojo 34 个配置 Opus 5.5 9.1%→49.4%；迁移到 PEAR 2.1→24.4%、GPT-6.2 Astra 40.0→65.3%（Table 1、4）。",
    "value": "给 RUA 方向一个与 Fast-RUA「训权重」相反的对照：只改 harness 能涨多少，技能该包到多粗，都能从它的表里读到。",
    "qualifiers": [
     "全部量化结果来自仿真，YAM 双臂真机只有麻将、拼 Logo 演示视频，没有数字",
     "34 个配置是开发集，harness 在这些布局上进化过；跨模型迁移是在同一批配置上测的",
     "42 个 RoboDojo 任务经物理审查只保留 27 个（Table 6 列出被排除的物理设置问题）",
     "每个配置 10 回合"
    ],
    "verdict": "收藏作参考",
    "signals": [
     "与 RUA 焦点直接相关",
     "可复用"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】三阶段：预训练在源任务上积累共享策略和可执行库；整合把反复出现的工具序列变成带检查和有界恢复的原生工具（例如 carry），得到 Robota-Harness；后训练给每个目标任务复制一份、只改策略、保留继承的技能（Sec. 2）。控制器包括 Opus 5.5、PEAR、Qwen3.8-27B、GPT-6.2 Astra、Kimi K3.1 Pro，权重都不动。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】Table 2：整合前后 Opus 5.5 成功率 38.5%→49.4%；两者都成功的 101 对回合上，单回合模型成本 1.266→0.690 美元、端到端时间 10.12→6.81 分钟，控制器决策次数 6.35→17.99、输出 token 18,046→5,846，即更多但更短的工具调用。Table 3 RoboWild（10 个新任务、30 次更新后）：从零开始成功 1/40、只用预训练 harness 2/40、Robota-Harness 6/40。Table 5 LIBERO：Opus 5.5 28/50→40/50，Qwen3.8-27B 1/48→18/48。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】RoboDojo 官方榜上 WorldScape-R2SI（agent + WAM）39.2%，本文 49.4% 是开发集成绩，与榜单不是同一协议。【我的解读】RoboWild 上 6/40 对 2/40 的差距只有 4 个回合，置信区间很宽；harness 在开发布局上见过同一批场景，「跨模型迁移」测的是控制器的可替换性，不是场景泛化。和人形全身控制的接口问题（q-rua-whole-body）还没有触及：工具全是双臂桌面操作。"
     }
    ]
   },
   "table": {
    "caption": "Table 1：RoboDojo 34 个配置上的成功率（%）",
    "source": "照 arXiv:2612.13193 Table 1 抄录；每个配置 10 回合，共 340 回合；Leaderboard 行为官方榜单数字",
    "columns": [
     "方法",
     "评测方式",
     "成功率",
     "任务分"
    ],
    "rows": [
     [
      "WorldScape-R2SI（Agent + WAM）",
      "官方榜",
      "39.2",
      "0.476"
     ],
     [
      "GPT-6 Astra（直接控制）",
      "官方榜",
      "25.6",
      "0.320"
     ],
     [
      "Opus 5.5（无 harness）",
      "本地复现",
      "9.1",
      "0.117"
     ],
     [
      "PEAR（无 harness）",
      "本地复现",
      "2.1",
      "0.030"
     ],
     [
      "GPT-6.2 Astra（无 harness）",
      "本地复现",
      "40.0",
      "0.474"
     ],
     [
      "Opus 5.5 + Robota-Harness",
      "开发集",
      "49.4",
      "0.549"
     ],
     [
      "PEAR + Robota-Harness",
      "直接迁移",
      "24.4",
      "0.286"
     ],
     [
      "GPT-6.2 Astra + Robota-Harness",
      "直接迁移",
      "65.3",
      "0.717"
     ]
    ],
    "align": [
     "start",
     "start",
     "end",
     "end"
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.13193",
     "href": "https://arxiv.org/abs/2612.13193",
     "site": "arXiv"
    },
    {
     "title": "项目页",
     "href": "https://robota-ai.github.io/robota-rsi/",
     "site": "项目页"
    }
   ]
  },
  {
   "id": "paper-motion-atlas",
   "short": "Motion Atlas：按「预测的执行结果」而不是指令本身来选动作",
   "pick": true,
   "title": "Motion Atlas: Zero-Shot Humanoid Control via Execution-Aware Graph Search",
   "orgs": "University of California, Davis（Gao Zhu、Weyl Lu、Weijie Lai、Yubei Chen）",
   "body": "一个单 GPU 端到端训练的可提示人形控制器，配一张「动作图谱」：对每个候选指令预测接下来 1 秒的实际执行结果，再按预测结果做奖励搜索和图搜索。在 BFM-Zero 论文给的 16 个奖励上平均回报（每步奖励均值，0–1）0.89 对 0.69；只按指令本身打分的消融在组合任务上从 0.70 掉到 0.17。",
   "tags": [
    "humanoid",
    "whole-body control",
    "behavior foundation model",
    "planning"
   ],
   "image": {
    "src": "asset:paper-4",
    "ratio": "2299/543",
    "alt": "Motion Atlas 在真机 Unitree G1 上执行摇杆选中的动作（arXiv:2612.12968 Figure 6）：8 帧，时间戳 26.13 s 到 28.43 s，机器人顶部连着安全吊绳",
    "credit": "arXiv:2612.12968 Figure 6（HTML 全文原图）",
    "file": "paper-4.png"
   },
   "images": [
    {
     "src": "asset:paper-4",
     "ratio": "2299/543",
     "alt": "Motion Atlas 在真机 Unitree G1 上执行摇杆选中的动作（arXiv:2612.12968 Figure 6）：8 帧，时间戳 26.13 s 到 28.43 s，机器人顶部连着安全吊绳",
     "credit": "arXiv:2612.12968 Figure 6（HTML 全文原图）",
     "file": "paper-4.png"
    }
   ],
   "skim": {
    "problem": "可提示的人形控制器给了指令不等于照做：跟踪误差和动作切换会让实际执行偏离指令，按指令本身挑动作会选错。",
    "change": "给控制器配一张动作图谱，预测每个候选指令在当前状态下 1 秒内的实际结果，测试时按预测结果做奖励搜索和带风险校准的图搜索。",
    "result": "16 个奖励的平均回报 0.89 对 BFM-Zero 最佳潜变量 0.69；图搜索到达目标 0.945 对直接切换 0.740（Table 2、3）。",
    "value": "对你做全身控制的上层接口有启发：上层选指令时应该看底层「会怎么执行」，这个预测器可以直接借来给 SONIC 一类控制器做筛选。",
    "qualifiers": [
     "主要结果都在仿真（MJX），真机 G1 只有定性演示",
     "对比 BFM-Zero 用的是它论文里给定的奖励，BFM-Zero 取 10 个潜变量里最好的",
     "图搜索评测 512 个查询",
     "只有 4 位作者，代码尚未见公开【待验证】"
    ],
    "verdict": "收藏作参考",
    "signals": [
     "Insight",
     "与你的底层控制器问题相关"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】控制器在一张 GPU 上端到端训练，不做多专家蒸馏，用课程式的提示遮挡学会接受不同形式的指令（Sec. 3.1）。图谱记录库内动作片段之间实测的转移，执行模型从当前状态预测 1 秒后的结果，转移代价按失败风险校准（Sec. 3.2–3.3）。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】Table 2：BFM-Zero 最佳潜变量 0.69、Motion Atlas 0.89；组合任务 0.70，消融成只按指令打分后降到 0.17。Table 1 推力测试：600 N 推力下航点行走 Metatron 0.68、Motion Atlas 0.98。Table 3：带校准代价的图搜索成功 0.945，直接切换 0.740（512 个查询）。摘要另称执行预测使行走加够取任务回报提高 4.1 倍，倒地起身 68–91%。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】真机部分只说明摇杆选中的动作可以在 G1 上执行（Figure 6），没有成功率或对照。【我的解读】它比的是「怎么选指令」，底层控制器换成 SONIC 后预测器是否要重训、要多少数据，论文没有回答；对你更有用的是「指令和结果之间的差距」这个判据，而不是具体数字。"
     }
    ]
   },
   "table": {
    "caption": "Motion Atlas 关键对照",
    "source": "数字照 arXiv:2612.12968 Table 1、Table 2、Table 3 原文抄录",
    "columns": [
     "对照",
     "基线",
     "Motion Atlas",
     "出处"
    ],
    "rows": [
     [
      "16 个奖励任务平均回报（BFM-Zero 论文设定）",
      "BFM-Zero 最佳潜变量 0.69",
      "0.89",
      "Table 2"
     ],
     [
      "8 个组合任务平均回报：只按指令打分的消融",
      "0.17（消融）",
      "0.70",
      "Table 2"
     ],
     [
      "600 N 推力下航点行走（Metatron 自己的推力测试）",
      "Metatron 0.68",
      "0.98",
      "Table 1"
     ],
     [
      "到达目标动作成功率（512 个查询）",
      "直接切换 0.740",
      "0.945",
      "Table 3"
     ]
    ],
    "align": [
     "start",
     "start",
     "end",
     "start"
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.12968",
     "href": "https://arxiv.org/abs/2612.12968",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文",
     "href": "https://arxiv.org/html/2612.12968v1",
     "site": "arXiv"
    }
   ]
  }
 ],
 "labs": [
  {
   "id": "labs-skild-flowdpg",
   "title": "Skild AI 发布 FlowDPG 真机 RL 后训练结果：AirPods 组装 64%→92%，一小时不间断装 25 个耳机盒",
   "body": "Skild AI 12 月 9 日的博客介绍 FlowDPG，一种针对 flow-matching 策略的强化学习方法：从中间去噪步估计最终动作，由学到的 critic 给出小幅修正，再训练策略自己产生这个修正，训练时不用对整条去噪链反传，推理时生成方式不变。两台 Franka 做 AirPods 组装（开盒、放入两只耳机、合盖、放下），每种方法 25 个盒子：模仿学习基线 64%、离线 RL 88%、在线 RL 92%；YAM 双臂炒蛋任务按 14 个阶段计分，离线 RL 从 64.2% 到 85.8%（每种条件 50 次）。人为移动托盘上的物体时恢复率从 70% 到 88%，把已拿起的物体放回托盘时从 78% 到 92%（各 50 次）；整个流程不用 DAgger 式的人工纠偏数据。限定：博客为公司自报，对应论文是 6 月挂出的 arXiv:2606.22303，仓库拣选的吞吐数字只给了相对客户目标的百分比。对你的意义：flow-matching 策略（π0、GR00T 一类）的真机 RL 后训练开始有可复现的方法和对照数字。",
   "image": {
    "src": "asset:news-2",
    "ratio": "5504/3072",
    "alt": "Skild AI FlowDPG 博客头图：两只机械夹爪，一只拿着打开的 AirPods 充电盒，另一只夹着一只耳机准备放入（Skild AI 官方图）",
    "credit": "Skild AI 官方博客配图",
    "file": "news-2.jpg"
   },
   "links": [
    {
     "title": "Self-Improvement in the Physical World",
     "href": "https://www.skild.ai/blogs/self-improvement-physical-world",
     "site": "Skild AI",
     "date": "2026-12-09"
    },
    {
     "title": "FlowDPG: Deterministic Policy Gradient on Flow Matching Policies for Real-World Manipulation",
     "href": "https://arxiv.org/abs/2606.22303",
     "site": "arXiv"
    }
   ]
  },
  {
   "id": "labs-world-mechanics",
   "title": "World Mechanics 获 3,000 万美元种子前融资，做控制机器人的物理 AI 模型的可解释性",
   "body": "TechCrunch 12 月 9 日报道，新公司 World Mechanics 完成 3,000 万美元 pre-seed 融资，a16z 领投，Radical Ventures、Laude Ventures 等跟投，总部旧金山。联合创始人是前 Meta AI 研究员 Sonia Joseph、曾在 Meta 和 Anthropic 实习的博士生 Constantin Venhoff，以及 Ananya Kachru。公司要把此前主要用于大语言模型的可解释性研究搬到控制机器人和机器的物理 AI 模型上：在模型内部找出对应物理量的表征（报道举例，方向在模型里表示为一个 60 维的超球面），并与安全、医疗和航空航天领域的设计伙伴一起做「白盒」调试和验证工具，例如检查手术机器人在动脉被遮挡时依据的是什么。限定：目前没有公开论文或产品，以上均为创始人对媒体的介绍。对你的意义：VLA 和全身控制策略「内部到底读了什么」开始成为独立的商业方向，验证类工具可能先在高风险场景落地【猜测】。",
   "image": {
    "src": "asset:news-1",
    "ratio": "1080/720",
    "alt": "展会上的多臂手术机器人系统（TechCrunch 原文配图，VCG / Getty Images）",
    "credit": "TechCrunch 原文配图（VCG / Getty Images）",
    "file": "news-1.jpg"
   },
   "links": [
    {
     "title": "World Mechanics launches with $30 million to peer inside the AI that powers robots",
     "href": "https://techcrunch.com/2026/12/09/world-mechanics-launches-with-30-million-to-peer-inside-the-ai-that-powers-robots/",
     "site": "TechCrunch",
     "date": "2026-12-09"
    }
   ]
  }
 ],
 "industry": [
  {
   "id": "industry-nvidia-10q",
   "title": "英伟达迟交的 10-Q 列出 11 条风险因素：内控「不应再被依赖」，出口管制罚款「可能重大」，新加坡等五国出口需许可证",
   "body": "TechCrunch 报道，英伟达 12 月 9 日向 SEC 提交延迟的季度 10-Q，风险因素从上季度的 3 条增至 11 条，措辞从「可能出现的问题」变成「已经存在的问题」。要点包括：再次声明内部财务控制「should no longer be relied upon」，可能需要重述财报；出口合规问题被提到 80 多次，公司称相关罚款「reasonably possible and could be material」，对台湾的销售仍在审查；新的出口管制规则要求向巴西、印尼、马来西亚、新加坡和泰国出口需要许可证。中国方面首次单列 H200 收入 24 亿美元，并因库存过剩计提 4 亿美元；对 neocloud 伙伴的担保此前已披露为 1,180 亿美元。同日 TechCrunch 另报英伟达把黄仁勋的薪水降至 1 美元。对你的意义：新加坡被列入许可证清单，本地采购和 GPU 云的交付周期与合规审查可能变长【猜测】。",
   "image": {
    "src": "asset:news-3",
    "ratio": "1079/680",
    "alt": "英伟达 CEO 黄仁勋（TechCrunch 原文配图）",
    "credit": "TechCrunch 原文配图",
    "file": "news-3.png"
   },
   "links": [
    {
     "title": "Nvidia just issued a slew of new warnings about problems with its business",
     "href": "https://techcrunch.com/2026/12/09/nvidia-just-issued-a-slew-of-new-warnings-about-problems-with-its-business/",
     "site": "TechCrunch",
     "date": "2026-12-09"
    }
   ]
  },
  {
   "id": "industry-openai-mazda",
   "title": "OpenAI 与马自达用 Astra 做汽车设计：多 agent 团队优化 CX-5 气动，仿真估计风阻降 9.3%",
   "body": "OpenAI 12 月 9 日发文介绍与马自达的合作：用 Astra 在仿真里迭代零部件和整车设计。车头格栅与引擎盖之间的面板，在固定安装点、限制外伸的约束下，约 24 小时试了几十种形状，局部压力损失比量产面板低 12.8%；碰撞吸能盒在仿真里吸收的能量接近矩形原型的两倍，重量更轻、传递的峰值力不变。整车部分，四个团队、每队四个 agent（一个负责协调，三个分管车身不同区域）通过共享留言板交换设计，一个团队把另一团队的尾翼和后角修改与自己的车头、轮部修改组合，较长的 OpenFOAM 仿真估计比原版 2017 款 CX-5 风阻低 9.3%。文中也写到，马自达用 STAR-CCM+ 做更高保真度的整车仿真时，车头的局部改进仍在，但整车风阻反而上升，因为气流被导向车身两侧。限定：全部是仿真结果，没有风洞或实车验证，使用的是 OpenAI 内部模型。对你的意义：多 agent 协作做「仿真—修改—再仿真」的工程优化，和 robot-use agent 改 harness 是同一类闭环【我的解读】。",
   "links": [
    {
     "title": "How Mazda and OpenAI are rethinking automotive design with Astra",
     "href": "https://openai.com/index/mazda-openai-automotive-design-astra/",
     "site": "OpenAI",
     "date": "2026-12-09"
    }
   ]
  },
  {
   "id": "industry-google-ultra-agents",
   "title": "Google AI Ultra 试点：订阅用户可在 Amp、OpenCode、Pi 等第三方编码 agent 里直接用 Gemini 4",
   "body": "Google 12 月 9 日宣布一项新试点：Google AI Ultra 订阅用户获得单独的月度额度，可以在 Amp、Vercel 的 fx、Hermes Agent、omp、OpenClaw、OpenCode 和 Pi 等第三方编码工具里直接调用 Gemini 4 模型，在这些工具的设置里连接个人 Ultra 账号即可。这部分额度与 Google Antigravity 的用量上限分开计算。试点以个人订阅为限，是否转为长期政策博客没有说明。对你的意义：如果你在用这些开源编码 agent，可以用已有订阅试 Gemini 4，不必另开 API 账单。",
   "image": {
    "src": "asset:news-4",
    "ratio": "1300/731",
    "alt": "Google AI Ultra 接入第三方编码 agent 的博客头图（Google 官方图）",
    "credit": "Google 官方博客配图",
    "file": "news-4.png"
   },
   "links": [
    {
     "title": "Try your Google AI Ultra plan in eligible coding agents",
     "href": "https://blog.google/innovation-and-ai/technology/developers-tools/google-ai-ultra-eligible-coding-agents/",
     "site": "Google",
     "date": "2026-12-09"
    }
   ]
  },
  {
   "id": "industry-openai-water",
   "title": "OpenAI 公布单次查询的用电和用水：中位数 0.33 Wh，数据中心用水 0.002 毫升",
   "body": "OpenAI 12 月 9 日发布报告，按「一次请求及回答它所需的一切」（多步推理、搜索、图像、语音，加上冷却和备用设备）统计资源消耗。用电：中位数 0.33 瓦时，平均 2.9 瓦时，第 90 百分位 2.7 瓦时。数据中心用水：中位数 0.002 毫升，平均 0.97 毫升；发电环节用水（仅美国站点）中位数 0.91 毫升、平均 11 毫升；排放中位数 0.15 克二氧化碳当量。平均值高于第 90 百分位，说明少数极重的请求拉高了均值。限定：口径和数据都由 OpenAI 自报，没有第三方审计。",
   "links": [
    {
     "title": "How much water and electricity does AI use?",
     "href": "https://openai.com/index/how-much-water-and-electricity-does-ai-use/",
     "site": "OpenAI",
     "date": "2026-12-09"
    }
   ]
  }
 ],
 "platforms": [
  {
   "id": "platforms-douyin",
   "title": "抖音热榜：「漠河迎-40℃极寒天气」居首（1214.7 万），「AI版的聊斋系列太好看了」排第 27",
   "body": "今日热榜聚合页约 10:36 读取的抖音热点榜（盒子浏览器未登录，抖音网页版 /hot 不显示榜单，所以用了聚合页）：第 1「漠河迎-40℃极寒天气」1214.7 万，第 2「第十六届中国航展」1135.2 万，第 4「美联储宣布加息25个基点」1117.3 万。社会类有第 16「“22亿巨贪”杨有林被执行死刑」848.7 万、第 17「61岁中国籍女性在日本横滨遇袭」848.6 万。和 AI、职场、年终情绪沾边的有：第 15「大学英语四六级考前必看」861.2 万、第 27「AI版的聊斋系列太好看了」775.9 万、第 31「现发4演我上班belike」773.8 万、第 36「告别2026迎接2027」769.6 万、第 39「我的2026年度自我总结」768.8 万、第 47「尖叫之夜群星AI大片全员美神」765.2 万。话题视频页没有打开。",
   "links": [
    {
     "title": "今日热榜 · 抖音热点榜",
     "href": "https://tophub.today/n/K7GdaMgdQy",
     "site": "今日热榜"
    }
   ]
  },
  {
   "id": "platforms-xhs",
   "title": "小红书：网页端仍没有热搜榜；站内「2026总结belike」2.9 万赞、1,928 条评论，AI 聊斋《陆判》397 条评论",
   "body": "小红书网页端搜索框只有「历史记录」和个性化「猜你想搜」，没有带热度值的热搜榜。首页推荐流里出现了 Robot-Use Agent（RUA）讨论笔记（160 赞）、「AI学术界和工业界差距从未如此之大」（77 赞）和量子位「黄仁勋年薪降至1美元」（刚发布，23 赞、17 评，评论「这是去当吉祥物了」「避税罢了」）。按抖音热榜话题在站内搜索：AI 动画《聊斋·陆判》2,749 赞、1,041 收藏、397 评，评论在挑「明朝的电线杆会不会太过于先进了」；「2026总结belike」（标签含 #失业）2.9 万赞、1,928 评，高赞评论「年纪太大找不到工作了（35+），总得有点钱了吧」。这些是推荐流和搜索结果，不代表全站热度。",
   "links": [
    {
     "title": "小红书发现页",
     "href": "https://www.xiaohongshu.com/explore",
     "site": "小红书"
    }
   ]
  },
  {
   "id": "platforms-hn",
   "title": "HN 首页：「Why are we taking AI executives seriously?」745 分、702 评，Carmack 问「反 AI 的动机」帖 1,260 条评论",
   "body": "约 10:50 SGT 的 Hacker News 首页（按分数排）：「On Donald Knuth's lecture \"Claude and The Art of Computer Programming\"」1,081 分、670 条评论；「The EU is sneaking Chat Control through the backdoor」1,044 分、455 条评论；「Why are we taking AI executives seriously?」745 分、702 条评论；「Dario Amodei approved torrenting 5M books from LibGen, lawsuit filings say」691 分、376 条评论；John Carmack 在 X 上发问的「I am curious about the anti-AI motivations」492 分、1,260 条评论，热门回复认为他「已经不生活在和怀疑者相同的世界」。和今天新闻直接相关的还有「Senators at Jensen Huang's Hearing Got $1.2M in Anthropic-Related Donations」588 分。昨天已写过的 Nano Banana 3 仍居首（1,288 分），Knuth 讲座一条昨天也写过。",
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
   "id": "business-fed-hike",
   "title": "美联储加息 25 个基点至 4.00%–4.25%，12 票全票通过；点阵图中位数指向 2027 年再加两次",
   "body": "美联储 12 月 9 日宣布把联邦基金利率目标区间上调 1/4 个百分点至 4%–4.25%，FOMC 以 12 比 0 通过，这是 2026 年第二次加息（9 月加息、10 月按兵不动）。主席 Kevin Warsh 在记者会上说需要进一步行动压低通胀，但仍不给前瞻指引。新点阵图里 2027 年利率中位数为 4.6%（9 月为 4.1%），相当于明年再加两次 25 个基点，近一半官员预计加三次。背景是 10 月 PCE 同比 3.8%、核心 PCE 3.3%，而 11 月非农就业意外减少 6,000 人。对你的意义：美元利率继续上行，新元和你计划定投 IBKR 的美股、美债资产价格都会受影响，定投节奏不必因此改变【我的解读】。",
   "image": {
    "src": "asset:news-5",
    "ratio": "1440/810",
    "alt": "美联储总部 Marriner S. Eccles 大楼外景（Chase 原文配图）",
    "credit": "J.P. Morgan Wealth Management / Chase 原文配图",
    "file": "news-5.jpg"
   },
   "links": [
    {
     "title": "Federal Reserve issues FOMC statement",
     "href": "https://www.federalreserve.gov/newsevents/pressreleases/monetary20261209a.htm",
     "site": "Federal Reserve",
     "date": "2026-12-09"
    },
    {
     "title": "Fed raises rates 25 basis points at December meeting, projects two or more hikes in 2027",
     "href": "https://www.chase.com/personal/investments/learning-and-insights/article/december-2026-federal-reserve-raises-rates-25-basis-points",
     "site": "J.P. Morgan Wealth Management",
     "date": "2026-12-09"
    }
   ]
  },
  {
   "id": "business-jpm-ai-lab",
   "title": "摩根大通成立「AI 市场实验室」，由纽大教授陈曦领衔训练预测价格走势的基础模型",
   "body": "IT之家 12 月 10 日援引彭博社报道，摩根大通新设 AI Market Lab，由纽约大学教授陈曦（Xi Chen，卡内基梅隆大学机器学习博士、前亚马逊首席研究科学家）领衔，目标是在海量市场数据上训练跨资产类别的「基础模型」预测价格走势，用于做市、库存管理和风险对冲。实验室保持精干架构，结合云计算和银行自有 GPU 集群，并从高频交易公司招人；陈曦认为银行的优势是询价、场外交易和电子订单簿历史等更细的数据，架构上会试 Transformer 和状态空间模型。报道同时提到 XTX 计划在芬兰数据中心投资逾 10 亿欧元，Hudson River Trading 在超过 100 TB 市场数据上训练模型。对你的意义：金融业的「基础模型」团队正在和 AI 实验室争同一批机器学习人才，这也是你读博或求职时可以看的一个方向【我的解读】。",
   "links": [
    {
     "title": "摩根大通成立 AI 实验室，研发预测价格走势的基础模型",
     "href": "https://www.ithome.com/1/039/601.htm",
     "site": "IT之家（援引彭博社）",
     "date": "2026-12-10"
    }
   ]
  }
 ],
 "politics": [
  {
   "id": "politics-us-stopgap",
   "title": "美国众议院以 344 比 74 通过临时拨款至明年 3 月 19 日，参议院须在周五午夜前跟进",
   "body": "美国众议院 12 月 9 日以 344 票对 74 票通过延续拨款法案，把政府现有拨款水平延长到 2027 年 3 月 19 日，同时打包了军事建设与退伍军人事务、立法分支两项全年拨款（众议院拨款委员会新闻稿）。Courthouse News 称反对票中 24 张来自共和党、50 张来自民主党；参议院共和党领导层倾向于另推一揽子大法案，需在周五午夜拨款到期前通过才能避免停摆。CNN 报道，国防、农业项目和对伊朗战争等分歧仍未解决，特朗普尚未明确表态，而民主党将在下月接掌国会。后续要看参议院本周的表决。",
   "image": {
    "src": "asset:news-6",
    "ratio": "1280/720",
    "alt": "美国国会大厦（CNN 原文主图，Getty Images）",
    "credit": "CNN 原文配图（Getty Images）",
    "file": "news-6.jpg"
   },
   "links": [
    {
     "title": "House Passes Bill to Keep Government Open, Enact MilCon-VA and Leg Branch Appropriations",
     "href": "http://appropriations.house.gov/news/press-releases/house-passes-bill-keep-government-open-enact-milcon-va-and-leg-branch",
     "site": "House Appropriations Committee",
     "date": "2026-12-09"
    },
    {
     "title": "House passes stopgap funding in hopes of avoiding another government shutdown",
     "href": "https://www.courthousenews.com/house-passes-stopgap-funding-in-hopes-of-avoiding-another-government-shutdown",
     "site": "Courthouse News Service",
     "date": "2026-12-09"
    },
    {
     "title": "Will the government shut down? What to know as funding deadline looms",
     "href": "https://www.cnn.com/2026/12/09/politics/government-shutdown-funding-deal-republicans",
     "site": "CNN",
     "date": "2026-12-09"
    }
   ]
  },
  {
   "id": "politics-yang-youlin",
   "title": "南京经济技术开发区管委会原常务副主任杨有林被执行死刑，受贿折合 22.14 亿余元",
   "body": "最高人民法院 12 月 9 日发布，经最高法核准，江苏省常州市中级人民法院当天上午对杨有林执行死刑。最高法复核确认，1993 年至 2023 年杨有林利用在南京江宁开发区、江宁区建设局、南京经济技术开发区等多个职务上的便利，在工程承接、企业经营、土地出让、资金周转等事项上为他人谋利，非法收受财物折合人民币 22.14 亿余元；另有贪污 1,200 万元、行贿 2,500 万余元、挪用公款 1,500 万元、滥用职权造成国家经济损失 2,300 万元和洗钱 100 万元。最高法认为其虽有立功表现，但不足以从轻处罚。此案在抖音热榜排第 16（848.7 万）。",
   "links": [
    {
     "title": "南京经济技术开发区管委会原常务副主任杨有林被执行死刑",
     "href": "https://www.court.gov.cn/fabu/xiangqing/519831.html",
     "site": "最高人民法院",
     "date": "2026-12-09"
    }
   ]
  },
  {
   "id": "politics-patel-moscow",
   "title": "FBI 局长帕特尔未公开访问莫斯科，是 2013 年以来首位访俄的 FBI 局长",
   "body": "《卫报》12 月 9 日报道，据 Axios 消息，FBI 局长卡什·帕特尔周日乘美国政府飞机抵达莫斯科、周二离开，并与俄罗斯联邦安全局局长博尔特尼科夫会面；这是 2013 年穆勒之后首位访俄的 FBI 局长。FBI 对《卫报》表示帕特尔刚结束一系列「对口交流」，未作进一步评论。Axios 的消息来源还称，美方要求乌克兰在访问期间不要袭击莫斯科。今年 10 月，民主党众议员拉斯金和海姆斯曾致信帕特尔，要求他重新考虑访俄计划。",
   "image": {
    "src": "asset:news-7",
    "ratio": "1200/630",
    "alt": "FBI 局长卡什·帕特尔（《卫报》原文配图，Reuters / Evelyn Hockstein）",
    "credit": "The Guardian 原文配图（Reuters）",
    "file": "news-7.jpg"
   },
   "links": [
    {
     "title": "Kash Patel makes unannounced Moscow trip, first by an FBI director since 2013",
     "href": "https://www.theguardian.com/us-news/2026/dec/09/fbi-director-kash-patel-visit-moscow",
     "site": "The Guardian",
     "date": "2026-12-09"
    }
   ]
  }
 ],
 "world": [
  {
   "id": "world-yokohama-attack",
   "title": "61 岁中国籍女性在横滨街头遭殴打，日本警方逮捕 44 岁男子；中国使馆已提出交涉",
   "body": "《联合早报》12 月 10 日援引共同社报道，神奈川县警方以涉嫌伤害当场逮捕一名 44 岁男子，他涉嫌 12 月 3 日在横滨市南区白妙町街头（横滨桥通商店街附近）拳打一名 61 岁中国籍女性面部并踢打她，女子头部出血送医，目前伤情稳定、无生命危险。男子承认嫌疑，供称以为对方在用手机拍他，要求删除照片；两人似乎并不相识。中国驻日本大使馆 12 月 8 日再次提醒在日中国公民注意安全，并称已向当地警方交涉、要求依法严惩。日本警方尚未公开男子国籍。此事在抖音热榜排第 17（848.6 万）。",
   "links": [
    {
     "title": "中国籍女性在横滨街头遭殴打 日本警方已逮捕涉案男子",
     "href": "https://www.zaobao.com.sg/news/china/story20261210-10131892",
     "site": "联合早报",
     "date": "2026-12-10"
    }
   ]
  }
 ],
 "videos": [
  {
   "title": "AI 版《聊斋》冲上热榜，Carmack 却在问「大家为什么反 AI」：AI 做的内容，观众到底在不满什么？",
   "detail": "切入点：抖音热榜第 27「AI版的聊斋系列太好看了」775.9 万；同一天程序员社区 Hacker News 上，John Carmack 发问「I am curious about the anti-AI motivations」，讨论 492 分、1,260 条评论，热门回复说他「已经不生活在和怀疑者相同的世界」。热点来源：抖音热榜（今日热榜约 10:36）、小红书站内搜索、HN 首页（约 10:50，帖子发于 12 月 9 日凌晨，今天仍在首页）。评论区在吵什么：小红书 AI 动画《聊斋·陆判》2,749 赞、397 评，观众一边追更（大量「@点点 更新了喊我」），一边挑穿帮「明朝的电线杆会不会太过于先进了」；HN 上则是版权、岗位被替代和「富人用得起最好的 AI」的不满。戳中的痛点：做内容的人既想用 AI 提效，又怕被说「AI 味」、怕版权和饭碗问题。和 AI 交叉：同一种技术，在娱乐内容里被当成新鲜感，在工程师社区里被当成威胁，分歧在于「谁受益、谁承担成本」【我的解读】。你的视角：你自己做口播和剪辑，可以讲清楚自己哪些环节用 AI、哪些坚持手做，以及观众能接受的边界在哪。关键数字：775.9 万（抖音热榜）；2,749 赞 / 397 评（小红书）；492 分 / 1,260 评（HN）。结构：1）开场：一边是 AI 聊斋上热榜，一边是 Carmack 被上千条评论围攻 2）观众在 AI 内容里挑的是什么：穿帮、AI 味还是版权 3）HN 上反 AI 的几类理由 4）我自己做视频用 AI 的边界 5）结尾：问观众能接受 AI 参与到哪一步"
  },
  {
   "title": "「35+ 找不到工作」刷屏年终总结，黄仁勋年薪 1 美元：AI 时代谁在为「降本」买单？",
   "detail": "切入点：抖音热榜第 39「我的2026年度自我总结」768.8 万、第 36「告别2026迎接2027」769.6 万；小红书「2026总结belike」（标签含 #失业）2.9 万赞、1,928 条评论，高赞评论「年纪太大找不到工作了（35+），总得有点钱了吧」「起码你过了充实的2026」。同一天 Hacker News 上「Why are we taking AI executives seriously?」745 分、702 条评论，热门回复直说「AI 做到 80%，就裁掉初级员工和大部分高级员工」。热点来源：抖音热榜（约 10:36）、小红书站内搜索（约 10:50）、HN 首页（约 10:50）。评论区在吵什么：小红书上是年龄、失业和攒钱焦虑；量子位「黄仁勋年薪降至1美元」笔记下评论「这是去当吉祥物了」「避税罢了」；HN 上是 AI 公司高管的说法到底该信几分。戳中的痛点：打工人担心 AI 降本最后落在自己头上，而高管的表态和自身利益绑在一起。和 AI 交叉：用今天的两条新闻对照——英伟达 10-Q 把风险因素从 3 条加到 11 条（TechCrunch），摩根大通从高频交易公司挖 AI 人才（IT之家援引彭博），资源在向少数岗位集中【我的解读】。你的视角：你在 NTU 做研究、也在申请 PhD，可以讲一个研究者眼里「被替代」和「被放大」的岗位各是什么样。关键数字：768.8 万 / 769.6 万（抖音热榜）；2.9 万赞 / 1,928 评（小红书）；745 分 / 702 评（HN）；1 美元（TechCrunch 报道的黄仁勋薪水）。结构：1）开场：年终总结里的「35+ 找不到工作」 2）高管怎么说 AI 替代、为什么不能全信 3）黄仁勋 1 美元年薪背后的 10-Q 4）哪些工作被 AI 放大而不是替代 5）结尾：请观众说说自己 2026 年最大的变化"
  }
 ],
 "sources": [
  "https://arxiv.org/abs/2503.14734",
  "https://arxiv.org/html/2503.14734v2",
  "https://github.com/NVIDIA/Isaac-GR00T",
  "https://arxiv.org/abs/2505.12705",
  "https://arxiv.org/abs/2602.16710",
  "https://arxiv.org/abs/2612.11989",
  "https://humanoiddojo.github.io/",
  "https://github.com/HumanoidDojo/HumanoidDojo-Benchmark",
  "https://arxiv.org/abs/2612.13193",
  "https://robota-ai.github.io/robota-rsi/",
  "https://arxiv.org/abs/2612.12968",
  "https://arxiv.org/html/2612.12968v1",
  "https://www.skild.ai/blogs/self-improvement-physical-world",
  "https://arxiv.org/abs/2606.22303",
  "https://techcrunch.com/2026/12/09/world-mechanics-launches-with-30-million-to-peer-inside-the-ai-that-powers-robots/",
  "https://techcrunch.com/2026/12/09/nvidia-just-issued-a-slew-of-new-warnings-about-problems-with-its-business/",
  "https://openai.com/index/mazda-openai-automotive-design-astra/",
  "https://blog.google/innovation-and-ai/technology/developers-tools/google-ai-ultra-eligible-coding-agents/",
  "https://openai.com/index/how-much-water-and-electricity-does-ai-use/",
  "https://tophub.today/n/K7GdaMgdQy",
  "https://www.xiaohongshu.com/explore",
  "https://news.ycombinator.com/",
  "https://www.federalreserve.gov/newsevents/pressreleases/monetary20261209a.htm",
  "https://www.chase.com/personal/investments/learning-and-insights/article/december-2026-federal-reserve-raises-rates-25-basis-points",
  "https://www.ithome.com/1/039/601.htm",
  "http://appropriations.house.gov/news/press-releases/house-passes-bill-keep-government-open-enact-milcon-va-and-leg-branch",
  "https://www.courthousenews.com/house-passes-stopgap-funding-in-hopes-of-avoiding-another-government-shutdown",
  "https://www.cnn.com/2026/12/09/politics/government-shutdown-funding-deal-republicans",
  "https://www.court.gov.cn/fabu/xiangqing/519831.html",
  "https://www.theguardian.com/us-news/2026/dec/09/fbi-director-kash-patel-visit-moscow",
  "https://www.zaobao.com.sg/news/china/story20261210-10131892",
  "https://arxiv.org/abs/2310.17596",
  "https://arxiv.org/html/2612.11989v1",
  "https://arxiv.org/html/2612.13193v1",
  "https://arxiv.org/abs/2612.13580",
  "https://arxiv.org/list/cs.RO/new",
  "https://aihot.news/",
  "https://news.ycombinator.com/item?id=50812260",
  "https://news.ycombinator.com/item?id=50822944"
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
