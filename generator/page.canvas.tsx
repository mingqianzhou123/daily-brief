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
 "issueDate": "2026-12-05",
 "dateLabel": "2026年12月5日（星期六）",
 "weekday": "星期六",
 "timezone": "新加坡时间（Asia/Singapore，UTC+8）",
 "window": "新闻覆盖新加坡时间 12 月 4 日上午约 10:45 至 12 月 5 日上午约 10:45（特斯拉股东大会为 12 月 3 日美国时间，报道在 12 月 4 日发出），入选条目都点开了原始报道或官方发布。AI 线索来自 aihot.news（10:41 读取）、HN 首页（Algolia API，约 10:45）和网页搜索，入选条目逐条打开原文核实。论文部分：10:41 读取 arXiv cs.RO 12 月 4 日新批次（106 篇新投稿 + 21 篇交叉投稿），入选三篇逐篇读了 HTML 全文；精读 Transformer 读的是 arXiv HTML v7 全文，并打开 π0、ACT、Diffusion Policy 核对图谱的边。平台：抖音用公开热榜接口（10:41 更新）；小红书没有可用的公开接口，用今日热榜聚合页转录的榜单（未标更新时间）；没有浏览器，评论区数据未能读取。今天交付晚于 10:30。",
 "focus": "今日精读 Transformer：注意力到底在算什么、去掉循环的代价是什么，以及 π0、ACT、Diffusion Policy 各自在哪一层用它；新论文三篇：Thor2 用真实手部受力数据训练人形全身跟踪、ADLIB 让人形按需调用大模型、模仿学习的失败多在两次接触之间。AI 动态：特斯拉股东大会谈 Optimus、Anthropic 回应「用损失给前沿限速」、OpenAI 发布否定光滑四维庞加莱猜想的预印本。",
 "cover": {
  "src": "asset:paper-2b",
  "ratio": "945/732",
  "alt": "Thor2 在 Unitree G1 上通过 VR 实时遥操作完成五个接触任务（arXiv:2612.05666 Fig. 1）：拉载货推车、提水袋、开冰箱门、开微波炉门、开会议室重门",
  "credit": "arXiv:2612.05666 Figure 1（HTML 全文原图）",
  "file": "paper-2b.png"
 },
 "highlights": [
  {
   "lead": "1",
   "title": "精读 Transformer：注意力在算什么，代价藏在哪",
   "detail": "多头比单头好 0.9 BLEU，学习的位置编码和正弦几乎一样（Table 3）；只有序列长度 n 小于维度 d 时自注意力才比 RNN 快（Sec. 4）。",
   "meta": "arXiv:1706.03762",
   "target": "paper-transformer"
  },
  {
   "lead": "2",
   "title": "Thor2：用真实的手部受力数据训练人形全身跟踪",
   "detail": "仿真带载 TSR 85.33%（HEFT 78.14%、SONIC 71.86%）；真机 40 kg 后拉 14/15 对 SONIC 2/15。",
   "meta": "arXiv:2612.05666",
   "target": "paper-thor2"
  },
  {
   "lead": "3",
   "title": "特斯拉：Optimus 长期占营收约 80%，量产「约在明年四季度」",
   "detail": "马斯克说规模化制造比设计难 10 倍，灵巧手寿命是难题；弗里蒙特产线设计年产 100 万台。",
   "meta": "Humanoids Daily",
   "target": "industry-tesla-optimus"
  },
  {
   "lead": "4",
   "title": "Anthropic 公开损失曲线：预训练损失看不到 RL 的能力提升",
   "detail": "GPT-4o / o1 损失约 0.904，o3 为 0.902，AECI 却从 127 到 149。",
   "meta": "Anthropic",
   "target": "labs-anthropic-pacing"
  }
 ],
 "callout": "和你最相关：Thor2 值得升级精读。它在 G1 上的 Table I 有一行「错配力」对照：同样的力、配到别的片段上，TSR 从 89.82% 掉到 82.34%，这是「力和动作相位对齐」本身价值的直接证据；Table III 里抓把手阶段两者持平、拉推阶段才拉开差距。精读的 Transformer 末尾给了一个可直接用的习惯：设计人形 VLA 前先算 token 数，看自己在 Table 1 的哪一侧。",
 "papersIntro": "今天 arXiv cs.RO 有新批次（12 月 4 日公布，106 篇新投稿）。按三层筛选留下 3 篇，首屏按四问写：研究什么、改了什么、关键结果和条件、对你的阅读价值。精读按精读计划表走 AI 基础线的 Transformer，围绕两个问题展开：注意力这一步在算什么，去掉循环之后词序和速度从哪来、代价是什么。另外看过但没进前三的有：Zero-Tracker（33 款仿真人形的零样本跨本体跟踪，只有仿真）、What Transfers to Action（VLM 能力与 VLA 表现的相关性，只有 5 个骨干、仿真 RoboTwin）、MotionRelay、Taming First-Order Gradients（SuperMimic 后续）。",
 "papers": [
  {
   "id": "paper-transformer",
   "deepRead": true,
   "short": "Transformer",
   "title": "Attention Is All You Need",
   "orgs": "Google Brain / Google Research / 多伦多大学（Ashish Vaswani、Noam Shazeer、Niki Parmar、Jakob Uszkoreit、Llion Jones、Aidan N. Gomez、Łukasz Kaiser、Illia Polosukhin）",
   "body": "今天精读 AI 基础线的 Transformer，只讲两件事：注意力这一步到底在算什么（为什么除以 √d_k、为什么多头），以及去掉循环后顺序信息和训练速度从哪来、代价是什么。结尾点名 π0、ACT、Diffusion Policy 各自在哪一层用了它。",
   "tags": [
    "architecture",
    "foundation"
   ],
   "image": {
    "src": "asset:paper-1",
    "ratio": "1520/2239",
    "alt": "Transformer 整体结构（arXiv:1706.03762 Figure 1）：左半边是 N× 堆叠的编码器层（Multi-Head Attention、Add & Norm、Feed Forward），右半边是解码器层（Masked Multi-Head Attention、编码器-解码器注意力、Feed Forward），底部是输入/输出嵌入加位置编码，顶部是 Linear 和 Softmax",
    "credit": "arXiv:1706.03762 Figure 1（HTML 全文原图）",
    "file": "paper-1.png"
   },
   "images": [
    {
     "src": "asset:paper-1",
     "ratio": "1520/2239",
     "alt": "Transformer 整体结构（arXiv:1706.03762 Figure 1）：左半边是 N× 堆叠的编码器层（Multi-Head Attention、Add & Norm、Feed Forward），右半边是解码器层（Masked Multi-Head Attention、编码器-解码器注意力、Feed Forward），底部是输入/输出嵌入加位置编码，顶部是 Linear 和 Softmax",
     "credit": "arXiv:1706.03762 Figure 1（HTML 全文原图）",
     "file": "paper-1.png"
    },
    {
     "src": "asset:paper-1b",
     "ratio": "445/884",
     "alt": "Scaled Dot-Product Attention 的计算流程（arXiv:1706.03762 Figure 2 左）：Q 与 K 做 MatMul、Scale、可选 Mask、SoftMax，再与 V 做 MatMul",
     "credit": "arXiv:1706.03762 Figure 2 左（HTML 全文原图）",
     "file": "paper-1b.png"
    },
    {
     "src": "asset:paper-5",
     "ratio": "835/1282",
     "alt": "Multi-Head Attention（arXiv:1706.03762 Figure 2 右）：V、K、Q 各经过 h 组 Linear 投影，并行做 h 次 Scaled Dot-Product Attention，结果 Concat 后再经一次 Linear",
     "credit": "arXiv:1706.03762 Figure 2 右（HTML 全文原图）",
     "file": "paper-5.png"
    }
   ],
   "deep": {
    "scope": "材料范围：arXiv:1706.03762 v7 HTML 全文（Sec. 1–7、Table 1–4、Figure 1–2；附录注意力可视化只看了图注）。「与你的研究」一节另外打开核对了 π0（arXiv:2410.24164 Sec. IV、附录 A-B）、ACT（arXiv:2304.13705 Sec. IV-C、附录）和 Diffusion Policy（arXiv:2303.04137 Sec. 3.1）的 HTML 全文。没有读 tensor2tensor 代码。",
    "twoThings": [
     "一个词怎样在一层之内「看」完整句话：scaled dot-product attention 和多头到底在算什么，为什么要除以 √d_k？",
     "去掉循环以后，词序和训练速度分别从哪里来，代价又是什么（Table 1、Table 3）？"
    ],
    "opening": [
     "场景是 2017 年的 WMT 机器翻译：输入一句英文，逐词输出德文或法文。当时最强的做法是带注意力的 RNN / LSTM 编码器-解码器（如 GNMT），以及卷积的 ConvS2S、ByteNet。RNN 的问题写在 Sec. 1：隐藏状态 h_t 由 h_{t-1} 和第 t 个输入算出，同一句话里只能一个位置接一个位置地算，句子越长越没法在训练样本内部并行；而句首和句尾两个词之间的信号要走 O(n) 步（Table 1）。卷积可以并行，但一层只连到 k 个邻居，要 O(n/k) 层（或空洞卷积 O(log_k n) 层）才能连通任意两个位置。",
     "作者押注：完全不要循环和卷积，只用注意力把任意两个位置在一层里直接连起来。如果这个想法成立，实验里应该同时看到两件事：翻译质量不降反升，训练成本明显下降。【原文结果】Table 2 给出的正是这两点：Transformer (big) 在 WMT14 英德上 28.4 BLEU，比包括集成模型在内的已有最好结果高 2 BLEU 以上；英法 41.8 BLEU，用 8 张 P100 训练 3.5 天（Abstract、Sec. 6.1）。"
    ],
    "method": [
     {
      "q": "一句英文进来，到第一个德文词出来，中间经过了哪些变换？",
      "blocks": [
       {
        "p": "【说明性示例】拿一句英德训练样本走一遍。英文先按共享源-目标词表（约 37000 个 BPE token，Sec. 5.1）切成 n 个 token，每个查嵌入得到 d_model=512 维向量，乘以 √d_model，再加上同维度的位置编码（Sec. 3.4–3.5）。得到的 n×512 矩阵就是编码器的输入。"
       },
       {
        "steps": [
         {
          "k": "编码器",
          "v": "N=6 层相同的结构，每层两个子层，先是多头自注意力，再是逐位置的两层全连接（内层 d_ff=2048，ReLU）。每个子层外面包残差连接，再做 LayerNorm，即 LayerNorm(x + Sublayer(x))（Sec. 3.1、3.3）。输出是 n 个 512 维表示 z。"
         },
         {
          "k": "解码器",
          "v": "同样 6 层，但每层多一个子层：对编码器输出 z 做注意力（Query 来自解码器上一层，Key 和 Value 来自 z，Sec. 3.2.3）。它自己的自注意力加了掩码，第 i 个位置只能看 i 之前的位置（Sec. 3.1）。"
         },
         {
          "k": "训练时的「正确答案」",
          "v": "德文目标序列右移一位作为解码器输入（teacher forcing），每个位置预测下一个 token，交叉熵损失；标签平滑 ε_ls=0.1（Sec. 5.4）。因为有掩码，整句目标可以一次并行算完，这是训练快的来源之一。"
         },
         {
          "k": "推理时",
          "v": "解码器自回归地一次吐一个词，beam size 4、长度惩罚 α=0.6，最大输出长度为输入长度 +50（Sec. 6.1）。基础模型取最后 5 个检查点的平均，大模型取最后 20 个。"
         },
         {
          "k": "输出层",
          "v": "最后一层经过线性层和 softmax 得到词表上的分布；两个嵌入层和 softmax 前的线性层共享同一个权重矩阵（Sec. 3.4）。"
         }
        ]
       },
       {
        "figure": {
         "img": {
          "src": "asset:paper-1",
          "ratio": "1520/2239",
          "alt": "Transformer 整体结构（arXiv:1706.03762 Figure 1）：左半边是 N× 堆叠的编码器层（Multi-Head Attention、Add & Norm、Feed Forward），右半边是解码器层（Masked Multi-Head Attention、编码器-解码器注意力、Feed Forward），底部是输入/输出嵌入加位置编码，顶部是 Linear 和 Softmax",
          "credit": "arXiv:1706.03762 Figure 1（HTML 全文原图）",
          "file": "paper-1.png"
         },
         "read": "怎么读这张图：先看左右两半，左边是编码器、右边是解码器，各自标着 N×（论文里 N=6）。沿左边自下而上读：Inputs → Input Embedding → 加上 Positional Encoding → 一层 Multi-Head Attention → Add & Norm → Feed Forward → Add & Norm。再看右边：比左边多一个夹在中间的 Multi-Head Attention，它有两根箭头来自左边编码器的输出（K 和 V），一根来自下面的 Masked Multi-Head Attention（Q）。最上面的 Linear + Softmax 输出下一个词的概率。"
        }
       }
      ]
     },
     {
      "q": "注意力这一步具体算什么？为什么要除以 √d_k，为什么要分成多个头？",
      "blocks": [
       {
        "p": "【原文结果】每个位置算出三个向量：Query、Key、Value。一个位置的输出，是所有位置 Value 的加权和，权重是它的 Query 与各位置 Key 的点积经过 softmax：Attention(Q,K,V) = softmax(QKᵀ/√d_k)V（Eq. 1，Sec. 3.2.1）。所以「看完整句话」在实现上就是一次矩阵乘法：n×n 的权重矩阵一次算出来，句中任意两个位置之间只隔一步。"
       },
       {
        "p": "为什么除以 √d_k：【作者解释】d_k 大时点积的数值会变得很大，把 softmax 推到梯度极小的区域。脚注给了理由：如果 q、k 的各分量独立、均值 0、方差 1，它们的点积均值为 0、方差为 d_k。作者还提到，不做缩放时，d_k 较小时点积注意力与加性注意力表现相近，d_k 较大时加性注意力更好（引用 [3]）；这一条是引用别人的结果，本文没有自己做「缩放 / 不缩放」的对照。"
       },
       {
        "figure": {
         "img": {
          "src": "asset:paper-1b",
          "ratio": "445/884",
          "alt": "Scaled Dot-Product Attention 的计算流程（arXiv:1706.03762 Figure 2 左）：Q 与 K 做 MatMul、Scale、可选 Mask、SoftMax，再与 V 做 MatMul",
          "credit": "arXiv:1706.03762 Figure 2 左（HTML 全文原图）",
          "file": "paper-1b.png"
         },
         "read": "怎么读这张图：自下而上，Q 和 K 先做 MatMul 得到 n×n 的打分，Scale 就是除以 √d_k，Mask (opt.) 只在解码器自注意力里用，把「未来位置」的打分设成 −∞，SoftMax 之后每一行加起来是 1，最后和 V 做 MatMul，得到每个位置的输出。"
        }
       },
       {
        "p": "为什么多头：【原文结果】把 d_model=512 拆成 h=8 个头，每个头 d_k=d_v=64，各自做一遍注意力再拼接、线性投影（Sec. 3.2.2）。因为每个头维度变小，总计算量与一个 512 维的单头大致相同。【作者解释】单头时加权平均会把不同子空间、不同位置的信息揉在一起，多头让模型能同时关注几种关系。Table 3 (A) 给了部分证据：单头比最好的设置低 0.9 BLEU，但头数到 32 时又下降。"
       },
       {
        "figure": {
         "img": {
          "src": "asset:paper-5",
          "ratio": "835/1282",
          "alt": "Multi-Head Attention（arXiv:1706.03762 Figure 2 右）：V、K、Q 各经过 h 组 Linear 投影，并行做 h 次 Scaled Dot-Product Attention，结果 Concat 后再经一次 Linear",
          "credit": "arXiv:1706.03762 Figure 2 右（HTML 全文原图）",
          "file": "paper-5.png"
         },
         "read": "怎么读这张图：最下面的 V、K、Q 各有 h 层叠起来的 Linear，表示 h 组不同的投影矩阵；中间的紫色块是 h 次并行的 Scaled Dot-Product Attention；上面 Concat 把 h 个 64 维结果拼回 512 维，再过一个 Linear。和上一张图对照，多头只是把同一个计算按子空间复制 h 份。"
        }
       },
       {
        "p": "同一个注意力在模型里用了三处（Sec. 3.2.3）：编码器自注意力（Q、K、V 都来自上一层编码器）、解码器带掩码的自注意力、解码器对编码器输出的注意力。掩码的实现是把非法位置在 softmax 之前设为 −∞。"
       }
      ]
     },
     {
      "q": "没有循环，模型怎么知道词的先后顺序？这样做在计算上换来了什么？",
      "blocks": [
       {
        "p": "【原文结果】注意力本身对输入顺序是不敏感的，所以要把位置信息加到嵌入上。论文用固定的正弦函数：PE(pos,2i)=sin(pos/10000^{2i/d_model})，PE(pos,2i+1)=cos(pos/10000^{2i/d_model})，每个维度对应一个波长，从 2π 到 10000·2π（Sec. 3.5）。【作者解释】选它是因为对固定偏移 k，PE_{pos+k} 可以写成 PE_pos 的线性函数，可能便于模型学习相对位置，并且「可能」外推到比训练时更长的序列。【原文结果】换成可学习的位置嵌入，结果几乎一样（Table 3 (E)：BLEU 25.7 对基础模型 25.8）。【待验证】外推更长序列这一条，本文没有做实验。"
       },
       {
        "table": {
         "caption": "Table 1：不同层类型的每层复杂度、顺序操作数和最大路径长度",
         "source": "照 arXiv:1706.03762 Table 1 原文抄录；n 为序列长度，d 为表示维度，k 为卷积核宽度，r 为受限自注意力的邻域大小",
         "columns": [
          "层类型",
          "每层复杂度",
          "顺序操作数",
          "最大路径长度"
         ],
         "rows": [
          [
           "Self-Attention",
           "O(n²·d)",
           "O(1)",
           "O(1)"
          ],
          [
           "Recurrent",
           "O(n·d²)",
           "O(n)",
           "O(n)"
          ],
          [
           "Convolutional",
           "O(k·n·d²)",
           "O(1)",
           "O(log_k(n))"
          ],
          [
           "Self-Attention (restricted)",
           "O(r·n·d)",
           "O(1)",
           "O(n/r)"
          ]
         ],
         "align": [
          "start",
          "start",
          "start",
          "start"
         ]
        },
        "read": "怎么读这张表：先看后两列，自注意力的顺序操作数和最大路径长度都是 O(1)，这就是「可并行」和「远距离依赖只隔一步」的来源。再回到第一列修正第一眼：自注意力每层是 O(n²·d)，循环层是 O(n·d²)，所以只有在 n < d 时自注意力才更省（Sec. 4 原话，机器翻译的句子通常满足）。最后一行是作者为长序列留的退路：只看邻域 r，代价是路径长度变成 O(n/r)，本文没有实现。"
       }
      ]
     }
    ],
    "experiments": [
     {
      "title": "Table 2：翻译质量更高，是因为花了更多算力，还是结构本身更划算？",
      "question": "要区分两种解释：Transformer 赢是因为比别人训练得更多，还是在相同或更低训练成本下也更好。",
      "setup": "看 Table 2 的 BLEU 两列和训练成本（FLOPs）两列。把 Transformer (base) 和单模型 ConvS2S、GNMT+RL 比，把 Transformer (big) 和三个集成模型比。注意：FLOPs 是作者估算的（训练时间 × GPU 数 × 每种 GPU 的持续单精度算力估计，Sec. 6.1 脚注），不是实测。",
      "observed": "【原文结果】英德：base 27.3 BLEU、3.3×10¹⁸ FLOPs，已高于所有单模型（最好的 MoE 26.03）和所有集成模型（最好的 ConvS2S Ensemble 26.36，7.7×10¹⁹）；big 28.4、2.3×10¹⁹。英法：big 41.8，高于 ConvS2S Ensemble 的 41.29；但 base 只有 38.1，低于 GNMT+RL（39.92）、ConvS2S（40.46）和 MoE（40.56）等单模型。",
      "verdict": "在 WMT14 英德上，Transformer 用低一个数量级左右的估算成本拿到更高 BLEU，结构更划算这一点有直接证据；在英法上，要到 big 才超过已有最好结果，base 并不领先。",
      "lookAgain": "英法那一列的 base 38.1 很容易被忽略；另外 big 的英法模型把 dropout 从 0.3 改成了 0.1（Sec. 6.1），两个语言对的超参并不完全相同。",
      "table": {
       "caption": "Table 2：WMT14 newstest2014 上的 BLEU 与估算训练成本（节选）",
       "source": "照 arXiv:1706.03762 Table 2 原文抄录；空格表示原表未给出",
       "columns": [
        "模型",
        "EN-DE BLEU",
        "EN-FR BLEU",
        "EN-DE FLOPs",
        "EN-FR FLOPs"
       ],
       "rows": [
        [
         "ByteNet",
         "23.75",
         "",
         "",
         ""
        ],
        [
         "GNMT + RL",
         "24.6",
         "39.92",
         "2.3×10¹⁹",
         "1.4×10²⁰"
        ],
        [
         "ConvS2S",
         "25.16",
         "40.46",
         "9.6×10¹⁸",
         "1.5×10²⁰"
        ],
        [
         "MoE",
         "26.03",
         "40.56",
         "2.0×10¹⁹",
         "1.2×10²⁰"
        ],
        [
         "GNMT + RL Ensemble",
         "26.30",
         "41.16",
         "1.8×10²⁰",
         "1.1×10²¹"
        ],
        [
         "ConvS2S Ensemble",
         "26.36",
         "41.29",
         "7.7×10¹⁹",
         "1.2×10²¹"
        ],
        [
         "Transformer (base)",
         "27.3",
         "38.1",
         "3.3×10¹⁸",
         ""
        ],
        [
         "Transformer (big)",
         "28.4",
         "41.8",
         "2.3×10¹⁹",
         ""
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
      "read": "怎么读这张表：先看 EN-DE 一列，从上往下数字递增，最后两行 Transformer 最高；再看 FLOPs 一列，Transformer (base) 的 3.3×10¹⁸ 是全表最小。第二眼回到 EN-FR 一列修正：base 的 38.1 比上面好几个单模型都低，所以「全面领先」只对 big 成立。原表里 Transformer 的成本只给了一个数，放在 EN-DE 列。"
     },
     {
      "title": "Table 3：多头、d_k、模型大小、正则和位置编码，各自贡献多少？",
      "question": "要区分：Transformer 的效果来自某个关键设计（多头、缩放的 d_k），还是只要模型够大、正则够好就行。",
      "setup": "Table 3 在英德开发集 newstest2013 上，从基础模型出发每次只改表中列出的一项，其余与 base 相同；用 beam search 但不做检查点平均（Sec. 6.2）。比较各行与 base 的 PPL 和 BLEU。每个设置只报告一次结果，没有方差。",
      "observed": "【原文结果】(A) 头数：h=1（d_k=512）24.9，h=16 25.8，h=32 25.4，base（h=8）25.8。(B) 把 d_k 降到 16 和 32：25.1、25.4。(C) 层数 N=2 为 23.7；d_model=1024 为 26.0；d_ff=4096 为 26.2。(D) dropout 设 0.0 为 24.6；不用标签平滑 PPL 降到 4.67，但 BLEU 降到 25.3。(E) 学习的位置嵌入 25.7。big 模型 26.4。",
      "verdict": "在这个开发集上，单头、过小的 d_k、去掉 dropout 各会损失约 0.4–1.2 BLEU，层数太少损失最大；位置编码用正弦还是学习的几乎没有差别。这些都是单次运行，不到 0.5 BLEU 的差异不足以下结论。",
      "lookAgain": "(D) 的标签平滑一行：PPL 更好（4.67）而 BLEU 更差（25.3），说明这里 PPL 和 BLEU 不一致，只看一个指标会得出相反结论。(B) 作者据此推测「判断兼容性不容易，可能需要比点积更复杂的函数」，这是作者解释，没有再做实验。",
      "table": {
       "caption": "Table 3：在 base 上逐项改动（英德开发集 newstest2013，节选）",
       "source": "照 arXiv:1706.03762 Table 3 原文抄录；未列出的超参与 base 相同",
       "columns": [
        "行",
        "改动",
        "PPL (dev)",
        "BLEU (dev)",
        "参数量 ×10⁶"
       ],
       "rows": [
        [
         "base",
         "N=6, d_model=512, d_ff=2048, h=8, d_k=d_v=64",
         "4.92",
         "25.8",
         "65"
        ],
        [
         "(A)",
         "h=1, d_k=d_v=512",
         "5.29",
         "24.9",
         ""
        ],
        [
         "(A)",
         "h=16, d_k=d_v=32",
         "4.91",
         "25.8",
         ""
        ],
        [
         "(A)",
         "h=32, d_k=d_v=16",
         "5.01",
         "25.4",
         ""
        ],
        [
         "(B)",
         "d_k=16",
         "5.16",
         "25.1",
         "58"
        ],
        [
         "(C)",
         "N=2",
         "6.11",
         "23.7",
         "36"
        ],
        [
         "(C)",
         "d_model=1024, d_k=d_v=128",
         "4.66",
         "26.0",
         "168"
        ],
        [
         "(C)",
         "d_ff=4096",
         "4.75",
         "26.2",
         "90"
        ],
        [
         "(D)",
         "P_drop=0.0",
         "5.77",
         "24.6",
         ""
        ],
        [
         "(D)",
         "ε_ls=0.0",
         "4.67",
         "25.3",
         ""
        ],
        [
         "(E)",
         "学习的位置嵌入替代正弦",
         "4.92",
         "25.7",
         ""
        ],
        [
         "big",
         "N=6, d_model=1024, d_ff=4096, h=16, P_drop=0.3, 300K 步",
         "4.33",
         "26.4",
         "213"
        ]
       ],
       "align": [
        "start",
        "start",
        "end",
        "end",
        "end"
       ]
      },
      "read": "怎么读这张表：先找 base 那一行（25.8）当基准，再逐行看 BLEU 掉了多少：掉得最多的是 N=2（23.7）和去掉 dropout（24.6）。第二眼看参数量一列修正：BLEU 上升的几行（d_model=1024、d_ff=4096）参数量也变大了，所以它们说明的是「更大更好」，不是某个结构设计更好；真正在固定计算量下比较结构的是 (A) 头数那几行。"
     },
     {
      "title": "Table 4：离开翻译，换一个输出强结构化的任务还能用吗？",
      "question": "要区分：Transformer 只是对翻译调得好，还是在结构不同的任务上不做专门调整也有竞争力。",
      "setup": "英文成分句法分析（WSJ Section 23，F1）。用 4 层、d_model=1024 的模型，只在 WSJ（约 4 万句）上训练，或加入约 1700 万句的半监督语料；只在开发集上调了 dropout、学习率和 beam size（Sec. 6.3）。",
      "observed": "【原文结果】只用 WSJ：91.3，高于 Vinyals & Kaiser 的 88.3，低于 Dyer 等人 RNN Grammar 的 91.7。半监督：92.7，高于此前半监督最好的 92.1；多任务（93.0）和生成式（93.3）方法更高。",
      "verdict": "在小数据的句法分析上，几乎没有针对任务调整的 Transformer 达到了有竞争力但不是最好的结果；这支持「结构能迁移到别的序列任务」，但只是一个任务上的证据。"
     }
    ],
    "failure": {
     "title": "原文没有失败案例：结论在什么条件下可能不再成立？",
     "task": "【待验证】论文所有实验都是句子级的文本任务，序列长度在几十到一两百个 token。Sec. 4 自己写明：自注意力比循环层快的前提是序列长度 n 小于表示维度 d。",
     "right": "【原文结果】在 n < d 的情况下，O(1) 的路径长度和可并行训练都兑现了，Table 2 的成本优势就是证据。",
     "wrong": "【待验证】当 n 远大于 d 时（例如多帧、多相机的高分辨率图像被切成上千个 token），每层 O(n²·d) 的计算和 n×n 的注意力矩阵会成为主要成本；论文只提出了「受限自注意力」作为未来工作，没有实验。正弦位置编码能否外推到训练时没见过的长度，也没有测。",
     "cause": "【作者解释】作者在 Sec. 4 和 Sec. 7 把长序列和图像、音频、视频等大输入列为下一步要研究的问题，并提到要研究局部、受限的注意力。这是作者自己承认的边界，不是被实验验证的失败。",
     "lesson": "这个边界帮读者区分两件事：「任意两个位置一步相连」说的是信息传递的路径长度，不等于计算便宜。读具身论文时，看到「用 transformer 处理 N 帧历史」，要先数 token 数，再判断它是在 Table 1 的哪一侧。"
    },
    "takeaways": [
     "在 WMT14 英德翻译上，只用注意力、逐位置全连接、残差和 LayerNorm 的编码器-解码器，以低一个数量级左右的估算训练成本拿到了更高 BLEU（Table 2）；英法上要到 big 模型才超过已有最好结果。",
     "Table 3 能支持的归因是：在固定计算量下，多头比单头好约 0.9 BLEU，d_k 太小会变差；位置编码用正弦还是学习的几乎没差别。「正弦编码能外推到更长序列」只是作者的假设，本文没有实验。"
    ],
    "lookHere": "Table 3 加上 Sec. 3.2.1 的脚注。带着这个问题去看：(A) 那几行是在「总计算量不变」的前提下改头数，(C) 那几行是在改模型大小，哪几行真的在说结构设计，哪几行只是在说更大更好？",
    "research": "它在 VLA 和机器人策略里出现在「主干网络」这一层，而且三篇已精读的论文用法各不相同。π0：骨干是从 PaliGemma 初始化的语言模型 transformer，action expert 是同一个 transformer 里的第二套权重，两套权重只通过自注意力交互；flow matching 时间步用正弦位置编码嵌入（π0 Sec. IV、附录 A-B）。ACT：CVAE 编码器是 BERT 式的 transformer encoder，策略用 ResNet 抽四路相机特征，再由 transformer encoder 融合、transformer decoder 一次生成整段动作块（ACT Sec. IV-C、Fig. 3）。Diffusion Policy：除了 CNN 版本，还提出基于 minGPT 的时序扩散 transformer，带噪动作作为 token，作者发现它对超参数更敏感，建议先试 CNN 版（Diffusion Policy Sec. 3.1）。【我的解读】做人形全身 VLA 时，最具体的迁移点是「数 token」：多相机 × 多帧历史 × 本体感受 × 动作块加起来的序列长度，决定了你站在 Table 1 的哪一侧，也决定了注意力掩码要怎么设计（π0 用分块掩码把动作 token 和图文 token 隔开）。",
    "history": "【原文结果】论文发表于 2017 年，起点是机器翻译，arXiv 上的最新版本是 v7。【我的解读】今天回头看，被后来大量工作保留下来的是缩放点积注意力、多头、逐位置全连接层加残差这套组合；不少后续模型改掉了其中的细节，例如把 LayerNorm 移到子层之前、用相对或旋转位置编码替代绝对正弦编码、只保留解码器做语言模型、只保留编码器处理图像块（ViT）。这些改动各有各的论文依据，本文没有涉及，具体比较要以那些论文为准。",
    "followups": [
     {
      "name": "ACT / ALOHA: Learning Fine-Grained Bimanual Manipulation with Low-Cost Hardware（arXiv:2304.13705）",
      "href": "https://arxiv.org/abs/2304.13705",
      "kept": "【原文结果】沿用编码器-解码器结构：transformer encoder 融合多相机图像特征、关节位置和风格变量 z，transformer decoder 生成动作（Sec. IV-C）。",
      "changed": "【原文结果】解码器不再自回归逐个吐 token，而是用固定的正弦嵌入作为 query，一次输出整段 k 步动作；整个模型按 CVAE 训练（附录、Fig. 3）。"
     },
     {
      "name": "Diffusion Policy（arXiv:2303.04137）",
      "href": "https://arxiv.org/abs/2303.04137",
      "kept": "【原文结果】沿用 minGPT 的 transformer 解码器块，带因果注意力（Sec. 3.1）。",
      "changed": "【原文结果】输入 token 是带噪的动作，第一个 token 是扩散步数的正弦嵌入，观测经共享 MLP 变成嵌入后通过交叉注意力进入；训练目标是预测噪声，而不是下一个 token。"
     }
    ],
    "corrections": [
     "常见说法「Transformer 处理长序列比 RNN 更便宜」不准确：论文 Sec. 4 写的是，只有当序列长度 n 小于表示维度 d 时，自注意力层才比循环层快；n 很大时每层 O(n²·d) 反而更贵。"
    ]
   },
   "links": [
    {
     "title": "arXiv:1706.03762",
     "href": "https://arxiv.org/abs/1706.03762",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文（v7）",
     "href": "https://arxiv.org/html/1706.03762v7",
     "site": "arXiv"
    },
    {
     "title": "π0 HTML 全文（核对用）",
     "href": "https://arxiv.org/html/2410.24164",
     "site": "arXiv"
    },
    {
     "title": "ACT HTML 全文（核对用）",
     "href": "https://arxiv.org/html/2304.13705",
     "site": "arXiv"
    },
    {
     "title": "Diffusion Policy HTML 全文（核对用）",
     "href": "https://arxiv.org/html/2303.04137",
     "site": "arXiv"
    }
   ],
   "library": {
    "id": "transformer",
    "short": "Transformer",
    "title": "Attention Is All You Need",
    "year": 2017,
    "venue": "NIPS 2017（arXiv v7）",
    "orgs": "Google Brain / Google Research / 多伦多大学",
    "links": [
     {
      "title": "arXiv:1706.03762",
      "href": "https://arxiv.org/abs/1706.03762"
     },
     {
      "title": "HTML 全文 v7",
      "href": "https://arxiv.org/html/1706.03762v7"
     }
    ],
    "areas": [
     {
      "area": "arch",
      "sub": "arch-transformer"
     },
     {
      "area": "arch",
      "sub": "fnd-backbone"
     }
    ],
    "whatItDoes": "提出只用注意力（不用循环和卷积）的编码器-解码器 Transformer，在 WMT14 英德、英法翻译上以更低的估算训练成本取得更高 BLEU，并迁移到英文句法分析。",
    "mechanism": "每层由多头缩放点积注意力 softmax(QKᵀ/√d_k)V 和逐位置两层全连接组成，外加残差和 LayerNorm；位置信息靠加到嵌入上的正弦位置编码；解码器自注意力加因果掩码，训练时整句并行、推理时自回归。",
    "keyResults": [
     {
      "text": "WMT14 英德：Transformer (big) 28.4 BLEU，高于所有单模型和集成模型（最好的集成 26.36）；base 27.3，估算训练成本 3.3×10¹⁸ FLOPs，为全表最低。",
      "loc": "Table 2，Sec. 6.1"
     },
     {
      "text": "WMT14 英法：big 41.8 BLEU，8 张 P100 训练 3.5 天；base 38.1，低于 GNMT+RL、ConvS2S、MoE 等单模型。",
      "loc": "Table 2，Sec. 5.2、6.1"
     },
     {
      "text": "单头比最好的多头设置低 0.9 BLEU；d_k 降到 16 时 BLEU 25.1；学习的位置嵌入（25.7）与正弦编码（25.8）几乎相同。",
      "loc": "Table 3 (A)(B)(E)，Sec. 6.2"
     },
     {
      "text": "WSJ 句法分析：只用 WSJ 训练 91.3 F1，半监督 92.7 F1。",
      "loc": "Table 4，Sec. 6.3"
     }
    ],
    "limitations": [
     {
      "label": "原文结果",
      "text": "自注意力每层 O(n²·d)，只有在 n < d 时才比循环层快；长序列的受限注意力只作为未来工作提出。",
      "source": "Table 1，Sec. 4"
     },
     {
      "label": "作者解释",
      "text": "选正弦位置编码，是因为它「可能」外推到训练时没见过的更长序列；本文没有对此做实验。",
      "source": "Sec. 3.5"
     },
     {
      "label": "原文结果",
      "text": "Table 3 的每个设置只报告单次结果，没有方差；训练成本为估算值（训练时间 × GPU 数 × 估计算力）。",
      "source": "Table 3，Sec. 6.1 脚注"
     },
     {
      "label": "我的解读",
      "text": "所有实验都是句子级文本任务，对图像、视频或长时序控制信号的适用性，本文没有证据。",
      "source": "Sec. 6–7"
     }
    ],
    "openQuestions": [
     {
      "qid": "q-attn-tokens",
      "note": "论文只在 n < d 的文本任务上验证了速度优势；机器人多相机、多帧输入的 token 数常常远大于 d。",
      "label": "我的解读"
     }
    ],
    "newQuestions": {
     "q-attn-tokens": {
      "area": "arch",
      "text": "机器人策略里观测历史和动作块变长后，自注意力 O(n²·d) 的代价与收益怎样权衡？多帧历史常常带不来提升，是注意力没用好、token 太多，还是数据不够？"
     }
    },
    "borrow": "读或设计任何 transformer 策略时，先列一张 token 预算表：每路相机多少 token、几帧历史、本体感受和动作块各占多少，算出 n，再和 d 比较，决定用全注意力、分块掩码还是受限注意力。前提：知道视觉编码器每张图输出多少 token。",
    "uncertain": [
     "venue：HTML 正文里没有核到会议页脚，按 arXiv 页面和参考文献惯例记为 NIPS 2017。",
     "历史定位一段里关于后续模型（Pre-LN、RoPE、decoder-only）的概括没有在本次逐篇核对，标为我的解读。"
    ],
    "nodes": [],
    "edges": [
     {
      "source": "act-aloha",
      "target": "transformer",
      "type": "沿用",
      "reason": "ACT 的 CVAE 编码器是 BERT 式 transformer encoder，策略由 ResNet、transformer encoder 和 transformer decoder 组成，decoder 一次生成整段动作块。",
      "loc": "ACT Sec. IV-C（Implementing ACT）、Fig. 3",
      "label": "原文结果"
     },
     {
      "source": "pi0",
      "target": "transformer",
      "type": "沿用",
      "reason": "π0 的主体是语言模型 transformer 骨干（PaliGemma 初始化），action expert 是同一个 transformer 的第二套权重，两套权重只通过自注意力交互；时间步用正弦位置编码嵌入。",
      "loc": "π0 Sec. IV（The Model）、附录 A-B",
      "label": "原文结果"
     },
     {
      "source": "diffusion-policy",
      "target": "transformer",
      "type": "沿用",
      "reason": "Diffusion Policy 的时序扩散 transformer 沿用 minGPT 的 transformer 解码器块，带噪动作作为输入 token；作者同时指出它对超参数更敏感，建议先用 CNN 版。",
      "loc": "Diffusion Policy Sec. 3.1（Network Architecture Options）",
      "label": "原文结果"
     }
    ]
   }
  },
  {
   "id": "paper-thor2",
   "short": "Thor2 力感知全身跟踪",
   "pick": true,
   "title": "Thor2: Force-Aware Humanoid Whole-Body Control from Aligned Motion-Force Priors",
   "orgs": "北京智源人工智能研究院（Gangyang Li、Weitao Zhang、Hongwu Wang、Hongzhe Shi、Chenhao Yu、Zhongyuan Wang、Shaqi Luo）",
   "body": "用 VR 动捕加双手三轴力传感器同步采集人的动作和手部受力，训练 Unitree G1 的全身跟踪策略，部署时不需要力传感器。仿真带载跟踪成功率 85.3%，比 HEFT 高 7.2 个点；真机 40 kg 拉车 14/15 成功，SONIC 2/15。限定：VLA 闭环实验只在仿真，真机对照是回放同一条参考轨迹。",
   "tags": [
    "humanoid",
    "WBC",
    "loco-manipulation",
    "sim2real"
   ],
   "image": {
    "src": "asset:paper-2",
    "ratio": "2009/874",
    "alt": "Thor2 框架总览（arXiv:2612.05666 Fig. 2）：左为数据（VR 动捕 + 双手三轴力传感器采集动作-力配对，与带随机手部力的开源动作混合），中为四阶段训练（基础跟踪、外力适应与有界特征残差 0.05·tanh R(x)、状态估计器、策略微调），右为部署（冻结的估计器 + 学生策略，无力传感器）",
    "credit": "arXiv:2612.05666 Figure 2（HTML 全文原图）",
    "file": "paper-2.png"
   },
   "images": [
    {
     "src": "asset:paper-2",
     "ratio": "2009/874",
     "alt": "Thor2 框架总览（arXiv:2612.05666 Fig. 2）：左为数据（VR 动捕 + 双手三轴力传感器采集动作-力配对，与带随机手部力的开源动作混合），中为四阶段训练（基础跟踪、外力适应与有界特征残差 0.05·tanh R(x)、状态估计器、策略微调），右为部署（冻结的估计器 + 学生策略，无力传感器）",
     "credit": "arXiv:2612.05666 Figure 2（HTML 全文原图）",
     "file": "paper-2.png"
    },
    {
     "src": "asset:paper-2b",
     "ratio": "945/732",
     "alt": "Thor2 在 Unitree G1 上通过 VR 实时遥操作完成五个接触任务（arXiv:2612.05666 Fig. 1）：拉载货推车、提水袋、开冰箱门、开微波炉门、开会议室重门",
     "credit": "arXiv:2612.05666 Figure 1（HTML 全文原图）",
     "file": "paper-2b.png"
    },
    {
     "src": "asset:paper-6",
     "ratio": "827/260",
     "alt": "真机 40 kg 推车后拉对照（arXiv:2612.05666 Fig. 5）：(a) Thor2 顺利后拉，(b) SONIC 被阻力卡住",
     "credit": "arXiv:2612.05666 Figure 5（HTML 全文原图）",
     "file": "paper-6.png"
    }
   ],
   "skim": {
    "problem": "人形机器人推车、开重门时手上受力随接触阶段变化，只用运动学示教或随机外力训练的全身跟踪器，带载时会漂移，不带载时又变差。",
    "change": "改成用同步采集的人类动作-手部力数据，经动力学可行性缩放后回放到仿真里训练，并加一个有界的特征残差分支专门吸收负载。",
    "result": "仿真 G1、官方检查点同协议：带载跟踪成功率 85.33%，HEFT 78.14%、SONIC 71.86%（Table II）；真机回放同一条 40 kg 后拉轨迹 15 次，Thor2 14 次成功，SONIC 2 次。",
    "value": "值得升级精读，重点看 Table I 的「错配力」对照：力和动作的相位对齐本身值多少。",
    "qualifiers": [
     "Unitree G1 单平台",
     "VLA 闭环只在仿真 Isaac Lab",
     "真机对照 = 回放同一参考轨迹，每控制器 15 次",
     "只建模双手末端受力"
    ],
    "verdict": "升级精读",
    "chase": "追这个问题：收益到底来自「真实的力-动作相位对齐」，还是只是多了一种力的分布？去看 Table I 的 Mismatched Forces 一行（同样的力、配错片段）和 Random Force Only 一行，再看 Fig. 4 的混合比例曲线（只用自采数据 ρ=1 反而变差），最后看 Table III 里 Stage 1 抓把手两者持平、Stage 2 拉推才拉开差距。",
    "signals": [
     "证据扎实",
     "Insight",
     "可复用"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】采集：PICO 4 Ultra 头显、两手柄、腰部和双踝追踪器重建全身姿态，双手各装一个 1000 Hz 的三轴力传感器，统一时钟对齐（Sec. III-A）。用 GMR 重定向到 29 自由度 G1，每帧解两个线性规划，求在关节力矩和摩擦锥约束下可行的力缩放区间，再用限速线性规划平滑（Sec. III-B）。语料：自采 5000+ 片段、20 多小时，加 SEED、AMASS、OMOMO、LaFAN1 的 13000+ 片段、45 小时以上。训练分四阶段：无外力基础跟踪 → 加外力并插入有界特征残差 → 只训状态估计器 → 冻结估计器后 PPO 微调学生策略（Sec. III-C）。8 张 A100 训练 12 小时。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】Table I（自采测试集）：回放示教力时，完整模型 TSR 89.82%，错配力 82.34%，只用随机力 70.36%；不加外力时完整模型 93.41%，接近只训无外力的上界 94.31%；去掉特征残差后，无外力 TSR 掉到 81.44%。VLA 闭环（Table III，每组 180 次，车重 60–150 kg）：GR00T 上层 + Thor2 拉车成功 81.11%，+ SONIC 54.44%；推车 73.33% 对 23.33%。两者抓把手阶段相近（87.78% 对 89.44%）。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】TSR 要求关键点误差在阈值内（上下身 75 mm、根部水平 300 mm、手 150 mm、朝向 30°），持续越界不超过 0.20 s。VLA 实验是两套各自用 100 条遥操作示教微调的上层策略，各配各的下层控制器，所以「下层更好」与「示教数据更好」两件事没有分开。作者写明只做了双手接触、单一平台，前臂和躯干多点接触留作后续（Sec. V）。"
     }
    ]
   },
   "table": {
    "caption": "Table II：带载跟踪的控制器对比（固定混合测试集：50% 自采片段回放示教力 + 50% 开源片段加随机力）",
    "source": "照 arXiv:2612.05666 Table II 原文抄录；所有基线用官方 G1 检查点和官方部署配置，在 mjlab 中同协议评测",
    "columns": [
     "方法",
     "FATS (0–100)",
     "SR (%)",
     "TSR (%)",
     "手部 95 分位误差 (mm)"
    ],
    "rows": [
     [
      "SONIC",
      "62.65",
      "81.44",
      "71.86",
      "121.51"
     ],
     [
      "TWIST2",
      "56.80",
      "76.05",
      "68.86",
      "138.62"
     ],
     [
      "GMT",
      "51.38",
      "73.35",
      "63.77",
      "159.48"
     ],
     [
      "HEFT",
      "72.28",
      "86.83",
      "78.14",
      "109.57"
     ],
     [
      "Thor2 (Ours)",
      "83.26",
      "92.81",
      "85.33",
      "104.67"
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
     "title": "arXiv:2612.05666",
     "href": "https://arxiv.org/abs/2612.05666",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文",
     "href": "https://arxiv.org/html/2612.05666v1",
     "site": "arXiv"
    }
   ]
  },
  {
   "id": "paper-adlib",
   "short": "ADLIB 按需重想",
   "title": "ADLIB: Agentic Motion Adaptation on Demand for Humanoid Loco-Manipulation with Improvised Behaviors",
   "orgs": "佐治亚理工学院、Neuromeka（Wontaek Kim、Daesol Cho、Jeongeun Park、Minjung Kim、Chan Lee、Jennifer G. Kim、Sehoon Ha）",
   "body": "人形 loco-manipulation 的智能体系统：慢的语言代理只负责从动作库里选动作，快的非生成式决策模型负责把动作编辑到场景里，场景变了就悄悄重编辑，编辑不了才叫语言代理重想。仿真 15 个任务成功率 80.7%，两个近期智能体基线最多 36.7%。限定：真机每个场景只报一次录制的 episode。",
   "tags": [
    "humanoid",
    "loco-manipulation",
    "agent",
    "VLM"
   ],
   "image": {
    "src": "asset:paper-3",
    "ratio": "840/354",
    "alt": "ADLIB 框架（arXiv:2612.05833 Fig. 2）：上方语言代理（LA）决定做什么，从动作库里选动作；决策模型（DM）决定怎么做、何时重想：把动作编辑到当前场景，场景变化时静默重编辑，没有可行编辑时才请 LA 重新思考",
    "credit": "arXiv:2612.05833 Figure 2（HTML 全文原图）",
    "file": "paper-3.png"
   },
   "images": [
    {
     "src": "asset:paper-3",
     "ratio": "840/354",
     "alt": "ADLIB 框架（arXiv:2612.05833 Fig. 2）：上方语言代理（LA）决定做什么，从动作库里选动作；决策模型（DM）决定怎么做、何时重想：把动作编辑到当前场景，场景变化时静默重编辑，没有可行编辑时才请 LA 重新思考",
     "credit": "arXiv:2612.05833 Figure 2（HTML 全文原图）",
     "file": "paper-3.png"
    },
    {
     "src": "asset:paper-7",
     "ratio": "408/444",
     "alt": "ADLIB 在真实 Sprout 人形机器人上的示例（arXiv:2612.05833 Fig. 1），只用机载 RGB-D 感知，无任务专门训练",
     "credit": "arXiv:2612.05833 Figure 1（HTML 全文原图）",
     "file": "paper-7.png"
    }
   ],
   "video": {
    "title": "ADLIB 项目页（演示视频）",
    "href": "https://dnjsxor999.github.io/Agentic-Motion-Adaptation/",
    "site": "项目页",
    "caption": "论文摘要给出的项目页，含真机演示视频"
   },
   "skim": {
    "problem": "人形机器人在会变的场景里干活时，什么时候只需微调正在执行的动作，什么时候才值得停下来让慢的语言模型重新决策？",
    "change": "不再预先写程序或每一步都问大模型，而是让一个快的决策模型持续判断「当前动作还有没有可行的编辑」，没有了才触发重想。",
    "result": "仿真 MuJoCo、Sprout 人形、15 个任务各 10 次、只用机载 RGB-D：成功率 80.7%，写程序和智能体在环两类基线最多 36.7%；同一动作库下去掉静默重编辑降到 39.3%，快速任务从 73.3% 掉到 8.3%。",
    "value": "收藏作参考：给人形任务层「何时调用大模型」提供了一个可复用的判据。",
    "qualifiers": [
     "仿真 15 任务，每任务 10 次",
     "基线没有动作库",
     "真机每场景 1 次录制",
     "依赖闭源大模型（LA 与 DM）"
    ],
    "verdict": "收藏作参考",
    "signals": [
     "Insight",
     "证据扎实"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】LA 是在 Claude Code 中运行的大模型，按任务描述从动作库选动作并给出目标；DM 是一个非生成式的视觉语言模型，通过返回各候选编辑的概率来打分（Sec. III）。仿真中场景几何以 10 Hz 刷新，真机用 SAM 3 做开放词表分割替代仿真分割渲染，其余不变。上身关节目标和夹爪以 50 Hz 下发，行走、跪、爬用机器人自带策略。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】静默重编辑占所有改动的 79%（Track）、66%（Plan）、98%（Fast）；LA 每次回答中位数 6.5 s。去掉静默重编辑后，整体成功率从 80.7% 降到 39.3%，接近最好的基线 36.7%，LA 决策次数变成 2.6 倍；去掉重想后为 58.7%（Sec. V-E）。这组消融保留了动作库，所以优势不能只归于预先准备的动作。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】基线（HuGo 写程序、AgP 智能体在环）不接收动作库，按各自原设计自己生成动作（Sec. IV）。成功按物理条件判定，例如物体抬高 5 cm 保持 1 秒，时限 5–6 分钟，仿真不为推理暂停。真机只在五个场景各报告一次录制的 episode（Sec. IV-C、附录 E），没有成功率统计。"
     }
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.05833",
     "href": "https://arxiv.org/abs/2612.05833",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文",
     "href": "https://arxiv.org/html/2612.05833v1",
     "site": "arXiv"
    },
    {
     "title": "项目页",
     "href": "https://dnjsxor999.github.io/Agentic-Motion-Adaptation/",
     "site": "GitHub Pages"
    }
   ]
  },
  {
   "id": "paper-demand",
   "short": "失败多在两次接触之间",
   "title": "Imitation Policies Fail Between Contacts: From Target Capability to Data Requirements",
   "orgs": "独立研究者、北德克萨斯大学（Jiaqian Zhu、Yang Zhang）",
   "body": "统计 784 个模仿学习和 VLA 策略的失败 rollout：74–95% 停在两次接触之间的自由空间，而不是接触时。据此用接触起点附近示教的最近邻覆盖度，在训练前预测成功率并规划数据量。限定：全部在仿真（robomimic、MimicGen、LIBERO）。",
   "tags": [
    "VLA",
    "benchmark",
    "data",
    "imitation learning"
   ],
   "image": {
    "src": "asset:paper-4",
    "ratio": "420/315",
    "alt": "DEMAND 总览（arXiv:2612.05635 Fig. 2）：在接触事件处切分示教，测每个接触起点到第 k 个最近训练帧的距离（熟悉度），经熟悉度定律映射到前一段自由空间的通过率，连乘得到任务成功率预测，再据此给出数据量和要加权的接触前帧",
    "credit": "arXiv:2612.05635 Figure 2（HTML 全文原图）",
    "file": "paper-4.png"
   },
   "skim": {
    "problem": "模仿学习策略到底在任务的哪一段失败？能不能在训练前就预测要多少示教才能达到目标成功率？",
    "change": "不再把数据和传感集中在接触环节，而是按接触事件切段，用接触起点处示教的最近邻覆盖度预测成功率。",
    "result": "仿真、3 种模仿学习器加 5 个 VLA 共 784 个策略：最大数据量下 74–95% 的失败停在接触之间；训练前预测与实际成功率的 Spearman 为 0.84（留出任务族），数据量只有 0.35。",
    "value": "了解结论即可，可和昨天的「接近阶段最脆弱」一起读。",
    "qualifiers": [
     "全部仿真",
     "接触事件按 <1 mm 仿真接触检测",
     "需要 200 条参考示教",
     "熟悉度用低维任务状态"
    ],
    "verdict": "了解结论即可",
    "signals": [
     "Insight",
     "证据扎实"
    ],
    "more": [
     {
      "k": "关键证据",
      "v": "【原文结果】200 条示教时，去掉接触前 20 帧（约 1 s）比去掉接触帧多掉 7.5 个百分点，5 个任务族都如此（Fig. 5a）；加权接触前帧比加权接触帧多 6.7 个点（41.1% 对 34.3%，Fig. 5c）。在 4 种扰动下仍有 83–88% 的失败停在接触之间。按预测量起步，比从 25 条开始翻倍少用 53–54% 的训练轮次（Table IV）。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】作者写明结果限于仿真和带参考示教的候选池（Sec. V）。熟悉度定律是经验拟合的 logistic 形式，作者说明它「受 scaling law 启发，而非推导」；把接触内通过率近似为 1 是建模假设。每个策略评 500 次（图像策略和扰动 200 次），3 个种子。"
     }
    ]
   },
   "table": {
    "caption": "Table IV：45 个目标上的数据采集成本（5 个任务族，3 个种子）",
    "source": "照 arXiv:2612.05635 Table IV 原文抄录；Reached 为 800 条以内达到的目标数（可达目标分别为 18 和 22 个）",
    "columns": [
     "策略",
     "已发布配方 Reached",
     "Rounds",
     "Demos",
     "缩短配方 Reached",
     "Rounds",
     "Demos"
    ],
    "rows": [
     [
      "从 25 条翻倍",
      "18",
      "224",
      "26.1k",
      "22",
      "221",
      "25.8k"
     ],
     [
      "小样本外推",
      "17",
      "175",
      "16.7k",
      "18",
      "159",
      "13.0k"
     ],
     [
      "固定 800 条",
      "18",
      "45",
      "36.0k",
      "21",
      "45",
      "36.0k"
     ],
     [
      "按预测量起步（DEMAND）",
      "18",
      "103",
      "24.1k",
      "22",
      "103",
      "26.2k"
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
   "links": [
    {
     "title": "arXiv:2612.05635",
     "href": "https://arxiv.org/abs/2612.05635",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文",
     "href": "https://arxiv.org/html/2612.05635v1",
     "site": "arXiv"
    }
   ]
  }
 ],
 "labs": [
  {
   "id": "labs-openai-poincare",
   "title": "OpenAI 在 GitHub 发布预印本，声称否定光滑四维庞加莱猜想",
   "body": "OpenAI 的 openai/math 仓库 12 月 4 日新增预印本《Exotic Four-Spheres Detected by Khovanov Homology》，署名只有 OpenAI，摘要第一句是「We disprove the smooth four-dimensional Poincaré conjecture」。论文声称构造出一类同伦四球面，在有理 skein lasagna 模里给出线性无关的类，从而不微分同胚于标准 S⁴，并由此得到一个不能光滑嵌入标准 S⁴ 的奇异紧四球体。PDF 目录显示正文分四部分、超过 130 页；同一仓库此前已有 9 月以来的一系列数学预印本。截至抓取时 HN 上相关帖子只有 51 分、4 条评论，没有看到数学界的独立核验【待验证】。对你的意义：这和上月克雷研究所关于黎曼猜想证明的公告一样，属于「AI 产出需要人类花很长时间消化和验证」的新常态，评审和复现的成本正在成为瓶颈。",
   "links": [
    {
     "title": "Exotic Four-Spheres Detected by Khovanov Homology（PDF）",
     "href": "https://github.com/openai/math/blob/main/preprints/Exotic-four-spheres-detected-by-Khovanov-homology-December-4-2026/paper.pdf",
     "site": "GitHub · openai/math",
     "date": "2026-12-04"
    },
    {
     "title": "Clay Mathematics Institute：Millennium Prize Problems Update",
     "href": "https://www.claymath.org/news/millennium-prize-problems-update/",
     "site": "Clay Mathematics Institute"
    },
    {
     "title": "HN 讨论",
     "href": "https://news.ycombinator.com/item?id=50769342",
     "site": "Hacker News"
    }
   ]
  },
  {
   "id": "labs-anthropic-pacing",
   "title": "Anthropic 公开自家预训练损失曲线，回应 OpenAI「用损失给前沿限速」的提议",
   "body": "上月 OpenAI 首席科学家 Jakub Pachocki 公布了自 GPT-3.5 以来的预训练损失趋势，提议各实验室按损失等指标设「共同上限」，在对齐和监控能力达标前不越线。Anthropic 首席科学官 Jared Kaplan 12 月 4 日发文回应，并公开了 Anthropic 自己的预训练损失曲线和内部 AECI（Epoch 能力指数的内部版）。他指出损失作上限有三个缺陷：看不到 RL 带来的能力提升（例如 GPT-4o 与 o1 损失约 0.904 相同，o3 为 0.902，AECI 却从 127 升到 142.5、149）；容易被学习率收尾、辅助目标等正常训练选择「做差」；只限预训练会把各家推向更多 RL。文中还写到，Anthropic 今年发布的大多数 Claude 模型训练算力低于 1e26 FLOPs。对你的意义：「预训练损失不再代表能力，后训练和 RL 决定上限」这一判断，同样适用于机器人基础模型的评估。",
   "image": {
    "src": "asset:news-2",
    "ratio": "2400/1260",
    "alt": "Anthropic 文章题图",
    "credit": "Anthropic 官网 og:image",
    "file": "news-2.png"
   },
   "links": [
    {
     "title": "Measuring model capabilities for pacing the frontier",
     "href": "https://www.anthropic.com/research/measuring-capabilities-pacing-frontier",
     "site": "Anthropic",
     "date": "2026-12-04"
    },
    {
     "title": "HN 讨论（147 分 / 69 评论）",
     "href": "https://news.ycombinator.com/item?id=50765700",
     "site": "Hacker News"
    }
   ]
  },
  {
   "id": "labs-fantasticml",
   "title": "Berkeley RDI 发布 FantasticML：48 个专家把关的 ML 研究任务，含机器人方向",
   "body": "Berkeley RDI 发布 FantasticML 基准，48 个任务都是 2026 年各子领域最活跃的研究问题，覆盖语言模型预训练、机器人、AI for Science 等。和从单篇论文造任务的基准不同，每个任务在同一代码库里复现该问题上互相竞争的方法，中位数 10 个参考方法，并检查排名与领域共识一致；智能体只能改与问题相关的组件，评分在它接触不到的独立验证容器里进行。结果是前沿智能体在几乎所有任务上超过了已发表的最好方法，但专家评审认为大多是「广度多于深度」，很少诊断现有方法为什么不行。对你的意义：做机器人方向的读者可以去任务页看机器人那几题选了什么问题和设置，这也是「AI 做科研」能力的一个较可信的外部测量。",
   "links": [
    {
     "title": "FantasticML（Berkeley RDI 博客）",
     "href": "https://rdi.berkeley.edu/blog/fantasticml/",
     "site": "Berkeley RDI",
     "date": "2026-12-04"
    },
    {
     "title": "Fantastic ML Discoveries and Where to Find Them（arXiv:2612.03329）",
     "href": "https://arxiv.org/html/2612.03329",
     "site": "arXiv"
    }
   ]
  }
 ],
 "industry": [
  {
   "id": "industry-tesla-optimus",
   "title": "特斯拉股东大会：马斯克称 Optimus 长期将占营收约 80%，规模化量产「约在明年第四季度」",
   "body": "特斯拉 12 月 3 日（美国中部时间）在 Giga Texas 召开 2026 年股东大会。马斯克的粗略估计是：长期营收里 Optimus 约占 80%、Cybercab 约 15%、其余业务约 5%；他预计「大约明年第四季度」有一款很有用、并且规模化生产的机器人，弗里蒙特的产线最终设计产能为每年 100 万台。他说规模化制造「至少比设计难 10 倍」，因为几乎所有零件都是新的，并举灵巧手的耐久性为例：人手会自我修复，机器手不会。有提问者指出 100 万台需要约 1400 万个谐波减速器，约为全球产量的 6 倍；特斯拉目前没有披露 Optimus 营收和产量。对你的意义：「灵巧手寿命」和「部署可靠性」被当成头号难题，这和学术界报告的成功率之间仍有很大距离【我的解读】。",
   "image": {
    "src": "asset:news-1",
    "ratio": "1920/1080",
    "alt": "马斯克在特斯拉 2026 年股东大会上谈 Optimus",
    "credit": "Humanoids Daily 原文配图（图源：Tesla）",
    "file": "news-1.jpg"
   },
   "links": [
    {
     "title": "Musk: Optimus Will Be 80% of Tesla's Revenue, Useful at Scale by Q4 2027",
     "href": "https://www.humanoidsdaily.com/news/musk-optimus-80-percent-tesla-revenue-shareholder-meeting-2026",
     "site": "Humanoids Daily",
     "date": "2026-12-03"
    },
    {
     "title": "Tesla Shareholder Meeting: Optimus Is “Probably 80%” of Revenue",
     "href": "https://evxnews.com/tesla-2026-shareholder-meeting-optimus-80-percent-cybercab-sale-fsd/",
     "site": "EVX News",
     "date": "2026-12-04"
    }
   ]
  },
  {
   "id": "industry-ecc-nsa",
   "title": "NSA 要求立即迁移后量子密码，HN 热议「AI 重新发现了针对椭圆曲线的攻击」",
   "body": "NSA 发布新闻稿，称「前沿 SI 公司」已向美国政府负责任地披露了影响部分现用密码系统安全的新发现，建议国家安全系统立即迁移到后量子密码。Bruce Schneier 在博客里分析，NSA 清单把 P-256 和 Ed25519 排除在外，暗示 256 位椭圆曲线被显著削弱，但「几乎可以肯定」还不是能直接攻破线上系统的那种破解。HN 上「Did AI rediscover a cryptographic attack NSA had known since 2015?」一帖 784 分、548 条评论，作者推测这是 LLM 重现了一个 NSA 早已掌握的弱点，这一点没有官方证实【猜测】。对你的意义：昨天的后量子迁移新闻今天有了直接后果（见「创业与商业」的加密货币下跌），而 Curve25519 是 SSH、WireGuard 的默认曲线，实验室服务器的密钥值得检查一遍。",
   "links": [
    {
     "title": "Schneier on Security：NSA urging transition to post-quantum cryptography",
     "href": "https://www.schneier.com/blog/archives/2026/12/nsa-urging-transition-to-post-quantum-cryptography.html",
     "site": "Schneier on Security",
     "date": "2026-12-04"
    },
    {
     "title": "Did AI rediscover a cryptographic attack NSA had known since 2015?",
     "href": "https://an.dywa.ng/ecc.html",
     "site": "an.dywa.ng"
    },
    {
     "title": "HN 讨论（784 分 / 548 评论）",
     "href": "https://news.ycombinator.com/item?id=50762585",
     "site": "Hacker News"
    }
   ]
  }
 ],
 "platforms": [
  {
   "id": "platforms-douyin",
   "title": "抖音热榜：非农不及预期、比特币跌破 4.6 万美元上榜，AI 角色「米珂」仍在榜",
   "body": "抖音热榜公开接口（2026-12-05 10:41 SGT 更新）前 50 条里，和科技、财经、职场相关的有：第 12 位「美国11月非农就业数据远低于预期」（773.8 万）、第 19 位「比特币跌破4.6万美元」（770.0 万）、第 3 位「中国电力装备提质出海」（1031.5 万）、第 41 位「AI女主米珂穿搭走进现实」（764.8 万，昨天在第 8 位）。第 1 位是吴宜泽 6:2 墨菲晋级四强（1217.3 万），第 2 位是俄罗斯核中心「严重意外」（1081.1 万），第 4 位是「福建隧道火灾已致26死」（985.5 万），本期没有找到这起火灾可核实的原始报道，所以没有写进时事版块。比特币和非农两条与今天的 AI 叙事直接相关，见选题 1、2。",
   "links": [
    {
     "title": "抖音热榜公开接口（只读）",
     "href": "https://www.iesdouyin.com/web/api/v2/hotsearch/billboard/word/",
     "site": "抖音"
    }
   ]
  },
  {
   "id": "platforms-xhs",
   "title": "小红书热榜（今日热榜聚合页）：前 20 条全是旅行、美食和手工，没有 AI 或职场话题",
   "body": "今日热榜（tophub.today）转录的小红书热榜，前 20 条以旅行拍照和生活方式为主：第 1 位「用万能旅行拍照姿势美美出片」947.5w，第 2 位「耗时三年拍下古诗词里的中国」934.8w，第 3 位「我拍到了海鸥雨」903.2w，拼豆手工也有两条上榜。没有和 AI、科技、学习或职场直接相关的条目。聚合页没有标出这份榜单的更新时间，所以热度只作参考。对你的意义：小红书今天的流量在「旅行 / 手作 / 诗意」这类情绪内容上，AI 选题在这里要借这类场景切入，而不是硬讲新闻。",
   "links": [
    {
     "title": "小红书热榜 - 今日热榜",
     "href": "https://tophub.today/n/L4MdA5ldxD",
     "site": "tophub.today"
    }
   ]
  },
  {
   "id": "platforms-hn",
   "title": "HN 首页：加密学恐慌和「AI 带来的智力债务」占据讨论前列",
   "body": "Hacker News 首页（Algolia API，2026-12-05 约 10:45 SGT）里，AI 相关讨论最热的是 ECC 攻击一帖（784 分、548 评论）和 Noema 的长文《Intellectual Debt After Generative AI》（491 分、345 评论），后者讨论人们用生成式 AI 得到能用但自己不理解的结论。其他 AI 帖子还有「Claude still falls for old jailbreak exploits」（IEEE Spectrum，317 分、178 评论）、「The spectrum between coding and vibe coding」（150 分、98 评论）和 Anthropic 损失曲线一文（147 分、69 评论）。OpenAI 否定光滑四维庞加莱猜想的预印本刚上 HN，只有 51 分。对你的意义：「AI 产出了结果但人类没理解」是今天海外讨论的共同线索，和选题 3 呼应。",
   "links": [
    {
     "title": "Intellectual Debt After Generative AI",
     "href": "https://www.noemamag.com/intellectual-debt-after-generative-ai/",
     "site": "Noema"
    },
    {
     "title": "HN 讨论（491 分 / 345 评论）",
     "href": "https://news.ycombinator.com/item?id=50757517",
     "site": "Hacker News"
    }
   ]
  }
 ],
 "business": [
  {
   "id": "business-openai-revenue",
   "title": "OpenAI 内部备忘录：IPO 前把「时间折现收入」定为北极星，项目按 6 个月规划",
   "body": "据 TNW 转述彭博社 12 月 4 日的独家报道，OpenAI 总裁 Greg Brockman 在内部备忘录里说，上市前公司最重要的指标从周活跃用户换成「时间折现收入」，员工在推进项目前要先评估它的营收影响，而不是追周活这类「还需要第二步才能变成收入的代理指标」。他还要求按 6 个月而不是 2 年做规划，理由是「在 AI 里两年就是永恒」。同一天《华尔街日报》报道 OpenAI 截至 11 月底的年化收入约 500 亿美元，比内部目标低近 20%，AI 股随之下跌。TNW 还写到 OpenAI 预计今年烧掉 450 亿美元现金，并在以 1.25 万亿美元估值推进 200 亿美元融资。对你的意义：头部实验室开始按收入而不是用户规模排优先级，面向企业、能直接收费的方向（包括机器人落地）会更受重视【我的解读】。",
   "image": {
    "src": "asset:news-7",
    "ratio": "1200/675",
    "alt": "手机屏幕上的 OpenAI 标志",
    "credit": "TNW 原文配图",
    "file": "news-7.jpg"
   },
   "links": [
    {
     "title": "OpenAI makes revenue its ‘north star’ ahead of its planned IPO",
     "href": "https://thenextweb.com/news/openai-brockman-memo-revenue-north-star-ipo",
     "site": "TNW",
     "date": "2026-12-04"
    }
   ]
  },
  {
   "id": "business-bitcoin",
   "title": "比特币一天跌约 15% 跌破 4.6 万美元：AI 股下跌、量子与 AI 密码学恐慌叠加",
   "body": "IsCoinLegit 援引 CoinMarketCap 数据，比特币 12 月 4 日晚跌破 4.6 万美元，24 小时跌约 15%、一周跌近 20%，市值跌破 1 万亿美元，为 2024 年以来首次；24 小时内杠杆多头爆仓约 11 亿美元，美国现货比特币 ETF 自 11 月 30 日以来净流出 12.6 亿美元。FXStreet 把原因归为三件事叠加：《华尔街日报》报道 OpenAI 收入不及目标引发 AI 股抛售（纳指当天跌 2.3%）、不及预期的非农数据，以及「AI 实验室找到不依赖量子计算就能攻击椭圆曲线的方法」的传闻。NSA 官员表示新发现不构成直接、大范围的威胁，也没有发现任何区块链被攻破。对你的意义：这是 AI 能力进展第一次直接冲击一类大众资产的定价，也是今天最容易做成口播的话题（见选题 1）。",
   "image": {
    "src": "asset:news-8",
    "ratio": "1280/720",
    "alt": "比特币跌破 46,000 美元的行情示意题图",
    "credit": "IsCoinLegit 原文题图",
    "file": "news-8.jpg"
   },
   "links": [
    {
     "title": "Bitcoin Falls Below $46,000, Down 15% in a Day, as Crypto Sell-Off Deepens",
     "href": "https://iscoinlegit.com/bitcoin-falls-below-46000-sell-off-deepens/",
     "site": "IsCoinLegit",
     "date": "2026-12-04"
    },
    {
     "title": "Crypto Today: Bitcoin, Ethereum, XRP extend losses amid lingering quantum fears",
     "href": "https://www.fxstreet.com/cryptocurrencies/news/crypto-today-bitcoin-ethereum-xrp-extend-losses-amid-lingering-quantum-fears-202612042337",
     "site": "FXStreet",
     "date": "2026-12-04"
    }
   ]
  }
 ],
 "politics": [
  {
   "id": "politics-bolton",
   "title": "特朗普前国家安全顾问博尔顿因泄露机密信息被判监禁 6 个月",
   "body": "BBC 报道，78 岁的约翰·博尔顿 12 月 4 日在马里兰州联邦法院被判处 6 个月监禁，另有此前认罪协议中的 225 万美元罚款；检方曾求刑 5 年，博尔顿方面请求缓刑。他今年 6 月认罪，被指用非政府账户把含有绝密信息的日记式记录发给妻子和女儿，并很快把其中内容用于离任后的回忆录。法官 Theodore Chuang 说他「完全应该更清楚」，但也承认其情节不如一些获轻判的高官案件严重。博尔顿当庭为自己过去批评希拉里邮件门等言论的「双重标准」道歉。影响：这是特朗普第二任期内一位知名批评者被判实刑，会继续成为美国政治中「司法是否被政治化」争论的焦点。",
   "image": {
    "src": "asset:news-4",
    "ratio": "1200/675",
    "alt": "博尔顿抵达法院",
    "credit": "BBC News 原文配图（图源：Reuters）",
    "file": "news-4.jpg"
   },
   "links": [
    {
     "title": "Ex-Trump adviser John Bolton jailed for mishandling classified material",
     "href": "https://www.bbc.co.uk/news/articles/cwvg2ryy4np3o",
     "site": "BBC News",
     "date": "2026-12-04"
    }
   ]
  },
  {
   "id": "politics-fake-call",
   "title": "俄罗斯公布所谓「英法领导人通话记录」并召见两国大使，英法斥为「拙劣的虚假信息」",
   "body": "BBC 报道，俄罗斯媒体广泛传播一份所谓英国首相安迪·伯纳姆与法国总统马克龙的通话记录，称两人在 10 月 16 日同意乌克兰要打到 2029 年，并让俄罗斯失去加里宁格勒和克里米亚；俄外交部随后召见了英法两国大使。英法发表联合声明，称通话从未发生，是「克里姆林宫的新低」和「拙劣的虚假信息」，意在转移对乌克兰和平努力的注意力；欧盟委员会发言人称其「出自俄罗斯宣传教科书」。这份记录最早以日文出现在 Medium 上，发帖账号此前没有任何发布记录。影响：克里姆林宫称这让欧洲参与和谈「非常困难」，在美方推动谈判之际，欧洲的谈判角色可能进一步被边缘化。",
   "image": {
    "src": "asset:news-5",
    "ratio": "1200/675",
    "alt": "英法领导人相关新闻配图",
    "credit": "BBC News 原文配图",
    "file": "news-5.jpg"
   },
   "links": [
    {
     "title": "Russia's claims of Burnham-Macron call 'a new low', say UK and France",
     "href": "https://www.bbc.co.uk/news/articles/ck987p066nllo",
     "site": "BBC News",
     "date": "2026-12-04"
    },
    {
     "title": "UK, France ambassadors summoned by Russia after ‘fake’ call: What we know",
     "href": "https://www.aljazeera.com/news/2026/12/4/uk-france-ambassadors-summoned-by-russia-after-fake-call-what-we-know",
     "site": "Al Jazeera",
     "date": "2026-12-04"
    }
   ]
  },
  {
   "id": "politics-sarov",
   "title": "俄罗斯萨罗夫核武器研究中心发生爆炸致 5 人死亡，官方称与无人机无关",
   "body": "BBC 报道，俄罗斯联邦核中心（VNIIEF，隶属俄罗斯国家原子能公司）12 月 3 日晚在一处非核生产区发生事故，中心先称计划内作业造成「严重后果」，后确认实验装配区有员工死亡，并称是一枚「火药装药」在常规弹药生产区自爆。中心表示没有涉及裂变材料的设施受威胁，对人员和环境无危险；虽然当地夜间遭到乌克兰袭击，发言人称事故「与无人机袭击无关」，但没有说明原因。萨罗夫是苏联原子弹的诞生地，至今是封闭城市，外界只能依靠官方说法。影响：事故发生在俄罗斯核武器研发的核心设施，抖音热榜也在第 2 位，后续原因调查和是否涉及战争因素值得关注。",
   "image": {
    "src": "asset:news-6",
    "ratio": "1200/675",
    "alt": "萨罗夫核中心相关配图",
    "credit": "BBC News 原文配图",
    "file": "news-6.jpg"
   },
   "links": [
    {
     "title": "Five killed in explosion at Russian nuclear centre, officials say",
     "href": "https://www.bbc.co.uk/news/articles/c8zx9325q13eo",
     "site": "BBC News",
     "date": "2026-12-04"
    }
   ]
  }
 ],
 "world": [
  {
   "id": "world-us-jobs",
   "title": "美国 11 月非农意外减少 6000 人，远低于预期的增加 8.6 万",
   "body": "CNBC 报道，美国劳工统计局 12 月 4 日公布，11 月非农就业经季调后减少 6000 人，道琼斯调查的市场预期是增加 8.6 万；10 月数据下修至 14.4 万，9 月也大幅下修，三个月平均新增只有 4.7 万。失业率从 4.1% 降到 4.0%，但这是因为劳动力减少了 17.8 万人，参与率降到 61.8%；时薪环比增 0.2%、同比 3%。报告出炉时距美联储议息会议不到一周，市场仍主要押注加息 25 个基点。对你的意义：原文没有把就业放缓归因于 AI，但它和「AI 抢工作」的讨论同时登上了抖音热榜（见选题 2），讲的时候要分清数据和猜测。",
   "image": {
    "src": "asset:news-3",
    "ratio": "1920/1080",
    "alt": "美国招聘相关配图",
    "credit": "CNBC 原文配图（Getty Images）",
    "file": "news-3.jpg"
   },
   "table": {
    "caption": "美国非农就业关键数字（CNBC 报道）",
    "source": "数字照 CNBC 2026-12-04 报道原文抄录",
    "columns": [
     "指标",
     "数值"
    ],
    "rows": [
     [
      "11 月非农变化",
      "−6,000"
     ],
     [
      "市场预期（道琼斯）",
      "+86,000"
     ],
     [
      "10 月（修正后）",
      "+144,000"
     ],
     [
      "近三个月平均",
      "47,000"
     ],
     [
      "失业率",
      "4.0%（10 月 4.1%）"
     ],
     [
      "劳动参与率",
      "61.8%"
     ],
     [
      "时薪同比",
      "3%"
     ]
    ],
    "align": [
     "start",
     "end"
    ]
   },
   "links": [
    {
     "title": "Jobs market hits the brakes with 'shocking' 6,000 drop in November",
     "href": "https://www.cnbc.com/2026/12/04/jobs-report-november-2026-.html",
     "site": "CNBC",
     "date": "2026-12-04"
    }
   ]
  }
 ],
 "videos": [
  {
   "title": "「AI 把比特币算法破了？」一天跌 15% 背后，到底发生了什么",
   "detail": "切入点：抖音热榜第 19 位「比特币跌破4.6万美元」（770.0 万热度，12 月 5 日 10:41 SGT），海外同一天 HN「AI 重新发现了 NSA 早知道的密码学攻击？」784 分、548 条评论。热点来源：抖音热榜公开接口；NSA 新闻稿经 Schneier 博客转述；IsCoinLegit、FXStreet 的行情报道。评论区在吵什么：HN 上在争这到底是「AI 发现新攻击」还是「NSA 早就知道、现在藏不住了」，以及 Curve25519 还能不能用；国内讨论未核实。戳中的痛点：普通人手里的数字资产和账户安全，以及「AI 进步会不会突然让我的钱不安全」的焦虑。和 AI 交叉：这是 AI 能力进展第一次直接冲击一类大众资产的价格，而官方说法是「不构成直接、大范围威胁」。你的视角：作为剑桥 CS 出身的研究者，可以用 1 分钟讲清「密码学家说的破解」和「黑客能偷你钱」是两回事（Schneier 原话的区别）。关键数字：24 小时约 −15%、一周近 −20%；市值跌破 1 万亿美元；爆仓约 11 亿美元；HN 784 分。结构：1）开场：一天跌 15%，传闻说是 AI 干的 2）NSA 到底说了什么、没说什么 3）「破解」在密码学里是什么意思，Schneier 怎么判断 4）为什么市场会把 AI 股下跌、非农和这件事一起卖 5）普通人该做什么：别慌、看官方迁移建议"
  },
  {
   "title": "美国 11 月就业不增反减：是经济降温，还是 AI 开始抢饭碗了？",
   "detail": "切入点：抖音热榜第 12 位「美国11月非农就业数据远低于预期」（773.8 万热度）。热点来源：抖音热榜；CNBC 12 月 4 日报道（−6000 人，预期 +8.6 万）。评论区在吵什么：海外讨论集中在美联储下周要不要加息，以及数据为什么被大幅下修；国内讨论未核实。戳中的痛点：留学生和应届生找工作难、职场裁员焦虑。和 AI 交叉：同一天 OpenAI 被曝收入低于目标、AI 股下跌，大家会把「AI 抢工作」和「AI 泡沫」两种说法放在一起讲，但 CNBC 原文没有把就业放缓归因于 AI，这一点要明说，不能把相关当因果【猜测】。你的视角：作为在新加坡做研究、正在申 PhD 的人，可以讲「看数据前先问清楚口径」：失业率下降是因为劳动力减少了 17.8 万。关键数字：−6000 对 +8.6 万；三个月平均 4.7 万；失业率 4.0%；参与率 61.8%。结构：1）一个反直觉的数字：就业减少，失业率却下降 2）拆开看：劳动参与率和下修 3）AI 抢工作的说法，这份报告支持到哪一步 4）对找工作的人，真正该看的三个指标 5）结尾：别被单一数字带节奏"
  },
  {
   "title": "OpenAI 想给 AI「限速」，Anthropic 说你这把尺子不准：谁来决定 AI 跑多快？",
   "detail": "切入点：AI Hot 热点榜第 5 位「OpenAI 提超级智能设限，Anthropic 回应指标争议」，Kaplan 一文 HN 147 分、69 条评论。热点来源：aihot.news 热点榜（只作线索）；Anthropic 官网原文。评论区在吵什么：HN 上主要在讨论自愿限速有没有约束力，以及实验室公开的损失曲线能不能信；国内讨论未核实。戳中的痛点：普通人对「AI 失控」和「没人管得了大公司」的担心。和 AI 交叉：这是两家头部实验室第一次公开拿各自的训练数据讨论怎么给自己设上限。你的视角：用研究者能懂的方式讲清「预训练损失」和「能力」为什么不是一回事：GPT-4o 和 o1 损失几乎一样，能力指数却从 127 到 142.5，差别来自 RL。关键数字：损失 0.904 对 0.902；AECI 127 → 142.5 → 149；Anthropic 今年多数模型训练算力低于 1e26 FLOPs。结构：1）开场：AI 公司主动说要给自己限速 2）OpenAI 的尺子：预训练损失 3）Anthropic 指出的三个漏洞 4）为什么 RL 让「限速」更难 5）结尾：真正的问题是谁来做裁判"
  }
 ],
 "sources": [
  "https://arxiv.org/list/cs.RO/new",
  "https://arxiv.org/abs/1706.03762",
  "https://arxiv.org/html/1706.03762v7",
  "https://arxiv.org/html/2410.24164",
  "https://arxiv.org/html/2304.13705",
  "https://arxiv.org/html/2303.04137",
  "https://arxiv.org/abs/2612.05666",
  "https://arxiv.org/html/2612.05666v1",
  "https://arxiv.org/abs/2612.05833",
  "https://arxiv.org/html/2612.05833v1",
  "https://dnjsxor999.github.io/Agentic-Motion-Adaptation/",
  "https://arxiv.org/abs/2612.05635",
  "https://arxiv.org/html/2612.05635v1",
  "https://arxiv.org/html/2612.05699v1",
  "https://aihot.news/",
  "https://github.com/openai/math/blob/main/preprints/Exotic-four-spheres-detected-by-Khovanov-homology-December-4-2026/paper.pdf",
  "https://www.claymath.org/news/millennium-prize-problems-update/",
  "https://www.anthropic.com/research/measuring-capabilities-pacing-frontier",
  "https://rdi.berkeley.edu/blog/fantasticml/",
  "https://arxiv.org/html/2612.03329",
  "https://www.humanoidsdaily.com/news/musk-optimus-80-percent-tesla-revenue-shareholder-meeting-2026",
  "https://evxnews.com/tesla-2026-shareholder-meeting-optimus-80-percent-cybercab-sale-fsd/",
  "https://www.schneier.com/blog/archives/2026/12/nsa-urging-transition-to-post-quantum-cryptography.html",
  "https://an.dywa.ng/ecc.html",
  "https://hn.algolia.com/api/v1/search?tags=front_page",
  "https://www.iesdouyin.com/web/api/v2/hotsearch/billboard/word/",
  "https://tophub.today/n/L4MdA5ldxD",
  "https://www.noemamag.com/intellectual-debt-after-generative-ai/",
  "https://thenextweb.com/news/openai-brockman-memo-revenue-north-star-ipo",
  "https://iscoinlegit.com/bitcoin-falls-below-46000-sell-off-deepens/",
  "https://www.fxstreet.com/cryptocurrencies/news/crypto-today-bitcoin-ethereum-xrp-extend-losses-amid-lingering-quantum-fears-202612042337",
  "https://www.bbc.co.uk/news/articles/cwvg2ryy4np3o",
  "https://www.bbc.co.uk/news/articles/ck987p066nllo",
  "https://www.aljazeera.com/news/2026/12/4/uk-france-ambassadors-summoned-by-russia-after-fake-call-what-we-know",
  "https://www.bbc.co.uk/news/articles/c8zx9325q13eo",
  "https://www.cnbc.com/2026/12/04/jobs-report-november-2026-.html"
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
