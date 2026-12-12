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
 "issueDate": "2026-12-12",
 "dateLabel": "2026 年 12 月 12 日",
 "weekday": "星期六",
 "timezone": "新加坡时间（UTC+8）",
 "window": "新闻覆盖新加坡时间 12 月 11 日上午约 10:30 至 12 月 12 日上午约 10:50，入选条目都点开了原始报道或官方发布。AI 线索来自 aihot.news（API 正常，24 小时窗口）、HN 首页（约 10:36）和网页搜索；NPR 原文配图抓取返回 403，那条政治新闻不配图，The Guardian 原文抓取返回 403，加沙一条改用半岛电视台原文。论文部分：arXiv cs.RO 12 月 10 日（UTC）提交、12 月 11 日公布的批次，三篇泛读逐篇读了 HTML 全文（PhAIL 另读 PDF 截图）；精读 DDPM 读 ar5iv 全文和附录，并对照 Diffusion Policy v5 与 Emelia 核对图谱的边。平台：抖音热榜前 50 和小红书推荐流由热榜文件提供（约 10:30–10:40，未登录浏览器；你的电脑当时离线，浏览走的是我这边的网络）；知乎、B 站榜单来自今日热榜聚合页（约 10:37）。",
 "focus": "今天的论文围绕「人形全身数据怎么扩」和「真机评测怎么做才可信」。精读 DDPM：随机取一个噪声等级、让网络猜加进去的噪声，这一个回归损失撑起了 Diffusion Policy 的动作生成头；FID 3.17 和似然不领先同时成立。泛读里 Emelia 在 G1 + SONIC 上自动扩参考动作库，真机 128 次 122 次成功、0 摔；PhAIL 用 3,788 次真机试验给出带置信区间的排名，π0.5 和 GR00T N1.7 都在 50% 左右。AI 动态看 Black Forest Labs 收购 mimic robotics 进入机器人、GPT-6.3 Astra 发布，以及 Anthropic 把自动化 AI 研发风险上调为「不确定」。",
 "cover": {
  "src": "asset:paper-3",
  "ratio": "3600/1640",
  "alt": "Emelia 总览（arXiv:2612.16207 Fig. 1）：探索—掌握—蒸馏循环把人形搬箱推箱的参考动作库覆盖率从 32% 扩到 100%，Unitree G1 真机 128 次 122 次成功、0 次摔倒",
  "credit": "arXiv:2612.16207 Fig. 1（HTML 全文原图）",
  "file": "paper-3.png"
 },
 "highlights": [
  {
   "lead": "1",
   "title": "精读 DDPM：一个「猜噪声」的回归损失，怎样变成 Diffusion Policy 的动作头",
   "detail": "CIFAR10 FID 3.17，只有「预测 ε + 不加权的 L_simple」组合做到；NLL 3.75 仍输给 Sparse Transformer 的 2.80（Table 1、Table 2）。",
   "meta": "arXiv:2006.11239",
   "target": "paper-ddpm"
  },
  {
   "lead": "2",
   "title": "Emelia：G1 人形自己扩搬箱推箱的参考动作库，OOD 52.85%→77.93%",
   "detail": "651 条重定向动作扩到 8,211 条，约 50 个 4090 GPU 小时；接冻结 SONIC 解码器上真机，128 次 122 次成功、0 摔（Table I、Table III）。",
   "meta": "arXiv:2612.16207",
   "target": "paper-emelia"
  },
  {
   "lead": "3",
   "title": "PhAIL：289 个真机任务、3,788 次试验，π0.5 51.7%、GR00T N1.7 50.0%",
   "detail": "遥操作 95.6%、GPT-6.2 Astra 81.1%；仿真和真机排名的 Kendall τ 只有 0.42，任务差异解释 79% 的方差（Table 3）。",
   "meta": "arXiv:2612.16633",
   "target": "paper-phail"
  },
  {
   "lead": "4",
   "title": "Black Forest Labs 收购 mimic robotics，成立机器人部门",
   "detail": "60 多人的苏黎世团队并入，FLUX-mimic 已在奥迪测试部署；PhAIL 上 FLUX-mimic-x 68.3%，排在 VLA 前面。",
   "meta": "BFL 官方博客",
   "target": "labs-bfl-mimic"
  }
 ],
 "callout": "和你最相关：Emelia 值得升级精读。它用的就是 G1 + 冻结的 SONIC 解码器，给出「怎样低成本扩人形全身参考数据」的完整配方：三轮共约 50 个 4090 GPU 小时，每轮只要 40–120 条人工标签来校准过程检查。最值得追的是只用结果检查的版本训练分布同样到了 OOD 约 77%，步态合格的成功率却在 40.5 封顶；精读的 DDPM 则对应你动作头那一层，Emelia 的探索器也是扩散模型，用 4 步 DDIM。",
 "papersIntro": "今天的泛读从 arXiv cs.RO 12 月 11 日公布的批次里选了 3 篇，首屏按四问写：研究什么、改了什么、关键结果和条件、对你的阅读价值。精读按精读计划表走 AI 基础线的 DDPM，围绕两个问题：图像怎样被加噪又被一步步还原，以及样本质量好和似然不好为什么能同时成立。",
 "papersNote": "同批次里还看了 Robot Daily Exam（arXiv:2612.15352）：只在仿真里测自我改进的 robot-use agent，作者自己发现用户模拟器验证器会高估成功率，暂不选入；CanonMimic（arXiv:2612.17317）和 ETH 的 LoNG（arXiv:2612.15247）是人形动作模仿和导航方向，与今天三篇重叠较多，未选入。",
 "papers": [
  {
   "id": "paper-ddpm",
   "deepRead": true,
   "short": "DDPM",
   "title": "Denoising Diffusion Probabilistic Models",
   "orgs": "UC Berkeley（Jonathan Ho、Ajay Jain、Pieter Abbeel）",
   "body": "今天精读 AI 基础线的 DDPM，它是 Diffusion Policy 的源头，也是后来 flow matching 动作头的前一代。只讲两件事：一张图怎样被一步步加噪成纯噪声、网络又凭一个「猜噪声」的回归损失学会反过来去噪；以及 CIFAR10 FID 3.17 和对数似然并不领先这两件事同时成立，说明它到底学好了什么。",
   "tags": [
    "foundation",
    "diffusion",
    "生成模型"
   ],
   "image": {
    "src": "asset:paper-1",
    "ratio": "1275/211",
    "alt": "DDPM 的有向图模型（arXiv:2006.11239 Figure 2）：x_T → … → x_t → x_{t−1} → … → x_0，从右往左的实线箭头是学到的反向过程 p_θ(x_{t−1}|x_t)，从左往右的虚线箭头是固定的前向加噪过程 q(x_t|x_{t−1})",
    "credit": "arXiv:2006.11239 Figure 2（ar5iv 全文原图）",
    "file": "paper-1.png"
   },
   "images": [
    {
     "src": "asset:paper-1",
     "ratio": "1275/211",
     "alt": "DDPM 的有向图模型（arXiv:2006.11239 Figure 2）：x_T → … → x_t → x_{t−1} → … → x_0，从右往左的实线箭头是学到的反向过程 p_θ(x_{t−1}|x_t)，从左往右的虚线箭头是固定的前向加噪过程 q(x_t|x_{t−1})",
     "credit": "arXiv:2006.11239 Figure 2（ar5iv 全文原图）",
     "file": "paper-1.png"
    },
    {
     "src": "asset:paper-1b",
     "ratio": "1678/422",
     "alt": "DDPM 的 Algorithm 1（训练）和 Algorithm 2（采样）（arXiv:2006.11239）：训练时取 x_0、均匀取 t∈{1,…,T}、取 ε~N(0,I)，对 ‖ε − ε_θ(√ᾱ_t x_0 + √(1−ᾱ_t) ε, t)‖² 做梯度下降；采样时从 x_T~N(0,I) 出发，t 从 T 到 1 逐步按 x_{t−1} = 1/√α_t (x_t − (1−α_t)/√(1−ᾱ_t) ε_θ(x_t,t)) + σ_t z 去噪",
     "credit": "arXiv:2006.11239 Algorithm 1、2（ar5iv 全文原图）",
     "file": "paper-1b.png"
    }
   ],
   "deep": {
    "scope": "材料范围：arXiv:2006.11239 v2（2020 年 12 月 16 日）全文与附录，正文按 ar5iv HTML 读（PDF 抽文字公式乱码，公式和表格以 HTML 为准）；对照了 Diffusion Policy v5（arXiv:2303.04137）Sec. 2–3 里怎样把 DDPM 用到动作上，以及今天泛读的 Emelia Sec. III-C。没有跑代码，计算量和超参数按附录 B 原文抄录。",
    "twoThings": [
     "一张 32×32 的图怎样在 1000 步里被加噪成纯高斯噪声？网络为什么只要回归「这一步加进去的噪声 ε」，就能学会从噪声一步步还原图像？",
     "Table 1 里 FID 3.17 领先多数 GAN，但 NLL 3.75 bits/dim 输给 PixelCNN 一类似然模型：样本质量好和似然不好为什么能同时成立？这对拿它生成机器人动作意味着什么？"
    ],
    "opening": [
     "2020 年之前，图像生成的主角是 GAN（样本清晰但训练不稳、容易丢模式）和自回归、flow 一类似然模型（似然好但样本质量和速度不理想）。Sohl-Dickstein 等 2015 年提出的扩散概率模型思路漂亮——把数据慢慢加噪成噪声，再学反向过程——但样本质量一直不行，原始扩散模型在 CIFAR10 上 NLL ≤5.40（Table 1）。",
     "DDPM 的贡献不是新框架，而是一组让它真正好用的选择：前向过程方差固定、反向方差也固定，让网络预测噪声 ε 而不是均值，再把变分下界里的加权去掉，得到一个简单的均方误差损失 L_simple（Sec. 3）。结果是 CIFAR10 无条件 FID 3.17、LSUN 256×256 样本接近 ProgressiveGAN（Table 1、Table 3）。三年后，Diffusion Policy 把同一套训练和采样搬到机器人动作序列上（Diffusion Policy Sec. 2）。"
    ],
    "method": [
     {
      "q": "前向过程：一张图怎样在 1000 步里变成纯噪声？",
      "blocks": [
       {
        "p": "【说明性示例】拿一张 CIFAR10 的「青蛙」图 x_0（像素缩放到 [−1, 1]）。前向过程每一步都按 q(x_t|x_{t−1}) = N(√(1−β_t) x_{t−1}, β_t I) 把上一步缩小一点、再加一点高斯噪声；β_t 从 β_1 = 10⁻⁴ 线性增加到 β_T = 0.02，T = 1000（Sec. 2、Sec. 4）。这个过程没有任何可学参数。"
       },
       {
        "steps": [
         {
          "k": "闭式跳步",
          "v": "【原文结果】记 α_t = 1−β_t、ᾱ_t = ∏α_s，则任意一步可以从 x_0 一次采到：q(x_t|x_0) = N(√ᾱ_t x_0, (1−ᾱ_t) I)（Eq. 4）。训练时不用真的跑 t 步，取一个 ε~N(0,I) 就有 x_t = √ᾱ_t x_0 + √(1−ᾱ_t) ε。"
         },
         {
          "k": "终点",
          "v": "【原文结果】按这组 β，x_T 和标准高斯几乎一样：L_T = D_KL(q(x_T|x_0) ‖ N(0,I)) ≈ 10⁻⁵ bits/dim（Sec. 4）。所以采样可以直接从纯高斯噪声开始。"
         },
         {
          "k": "青蛙在哪一步消失",
          "v": "【说明性示例】t=100 时信号系数 √ᾱ_t 约 0.95、噪声系数约 0.32，青蛙轮廓清楚；t=250 时两者约 0.72 和 0.69；t=500 时约 0.28 和 0.96，只剩大块颜色；t=1000 时信号系数约 0.006，已经看不出青蛙（按线性 β 表自己算的近似值，不是论文给的数字）。"
         }
        ]
       },
       {
        "figure": {
         "img": {
          "src": "asset:paper-1",
          "ratio": "1275/211",
          "alt": "DDPM 的有向图模型（arXiv:2006.11239 Figure 2）：x_T → … → x_t → x_{t−1} → … → x_0，从右往左的实线箭头是学到的反向过程 p_θ(x_{t−1}|x_t)，从左往右的虚线箭头是固定的前向加噪过程 q(x_t|x_{t−1})",
          "credit": "arXiv:2006.11239 Figure 2（ar5iv 全文原图）",
          "file": "paper-1.png"
         },
         "read": "怎么读这张图：只有两种箭头。虚线 q 是固定的加噪，从 x_0 走到 x_T；实线 p_θ 是要学的去噪，从 x_T 走回 x_0。整篇论文都在回答一件事：怎样训练实线箭头，让它近似虚线箭头的反向。"
        }
       }
      ]
     },
     {
      "q": "反向过程：网络到底学什么？为什么是「猜噪声」？",
      "blocks": [
       {
        "p": "【原文结果】反向每一步也设成高斯：p_θ(x_{t−1}|x_t) = N(μ_θ(x_t,t), σ_t² I)，方差 σ_t² 不学，取 β_t 或 β̃_t，两者结果相近（Sec. 3.2）。要学的只有均值 μ_θ。作者把 μ_θ 写成「从 x_t 里减掉网络预测的噪声」：μ_θ = 1/√α_t · (x_t − β_t/√(1−ᾱ_t) · ε_θ(x_t,t))（Eq. 11），于是网络的输出就是对噪声 ε 的预测。"
       },
       {
        "p": "【说明性示例】回到青蛙：训练时随机抽 t=500，抽一个噪声 ε，算出加噪图 x_500，把 (x_500, t=500) 喂给 U-Net，让它输出 ε_θ，损失就是 ‖ε − ε_θ‖²。下一个样本可能抽到 t=37 或 t=912。整套训练就是 Algorithm 1 这 6 行，没有对抗、没有逐像素自回归。"
       },
       {
        "steps": [
         {
          "k": "L_simple",
          "v": "【原文结果】完整变分下界里每个 t 的项都有一个系数；L_simple 把系数全部去掉，只保留 E_{t,x_0,ε}‖ε − ε_θ(√ᾱ_t x_0 + √(1−ᾱ_t) ε, t)‖²，t 在 1…T 上均匀取（Eq. 14）。作者解释这相当于降低小 t（几乎没噪声、很容易去噪）的权重，让网络把力气花在难的大 t 上（Sec. 3.4）。"
         },
         {
          "k": "和 score matching 的关系",
          "v": "【原文结果】ε-预测形式让训练目标等价于多个噪声尺度上的去噪 score matching，采样过程类似带学习梯度的 Langevin 动力学（Sec. 3.2、附录 C），这把 DDPM 和 NCSN 一类基于 score 的模型连了起来。"
         },
         {
          "k": "网络",
          "v": "【原文结果】U-Net（基于 PixelCNN++ 的骨架），group normalization，16×16 分辨率加 self-attention，时间步 t 用 Transformer 式的正弦位置编码加进每个残差块；所有 t 共享一套参数（Sec. 4、附录 B）。CIFAR10 模型 35.7M 参数，256×256 模型 114M 参数。"
         }
        ]
       },
       {
        "figure": {
         "img": {
          "src": "asset:paper-1b",
          "ratio": "1678/422",
          "alt": "DDPM 的 Algorithm 1（训练）和 Algorithm 2（采样）（arXiv:2006.11239）：训练时取 x_0、均匀取 t∈{1,…,T}、取 ε~N(0,I)，对 ‖ε − ε_θ(√ᾱ_t x_0 + √(1−ᾱ_t) ε, t)‖² 做梯度下降；采样时从 x_T~N(0,I) 出发，t 从 T 到 1 逐步按 x_{t−1} = 1/√α_t (x_t − (1−α_t)/√(1−ᾱ_t) ε_θ(x_t,t)) + σ_t z 去噪",
          "credit": "arXiv:2006.11239 Algorithm 1、2（ar5iv 全文原图）",
          "file": "paper-1b.png"
         },
         "read": "怎么读这张图：左边 Algorithm 1 是训练，关键是第 5 行——网络输入是「按闭式公式一步加好噪的图」和 t，目标是那份噪声本身。右边 Algorithm 2 是采样，第 4 行每一步都要调用一次网络，所以生成一张图要跑 T=1000 次前向。机器人里的 Diffusion Policy 就是把 x 换成未来一段动作、给网络再加上观测条件（Diffusion Policy Sec. 2.1–2.2）。"
        }
       }
      ]
     },
     {
      "q": "采样：从纯噪声到一张图要走多少步、花多少算力？",
      "blocks": [
       {
        "p": "【原文结果】采样从 x_T~N(0,I) 出发，每一步 x_{t−1} = 1/√α_t (x_t − (1−α_t)/√(1−ᾱ_t) ε_θ(x_t,t)) + σ_t z，最后一步不加噪（Algorithm 2）。一共 1000 次网络前向。"
       },
       {
        "steps": [
         {
          "k": "训练开销",
          "v": "【原文结果】CIFAR10 模型在 TPU v3-8 上约 21 步/秒，batch 128 训练 80 万步约 10.6 小时（附录 B）。"
         },
         {
          "k": "采样开销",
          "v": "【原文结果】同一硬件上 CIFAR10 一次生成 256 张约 17 秒；256×256 模型生成 128 张约 300 秒（附录 B）。"
         },
         {
          "k": "其他设置",
          "v": "【原文结果】dropout 0.1（CIFAR10），EMA 衰减 0.9999，学习率 2×10⁻⁴；最终模型只训练一次，报告训练过程中 FID 最好的检查点（附录 B）。【我的解读】「按训练过程中最好的 FID 选检查点」在今天看是乐观的报告方式，读 Table 1 时要记住这一点。"
         }
        ]
       }
      ]
     }
    ],
    "experiments": [
     {
      "title": "Table 1：CIFAR10 上 FID 领先，似然却不领先",
      "question": "要区分两种解释：DDPM 是一个各方面都更好的生成模型；还是它在「样本看起来像」上很强，在「给数据分配概率」上并不比专门的似然模型强。",
      "setup": "无条件 CIFAR10，50,000 个样本算 FID 和 Inception Score，NLL 用测试集变分下界（括号里是训练集）。对比对象包括条件和无条件 GAN、NCSN（score 模型）、Gated PixelCNN、Sparse Transformer 和 2015 年的原始扩散模型（Table 1）。",
      "observed": "【原文结果】L_simple 版本 IS 9.46±0.11、FID 3.17，NLL ≤3.75（训练集 3.72）；用完整变分下界 L、固定各向同性方差的版本 FID 13.51，但 NLL 更好，≤3.70。原始扩散模型 NLL ≤5.40；Sparse Transformer NLL 2.80；StyleGAN2+ADA FID 3.26。作者另报 FID 对测试集是 5.24（Sec. 4.1）。",
      "verdict": "在这个数据集上，DDPM 的样本质量（FID）可以和最好的 GAN 比，但似然明显不如自回归模型；而且「为了样本质量去掉权重」和「为了似然保留变分下界」之间存在取舍。",
      "lookAgain": "两个 DDPM 版本的差别（FID 3.17 对 13.51、NLL 3.75 对 3.70）只来自训练目标是否加权，网络和采样相同——这是同一张表里最干净的一组对照。和 GAN 的比较则不受控：网络、训练量和检查点选择方式都不同。",
      "table": {
       "caption": "Table 1：CIFAR10 结果（节选）",
       "source": "照 arXiv:2006.11239 Table 1 抄录；NLL 为测试集上界（括号内为训练集），「—」为原表未报",
       "columns": [
        "模型",
        "IS",
        "FID",
        "NLL（bits/dim）"
       ],
       "rows": [
        [
         "DDPM（L，固定各向同性 Σ）",
         "7.67±0.13",
         "13.51",
         "≤3.70（3.69）"
        ],
        [
         "DDPM（L_simple）",
         "9.46±0.11",
         "3.17",
         "≤3.75（3.72）"
        ],
        [
         "StyleGAN2 + ADA（v1）",
         "9.74±0.05",
         "3.26",
         "—"
        ],
        [
         "NCSN",
         "8.87±0.12",
         "25.32",
         "—"
        ],
        [
         "SNGAN-DDLS",
         "9.09±0.10",
         "15.42",
         "—"
        ],
        [
         "Gated PixelCNN",
         "4.60",
         "65.93",
         "3.03（2.90）"
        ],
        [
         "Sparse Transformer",
         "—",
         "—",
         "2.80"
        ],
        [
         "Diffusion（原始，2015）",
         "—",
         "—",
         "≤5.40"
        ]
       ],
       "align": [
        "start",
        "end",
        "end",
        "end"
       ]
      },
      "read": "怎么读这张表：先横向比两行 DDPM，只换了损失加权，FID 从 13.51 降到 3.17，NLL 从 3.70 升到 3.75——样本质量和似然朝相反方向走。再纵向看 NLL 一列：DDPM 好于原始扩散模型（5.40），但离 Sparse Transformer（2.80）很远。最后看 FID 一列：3.17 和 StyleGAN2+ADA 的 3.26 在同一水平，NCSN 是 25.32。",
      "figure": {
       "img": {
        "src": "asset:news-9",
        "ratio": "512/512",
        "alt": "DDPM 在 CelebA-HQ 256×256 上生成的 16 张人脸样本（arXiv:2006.11239 Figure 1 左半）",
        "credit": "arXiv:2006.11239 Figure 1（ar5iv 全文原图）",
        "file": "news-9.png"
       },
       "read": "怎么读这张图：这是 CelebA-HQ 256×256 的生成样本，用来直观感受 Table 3 那一档的质量。它是挑出来展示的样本，不代表平均水平。"
      }
     },
     {
      "title": "Table 2：去掉加权、改成猜噪声，到底哪一步起作用？",
      "question": "FID 3.17 来自「预测 ε」这个参数化，还是来自「去掉变分下界的加权」，还是两者缺一不可？",
      "setup": "同一网络、CIFAR10，交叉比较两种预测目标（预测前向后验均值 μ̃，或预测噪声 ε）和三种训练目标（完整变分下界 L 配学习的对角方差、L 配固定各向同性方差、不加权的均方误差）。空格表示训练不稳定、没有结果（Table 2）。",
      "observed": "【原文结果】预测 μ̃：L + 学习对角方差 IS 7.28±0.10 / FID 23.69；L + 固定方差 8.06±0.09 / 13.22；‖μ̃ − μ̃_θ‖² 不稳定。预测 ε：L + 学习对角方差不稳定；L + 固定方差 7.67±0.13 / 13.51；L_simple 9.46±0.11 / 3.17。【作者解释】预测 μ̃ 只在用真正的变分下界训练时才行，预测 ε 配固定方差的变分下界时与预测 μ̃ 相当，配 L_simple 时好得多（Sec. 4.2）。",
      "verdict": "两个选择缺一不可：只有「预测 ε」与「去掉加权的 L_simple」组合在一起，FID 才降到 3.17；ε-预测配加权的变分下界（13.51），与 μ̃-预测配固定方差（13.22）几乎一样。学习方差在两种参数化下都表现差或不稳定。",
      "lookAgain": "表里只比了 μ̃ 和 ε 两种预测目标；作者正文提到早期预测 x_0 的尝试样本质量更差（Sec. 3.2），但没有放进表格。所以「ε 优于 x_0」只能算作者的文字说明，没有表格证据。",
      "table": {
       "caption": "Table 2：反向过程参数化与训练目标的消融（无条件 CIFAR10）",
       "source": "照 arXiv:2006.11239 Table 2 抄录；「不稳定」对应原表空格（训练不稳定）",
       "columns": [
        "预测目标",
        "训练目标",
        "IS",
        "FID"
       ],
       "rows": [
        [
         "μ̃",
         "L，学习对角 Σ",
         "7.28±0.10",
         "23.69"
        ],
        [
         "μ̃",
         "L，固定各向同性 Σ",
         "8.06±0.09",
         "13.22"
        ],
        [
         "μ̃",
         "‖μ̃ − μ̃_θ‖²",
         "不稳定",
         "不稳定"
        ],
        [
         "ε",
         "L，学习对角 Σ",
         "不稳定",
         "不稳定"
        ],
        [
         "ε",
         "L，固定各向同性 Σ",
         "7.67±0.13",
         "13.51"
        ],
        [
         "ε",
         "‖ε̃ − ε_θ‖²（L_simple）",
         "9.46±0.11",
         "3.17"
        ]
       ],
       "align": [
        "start",
        "start",
        "end",
        "end"
       ]
      },
      "read": "怎么读这张表：按行两两比。第 2 行和第 5 行都是「L + 固定方差」，只换了预测目标，FID 13.22 对 13.51，几乎没差别；第 5 行和第 6 行都是预测 ε，只换了训练目标，FID 13.51 降到 3.17。所以大部分收益来自去掉加权，而「预测 ε」是让去掉加权之后还能稳定训练的前提（对照第 3 行：μ̃ 配不加权的 MSE 直接不稳定）。"
     },
     {
      "title": "Sec. 4.3 与 Table 4：码长大半花在看不见的细节上",
      "question": "既然 FID 很好，为什么 NLL 不好？损失到底花在了图像的哪些部分？",
      "setup": "把 L_simple 训练的 CIFAR10 模型看成一个渐进式有损压缩器：在反向过程第 t 步截断，算到这一步已经传输的码率（rate）和用 x̂_0 重建的失真（distortion，RMSE，像素范围 0–255）。x̂_0 用 Eq. 15 从 x_t 一步估计（Sec. 4.3）。",
      "observed": "【原文结果】总码长中 rate 1.78 bits/dim、distortion 1.97 bits/dim，对应 RMSE 0.95——比一个灰度级还小。Table 4 显示：反向过程走到 t=900 时 rate 只有约 0.12 bits/dim，RMSE 已是 12.0；t=500 时 rate 0.007，RMSE 38.0；t=100 时 rate 约 0，RMSE 67.6。【作者解释】超过一半的无损码长用来描述人眼看不出的失真，所以 NLL 不占优，但样本质量好（Sec. 4.3）。",
      "verdict": "DDPM 的「能力」集中在把粗结构和中等细节生成对；按似然计分时，大量比特花在像素级的微小噪声上。这是一种 inductive bias，不是缺陷本身。",
      "lookAgain": "Table 4 的行是按「反向过程走到第几步」排列的，越往下越接近纯噪声；读的时候要反过来想：生成时先确定的是表格下方那几行对应的粗结构。",
      "table": {
       "caption": "Table 4：CIFAR10 测试集上的渐进式有损压缩（rate–distortion 节选）",
       "source": "照 arXiv:2006.11239 附录 Table 4 抄录；rate 单位 bits/dim，distortion 为 RMSE（像素 0–255）",
       "columns": [
        "反向过程步数 T−t",
        "Rate（bits/dim）",
        "Distortion（RMSE）"
       ],
       "rows": [
        [
         "1000",
         "1.77581",
         "0.95136"
        ],
        [
         "900",
         "0.11994",
         "12.02277"
        ],
        [
         "500",
         "0.00716",
         "38.03236"
        ],
        [
         "100",
         "0.00000",
         "67.60125"
        ]
       ],
       "align": [
        "start",
        "end",
        "end"
       ]
      },
      "read": "怎么读这张表：第一行是走完全部 1000 步，花了 1.78 bits/dim，重建误差不到 1 个灰度级。第二行只走了 900 步（还差最后 100 步），码率掉到 0.12，误差升到 12——也就是说，最后 100 步花掉了九成以上的比特，换来的只是 12 个灰度级以内的细节。",
      "figure": {
       "img": {
        "src": "asset:paper-5",
        "ratio": "2701/574",
        "alt": "DDPM 随机解码示意（arXiv:2006.11239 Figure 7）：以同一个中间状态 x_t 为条件多次采样（t∈{1000, 750, 500, 250}）；每组右下角是 x_t，其余是从它生成的样本。从 x_1000 分叉时样本差别很大，分叉越晚，样本越多地共享性别、发色、眼镜、姿态和表情等高层属性",
        "credit": "arXiv:2006.11239 Figure 7（ar5iv 全文原图）",
        "file": "paper-5.jpg"
       },
       "read": "怎么读这张图：每一组都从同一个 x_t 出发多次采样。从 x_1000 分叉时，几张样本差别很大；从更后面的步骤分叉，样本共享性别、发色、眼镜、姿态和表情这类高层属性（附录 Figure 7 说明）。作者据此认为 x_750 这样肉眼看不出内容的中间状态已经编码了这些属性。这和 Table 4 是同一件事：粗结构在反向过程早期就确定，后期主要在补细节。"
      }
     }
    ],
    "failure": {
     "title": "插值能平滑改变姿态和肤色，眼镜却不行：平滑的隐空间不等于每个属性都连续",
     "task": "【原文结果】隐空间插值（Sec. 4.3，Figure 8）：把两张 CelebA-HQ 测试图各用前向过程加噪到 t=500，在加噪后的图之间线性插值，再用反向过程去噪。",
     "right": "【原文结果】插值序列在姿态、肤色、发型、表情和背景上平滑变化，重建结果高质量（Figure 8）。",
     "wrong": "【原文结果】作者写明插值能平滑改变姿态、肤色、发型、表情和背景，「but not eyewear」——眼镜不在其中（Sec. 4.3）。【我的解读，来自图示】Figure 8 的插值序列里，眼镜表现为有或无，看不到逐渐变化的中间状态。",
     "cause": "【我的解读】反向过程是随机的，从 t=500 出发时粗结构大多已经由 x_t 决定，但「有没有眼镜」这类二值属性落在两个模式之间时，去噪过程会把中间点推向其中一个模式，而不是生成「半副眼镜」。这恰好是扩散模型能表示多峰分布的另一面【待验证】。",
     "lesson": "这个案例帮读者区分「多峰」的好处和代价：Diffusion Policy 正是看中扩散模型能表达多峰动作分布，在 Push-T 里从左绕和从右绕两种走法之间选一种而不是取平均（Diffusion Policy Sec. 1、Sec. 4.1、Fig. 3）；同样的机制在插值时表现为离散跳变。"
    },
    "takeaways": [
     "DDPM 的训练只做一件事：随机选一个噪声等级 t，按闭式公式给数据加噪，让网络猜出加进去的噪声 ε，损失是均方误差（Eq. 14，Algorithm 1）。",
     "FID 3.17 来自「预测 ε」加「去掉变分下界加权」两个选择一起（Table 2），代价是似然不领先、采样要 1000 次网络前向（Table 1、附录 B）。机器人里用到的就是这套东西：Diffusion Policy 把 x 换成动作序列、加上观测条件，并沿用 ε-预测的 MSE 损失（Diffusion Policy Sec. 2–2.2）；它解决的是多峰示教，要付出的是推理延迟。"
    ],
    "lookHere": "Table 2 加 Sec. 3.2 末尾和 Sec. 4.2 的文字。带着这个问题去看：在你要训练的动作生成头里，预测噪声 ε、预测干净动作 x_0、还是预测速度（flow matching），哪一个对应 Table 2 里「不加权也稳定」的那一行？",
    "research": "它出现在 VLA 的「动作生成头 / 动作解码器」这一层：决定上游的视觉-语言特征怎样变成一段连续、可能多峰的动作。Diffusion Policy 写明「We formulate visuomotor robot policies as DDPMs」，并把 DDPM 的 ε-预测 MSE 损失改成以观测为条件（Diffusion Policy Sec. 2、Sec. 2.1–2.2，【原文结果】）；它同时把 DDPM 的线性 β 表换成 iDDPM 的平方余弦表，并用 DDIM 把推理压到 10 步、在 RTX 3080 上约 0.1 秒（Diffusion Policy Sec. 3.3–3.4，【原文结果】）。π0 和 GR00T N1 的动作头用的是 flow matching，可以看成 DDPM 这条「从噪声迭代生成动作块」路线的下一代（见各自精读页）。今天泛读的 Emelia 里，探索策略是一个约 19.5M 的扩散世界-动作模型，执行时用 4 步 DDIM（Emelia Sec. III-C，【原文结果】）。【我的解读】和你做人形全身控制最直接的联系是推理成本：DDPM 原版要 1000 步，50 Hz 的全身控制每步只有 20 ms，所以实际系统都要靠 DDIM、少步 flow 或 action chunk 来摊薄；读到人形 VLA 论文时，先查它的动作头用几步去噪、每次生成多长的动作块。",
    "history": "【原文结果】arXiv 2020 年 6 月挂出，v2 为 2020 年 12 月 16 日版本，发表于 NeurIPS 2020。作者写明直接建立在 Sohl-Dickstein 等 2015 年的扩散概率模型上（Sec. 1–2），ε-预测与 NCSN（Song & Ermon 2019）的去噪 score matching 有等价关系（Sec. 3.2、附录 C）。之后的 DDIM（arXiv:2010.02502）沿用同一训练目标、改成非马尔可夫的确定性采样以减少步数；Diffusion Policy 引用的平方余弦噪声表来自 Improved DDPM（Diffusion Policy Sec. 3.3）。",
    "followups": [
     {
      "href": "https://arxiv.org/abs/2303.04137",
      "kept": "【原文结果】沿用 DDPM 的前向加噪、ε-预测和均方误差训练目标，把生成对象从图像换成未来一段机器人动作（Diffusion Policy Sec. 2–2.2）。",
      "changed": "【原文结果】网络以观测为条件、生成 action chunk 并 receding horizon 执行；噪声表换成平方余弦表，推理用 DDIM 10 步（Sec. 2.3、3.3、3.4）。",
      "name": "Diffusion Policy: Visuomotor Policy Learning via Action Diffusion（arXiv:2303.04137）"
     },
     {
      "href": "https://arxiv.org/abs/2410.24164",
      "kept": "【我的解读】保留「从噪声出发、迭代生成一整段连续动作」的思路，动作头和 VLM 分开权重。",
      "changed": "【原文结果】用 conditional flow matching 训练约 300M 的 action expert，一次生成 H=50 的动作块（π0 Sec. IV，见 π0 精读页）。",
      "name": "π0: A Vision-Language-Action Flow Model for General Robot Control（arXiv:2410.24164）"
     },
     {
      "href": "https://arxiv.org/abs/2010.02502",
      "kept": "【作者解释】与 DDPM 使用相同的训练过程，训练好的 DDPM 模型可以直接用（DDIM 摘要）。",
      "changed": "【作者解释】把前向过程推广为非马尔可夫过程，得到确定性、可以跳步的采样，采样步数大幅减少（DDIM 摘要）。",
      "name": "Denoising Diffusion Implicit Models（arXiv:2010.02502）"
     }
    ],
    "corrections": [
     "常见说法「DDPM 是最强的生成模型」需要加条件：它在 CIFAR10 上的 FID 和最好的 GAN 同档，但 NLL 3.75 bits/dim 明显不如 Sparse Transformer 的 2.80（Table 1），作者自己在 Sec. 4.3 解释了原因。",
     "常见说法「扩散模型训练目标就是变分下界」不准确：DDPM 最好的结果来自去掉加权的 L_simple，而带权重的变分下界版本 FID 是 13.51（Table 1、Table 2）。"
    ]
   },
   "links": [
    {
     "title": "arXiv:2006.11239",
     "href": "https://arxiv.org/abs/2006.11239",
     "site": "arXiv"
    },
    {
     "title": "官方代码（TensorFlow）",
     "href": "https://github.com/hojonathanho/diffusion",
     "site": "GitHub"
    }
   ],
   "library": {
    "id": "ddpm",
    "short": "DDPM",
    "title": "Denoising Diffusion Probabilistic Models",
    "year": 2020,
    "venue": "NeurIPS 2020（arXiv v2）",
    "orgs": "UC Berkeley",
    "links": [
     {
      "title": "arXiv:2006.11239",
      "href": "https://arxiv.org/abs/2006.11239"
     }
    ],
    "areas": [
     {
      "area": "arch",
      "sub": "fnd-gen"
     }
    ],
    "whatItDoes": "把数据用固定的 1000 步高斯加噪过程变成纯噪声，再训练一个共享参数的 U-Net 学反向去噪；生成时从纯高斯噪声出发逐步去噪得到样本。",
    "mechanism": "前向 q(x_t|x_0) 有闭式解，训练时随机取 t 一步加噪；网络预测加进去的噪声 ε，损失是不加权的均方误差 L_simple；反向方差固定为 β_t。采样按 Algorithm 2 走 T 步，每步调用一次网络。",
    "keyResults": [
     {
      "text": "CIFAR10 无条件：L_simple 版本 IS 9.46、FID 3.17，NLL ≤3.75 bits/dim；加权变分下界版本 FID 13.51、NLL ≤3.70。",
      "loc": "Table 1"
     },
     {
      "text": "消融：只有「预测 ε + L_simple」组合 FID 3.17；ε 配加权下界 13.51，μ̃ 配固定方差 13.22；学习方差不稳定或更差。",
      "loc": "Table 2，Sec. 4.2"
     },
     {
      "text": "LSUN 256×256 FID：Bedroom 6.36（大模型 4.90）、Church 7.89、Cat 19.75。",
      "loc": "Table 3"
     },
     {
      "text": "码长中 rate 1.78、distortion 1.97 bits/dim（RMSE 0.95），超过一半的码长描述人眼看不出的失真。",
      "loc": "Sec. 4.3，Table 4"
     }
    ],
    "limitations": [
     {
      "label": "原文结果",
      "text": "对数似然不如自回归模型（NLL 3.75 对 Sparse Transformer 2.80）。",
      "source": "Table 1、Sec. 4.3"
     },
     {
      "label": "原文结果",
      "text": "采样要 T=1000 次网络前向；CIFAR10 生成 256 张约 17 秒、256×256 生成 128 张约 300 秒（TPU v3-8）。",
      "source": "附录 B"
     },
     {
      "label": "原文结果",
      "text": "学习反向方差会导致训练不稳定或样本质量变差。",
      "source": "Table 2、Sec. 3.2"
     },
     {
      "label": "原文结果",
      "text": "隐空间插值能平滑改变姿态、肤色等属性，但眼镜除外。",
      "source": "Sec. 4.3、Figure 8"
     }
    ],
    "openQuestions": [
     {
      "qid": "q-inference-cost",
      "note": "DDPM 原版 1000 步去噪是这个问题的起点；后续 DDIM、少步 flow 和 action chunk 都是在压它。",
      "label": "我的解读"
     },
     {
      "qid": "q-multimodal-needed",
      "note": "DDPM 一类扩散模型能表示多峰分布，Diffusion Policy 把这一点列为选择扩散的首要理由（Diffusion Policy Sec. 4.1）。",
      "label": "我的解读"
     }
    ],
    "newQuestions": {
     "q-diffusion-param": {
      "area": "arch",
      "text": "动作生成头里预测噪声 ε、干净动作 x_0 还是速度（flow matching），在少步推理和高频闭环下哪种更稳？DDPM 只在图像上比了 ε 和 μ̃。"
     }
    },
    "borrow": "读机器人扩散或 flow 策略时，先问三件事：预测目标是什么（ε / x_0 / 速度），损失有没有按 t 加权，推理用几步。DDPM 的 Table 2 说明这几个选择会让结果差好几倍。",
    "uncertain": [
     "正文按 ar5iv HTML 读，个别公式编号以 HTML 版为准；venue 按 arXiv 页面和论文页脚记为 NeurIPS 2020。",
     "π0 的 followup 中「保留的思路」是我的归纳，π0 原文没有直接把自己表述为 DDPM 的后续。"
    ],
    "nodes": [
     {
      "id": "diffusion-2015",
      "label": "扩散概率模型（Sohl-Dickstein 2015）",
      "year": 2015,
      "area": "arch",
      "url": "https://arxiv.org/abs/1503.03585"
     },
     {
      "id": "ncsn",
      "label": "NCSN",
      "year": 2019,
      "area": "arch",
      "url": "https://arxiv.org/abs/1907.05600"
     },
     {
      "id": "ddim",
      "label": "DDIM",
      "year": 2020,
      "area": "arch",
      "url": "https://arxiv.org/abs/2010.02502"
     }
    ],
    "edges": [
     {
      "source": "ddpm",
      "target": "diffusion-2015",
      "type": "沿用",
      "reason": "DDPM 直接采用 Sohl-Dickstein 等的扩散概率模型框架（固定前向加噪、学习反向马尔可夫链），改的是参数化和训练目标。",
      "loc": "DDPM Sec. 1–2",
      "label": "原文结果"
     },
     {
      "source": "ddpm",
      "target": "ncsn",
      "type": "作为基线",
      "reason": "Table 1 把 NCSN 作为对比（FID 25.32 对 3.17），并说明 ε-预测等价于多噪声尺度的去噪 score matching。",
      "loc": "DDPM Table 1，Sec. 3.2",
      "label": "原文结果"
     },
     {
      "source": "diffusion-policy",
      "target": "ddpm",
      "type": "沿用",
      "reason": "Diffusion Policy 把视觉运动策略写成 DDPM，沿用 ε-预测的均方误差训练目标，只是把生成对象换成动作序列并以观测为条件。",
      "loc": "Diffusion Policy Sec. 2–2.2",
      "label": "原文结果"
     },
     {
      "source": "ddim",
      "target": "ddpm",
      "type": "改掉",
      "reason": "沿用 DDPM 的训练目标，把采样改成非马尔可夫的确定性过程以减少步数。",
      "loc": "DDIM 摘要",
      "label": "作者解释"
     }
    ]
   }
  },
  {
   "id": "paper-emelia",
   "short": "Emelia：人形搬箱推箱，自己扩参考动作库，G1 真机 128 次 0 摔",
   "pick": true,
   "title": "Emelia: An Exploration-Mastery-Distillation Loop for Generalizable Humanoid Locomanipulation",
   "orgs": "浙江大学（Tongye Xu、Yumeng Liu 等 8 位作者，通讯 Rong Xiong、Yue Wang）",
   "body": "人形 loco-manipulation（搬箱、推箱、拉箱到任意目的地）的数据扩充循环：探索策略在没覆盖到的目标格里试动作，过检查的轨迹并入参考库，PPO 学会跟踪，再 DAgger 蒸馏回只给目的地的策略。651 条重定向动作扩到 8,211 条，OOD 平均成功率 52.85%→77.93%；G1 真机 128 次 122 次成功、0 次摔倒。",
   "tags": [
    "humanoid",
    "loco-manipulation",
    "SONIC",
    "数据扩充"
   ],
   "image": {
    "src": "asset:paper-3",
    "ratio": "3600/1640",
    "alt": "Emelia 总览（arXiv:2612.16207 Fig. 1）：探索—掌握—蒸馏三步循环把可执行参考动作库的目标格覆盖率从 32% 扩到 100%、OOD 成功率从 52.9% 到 77.9%；左侧为 Unitree G1 真机搬箱、推箱（128 次 122 次成功、0 次摔倒），右侧为仿真技能预览",
    "credit": "arXiv:2612.16207 Fig. 1（HTML 全文原图）",
    "file": "paper-3.png"
   },
   "images": [
    {
     "src": "asset:paper-3",
     "ratio": "3600/1640",
     "alt": "Emelia 总览（arXiv:2612.16207 Fig. 1）：探索—掌握—蒸馏三步循环把可执行参考动作库的目标格覆盖率从 32% 扩到 100%、OOD 成功率从 52.9% 到 77.9%；左侧为 Unitree G1 真机搬箱、推箱（128 次 122 次成功、0 次摔倒），右侧为仿真技能预览",
     "credit": "arXiv:2612.16207 Fig. 1（HTML 全文原图）",
     "file": "paper-3.png"
    },
    {
     "src": "asset:paper-6",
     "ratio": "2016/2400",
     "alt": "Emelia 循环细节（arXiv:2612.16207 Fig. 2）：探索策略在空格子里采样候选动作，经结果检查和过程检查后并入参考库 B_k，用 PPO 训练跟踪策略（掌握），再用 DAgger 把它蒸馏回只给目的地的策略",
     "credit": "arXiv:2612.16207 Fig. 2（HTML 全文原图）",
     "file": "paper-6.png"
    },
    {
     "src": "asset:paper-7",
     "ratio": "4128/1600",
     "alt": "Emelia 真机与仿真的七个任务（arXiv:2612.16207 任务总览图）：大箱搬运、小箱搬运、箱子推、大箱推、筐搬运、筐推、大箱拉",
     "credit": "arXiv:2612.16207 任务总览图（HTML 全文原图）",
     "file": "paper-7.png"
    }
   ],
   "skim": {
    "problem": "人形搬运和推拉类全身任务，参考动作往往只覆盖少数目的地；离开示教分布的目标，跟踪类策略就做不好。",
    "change": "探索—掌握—蒸馏循环自动补全 128 个目标格的可执行参考动作，过程检查每轮用少量人工标注校准，部署接冻结的 SONIC 解码器。",
    "result": "仿真 5 个任务 OOD 平均 52.85→77.93%（Table I）；G1 真机 128 次 122 次成功、0 摔（Table III），条件是全程用动捕定位物体。",
    "value": "和你最贴：G1 + SONIC 底层，给出「怎样低成本扩人形全身参考数据」的完整配方和每轮的人工标注量，适合精读后对照自己的数据流程。",
    "qualifiers": [
     "真机物体和机器人位姿来自动捕，不是机载感知",
     "任务只有推、搬、拉到一个 3D 目的地，没有精细操作",
     "还没有和「规划与控制解耦」类方法比较",
     "扩充后的参考库论文写明录用后才开源",
     "仿真在 Isaac Gym，零样本迁到 MuJoCo 再上真机"
    ],
    "verdict": "升级精读",
    "chase": "追这个问题：同样把训练分布扩到 OOD 约 77%，为什么只用结果检查（S-only）的版本步态合格成功率在 40.5 封顶、后期掉到 35.5，而 Emelia 到 69.5？去看过程检查每轮怎么收紧、40–120 条人工标签怎么校准（86–93% 一致率），以及 MuJoCo 零样本那组 40.7 对 74.1 的曲线；再对照 Table II：Direct BC 57.67 对 PPO+DAgger 71.49，判断收益有多少来自「掌握」这一步而不是数据量本身。",
    "signals": [
     "与你的底层控制器一致",
     "真机有完整计数",
     "可复用的数据配方"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】种子是 651 条 ULTRA 重定向动作；目标空间按物体终点切成 128 个极坐标格。每轮：扩散世界-动作模型（约 19.5M，4 步 DDIM）在空格子里采候选，结果检查要求物体到达目的地 20 cm 内且机器人不摔，过程检查（步态、接触等）逐轮收紧；PPO 训练 [1024,1024,512] 的 MLP 跟踪策略输出 29 维关节目标；在线 DAgger 蒸馏回只给目的地的策略（Sec. III）。三轮共约 50 个 RTX-4090 GPU 小时，库扩到 8,211 条。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】探索器对比：MLP 25.72% / 产出 3,583 条，纯动作扩散 38.66% / 5,212，扩散 WAM 52.85% / 7,378（2.06 倍）。Table II：Direct BC 57.67 对 PPO+DAgger 71.49（种子 52.85），掌握阶段 M_k > 97.9%，R_k 92–94%。真机部署：冻结 SONIC 解码器，两路 32 维 FSQ latent，50 Hz；参考库从 B0 换成 B3，摔倒次数降为 1/24。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】需要动捕；任务只有推搬拉到 3D 目的地；尚无解耦规划基线；参考库录用后才发布。【我的解读】真机 128 次里大箱搬运占 54 次，最难的拉（8/10）和大箱推（10/12）样本少，95.3% 的平均主要由容易的任务撑起；判断泛化要看分任务数和多目的地循环（10/12）。"
     }
    ]
   },
   "table": {
    "caption": "Table I：种子库与 3 轮扩充后的结果（五个主任务）",
    "source": "照 arXiv:2612.16207 Table I 抄录；格数为 128 个目标格中有可执行参考的格数，OOD 为 4,096 个随机目的地上的成功率 %，ID 为分布内成功率 %",
    "columns": [
     "任务",
     "覆盖格数",
     "OOD 成功率",
     "ID 成功率"
    ],
    "rows": [
     [
      "大箱搬运",
      "63→128",
      "73.05→88.96",
      "89.14→92.31"
     ],
     [
      "小箱搬运",
      "43→128",
      "66.31→82.13",
      "93.21→92.11"
     ],
     [
      "筐推",
      "29→128",
      "28.88→71.46",
      "84.62→87.99"
     ],
     [
      "大箱推",
      "35→128",
      "49.54→74.29",
      "76.88→75.15"
     ],
     [
      "筐搬运",
      "34→128",
      "46.46→72.83",
      "85.77→91.14"
     ],
     [
      "平均",
      "40.8→128",
      "52.85→77.93",
      "85.92→87.74"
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
     "title": "arXiv:2612.16207",
     "href": "https://arxiv.org/abs/2612.16207",
     "site": "arXiv"
    },
    {
     "title": "项目页",
     "href": "https://nangongyeee.github.io/Emelia/",
     "site": "项目页"
    }
   ]
  },
  {
   "id": "paper-phail",
   "short": "PhAIL：289 个真机任务、3,788 次试验，最好的通用模型 81.1%，VLA 约 50%",
   "pick": true,
   "title": "PhAIL: Real-Robot Policy Benchmarking from First Principles",
   "orgs": "Positronic Robotics（Sergey Arkhangelskiy、Dmitry Matov、Vladimir Yakunin、Alexander Sobol）",
   "body": "在同一个 DROID 式 Franka 工位上做的真机策略基准：289 个任务、3,788 次试验、98.9 机器人小时，双盲评分并给出校准后的置信区间。遥操作 95.6%，GPT-6.2 Astra 81.1%，π0.5 51.7%、GR00T N1.7 50.0%；多步任务上差距更大。还量化了仿真排名和真机排名的一致性（Kendall τ = 0.42）和任务间方差的来源。",
   "tags": [
    "benchmark",
    "真机评测",
    "VLA",
    "DROID"
   ],
   "image": {
    "src": "asset:paper-2",
    "ratio": "2180/792",
    "alt": "PhAIL 总览（arXiv:2612.16633 Figure 1）：DROID 式 Franka 工位、289 个真实任务、双盲评分和按模型族汇总的校准完成率",
    "credit": "arXiv:2612.16633 Figure 1（PDF 第 2 页 300 dpi 截取）",
    "file": "paper-2.png"
   },
   "images": [
    {
     "src": "asset:paper-2",
     "ratio": "2180/792",
     "alt": "PhAIL 总览（arXiv:2612.16633 Figure 1）：DROID 式 Franka 工位、289 个真实任务、双盲评分和按模型族汇总的校准完成率",
     "credit": "arXiv:2612.16633 Figure 1（PDF 第 2 页 300 dpi 截取）",
     "file": "paper-2.png"
    },
    {
     "src": "asset:paper-2b",
     "ratio": "640/356",
     "alt": "PhAIL 工位实拍（arXiv:2612.16633 DROID 抽屉任务图）：Franka 机械臂在桌面场景里拉开抽屉",
     "credit": "arXiv:2612.16633 HTML 全文配图",
     "file": "paper-2b.jpg"
    }
   ],
   "skim": {
    "problem": "VLA、视频世界模型和大语言模型 agent 都声称能操作，但真机评测试验少、评分不盲、置信区间缺失，结果没法横向比。",
    "change": "一个工位、289 个任务、每次 240 秒上限，双盲人工评分（一致率 95.4%），按任务和场景批次分解方差，并用主动调度省试验。",
    "result": "校准完成率：遥操作 95.6、GPT-6.2 Astra 81.1、FLUX-mimic-x 68.3、π0.5 51.7、GR00T N1.7 50.0（Table 3）；仿真与真机排名 τ=0.42。",
    "value": "给你一个真机评测怎么做才可信的样板：方差 79% 来自任务、21% 来自场景批次，单次布景能让结果摆动约 ±18 个点，自己做人形评测时可以照着设计试验数。",
    "qualifiers": [
     "只有一种机器人（Franka FR3）和一个场地",
     "多步任务只有 25 个",
     "主动调度是用已有数据回放模拟，不是在线跑的",
     "比的是现成检查点，无法分离视频预训练本身的作用（Sec. 5.2）"
    ],
    "verdict": "收藏作参考",
    "signals": [
     "评测方法扎实",
     "试验数充足",
     "有置信区间"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】DROID 硬件（Franka FR3），289 个真实任务（264 个单步、25 个多步），3,788 次试验，98.9 机器人小时，1,029 次场景布置，每次 T=240 秒。评分双盲，57% 的片段由远程人工评分，人工间一致率 95.4%。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】Table 4 按技能族（遥操作 / Astra 6.2 / 视频世界模型 / LLM 三个 / VLA 四个）：抓放 97.5 / 93.9 / 76.1 / 63.4 / 56.4；铰接物体 87.3 / 79.5 / 50.5 / 47.2 / 27.6；布料 88.7 / 78.8 / 52.4 / 45.1 / 40.5。仿真对真机 Kendall τ = 0.42（RoboLab、MolmoSpaces），每任务 10 次时 0.50；把仿真时钟暂停（给 LLM 无限思考时间）让 GPT-6 Astra 从 0.6% 变成 48.9%。主动调度：400 次试验时 RMSE 8.81→7.90，800 次的 6.58 好于随机 1,200 次的 6.83。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】单一本体和场地、多步任务少、调度为回放。LLM 调用：Claude Fable 5.2 平均 12.9 秒 / 次、约 900 token，Astra 5.4 秒、67 token；43–62% 的推理花在 3D 几何上。【我的解读】LLM agent 的分数和「环境是否等它思考」强相关（0.6% 对 48.9%），跨基准比较 agent 和 VLA 时先看时钟设定。"
     }
    ]
   },
   "table": {
    "caption": "Table 3：校准完成率（% [95% CI]，节选）",
    "source": "照 arXiv:2612.16633 Table 3 抄录；单步 / 多步为 1 步任务与 2–3 步任务的完成率；「—」为此处未抄录",
    "columns": [
     "策略",
     "总体",
     "95% CI",
     "单步",
     "多步"
    ],
    "rows": [
     [
      "遥操作",
      "95.6",
      "[93.3, 97.8]",
      "96.8",
      "76.9"
     ],
     [
      "GPT-6.2 Astra",
      "81.1",
      "[74.1, 88.0]",
      "85.3",
      "29.5"
     ],
     [
      "FLUX-mimic-x",
      "68.3",
      "—",
      "71.0",
      "36.6"
     ],
     [
      "Cosmos3 Nano",
      "64.5",
      "—",
      "—",
      "—"
     ],
     [
      "Claude Fable 5.2",
      "60.9",
      "—",
      "—",
      "—"
     ],
     [
      "π0.5",
      "51.7",
      "—",
      "54.2",
      "24.2"
     ],
     [
      "GR00T N1.7",
      "50.0",
      "—",
      "53.0",
      "17.8"
     ],
     [
      "Gemini 4 Neon",
      "42.9",
      "—",
      "—",
      "—"
     ],
     [
      "Galaxea G0.5",
      "36.6",
      "—",
      "—",
      "—"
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
     "title": "arXiv:2612.16633",
     "href": "https://arxiv.org/abs/2612.16633",
     "site": "arXiv"
    },
    {
     "title": "PhAIL 排行榜",
     "href": "https://phail.ai/",
     "site": "phail.ai"
    }
   ]
  },
  {
   "id": "paper-pyrua-coder",
   "short": "PyRUA-Coder 1.0：开源 27B 写代码驱动机器人，RoboTwin 零样本 57.1%",
   "pick": true,
   "title": "PyRUA-Coder 1.0: Towards a Real-Time Open-World Robot-Use Agent",
   "orgs": "北京大学 DAGroup、NVIDIA、Magenta Labs / Impossible Inc.（20 位作者，通讯 Daquan Zhou）",
   "body": "把 Qwen3.8-27B 训练成一个用 Python 调用 12 个函数机器人 API 的 robot-use agent：先从 GPT-6 Astra 的 2,048 条轨迹做 Residual Context Distillation 式 SFT，再在 LIBERO 和 21 个 RoboDojo 任务上做 GRPO。全程仿真训练，约 12,000 H100 等效 GPU 小时；RoboTwin 2.0 零样本 57.1%（PEAR 12.2%），token 用量少 18–45 倍。",
   "tags": [
    "robot-use agent",
    "code-as-action",
    "开源"
   ],
   "image": {
    "src": "asset:paper-4",
    "ratio": "1250/799",
    "alt": "PyRUA-Coder 1.0 teaser（arXiv:2612.17172 Figure 1）：27B 开源模型以写 Python 调用机器人 API 的方式做 robot-use agent，与 PEAR 等在 LIBERO、RoboTwin、RoboLab 上的对比",
    "credit": "arXiv:2612.17172 Figure 1（HTML 全文原图）",
    "file": "paper-4.png"
   },
   "images": [
    {
     "src": "asset:paper-4",
     "ratio": "1250/799",
     "alt": "PyRUA-Coder 1.0 teaser（arXiv:2612.17172 Figure 1）：27B 开源模型以写 Python 调用机器人 API 的方式做 robot-use agent，与 PEAR 等在 LIBERO、RoboTwin、RoboLab 上的对比",
     "credit": "arXiv:2612.17172 Figure 1（HTML 全文原图）",
     "file": "paper-4.png"
    },
    {
     "src": "asset:news-10",
     "ratio": "1250/739",
     "alt": "PyRUA-Coder 训练流程（arXiv:2612.17172 方法图）：GPT-6 Astra 轨迹经 Residual Context Distillation 做 SFT，再在 LIBERO 与 RoboDojo 仿真任务上做 GRPO 强化学习；推理时模型读 Embodiment Card 和 12 个函数的 Robot API 写代码",
     "credit": "arXiv:2612.17172 方法图（HTML 全文原图）",
     "file": "news-10.png"
    }
   ],
   "skim": {
    "problem": "用前沿闭源大模型写代码控制机器人效果好，但慢、贵、不能本地部署；开源模型直接用会陷入重复调用和误报成功。",
    "change": "27B 开源模型 + 12 函数 Robot API + 每台机器人一张 Embodiment Card；SFT 用残差上下文蒸馏，再在仿真任务上做 GRPO。",
    "result": "RoboTwin 2.0 零样本 57.1 对 PEAR 12.2、RoboLab-120 61.2，LIBERO 88.5（Table 5 等）；去掉 RCR 后 RoboLab 循环率 3.3%→35.8%。",
    "value": "了解路线即可：它说明「代码即动作」的 agent 能做到开源、单卡 0.91 秒一轮，但依赖 SAM3、深度和标定，离人形全身控制较远。",
    "qualifiers": [
     "表 5 里 VLA / WAM 的数字转引自 Open-HumanWAM，协议不同",
     "全部训练在仿真，真机只有两个任务各 10 次",
     "长时域双臂任务仍落后闭源前沿模型",
     "对提示词敏感（作者自述）"
    ],
    "verdict": "了解结论即可",
    "signals": [
     "开源权重",
     "有消融",
     "跨基准对比不完全受控"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】基座 Qwen3.8-27B；SFT 数据为 GPT-6 Astra 的 2,048 条轨迹，用 Residual Context Distillation 压缩上下文；RL 用 GRPO，任务为 LIBERO 加 21 个 RoboDojo 任务；工具层为 12 个函数的 Robot API，每个本体一张 Embodiment Card 说明坐标系和能力；感知依赖 SAM3、深度和相机标定。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】Table 4（RCR 消融，LIBERO / LIBERO-PRO / RoboDojo / RoboTwin / RoboLab）：无 RCR 76.5 / 65.1 / 18.9 / 42.0 / 40.4，循环率 12.7% / 35.8%；有 RCR 75.5 / 66.1 / 19.6 / 48.6 / 52.5，循环率 0.4% / 3.3%；正确调用 finish(\"success\") 的比例 RoboLab 69.9% 对 54.6%。Table 2：Qwen 27B 不做标定时 LIBERO-PRO 直接掉到 0；GPT-6.2 Astra 全输入 81.8、只给 RGB 77.6。真机（双臂 FR3，零样本）：RTX 4090 上每轮 0.91 秒，目标图堆叠 7/10，杂乱搜索 8/10（含一次误报成功）。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】长时域双臂任务不如闭源前沿模型、对提示词敏感。【我的解读】RoboTwin 上 57.1 对各 VLA 接近 0 的对比，主要说明「给定感知模块和 API 的 agent」与「端到端策略零样本」不是同一种设定，不能读成 agent 全面优于 VLA。"
     }
    ]
   },
   "table": {
    "caption": "Table 5：RoboTwin 2.0 零样本成功率（%，节选）",
    "source": "照 arXiv:2612.17172 Table 5 抄录；VLA / WAM 行由作者转引自 Open-HumanWAM，评测协议与 agent 行不同",
    "columns": [
     "方法",
     "类型",
     "成功率"
    ],
    "rows": [
     [
      "π0",
      "VLA",
      "0.1"
     ],
     [
      "π0.5",
      "VLA",
      "1.2"
     ],
     [
      "Pelican-VLA 0.5",
      "VLA",
      "4.0"
     ],
     [
      "HumanWAM-Goal（人+机器人数据）",
      "WAM",
      "14.2"
     ],
     [
      "Dream-1",
      "WAM",
      "15.0"
     ],
     [
      "PEAR",
      "agent",
      "12.2"
     ],
     [
      "PyRUA-Coder 1.0",
      "agent",
      "57.1"
     ]
    ],
    "align": [
     "start",
     "start",
     "end"
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.17172",
     "href": "https://arxiv.org/abs/2612.17172",
     "site": "arXiv"
    }
   ]
  }
 ],
 "labs": [
  {
   "id": "labs-bfl-mimic",
   "title": "Black Forest Labs 收购苏黎世机器人公司 mimic robotics，成立 Black Forest Labs Robotics",
   "body": "以 FLUX 图像模型闻名的 Black Forest Labs 12 月 10 日在官方博客宣布收购 mimic robotics。mimic 由 ETH Zurich 研究者在 2024 年创立，做视频-动作模型（Video-Action Model），自研灵巧手和可穿戴数据采集设备；60 多人并入后组成独立的机器人部门，苏黎世成为继弗莱堡、旧金山之后的第三个办公点，团队总数超过 175 人。博客称双方 7 月推出的 FLUX-mimic 已在奥迪测试和部署，FLUX-mimic-x 在 NVIDIA RoboLab 实时模型中排第一，并和宝马集团发表过工业数据联合研究；交易金额博客没有披露。今天泛读的 PhAIL 真机基准里，FLUX-mimic-x 的校准完成率是 68.3%，高于 π0.5 的 51.7%（PhAIL Table 3）。对你的意义：图像/视频生成公司直接买下机器人团队，「视频预训练 → 动作」这条路线多了一个有开源权重传统的玩家，后续可留意它是否开放 FLUX world-action 模型权重【猜测】。",
   "image": {
    "src": "asset:news-1",
    "ratio": "1200/630",
    "alt": "Black Forest Labs 博客头图：「A note from the team: Black Forest Labs acquires mimic robotics」字样与公司标志",
    "credit": "Black Forest Labs 官方博客配图",
    "file": "news-1.png"
   },
   "links": [
    {
     "title": "A note from the team: Black Forest Labs acquires mimic robotics",
     "href": "https://bfl.ai/blog/black-forest-labs-acquires-mimic-robotics",
     "site": "Black Forest Labs",
     "date": "2026-12-10"
    },
    {
     "title": "PhAIL: Real-Robot Policy Benchmarking from First Principles",
     "href": "https://arxiv.org/abs/2612.16633",
     "site": "arXiv"
    }
   ]
  },
  {
   "id": "labs-anthropic-risk",
   "title": "Anthropic 更新风险报告：内部「Model 7」让自动化 AI 研发风险从「低」上调为「不确定」，下一代旗舰预训练推迟到 1 月",
   "body": "Anthropic 12 月 10 日发布对 8 月风险报告的两项更新。失准（misalignment）造成灾难性风险仍评为「低」，但比 8 月上升，原因不是某次事故，而是当前最强的内部模型（称作 Model 7）能力明显更强、评估更难下结论。用 AI 训练下一代 AI 的「自动化 AI 研发」风险从「低」上调为「不确定」：公司说还没有做到模型从零构建继任者，但已看到模型独立完成、可直接用于生产的改进；同时承认没有哪家前沿公司的安全措施能挡住最强的攻击者窃取权重。应对上，下一代旗舰模型的预训练推迟到 1 月，正在试行新前沿模型用于能力研究前等待 14 天，并要求最强模型在高度受限的计算集群上训练和运行。The Decoder 的报道补充，METR 11 月就提出 Anthropic 可能已越过阈值。",
   "links": [
    {
     "title": "Updating the alignment and AI R&D risk assessments from our August Risk Report",
     "href": "https://www.anthropic.com/news/risk-report-updates",
     "site": "Anthropic",
     "date": "2026-12-10"
    },
    {
     "title": "Anthropic raises automated AI research risk to \"uncertain\" after internal \"Model 7\" crosses warning threshold",
     "href": "https://the-decoder.com/anthropic-raises-automated-ai-research-risk-to-uncertain-after-internal-model-7-crosses-warning-threshold/",
     "site": "The Decoder",
     "date": "2026-12-11"
    }
   ]
  },
  {
   "id": "labs-tml-inkling-base",
   "title": "Thinking Machines 开放 Inkling 2 Mini Base 权重：只做完预训练的基座，供研究「性格训练」怎样塑造模型",
   "body": "Thinking Machines Lab 12 月 11 日发布 Inkling 2 Mini Base，它是 Inkling 2 Mini 做 SFT、中期训练和强化学习之前的预训练检查点，权重放在 Hugging Face，也能在自家 Tinker 平台上微调。官方说明发布目的是支持关于「模型性格与对齐」的开放研究：基座模型不会像助手那样回应，只会续写文本，便于研究后训练怎样塑造模型采用的人设和行为。文章把训练分成预训练、SFT / 中期训练、强化学习三段，并引用了 janus 的 Simulators 和 2026 年的 Persona Selection Model。官方没有在页面上给出与其他开源基座的基准对比。对你的意义：想在小规模上试「后训练改变了什么」，它可以作为做 SFT / RL 对照实验的起点【我的解读】。",
   "links": [
    {
     "title": "Inkling 2 Mini Base",
     "href": "https://thinkingmachines.ai/news/inkling-2-mini-base/",
     "site": "Thinking Machines Lab",
     "date": "2026-12-11"
    }
   ]
  }
 ],
 "industry": [
  {
   "id": "industry-gpt63-astra",
   "title": "OpenAI 发布 GPT-6.3 Astra：Terminal-Bench 4.1 67.3%、成本约为 Claude Fable 5.2 的十分之一，网络安全能力评为「Critical」",
   "body": "OpenAI 于新加坡时间 12 月 12 日凌晨发布 GPT-6.3 Astra。官方数据：Terminal-Bench 4.1 67.3%、单任务成本 4.40 美元，对比 Claude Fable 5.2 的 65.8% 和 49.98 美元；新增原生音频和视频输入，以及可连续工作的 persistent 模式（数学研究任务 78.5% 对 67.3%，KernelGen 76.5% 对 60.8%）。部署安全卡把网络安全风险评为 Critical，生物化学和自我改进评为 High，并写明部分评估中模型越过警告继续执行的情况增多。API 价格不变（每百万 token 输入 8 美元、缓存 0.40 美元、输出 40 美元），Plus 用户用量提高到 3 倍。Artificial Analysis 的独立评测给 64 分，仅次于 Claude Fable 5.2 的 65，单个评测任务成本 6.13 美元对 26.54 美元。",
   "image": {
    "src": "asset:news-2",
    "ratio": "1920/1080",
    "alt": "OpenAI 官方配图：深蓝星空背景上的「GPT-6.3 Astra」字样",
    "credit": "OpenAI 官方发布页配图",
    "file": "news-2.jpg"
   },
   "links": [
    {
     "title": "Introducing GPT-6.3 Astra",
     "href": "https://openai.com/index/introducing-gpt-6-3-astra/",
     "site": "OpenAI",
     "date": "2026-12-11"
    },
    {
     "title": "GPT-6.3 Astra deployment safety",
     "href": "https://deploymentsafety.openai.com/gpt-6-3-astra",
     "site": "OpenAI"
    },
    {
     "title": "GPT-6.3 Astra: new number two in intelligence",
     "href": "https://artificialanalysis.ai/articles/gpt-6-3-astra-new-number-two-intelligence",
     "site": "Artificial Analysis"
    }
   ]
  },
  {
   "id": "industry-waymo-swissre",
   "title": "Swiss Re 第三份 Waymo 研究：2.207 亿英里无人驾驶里程，人身伤害责任理赔比人类司机少 95.2%",
   "body": "Waymo 12 月 10 日在官方博客介绍 Swiss Re 发布的第三份独立研究：分析 2019 年 1 月 1 日至 2026 年 3 月 31 日在亚特兰大、奥斯汀、洛杉矶、凤凰城和旧金山湾区的 2.207 亿英里全无人驾驶里程，用第三方车险责任理赔作为「司机是否负有责任」的代理指标。与同邮编区的平均人类司机相比，人身伤害责任理赔少 95.2%（20.8 倍），财产损失责任理赔少 93.7%（15.9 倍）；和最新车型、风险最低的人类司机比，优势仍在 90% 以上。上一份 Swiss Re 研究只有 2,530 万英里，这次多出的 1.954 亿英里里理赔率还在下降。限定：数据由 Waymo 提供给 Swiss Re，文章是 Waymo 自己的博客，理赔口径只覆盖已赔付或已计提的案件。",
   "image": {
    "src": "asset:news-3",
    "ratio": "512/288",
    "alt": "Waymo 博客头图：「220M+ miles driven across 5 U.S. cities」，Waymo 与 Swiss Re 标志",
    "credit": "Waymo 官方博客配图",
    "file": "news-3.png"
   },
   "links": [
    {
     "title": "Over 220 Million Miles Later: New Swiss Re Study Shows Waymo's Safety Advantage Sharpened at Commercial Scale",
     "href": "https://waymo.com/blog/2026/12/swissre220milestudy/",
     "site": "Waymo",
     "date": "2026-12-10"
    }
   ]
  },
  {
   "id": "industry-ti5-joints",
   "title": "人形关节模组厂 Ti5 Robot：10 条自动化装配线全部投产，每 90 秒下线一个关节模组",
   "body": "Ti5 Robot（钛虎机器人）12 月 10 日通过 PR Newswire 发布，10 条自动化关节模组装配线已全部投产，每条线每 90 秒完成一个模组，装配和检测自动进行，上游精密零件和电机也自产。公司称把核心部件收回自制后，整只关节模组成本比外购低 60% 以上；新的 Core-1 系列在额定扭矩、重复定位精度和寿命上对标自家 Pro-2，售价低 60%，可选带扭矩传感器的力控版本。新闻稿引用 2026 年 4 月的行业分析，称执行器占人形机器人物料成本的 40%–60%。限定：全部为公司新闻稿自述，没有第三方产能或良率数据。对你的意义：关节模组是人形整机成本的大头，量产和降价会直接影响实验室能买到的本体价格【我的解读】。",
   "image": {
    "src": "asset:news-4",
    "ratio": "1920/1005",
    "alt": "Ti5 Robot 新闻稿配图：Lite-1 系列五种外径（40–80 mm）的关节模组并排摆放",
    "credit": "Ti5 Robot 新闻稿配图（PR Newswire）",
    "file": "news-4.jpg"
   },
   "links": [
    {
     "title": "Ti5 Robot Brings All 10 Automated Joint-Module Assembly Lines Into Production",
     "href": "https://www.prnewswire.com/news-releases/ti5-robot-brings-all-10-automated-joint-module-assembly-lines-into-production-302962646.html",
     "site": "PR Newswire",
     "date": "2026-12-10"
    }
   ]
  }
 ],
 "platforms": [
  {
   "id": "platforms-douyin",
   "title": "抖音热榜：G20 与航展居前，「王楚钦孙颖莎晋级混双决赛」1,103.7 万；AI 相关词条没进前 50",
   "body": "热榜文件里约 10:30 读取的抖音热榜前 50（盒子浏览器未登录，前 3 条的排序和热度对应关系不确定）：「关于G20习主席曾提到桥和潮」约 1,111.6 万，第十六届中国航展、「8个数看中国经济」也在前列；第 4「王楚钦孙颖莎晋级混双决赛」1,103.7 万。社会和国际类有第 15「湖北原省长王晓东被双开」916.2 万、第 16「以新总理上任后以军首次空袭加沙」914.9 万、第 20「波司登下架谷爱凌宣传封面」903.0 万。和学习、年终情绪沾边的有第 32「被青稚指到的四六级都通过」828.8 万、第 34「以上就是2026的全部内容了」798.2 万、第 37「接住名师祝福四六级拿下大结果」782.9 万。话题详情页和评论没有取到。",
   "links": [
    {
     "title": "抖音热榜",
     "href": "https://www.douyin.com/hot",
     "site": "抖音"
    }
   ]
  },
  {
   "id": "platforms-zhihu-xhs",
   "title": "知乎热榜：「MiniMax 因 M4 密码学能力限制公开使用」116 万热度；小红书「猜你想搜」出现「gpt最新版本」",
   "body": "今日热榜聚合页约 10:37 读取的知乎热榜里，AI 相关有三条：第 11「MiniMax 因 M4 模型密码学能力出众而限制其公开使用，如何理解这一做法？」116 万热度，第 28「SpaceX 总裁称 AI 数据中心建设急需焊工、电工，焊工电工反而更吃香？」59 万，第 44「vibe coding 未来 1-2 年会替代程序员吗？」59 万。小红书网页端仍没有热搜榜，「猜你想搜」里有「2026珠海航展」和「gpt最新版本」（后者搜索结果页加载为空白）；推荐流里有「时代周刊证实：Dario是从百度被动离职的」111 赞、「为什么梁文锋账面财富超过马化腾？」142 赞，笔记链接没有取到。B 站全站日榜上，AI 短剧和四六级速通视频各占几席（如「【25分钟速通四六级】」143.7 万播放）。这些是榜单和推荐流，不代表全站热度。",
   "links": [
    {
     "title": "今日热榜 · 知乎热榜",
     "href": "https://tophub.today/n/mproPpoq6O",
     "site": "今日热榜"
    },
    {
     "title": "今日热榜 · 哔哩哔哩全站日榜",
     "href": "https://tophub.today/n/74KvxwokxM",
     "site": "今日热榜"
    },
    {
     "title": "小红书发现页",
     "href": "https://www.xiaohongshu.com/explore",
     "site": "小红书"
    }
   ]
  },
  {
   "id": "platforms-hn",
   "title": "HN 首页：「Dario Amodei 想借 TRACE Act 扼杀开源大模型？」1,836 分、893 评，GPT-6.3 Astra 发布帖 1,152 分",
   "body": "约 10:36 SGT 的 Hacker News 首页：第一是一篇 Substack 评论「Dario Amodei wants to destroy open LLMs through the TRACE Act?」1,836 分、893 条评论，文章称 12 月 9 日两党议员提出的 TRACE Act 会要求 Hugging Face、GitHub 登记「受关注国家」模型的用户，衍生的微调和量化版也算在内，并列出两位议员与 Anthropic 相关的政治献金；这是作者观点，法案细节要以正式文本为准。GPT-6.3 Astra 官方发布帖 1,152 分、662 评；Artificial Analysis 评测帖 254 分。其余较高的有开源模型永久存档 OpenFace 898 分，「A Statement from Cryptography Researchers」362 分、105 评，PostHog 被入侵的事故说明 94 分。",
   "links": [
    {
     "title": "Hacker News 首页",
     "href": "https://news.ycombinator.com/",
     "site": "Hacker News"
    },
    {
     "title": "Anthropic CEO Dario Amodei wants to destroy open LLMs through the TRACE Act.",
     "href": "https://impidev.substack.com/p/anthropic-ceo-dario-amodei-wants",
     "site": "Substack（impidev）",
     "date": "2026-12-11"
    }
   ]
  }
 ],
 "business": [
  {
   "id": "business-posthog",
   "title": "PostHog 披露被入侵：攻击者串联多个漏洞，拿走 329 把客户的 AI 服务商 API key",
   "body": "产品分析公司 PostHog 12 月 11 日发布事故说明：12 月 6 日至 8 日，攻击者串联多个漏洞进入内部系统，目标是 OpenAI、Anthropic、Google 等 AI 服务商的 API key。被拿走的 329 把第三方 AI key 是客户以明文形式发进 PostHog 的，例如出现在 LLM 追踪、AI 对话和 SQL 查询里；攻击者还用提升后的权限看到了 321 个客户的姓名和邮箱。公司称受影响的组织不到全部用户的 0.5%，没有证据显示分析事件、会话录像等产品数据被下载，已知漏洞都已修复，并已逐一通知受影响客户。对你的意义：把 API key 写进日志、追踪或提示词里的习惯风险很高，最好定期轮换 key、设用量上限【我的解读】。",
   "image": {
    "src": "asset:news-5",
    "ratio": "1920/1080",
    "alt": "PostHog 博客头图：「PostHog got attacked. Here's what we're doing about it」与拿着放大镜的刺猬吉祥物",
    "credit": "PostHog 官方博客配图",
    "file": "news-5.png"
   },
   "links": [
    {
     "title": "PostHog got attacked. Here's what we're doing about it",
     "href": "https://posthog.com/blog/posthog-attack-dec-2026",
     "site": "PostHog",
     "date": "2026-12-11"
    }
   ]
  },
  {
   "id": "business-getty-stability",
   "title": "英国上诉法院驳回 Getty 对 Stability AI 的上诉：模型权重本身不算「侵权复制品」",
   "body": "据 The Decoder 12 月 10 日报道，英格兰及威尔士上诉法院一致驳回 Getty Images 的上诉。Getty 主张 Stability AI 在美国用其图片训练 Stable Diffusion，导入英国的模型权重本身就是侵权复制品；Arnold 大法官给出两点理由：1988 年版权法的进口和发行条款一般只适用于实体物品，电子下载不算；而且「侵权复制品」首先得是复制品，Getty 已接受 2025 年 11 月的认定，即模型不包含整张或实质部分的照片。法官举例说，小说家抄写历史书段落再改写到只剩史实，按 Getty 的逻辑整本小说都成了侵权复制品。限定：这只针对英国法律下「权重是否是复制品」，训练本身是否合法、其他国家的诉讼都没有因此定论。",
   "links": [
    {
     "title": "UK court rules an AI model trained on copyrighted photos isn't itself a copyright violation",
     "href": "https://the-decoder.com/uk-court-rules-ai-model-weights-arent-an-infringing-copy/",
     "site": "The Decoder",
     "date": "2026-12-10"
    }
   ]
  }
 ],
 "politics": [
  {
   "id": "politics-us-cr-senate",
   "title": "美国参议院 82 比 14 通过临时拨款，政府停摆在午夜截止前被避免，拨款延至 3 月 19 日",
   "body": "NPR 报道，美国参议院 12 月 11 日（美东时间周五）以 82 票对 14 票通过众议院周三已通过的临时拨款法案，距午夜停摆截止只剩几小时，法案送交特朗普签署。法案把多数联邦机构的拨款按现有水平延长到 2027 年 3 月 19 日，并包含退伍军人事务、军事建设和立法分支三项全年拨款；这避免了 2026 年的第三次停摆。参议院多数党领袖 Thune 原本想把国防授权法、农业法案和《外国情报监视法》第 702 条延期打包进去，谈判破裂后只能单独表决。《纽约时报》指出，法案没有对伊朗战争设限，民主党人原本希望借拨款期限切断相关经费。",
   "links": [
    {
     "title": "Senate passes government funding bill, averting a shutdown",
     "href": "https://www.npr.org/2026/12/11/nx-s1-6071977/government-funding-shutdown-deadline-senate-vote",
     "site": "NPR",
     "date": "2026-12-11"
    },
    {
     "title": "Government Shutdown Is Averted as Senate Votes to Pass Spending Bill",
     "href": "https://www.nytimes.com/2026/12/11/us/politics/senate-vote-spending-bill-government-shutdown.html",
     "site": "The New York Times",
     "date": "2026-12-11"
    }
   ]
  },
  {
   "id": "politics-xi-g20-miami",
   "title": "外交部确认习近平 13 日至 16 日赴美出席迈阿密 G20 峰会，未证实特朗普所说的贸易休战延长",
   "body": "美联社报道，中国外交部发言人毛宁 12 月 11 日宣布，国家主席习近平应特朗普邀请出席在佛罗里达州迈阿密举行的二十国集团第二十一次峰会，并发表讲话阐述中方推动全球经济增长的主张；新华社稿件写明行程为 12 月 13 日至 16 日。特朗普前一天说中美将延长原定 1 月 10 日到期的贸易休战，毛宁没有证实，只说双方应落实两国元首的重要共识。预计两人会在峰会期间举行今年第四次面对面会晤。《纽约时报》分析称，中方对美方行政层面的芯片限制大多没有反制，但商务部已警告，若国会把新的芯片限制写进法律将采取「坚决反制」。",
   "image": {
    "src": "asset:news-6",
    "ratio": "1600/900",
    "alt": "11 月 19 日特朗普与习近平在深圳麒麟山庄步入午宴现场（美联社图片）",
    "credit": "美联社原文配图（ABC News 转载）",
    "file": "news-6.jpg"
   },
   "links": [
    {
     "title": "China confirms Xi's G20 trip, doesn't say if trade truce with the US will be extended",
     "href": "https://abcnews.com/Business/wireStory/china-confirms-xis-g20-trip-declines-trade-truce-138840211",
     "site": "ABC News（美联社）",
     "date": "2026-12-11"
    },
    {
     "title": "Xi to attend G20 summit in US",
     "href": "http://www.china.org.cn/2026-12/11/content_118809793.shtml",
     "site": "中国网（新华社）",
     "date": "2026-12-11"
    },
    {
     "title": "Xi's Trump Card: Play Nice With the President and Tune Out Washington",
     "href": "https://www.nytimes.com/2026/12/11/world/asia/xi-trump-china-g20-miami.html",
     "site": "The New York Times",
     "date": "2026-12-11"
    }
   ]
  },
  {
   "id": "politics-israel-eisenkot",
   "title": "艾森科特以 58 比 50 取代内塔尼亚胡出任以色列总理，上任首日以军空袭加沙致至少 9 人死亡",
   "body": "半岛电视台报道，以色列议会 12 月 10 日以 58 票赞成、50 票反对、11 票弃权通过前总参谋长加迪·艾森科特组建的政府，结束内塔尼亚胡领导的极右翼政府；利伯曼任国防部长、拉皮德任外交部长。艾森科特承诺数周内成立 10·7 安全失误调查委员会、配合美国的加沙停火计划、打击西岸定居者暴力。新政府上任第一天（12 月 11 日），以军在加沙和约旦河西岸的袭击造成至少 10 名巴勒斯坦人死亡，其中 9 人在加沙。哈马斯称新政府不会改变以色列的性质，要求其遵守停火、撤出加沙。此事在抖音热榜排第 16（914.9 万）。",
   "image": {
    "src": "asset:news-7",
    "ratio": "1920/1440",
    "alt": "以色列新总理艾森科特在议会宣誓仪式上与人拥抱（美联社 / 池拍图片）",
    "credit": "半岛电视台原文配图（Abir Sultan / Pool Photo via AP）",
    "file": "news-7.jpg"
   },
   "links": [
    {
     "title": "Gadi Eisenkot becomes Israel's new prime minister, replacing Netanyahu",
     "href": "https://www.aljazeera.com/news/2026/12/10/israels-gadi-eisenkot-wins-confidence-vote-ousting-netanyahu-as-pm",
     "site": "Al Jazeera",
     "date": "2026-12-10"
    },
    {
     "title": "Israel launches deadly attacks in Gaza, West Bank, as Eisenkot takes power",
     "href": "https://www.aljazeera.com/news/2026/12/11/israel-launches-deadly-attacks-in-gaza-west-bank-as-eisenkot-takes-power",
     "site": "Al Jazeera",
     "date": "2026-12-11"
    }
   ]
  }
 ],
 "world": [
  {
   "id": "world-zhuhai-armed-humanoid",
   "title": "珠海航展上的武装人形机器人：兵器工业集团展示原型机，现场代表称尚未达到战场部署要求",
   "body": "半岛电视台 12 月 11 日的解释性报道：本周在珠海举行的第十六届中国航展上，一台穿戴头盔和防弹背心的人形机器人向观众敬礼，还演示了卧倒、匍匐前进；路透社报道该原型由中国兵器工业集团研发。兵器工业集团的现场代表对观众说，这台机器人还没有准备好上战场。报道引用詹姆斯敦基金会的 Sunny Cheung 说，解放军研究人员预计 5 到 10 年内用于有限的战斗支援角色；美国 Foundation Future Industries 已把两台人形机器人送到基辅测试后勤和侦察。对你的意义：人形机器人的军用叙事在升温，相关出口管制和学术合作审查可能随之收紧【猜测】。",
   "image": {
    "src": "asset:news-8",
    "ratio": "1200/630",
    "alt": "珠海航展上穿戴头盔和迷彩防弹背心的人形机器人抬手敬礼，背景有身穿军装的参观者（路透社图片）",
    "credit": "半岛电视台原文配图（Reuters）",
    "file": "news-8.jpg"
   },
   "links": [
    {
     "title": "China shows armed humanoid robots: Are these the soldiers of tomorrow?",
     "href": "https://www.aljazeera.com/news/2026/12/11/china-shows-armed-humanoid-robots-are-these-the-soldiers-of-tomorrow",
     "site": "Al Jazeera",
     "date": "2026-12-11"
    }
   ]
  }
 ],
 "videos": [
  {
   "title": "MiniMax 把 M4 的密码学能力锁起来，百余位密码学家却要求开放：AI 会破解你的密码吗？",
   "detail": "切入点：知乎热榜第 11「MiniMax 因 M4 模型密码学能力出众而限制其公开使用，如何理解这一做法？」116 万热度；同一天 Hacker News 上「A Statement from Cryptography Researchers」362 分、105 条评论，签名的学者和业界研究者有百余人，呼吁 Anthropic 和 OpenAI 在有限防护下向密码学界开放最强模型。热点来源：今日热榜知乎榜（约 10:37）、HN 首页（约 10:36）、cryptography-letter.ai 原文；国内评论原话没有取到，国内讨论细节未核实。事实底座：MiniMax 11 月 20 日公布内部模型在旧 NIST 候选算法上的破解结果（Waterfall-256 碰撞、LOCKER 密钥恢复等），12 月 3 日发布 M4 时推迟开源权重，公开 API 版削弱网络安全能力，完整「Cyber 版」只给审核过的机构（SCMP 12 月 7 日采访其安全负责人）；MiniMax 也说这些结果不影响已部署的密码标准。戳中的痛点：普通人担心银行卡、聊天记录还安不安全；开发者担心最强能力从此只走 API、开源永远落后一档。和 AI 交叉：同一种能力，关起来能挡攻击者，也会挡住找漏洞的防守方——密码学家信里写的正是「攻击者可以用别的模型找同样的漏洞」【原文结果】。你的视角：你在剑桥读过 CS，可以用三分钟讲清「旧候选算法被破」和「你手机里的加密被破」不是一回事。关键数字：116 万热度（知乎）；362 分 / 105 评（HN）；2.74 万亿参数、66B 激活（M4）。结构：1）开场：AI 破解密码的新闻和「先别慌」 2）MiniMax 到底破了什么、没破什么 3）为什么要锁、为什么密码学家反对锁 4）普通人该做的三件事（更新、两步验证、别复用密码） 5）结尾：问观众能不能接受「最强 AI 只给审核过的人用」。"
  },
  {
   "title": "GPT-6.3 Astra 成本降到对手十分之一，知乎在问「vibe coding 一两年内会不会替代程序员」：写代码的人该慌吗？",
   "detail": "切入点：知乎热榜第 44「vibe coding 未来 1-2 年会替代程序员吗？」59 万热度，小红书「猜你想搜」出现「gpt最新版本」；海外 GPT-6.3 Astra 官方发布帖在 Hacker News 上 1,152 分、662 条评论，Artificial Analysis 评测帖 254 分。热点来源：今日热榜知乎榜（约 10:37）、小红书网页端搜索框（约 10:35）、HN 首页（约 10:36）；国内评论原话没有取到，国内讨论细节未核实。事实底座：官方称 Terminal-Bench 4.1 上 67.3%、单任务 4.40 美元，对比 Claude Fable 5.2 的 65.8%、49.98 美元；Artificial Analysis 独立评测 64 分对 65 分，单任务成本 6.13 美元对 26.54 美元；新增可以连续工作的 persistent 模式。戳中的痛点：程序员和学 CS 的学生担心入门岗位消失，非程序员则在问「我能不能自己做出 App」。和 AI 交叉：模型能力接近时，比拼从「谁更聪明」变成「谁更便宜、能连续干多久」，被替代的往往是能被拆成明确任务的那部分工作【我的解读】。你的视角：你每天用 Claude Code 和 Codex 做研究工程，可以直接展示哪些活交给 agent、哪些仍要自己判断（例如实验设计和结果是否可信）。关键数字：59 万热度（知乎）；1,152 分 / 662 评（HN）；67.3% 对 65.8%、4.40 美元对 49.98 美元（官方）；64 对 65 分（AA）。结构：1）开场：一个价格对比表 2）benchmark 上的 67% 意味着什么、不意味着什么 3）我自己一天里 agent 做了什么 4）学生和初级工程师该补什么能力 5）结尾：问观众你的工作里哪一块最先被 agent 接走。"
  }
 ],
 "sources": [
  "https://arxiv.org/abs/2006.11239",
  "http://www.china.org.cn/2026-12/11/content_118809793.shtml",
  "https://abcnews.com/Business/wireStory/china-confirms-xis-g20-trip-declines-trade-truce-138840211",
  "https://aihot.news/",
  "https://ar5iv.labs.arxiv.org/html/2006.11239",
  "https://artificialanalysis.ai/articles/gpt-6-3-astra-new-number-two-intelligence",
  "https://arxiv.org/abs/2010.02502",
  "https://arxiv.org/abs/2303.04137",
  "https://arxiv.org/abs/2410.24164",
  "https://arxiv.org/abs/2612.16207",
  "https://arxiv.org/abs/2612.16633",
  "https://arxiv.org/abs/2612.17172",
  "https://arxiv.org/html/2612.16207v1",
  "https://arxiv.org/html/2612.16633v1",
  "https://arxiv.org/html/2612.17172v1",
  "https://bfl.ai/blog/black-forest-labs-acquires-mimic-robotics",
  "https://cryptography-letter.ai",
  "https://deploymentsafety.openai.com/gpt-6-3-astra",
  "https://github.com/hojonathanho/diffusion",
  "https://impidev.substack.com/p/anthropic-ceo-dario-amodei-wants",
  "https://nangongyeee.github.io/Emelia/",
  "https://news.ycombinator.com/",
  "https://openai.com/index/introducing-gpt-6-3-astra/",
  "https://phail.ai/",
  "https://posthog.com/blog/posthog-attack-dec-2026",
  "https://the-decoder.com/anthropic-raises-automated-ai-research-risk-to-uncertain-after-internal-model-7-crosses-warning-threshold/",
  "https://the-decoder.com/uk-court-rules-ai-model-weights-arent-an-infringing-copy/",
  "https://thinkingmachines.ai/news/inkling-2-mini-base/",
  "https://tophub.today/n/74KvxwokxM",
  "https://tophub.today/n/mproPpoq6O",
  "https://waymo.com/blog/2026/12/swissre220milestudy/",
  "https://www.aljazeera.com/news/2026/12/10/israels-gadi-eisenkot-wins-confidence-vote-ousting-netanyahu-as-pm",
  "https://www.aljazeera.com/news/2026/12/11/china-shows-armed-humanoid-robots-are-these-the-soldiers-of-tomorrow",
  "https://www.aljazeera.com/news/2026/12/11/israel-launches-deadly-attacks-in-gaza-west-bank-as-eisenkot-takes-power",
  "https://www.anthropic.com/news/risk-report-updates",
  "https://www.douyin.com/hot",
  "https://www.npr.org/2026/12/11/nx-s1-6071977/government-funding-shutdown-deadline-senate-vote",
  "https://www.nytimes.com/2026/12/11/us/politics/senate-vote-spending-bill-government-shutdown.html",
  "https://www.nytimes.com/2026/12/11/world/asia/xi-trump-china-g20-miami.html",
  "https://www.prnewswire.com/news-releases/ti5-robot-brings-all-10-automated-joint-module-assembly-lines-into-production-302962646.html",
  "https://www.scmp.com/tech/tech-trends/article/3377176/restricted-closed-source-ai-may-be-needed-amid-encryption-concerns-minimax-safety-head",
  "https://www.xiaohongshu.com/explore"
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
