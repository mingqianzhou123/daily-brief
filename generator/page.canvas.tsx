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
 "issueDate": "2026-12-09",
 "dateLabel": "2026年12月9日（星期三）",
 "weekday": "星期三",
 "timezone": "新加坡时间（Asia/Singapore，UTC+8）",
 "window": "新闻覆盖新加坡时间 12 月 8 日上午约 10:30 至 12 月 9 日上午约 11:30，入选条目都点开了原始报道或官方发布。aihot.news 今天的 curl 抓取只返回一段 JS 校验页，没有拿到条目，AI 线索改用 HN 首页（约 11:20 SGT）、Humanoids Daily、The Robot Report 和网页搜索。路透原文抓取返回 401，涉及路透独家的条目引用的是《日本时报》转载页和其他媒体的原文。加拿大枪击案诉讼一条引用的是《经济时报》对美联社报道的转述（美联社页面抓取返回 403）。论文部分：arXiv cs.RO 12 月 8 日（周二）新批次（212 篇新投稿 + 41 篇交叉投稿），三篇泛读逐篇读了 HTML 全文；精读 CLIP 读 v1 HTML 全文和 PDF（补 HTML 缺图的 Figure 2、3、5），并打开 OpenVLA、π0、RT-2、SigLIP、ConVIRT 核对图谱的边。平台：抖音热榜和小红书来自浏览器助手今天上午的只读抓取（抖音未登录、未打开话题详情；小红书网页端没有热搜榜，只用了「猜你想搜」和推荐流卡片）。",
 "focus": "今天的论文都在问「视觉表征和示教数据里藏着什么」。精读 CLIP：一个 batch 的图文对怎样变成 N×N 相似度矩阵，零样本分类器怎样由一句提示造出来；它在通用物体上追平有监督线性探针，但在距离和计数上明显落后，这正是 OpenVLA 加 DinoV2 的理由。泛读里 WE-Dream 用人类视频的潜在动作预训练 16B 人形 WAM，同数据下比手部位姿目标高 20 个点；Who Moved the Robot 发现重定向后的 G1 轨迹仍能认出操作者；Illusion of Success 说明示教里一段够长的停顿就能让 π0.5 原地冻住。AI 动态看 Memories.ai 的第一人称视频标注模型、成都 2.05 米的鸿鹄贰号，以及 Anthropic 的密码学禁令。",
 "cover": {
  "src": "asset:paper-3",
  "ratio": "1402/660",
  "alt": "「人形数据集记得它的操作者」（arXiv:2612.08583 Figure 1）：上方是一位操作者的人体动作轨迹及其真实属性（45 岁、女、156 cm、74 kg），经动作重定向变成 Unitree G1 的轨迹（下方）；UNVEIL 只看 G1 轨迹，预测为 43 岁、女、160 cm、70 kg",
  "credit": "arXiv:2612.08583 Figure 1（HTML 全文原图）",
  "file": "paper-3.png"
 },
 "highlights": [
  {
   "lead": "1",
   "title": "精读 CLIP：N×N 相似度矩阵，和「零样本匹敌有监督」的边界",
   "detail": "ImageNet 零样本 11.5→76.2（Table 1）；27 个数据集 16 胜 11 负，KITTI Distance −34.0、CLEVRCounts −18.2（Figure 5）。",
   "meta": "arXiv:2103.00020",
   "target": "paper-clip"
  },
  {
   "lead": "2",
   "title": "WE-Dream：人类视频用「潜在动作」当目标，人形迁移比手部位姿高 20 个点",
   "detail": "同 2k 小时预训练 81.1% 对 61.1%；10k 小时版分布内 90.0%，Cosmos3 47.8%（Fig. 5、Table I，每任务 10 次）。",
   "meta": "arXiv:2612.10741",
   "target": "paper-wedream"
  },
  {
   "lead": "3",
   "title": "重定向后的人形轨迹仍能认出操作者：身份 Top-1 97.2%",
   "detail": "没见过的人性别 83.4%；匿名化压到 16.8%，但 SONIC 跟踪成功率 91.8%→72.3%（Table 1、Table 4）。",
   "meta": "arXiv:2612.08583",
   "target": "paper-unveil"
  },
  {
   "lead": "4",
   "title": "Memories.ai 推出五个第一人称视频标注模型，称成本约为 GPT-6 Astra 的 1/270",
   "detail": "Hand0 腕部位置误差 22.3 mm 对次优 40.5 mm（公司自报）；权重不公开。",
   "meta": "Memories.ai",
   "target": "labs-memories-replay"
  }
 ],
 "callout": "和你最相关：WE-Dream 值得升级精读。它在 G1 + SONIC 上做了一个干净的对照：同样 2k 小时人类视频、同样步数，只换预训练目标，潜在动作 81.1%、手部位姿 61.1%，作者观察到手部位姿模型在踩踏板、跪下这类需要下肢配合的子任务上失败（Sec. IV-B）。做人形 loco-manipulation 的数据方案时，可以借它的判据：人类视频的监督信号要能覆盖下肢和姿态，而不只是手。另外两篇泛读都和你的数据管线有关：重定向不等于匿名化，示教里的长停顿要按 chunk 执行步数来剪。",
 "papersIntro": "今天的泛读从 arXiv cs.RO 12 月 8 日（周二）新批次里选了 3 篇，首屏按四问写：研究什么、改了什么、关键结果和条件、对你的阅读价值。精读按精读计划表走 AI 基础线的 CLIP（OpenVLA 所用 SigLIP 的前置），围绕两个问题：对比损失和零样本分类器怎样工作，以及「零样本匹敌有监督」「更稳健」这两句话的边界。",
 "papers": [
  {
   "id": "paper-clip",
   "deepRead": true,
   "short": "CLIP",
   "title": "Learning Transferable Visual Models From Natural Language Supervision",
   "orgs": "OpenAI（Alec Radford、Jong Wook Kim、Chris Hallacy、Aditya Ramesh、Gabriel Goh 等，Ilya Sutskever）",
   "body": "今天精读 AI 基础线的 CLIP（OpenVLA 所用 SigLIP 的前置）。只讲两件事：一个 batch 的图文对怎样变成 N×N 相似度矩阵和对称交叉熵，部署时又怎样用一句「A photo of a {label}.」现场造出分类器；以及「零样本匹敌有监督 ResNet-50」「对分布偏移更稳」这两句话在 Table 1、Figure 5、Figure 13–14 里的边界。",
   "tags": [
    "foundation",
    "contrastive",
    "vision-language",
    "vision encoder"
   ],
   "image": {
    "src": "asset:paper-1",
    "ratio": "1299/460",
    "alt": "CLIP 方法总览（arXiv:2103.00020 Figure 1）：(1) 对比预训练：一批图像经 Image Encoder 得到 I₁…I_N，一批文字（如「Pepper the aussie pup」）经 Text Encoder 得到 T₁…T_N，组成 N×N 的相似度矩阵，对角线（蓝色）是真实配对；(2) 用标签文本造分类器：plane、car、dog…bird 套进「A photo of a {object}.」送进 Text Encoder；(3) 零样本预测：新图像的 I₁ 与所有类别的 T 求相似度，取最高的「A photo of a dog.」",
    "credit": "arXiv:2103.00020 Figure 1（HTML 全文原图）",
    "file": "paper-1.png"
   },
   "images": [
    {
     "src": "asset:paper-1",
     "ratio": "1299/460",
     "alt": "CLIP 方法总览（arXiv:2103.00020 Figure 1）：(1) 对比预训练：一批图像经 Image Encoder 得到 I₁…I_N，一批文字（如「Pepper the aussie pup」）经 Text Encoder 得到 T₁…T_N，组成 N×N 的相似度矩阵，对角线（蓝色）是真实配对；(2) 用标签文本造分类器：plane、car、dog…bird 套进「A photo of a {object}.」送进 Text Encoder；(3) 零样本预测：新图像的 I₁ 与所有类别的 T 求相似度，取最高的「A photo of a dog.」",
     "credit": "arXiv:2103.00020 Figure 1（HTML 全文原图）",
     "file": "paper-1.png"
    },
    {
     "src": "asset:paper-1b",
     "ratio": "1040/970",
     "alt": "CLIP 核心实现的 Numpy 风格伪代码（arXiv:2103.00020 Figure 3）：图像和文本各自编码得到 I_f、T_f，乘可学习投影矩阵 W_i、W_t 并做 L2 归一化得到 I_e、T_e，相似度矩阵 logits = I_e·T_eᵀ × exp(t)，标签为 0…n−1，分别沿 axis=0 和 axis=1 求交叉熵，取平均",
     "credit": "arXiv:2103.00020 Figure 3（PDF 第 5 页 300 dpi 截取）",
     "file": "paper-1b.png"
    },
    {
     "src": "asset:paper-1c",
     "ratio": "1040/670",
     "alt": "ImageNet 零样本准确率随已处理图像数（2M–400M）的变化（arXiv:2103.00020 Figure 2）：绿色为词袋对比目标（CLIP），橙色为词袋预测，蓝色为 Transformer 语言模型；箭头标出达到同一准确率时，词袋预测比语言模型快 3 倍、对比目标再快 4 倍",
     "credit": "arXiv:2103.00020 Figure 2（PDF 第 3 页 300 dpi 截取）",
     "file": "paper-1c.png"
    },
    {
     "src": "asset:paper-5",
     "ratio": "910/1020",
     "alt": "零样本 CLIP 与 ResNet-50 特征上的全监督逻辑回归在 27 个数据集上的差值（arXiv:2103.00020 Figure 5）：绿色条为 CLIP 领先（StanfordCars +28.9、Country211 +23.2、Food101 +22.5、Kinetics700 +14.5 …ImageNet +1.9），蓝色条为落后（Birdsnap −3.2 … KITTI Distance −34.0、EuroSAT −37.1）",
     "credit": "arXiv:2103.00020 Figure 5（PDF 第 8 页 300 dpi 截取）",
     "file": "paper-5.png"
    },
    {
     "src": "asset:paper-6",
     "ratio": "1104/675",
     "alt": "香蕉类在 6 个数据集上的示例与准确率（arXiv:2103.00020 Figure 13 右）：ImageNet 上 ResNet101 与零样本 CLIP 都是 76.2；ImageNetV2 64.3 对 70.1，ImageNet-R 37.7 对 88.9，ObjectNet 32.6 对 72.3，ImageNet Sketch 25.2 对 60.2，ImageNet-A 2.7 对 77.1",
     "credit": "arXiv:2103.00020 Figure 13 右（HTML 全文原图）",
     "file": "paper-6.png"
    }
   ],
   "deep": {
    "scope": "材料范围：arXiv:2103.00020 HTML 全文（v1，Sec. 1–8 与附录）和 PDF（48 页，用来读 HTML 里缺图的 Figure 2、3、5）。重点读了 Sec. 2.2–2.5（数据、目标、模型、训练）、Sec. 3.1（零样本，含 Table 1、Figure 4–6）、Sec. 3.3（分布偏移，Figure 13–14）、Sec. 5（数据重叠，Figure 17）和 Sec. 6（局限）。「与你的研究」另外打开核对了 OpenVLA（arXiv:2406.09246 v3 HTML Sec. 1、3.1）、π0（arXiv:2410.24164 HTML）、SigLIP（arXiv:2303.15343 摘要页）、ConVIRT（arXiv:2010.00747 摘要页）和今天泛读的 WE-Dream（arXiv:2612.10741 Figure 2）。没有跑代码，也没有复现。",
    "twoThings": [
     "一个 batch 的 N 对图文，怎样变成 N×N 的相似度矩阵和一个对称交叉熵损失？部署时的「零样本分类器」又是怎样用类别名现场造出来的？",
     "「零样本 CLIP 匹敌有监督 ResNet-50」和「对自然分布偏移更稳」这两句话，Table 1、Figure 5、Figure 13–14 各自支持到哪里，又在哪些任务上不成立？"
    ],
    "opening": [
     "2020 年的视觉模型大多在 ImageNet 这类固定类别集上做有监督训练，想识别一个新类别就得重新标注、重新训练分类头。用文字当监督的想法早就有：VirTex 预测图像说明、ICMLM 做掩码语言建模、ConVIRT 做图文对比，但它们只用一二十万张图、训练几个加速器日（Sec. 1、Sec. 2.1）；Visual N-Grams 在 ImageNet 上的零样本准确率只有 11.5%（Sec. 1）。最强的现成做法是 Instagram 标签或 JFT 这类弱监督大规模预训练，但它们仍要预先定好 1000 或 18291 个类别，输出头是固定的（Sec. 1）。【说明性示例】你想让机械臂「拿起桌上的仙人掌形状的杯子」，固定 1000 类的分类头里没有这个概念，换一句话描述也没用。",
     "作者押注两件事：规模上，从互联网收集 4 亿对（图像，文本），在和 GPT-2 的 WebText 词数相近的数据上从头训练（Sec. 2.2）；目标上，不再逐词预测图像说明，而是只判断「哪段文字和哪张图是一对」（Sec. 2.3）。如果押注成立，应该看到：零样本迁移随算力平滑变好；在很多数据集上不用任何训练样本就接近有监督线性探针；在 ImageNet 的自然分布偏移上掉点更少。这里的「泛化」指的是新类别名和新数据集（任务由一句文字定义），不是新动作，也不是新本体。"
    ],
    "method": [
     {
      "q": "一个 batch 里的 32,768 对图文，怎样变成一个训练信号？",
      "blocks": [
       {
        "p": "【说明性示例】取 n=3 的小 batch：一张狗的照片配「Pepper the aussie pup」，一张飞机配一句机场描述，一张汤配一句菜谱。按 Figure 3 的伪代码走一遍：三张图进图像编码器，三段文字进文本编码器，各自乘一个可学习的线性投影并做 L2 归一化，得到同一个 d_e 维空间里的 I_e 和 T_e；两两点积得到 3×3 的余弦相似度矩阵，乘上 exp(t)。监督只有一句话：第 i 行的正确答案是第 i 列。"
       },
       {
        "steps": [
         {
          "k": "编码器",
          "v": "图像编码器是 ResNet（5 个，含按 EfficientNet 式放大的 RN50x4/x16/x64）或 ViT（B/32、B/16、L/14），ViT 只多加了一层 patch 与位置嵌入之后的 LayerNorm（Sec. 2.4）。文本编码器是 63M 参数、12 层、宽 512、8 头的 Transformer，BPE 词表 49,152，序列最长 76，取最高层 [EOS] 位置的激活作为文本特征（Sec. 2.4）。"
         },
         {
          "k": "投影",
          "v": "【原文结果】只用线性投影把两种特征映射到共享空间，不用 SimCLR 式的非线性投影头；作者说两种写法训练效率看不出差别（Sec. 2.3）。两个编码器都从头训练，不用 ImageNet 或预训练语言模型初始化。"
         },
         {
          "k": "相似度与温度",
          "v": "logits = I_e·T_eᵀ × exp(t)。温度 τ 作为对数参数化的标量直接学习，初始化为 0.07，并截断使 logits 放大倍数不超过 100，作者说这是防止训练不稳所必需的（Sec. 2.3、Sec. 2.5）。"
         },
         {
          "k": "对称损失",
          "v": "labels = 0…n−1；沿 axis=0 求一次交叉熵（每张图在所有文字里找自己的那句），沿 axis=1 求一次（每段文字在所有图里找自己的那张），两者平均（Figure 3）。batch 为 32,768 时，每张图要在 32,768 段文字里挑出 1 段。"
         },
         {
          "k": "训练规模",
          "v": "所有模型训练 32 个 epoch，Adam + 解耦 weight decay + 余弦学习率；混合精度、梯度检查点，相似度计算按 GPU 分片（Sec. 2.5）。最大的 RN50x64 用 592 张 V100 训练 18 天，最大的 ViT-L/14 用 256 张 V100 训练 12 天，再以 336 像素多训 1 个 epoch，得到文中默认的「CLIP」即 ViT-L/14@336px（Sec. 2.5）。数据增强只有随机方形裁剪（Sec. 2.3）。"
         }
        ]
       },
       {
        "figure": {
         "img": {
          "src": "asset:paper-1b",
          "ratio": "1040/970",
          "alt": "CLIP 核心实现的 Numpy 风格伪代码（arXiv:2103.00020 Figure 3）：图像和文本各自编码得到 I_f、T_f，乘可学习投影矩阵 W_i、W_t 并做 L2 归一化得到 I_e、T_e，相似度矩阵 logits = I_e·T_eᵀ × exp(t)，标签为 0…n−1，分别沿 axis=0 和 axis=1 求交叉熵，取平均",
          "credit": "arXiv:2103.00020 Figure 3（PDF 第 5 页 300 dpi 截取）",
          "file": "paper-1b.png"
         },
         "read": "怎么读这段伪代码：前 7 行注释是变量表，注意 W_i、W_t 是线性投影，t 是可学习温度。中间两段是「各自编码 → 投影 + 归一化」，图文两路在这之前互不相通。最后一段是关键：labels 就是 np.arange(n)，也就是说正样本只有对角线，同一 batch 里其他 n−1 个配对全都当负样本；axis=0 和 axis=1 两次交叉熵对应「图找文」和「文找图」两个方向。"
        }
       }
      ]
     },
     {
      "q": "为什么不直接让模型「看图写话」？对比目标换来了什么？",
      "blocks": [
       {
        "p": "【原文结果】作者最初的做法和 VirTex 类似：从头联合训练图像 CNN 和文本 Transformer，让它预测图像的说明文字。Figure 2 显示，一个 63M 参数的 Transformer 语言模型（算力已经是其 ResNet-50 图像编码器的两倍）学会识别 ImageNet 类别的速度，比一个只预测说明文字词袋（bag-of-words）编码的简单基线慢 3 倍；把词袋预测换成对比目标，零样本迁移效率又提升 4 倍（Sec. 2.3）。"
       },
       {
        "p": "【作者解释】逐词预测要猜出图片旁边那段文字的确切用词，而同一张图可以配无数种描述、评论和无关文本，这个任务太难；只判断「哪段文字整体和这张图配对」是一个更容易、却仍然逼着模型学会视觉概念的代理任务（Sec. 2.3）。【我的解读】Figure 2 的三条曲线都是 ResNet-50 量级、在早期小规模下比的，目的是选目标函数；它说明了对比目标在这个设定下更省算力，但没有说明生成式目标在更大规模下不行——后来的图像说明式预训练是另一条路线，本文没有涉及。"
       },
       {
        "figure": {
         "img": {
          "src": "asset:paper-1c",
          "ratio": "1040/670",
          "alt": "ImageNet 零样本准确率随已处理图像数（2M–400M）的变化（arXiv:2103.00020 Figure 2）：绿色为词袋对比目标（CLIP），橙色为词袋预测，蓝色为 Transformer 语言模型；箭头标出达到同一准确率时，词袋预测比语言模型快 3 倍、对比目标再快 4 倍",
          "credit": "arXiv:2103.00020 Figure 2（PDF 第 3 页 300 dpi 截取）",
          "file": "paper-1c.png"
         },
         "read": "怎么读这张图：横轴是已处理的图像数（不是 epoch），纵轴是 ImageNet 零样本准确率。先看水平箭头：蓝线（Transformer 语言模型）在 400M 张时达到的约 16%，橙线（词袋预测）大约在 134M 张就达到了，这是「3X」；绿线（词袋对比，即 CLIP 的目标）在约 33M 张就达到了，这是「4X」。第二眼注意三条线的文本端并不相同：绿线和橙线用的是词袋编码，不是 Transformer，所以这张图同时变了目标函数和文本编码方式。"
        }
       }
      ]
     },
     {
      "q": "部署时，「零样本分类器」是怎样现场造出来的？换一句提示词为什么会涨点？",
      "blocks": [
       {
        "p": "【原文结果】Figure 1 的 (2)(3)：把下游数据集的所有类别名（plane、car、dog…）各套进一句提示「A photo of a {label}.」，送进文本编码器，得到 K 个类别嵌入；新图像只过一次图像编码器，和这 K 个嵌入求余弦相似度、乘温度、做 softmax，取最高的那一类。类别嵌入算一次就缓存，之后每张图的代价只是一次图像编码（Sec. 3.1.2）。作者把它解释为：文本编码器是一个「超网络」，根据文字生成线性分类器的权重；预训练的每一步都可以看成在一个有 32,768 个类、每类 1 个样本的代理数据集上训练（Sec. 3.1.2）。"
       },
       {
        "p": "【原文结果】预训练文本大多是完整句子，很少只有一个词。只用提示模板「A photo of a {label}.」就让 ImageNet 准确率提高 1.3%；再对 80 个不同的提示模板取嵌入平均（在嵌入空间里平均，所以推理成本不变），又提高 3.5%；两者合计接近 5%（Sec. 3.1.4）。Figure 4 显示，在 36 个数据集上平均，提示工程加集成带来约 5 个点，作者称这相当于基线零样本方法多用 4 倍算力的收益。按任务定制提示也有用，例如 Oxford-IIIT Pets 用「A photo of a {label}, a type of pet.」（Sec. 3.1.4）。【我的解读】这一节把「分类器」变成了「一段文字」，也意味着结果对措辞敏感：同一个模型，换一句话就能差好几个点。"
       },
       {
        "figure": {
         "img": {
          "src": "asset:paper-1",
          "ratio": "1299/460",
          "alt": "CLIP 方法总览（arXiv:2103.00020 Figure 1）：(1) 对比预训练：一批图像经 Image Encoder 得到 I₁…I_N，一批文字（如「Pepper the aussie pup」）经 Text Encoder 得到 T₁…T_N，组成 N×N 的相似度矩阵，对角线（蓝色）是真实配对；(2) 用标签文本造分类器：plane、car、dog…bird 套进「A photo of a {object}.」送进 Text Encoder；(3) 零样本预测：新图像的 I₁ 与所有类别的 T 求相似度，取最高的「A photo of a dog.」",
          "credit": "arXiv:2103.00020 Figure 1（HTML 全文原图）",
          "file": "paper-1.png"
         },
         "read": "怎么读这张图：左半是训练，右半是部署。左边 N×N 矩阵里只有对角线（蓝色）是正确配对，其他格都是负样本，这就是上一节伪代码里的 labels = arange(n)。右上 (2) 说明分类器从哪来：类别名先套进「A photo of a {object}.」再过文本编码器；右下 (3) 中新图像的 I₁ 只和这 K 个文本嵌入比，取分数最高的一项。图里没有任何「分类头」可训练参数，这是零样本的关键。"
        }
       }
      ]
     }
    ],
    "experiments": [
     {
      "title": "Table 1 与 Figure 5：零样本 CLIP 到底在哪些任务上追平了有监督模型？",
      "question": "要区分两种解释：CLIP 学到的是通用的视觉概念，所以几乎任何分类任务都能零样本做好；还是它只在和网页图文分布接近的「通用物体、场景、动作」类数据集上占优。",
      "setup": "先看 Table 1：与 Visual N-Grams 在 aYahoo、ImageNet、SUN 三个数据集上的零样本对比。再看 Figure 5（Sec. 3.1.5）：27 个数据集上，零样本 CLIP（ViT-L/14@336px，带提示工程）对比「在 ResNet-50 特征上用全部训练集拟合的、带正则的逻辑回归」。注意对手不是端到端训练的 ResNet-50，而是冻结特征的线性探针；CLIP 一侧一个下游样本都没用。",
      "observed": "【原文结果】Table 1：ImageNet 从 11.5% 到 76.2%，aYahoo 从 72.4% 到 98.4%，SUN 从 23.0% 到 58.5%；76.2% 与原始 ResNet-50 持平，且没有用 ImageNet 的 128 万张标注图（Sec. 3.1.3）。Figure 5：27 个数据集里 CLIP 赢 16 个，领先最多的是 StanfordCars +28.9、Country211 +23.2、Food101 +22.5、Kinetics700 +14.5；落后最多的是 EuroSAT −37.1、KITTI Distance −34.0、PatchCamelyon −19.5、GTSRB −18.4、CLEVRCounts −18.2、DTD −16.6。STL10 上零样本 99.3%（Sec. 3.1.5）。",
      "verdict": "在通用物体、细粒度类别和视频动作识别上，零样本 CLIP 能达到或超过冻结 ResNet-50 特征上的全监督线性分类器；但在卫星图、医学切片、交通标志、计数和「到最近车辆的距离」这类专业、抽象或度量类任务上明显落后。所以「匹敌有监督 ResNet-50」是 27 个数据集上 16 胜 11 负的平均印象，不是任务无关的结论。",
      "lookAgain": "Table 1 的对比本身不受控：作者在 Sec. 3.1.3 自己写明，相比 Visual N-Grams，CLIP 用了 10 倍的数据、每次预测近 100 倍的算力、估计 1000 倍以上的训练算力。更公平的那一格是他们在同一个 YFCC100M 上训练的 CLIP ResNet-50，在一个 V100 GPU 日内就追平了 Visual N-Grams 报告的 ImageNet 结果。",
      "table": {
       "caption": "Table 1：与此前零样本迁移结果的比较（top-1 准确率 %）",
       "source": "照 arXiv:2103.00020 Table 1 原文抄录；CLIP 为文中最好的模型",
       "columns": [
        "方法",
        "aYahoo",
        "ImageNet",
        "SUN"
       ],
       "rows": [
        [
         "Visual N-Grams",
         "72.4",
         "11.5",
         "23.0"
        ],
        [
         "CLIP",
         "98.4",
         "76.2",
         "58.5"
        ]
       ],
       "align": [
        "start",
        "end",
        "end",
        "end"
       ]
      },
      "read": "怎么读这张表：先看 ImageNet 一列，11.5 到 76.2 是全文最常被引用的数字。再看 aYahoo：从 72.4 到 98.4，作者换算成错误数减少 95%；SUN 从 23.0 到 58.5，翻了一倍多。第二眼要修正第一眼：这张表只有三个数据集、两个方法，而且两边的数据量和算力差了一到三个数量级，它回答的是「这件事能不能做到」，不是「哪个方法更好」；判断边界要去看 Figure 5 的 27 个数据集。",
      "figure": {
       "img": {
        "src": "asset:paper-5",
        "ratio": "910/1020",
        "alt": "零样本 CLIP 与 ResNet-50 特征上的全监督逻辑回归在 27 个数据集上的差值（arXiv:2103.00020 Figure 5）：绿色条为 CLIP 领先（StanfordCars +28.9、Country211 +23.2、Food101 +22.5、Kinetics700 +14.5 …ImageNet +1.9），蓝色条为落后（Birdsnap −3.2 … KITTI Distance −34.0、EuroSAT −37.1）",
        "credit": "arXiv:2103.00020 Figure 5（PDF 第 8 页 300 dpi 截取）",
        "file": "paper-5.png"
       },
       "read": "怎么读这张图：条形是「零样本 CLIP 准确率 − ResNet-50 线性探针准确率」。先看两端：上端是 StanfordCars、Food101、Kinetics700 这类网页上图文丰富的类别，下端是 EuroSAT（卫星）、KITTI Distance（距离）、PatchCamelyon（病理切片）、GTSRB（交通标志）、CLEVRCounts（计数）。再看中间：ImageNet 只是 +1.9，Birdsnap −3.2，说明「通用物体」上两者其实接近。对机器人最值得注意的是 KITTI Distance 和 CLEVRCounts：度量距离和数数，正好是操作任务需要的东西。"
      }
     },
     {
      "title": "Figure 13 与 Figure 14：零样本更「鲁棒」，是因为没在 ImageNet 上训练吗？",
      "question": "要区分两种解释：ImageNet 模型在分布偏移上掉点，是因为在 ImageNet 上有监督训练学到了数据集特有的捷径；还是 CLIP 的稳健来自别的因素（更大更杂的预训练数据、语言监督）。",
      "setup": "Figure 13 左把 ImageNet 准确率当横轴、7 个自然分布偏移数据集（ImageNetV2、Sketch、Youtube-BB、ImageNet-Vid、ObjectNet、ImageNet-A、ImageNet-R）的平均准确率当纵轴，比较零样本 CLIP 与一大批 ImageNet 模型（Sec. 3.3）。Figure 13 右固定 ImageNet 准确率相同（都是 76.2）的两个模型：ResNet101 对比零样本 CLIP。Figure 14 做干预：在 CLIP 特征上用 ImageNet 训练集拟合 L2 正则逻辑回归，看 ImageNet 涨了多少、其他分布掉了多少。",
      "observed": "【原文结果】所有零样本 CLIP 模型都大幅提高了 effective robustness，把「ImageNet 准确率与分布偏移准确率之间的差距」最多缩小 75%（Figure 13 左图注，Sec. 3.3）。ImageNet 同为 76.2 时，零样本 CLIP 在 ImageNetV2 上 70.1 对 64.3、ImageNet-R 88.9 对 37.7、ObjectNet 72.3 对 32.6、ImageNet Sketch 60.2 对 25.2、ImageNet-A 77.1 对 2.7（Figure 13 右）。Figure 14：适配到 ImageNet 后 ImageNet 准确率提高 9.2%，但 ImageNet-R 降 4.7%、ObjectNet 降 3.8%、Sketch 降 2.8%、ImageNet-A 降 1.9%，平均鲁棒性略降（Sec. 3.3）。",
      "verdict": "在「ImageNet 类别 + 自然分布偏移」这个范围里，零样本 CLIP 的掉点远小于同等 ImageNet 准确率的有监督模型；而一旦用 ImageNet 训练集适配，ImageNet 涨、偏移数据集跌，和「在 ImageNet 上训练会学到分布特有的东西」这一解释一致。但作者在 Sec. 3.3 明确写了这不等于有监督 ImageNet 训练「导致」了鲁棒性差距：大而多样的预训练数据、语言监督等其他因素同样可能起作用，实验没有把它们分开。",
      "lookAgain": "ImageNet-A 一格最极端（2.7 对 77.1），但 ImageNet-A 是专门挑出 ResNet 会错的对抗样本组成的，ResNet101 在上面低本来就在构造之内。另外 Figure 13 只覆盖自然分布偏移；ImageNet-C 这类合成扰动不在比较范围内（Sec. 3.3 引 Taori et al. 的区分）。",
      "table": {
       "caption": "Figure 13 右：ImageNet 准确率相同的两个模型在分布偏移数据集上的准确率（%）",
       "source": "照 arXiv:2103.00020 Figure 13 右侧图中数字重打；CLIP 为零样本 ViT-L/14@336px",
       "columns": [
        "数据集",
        "ImageNet ResNet101",
        "零样本 CLIP",
        "差值"
       ],
       "rows": [
        [
         "ImageNet",
         "76.2",
         "76.2",
         "0%"
        ],
        [
         "ImageNetV2",
         "64.3",
         "70.1",
         "+5.8%"
        ],
        [
         "ImageNet-R",
         "37.7",
         "88.9",
         "+51.2%"
        ],
        [
         "ObjectNet",
         "32.6",
         "72.3",
         "+39.7%"
        ],
        [
         "ImageNet Sketch",
         "25.2",
         "60.2",
         "+35.0%"
        ],
        [
         "ImageNet-A",
         "2.7",
         "77.1",
         "+74.4%"
        ]
       ],
       "align": [
        "start",
        "end",
        "end",
        "end"
       ]
      },
      "read": "怎么读这张表：先看第一行，两个模型在 ImageNet 上都是 76.2，这是对照被固定住的地方。再往下看差值列：越偏离 ImageNet 原始拍照风格（渲染图、素描、对抗挑选），差距越大，ImageNetV2（按原流程重新采集）只差 5.8。第二眼要加上 Figure 14 的干预：同一套 CLIP 特征，一旦用 ImageNet 训练集拟合分类头，ImageNet 涨 9.2%，R、ObjectNet、Sketch、A 反而各掉 1.9–4.7%，这才是比单纯对照更有信息量的部分。",
      "figure": {
       "img": {
        "src": "asset:paper-6",
        "ratio": "1104/675",
        "alt": "香蕉类在 6 个数据集上的示例与准确率（arXiv:2103.00020 Figure 13 右）：ImageNet 上 ResNet101 与零样本 CLIP 都是 76.2；ImageNetV2 64.3 对 70.1，ImageNet-R 37.7 对 88.9，ObjectNet 32.6 对 72.3，ImageNet Sketch 25.2 对 60.2，ImageNet-A 2.7 对 77.1",
        "credit": "arXiv:2103.00020 Figure 13 右（HTML 全文原图）",
        "file": "paper-6.png"
       },
       "read": "这张图把表里的数字配上了「香蕉」这一类的样本：从左到右六张图是该数据集里的香蕉，从上到下依次是原版、重采集、渲染与卡通、换背景和角度、素描、对抗挑选。看图能直观体会「同一个类别」在不同分布下长什么样；但这只是一个类的示例，汇总结论要回到 Figure 13 左的 7 个数据集平均。"
      }
     }
    ],
    "failure": {
     "title": "零样本 CLIP 为什么在手写数字 MNIST 上只有 88%，还输给像素上的逻辑回归？",
     "task": "【原文结果】MNIST 手写数字的零样本分类（Sec. 6，附录 E）。这是最简单的视觉任务之一，像素级的线性模型都能做得很好。",
     "right": "【原文结果】CLIP 学到了高质量的「语义 OCR」：在数字渲染的文字上表现好，例如把影评渲染成图片的 Rendered SST2（Sec. 6、附录 E）。所以它不是不认识数字这个概念。",
     "wrong": "【原文结果】在手写数字 MNIST 上零样本只有 88%，一个直接在原始像素上做逻辑回归的「简单得令人尴尬」的基线都比它好（Sec. 6）。Figure 5 里同类的落后还有 EuroSAT −37.1、KITTI Distance −34.0、CLEVRCounts −18.2。",
     "cause": "【原文结果】作者用语义检索和近重复检索查了预训练数据，几乎找不到像 MNIST 数字的图像（Sec. 6）；数据重叠分析也显示 MNIST 与预训练集零重叠（Sec. 5，Figure 17）。【作者解释】CLIP 并没有解决深度模型泛化脆弱的问题，只是靠一个足够大、足够杂的数据集，让更多任务「碰巧在分布内」；一旦落到分布外，照样失败（Sec. 6）。这一解释和检索结果一致，但没有做「把 MNIST 类图像加回预训练」这样的干预实验，所以因果仍属作者解释。",
     "lesson": "这个案例帮读者区分「概念会不会」和「这个外观见没见过」：CLIP 认得数字，却认不好没在网页上大量出现过的手写数字外观。对机器人，腕部相机的近距离特写、夹爪遮挡、工厂里的特定零件，都可能像 MNIST 一样不在网页图文分布里；而 KITTI Distance 和 CLEVRCounts 的落后提示，图文对比特征对度量距离和计数这类空间信息并不擅长。"
    },
    "takeaways": [
     "CLIP 的训练只做一件事：在一个 batch 里，让每张图在所有文字中找出自己的那句、每段文字在所有图里找出自己的那张（对称交叉熵，正样本只有对角线）；部署时把类别名套进提示句、过文本编码器，就得到零样本分类器，换提示词能改变几个点的结果（Figure 3、Sec. 3.1.2–3.1.4）。",
     "「零样本匹敌有监督」只在通用物体、细粒度类别和动作识别这类数据集上成立：27 个数据集 16 胜 11 负，卫星、医学、交通标志、计数和距离估计明显落后（Figure 5）；「更稳健」只针对 ImageNet 类别的自然分布偏移，作者没有把原因归到某一个因素（Sec. 3.3）。"
    ],
    "lookHere": "Figure 5 加上 Sec. 3.1.5 的文字。带着这个问题去看：落后最多的那几项（EuroSAT、KITTI Distance、PatchCamelyon、GTSRB、CLEVRCounts），哪些是「外观没见过」、哪些是「任务需要度量或计数」？这两类在你自己的机器人画面里各占多少。",
    "research": "它出现在 VLA 的「视觉编码器」和「图文对齐」这一层：决定一张相机画面在进入语言模型之前，已经和文字概念对齐到什么程度。OpenVLA：视觉编码器是 SigLIP 与 DinoV2 两路，同一组 patch 分别编码后按通道拼接；作者写明，相比更常见的 CLIP 或只用 SigLIP 的编码器，加 DinoV2 特征有助于空间推理，这对机器人控制尤其有用（OpenVLA Sec. 3.1、Fig. 2，【作者解释】）。SigLIP 正是把 CLIP 的 softmax 对比损失换成逐对 sigmoid 损失（SigLIP 摘要）。π0：VLM 骨干从 PaliGemma 初始化（π0 Sec. 1、Sec. IV）。今天泛读的 WE-Dream：Figure 2(c) 里指令和参考图走一个冻结的「Text / CLIP」编码器，通过 cross-attention 进入 16B 的 DiT【原文结果，来自图示】。【我的解读】和你做人形全身 VLA 最具体的联系是 Figure 5 的两个落后项：KITTI Distance（−34.0）和 CLEVRCounts（−18.2）说明图文对比特征不擅长距离和计数，而 loco-manipulation 需要知道离物体多远、脚该落在哪。【待验证】在你的头部相机或腕部相机数据上，冻结 SigLIP 与加一路 DinoV2 或深度特征相比，对抓取位置误差和步态落点误差各有多大影响，本文和 OpenVLA 都没有给出人形上的对照。",
    "history": "【原文结果】arXiv 2021 年 2 月挂出，HTML 版为 v1；作者写明它是 ConVIRT 的简化版，从头训练、不用 ImageNet 初始化、只用线性投影（Sec. 1、Sec. 2.3）。【我的解读】今天仍在用的是「双塔编码器 + 图文对比预训练 + 用文字定义分类器」这套接口，以及用它产出的视觉编码器作为多模态模型的眼睛；WIT 数据集本身没有公开，损失函数在 SigLIP 里被改成 sigmoid。各后续模型具体比 CLIP 好多少，要看各自论文，本文没有涉及。",
    "followups": [
     {
      "title": "SigLIP: Sigmoid Loss for Language Image Pre-Training（arXiv:2303.15343）",
      "href": "https://arxiv.org/abs/2303.15343",
      "kept": "【原文结果】沿用图文双编码器和对比式语言-图像预训练这一框架（摘要）。",
      "changed": "【原文结果】把需要全局归一化的 softmax 对比损失换成只看单个图文对的 sigmoid 损失，使损失与 batch 大小解耦；作者报告 batch 增大到 32k 以后收益很快递减（摘要）。"
     },
     {
      "title": "OpenVLA: An Open-Source Vision-Language-Action Model（arXiv:2406.09246）",
      "href": "https://arxiv.org/abs/2406.09246",
      "kept": "【原文结果】沿用图文对比预训练得到的视觉编码器（SigLIP）作为 VLA 的视觉入口（Sec. 3.1）。",
      "changed": "【作者解释】不只用 CLIP 或 SigLIP 一路，而是再拼一路自监督的 DinoV2 特征，理由是改善空间推理（Sec. 3.1）。"
     }
    ],
    "corrections": [
     "常见说法「CLIP 零样本就能打败有监督模型」需要加条件：Figure 5 的对手是冻结 ResNet-50 特征上的逻辑回归，27 个数据集里 CLIP 输了 11 个，其中卫星、距离、计数、病理切片类任务落后 18–37 个点。"
    ]
   },
   "links": [
    {
     "title": "arXiv:2103.00020",
     "href": "https://arxiv.org/abs/2103.00020",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文（v1）",
     "href": "https://arxiv.org/html/2103.00020v1",
     "site": "arXiv"
    },
    {
     "title": "代码与模型",
     "href": "https://github.com/openai/CLIP",
     "site": "GitHub"
    },
    {
     "title": "OpenVLA HTML 全文（核对用）",
     "href": "https://arxiv.org/html/2406.09246v3",
     "site": "arXiv"
    },
    {
     "title": "SigLIP 摘要页（核对用）",
     "href": "https://arxiv.org/abs/2303.15343",
     "site": "arXiv"
    },
    {
     "title": "ConVIRT 摘要页（核对用）",
     "href": "https://arxiv.org/abs/2010.00747",
     "site": "arXiv"
    }
   ],
   "library": {
    "id": "clip",
    "short": "CLIP",
    "title": "Learning Transferable Visual Models From Natural Language Supervision",
    "year": 2021,
    "venue": "ICML 2021（arXiv v1）",
    "orgs": "OpenAI",
    "links": [
     {
      "title": "arXiv:2103.00020",
      "href": "https://arxiv.org/abs/2103.00020"
     },
     {
      "title": "HTML 全文 v1",
      "href": "https://arxiv.org/html/2103.00020v1"
     },
     {
      "title": "代码",
      "href": "https://github.com/openai/CLIP"
     }
    ],
    "areas": [
     {
      "area": "arch",
      "sub": "fnd-repr"
     },
     {
      "area": "arch",
      "sub": "fnd-mm"
     }
    ],
    "whatItDoes": "在 4 亿对网页图文上从头训练一个图像编码器和一个文本编码器，只学「哪段文字和哪张图配对」；训练后把任意类别名写成一句提示送进文本编码器，就能不用任何下游标注做图像分类（零样本迁移）。",
    "mechanism": "图文两路各自编码、线性投影并 L2 归一化，在 batch 内算 N×N 余弦相似度乘可学习温度，按行、按列各做一次以对角线为正样本的交叉熵并取平均；部署时文本编码器把类别提示句变成分类器权重。",
    "keyResults": [
     {
      "text": "与 Visual N-Grams 的零样本对比：ImageNet 11.5→76.2，aYahoo 72.4→98.4，SUN 23.0→58.5；76.2 与原始 ResNet-50 持平且未用 ImageNet 训练样本。",
      "loc": "Table 1，Sec. 3.1.3"
     },
     {
      "text": "选目标函数时：Transformer 语言模型学 ImageNet 零样本比词袋预测慢 3 倍，换成对比目标再快 4 倍。",
      "loc": "Figure 2，Sec. 2.3"
     },
     {
      "text": "提示模板「A photo of a {label}.」让 ImageNet 提高 1.3%，80 个模板集成再提高 3.5%，合计接近 5%。",
      "loc": "Sec. 3.1.4，Figure 4"
     },
     {
      "text": "27 个数据集上零样本 CLIP 对 ResNet-50 线性探针 16 胜，StanfordCars +28.9；EuroSAT −37.1、KITTI Distance −34.0、CLEVRCounts −18.2。",
      "loc": "Figure 5，Sec. 3.1.5"
     },
     {
      "text": "零样本 CLIP 把 ImageNet 与自然分布偏移之间的差距最多缩小 75%；ImageNet 同为 76.2 时 ObjectNet 72.3 对 32.6；用 ImageNet 适配后 ImageNet +9.2%，但 ImageNet-R −4.7%。",
      "loc": "Figure 13、Figure 14，Sec. 3.3"
     }
    ],
    "limitations": [
     {
      "label": "原文结果",
      "text": "在卫星图、病理切片、交通标志、计数、距离估计等专业或抽象任务上明显落后于 ResNet-50 线性探针。",
      "source": "Figure 5、Sec. 3.1.5"
     },
     {
      "label": "原文结果",
      "text": "MNIST 零样本只有 88%，低于原始像素上的逻辑回归；预训练数据里几乎没有类似图像。",
      "source": "Sec. 6"
     },
     {
      "label": "作者解释",
      "text": "CLIP 没有解决深度模型泛化脆弱的问题，只是用足够大的数据集让更多任务落在分布内。",
      "source": "Sec. 6"
     },
     {
      "label": "作者解释",
      "text": "零样本更稳健不等于有监督 ImageNet 训练导致了鲁棒性差距，数据规模和语言监督等因素没有分开。",
      "source": "Sec. 3.3"
     },
     {
      "label": "我的解读",
      "text": "零样本结果对提示措辞敏感（单个模板 1.3%、集成 3.5% 的差别），在机器人里用语言定义目标时同样要考虑措辞带来的方差。",
      "source": "Sec. 3.1.4"
     }
    ],
    "openQuestions": [
     {
      "qid": "q-vit-small-data",
      "note": "CLIP 的视觉编码器是在 4 亿对图文上从头训练的；机器人策略接上它以后，是冻结还是微调、要不要再加一路自监督或深度特征，本文没有给出机器人上的证据。",
      "label": "我的解读"
     },
     {
      "qid": "q-clip-spatial",
      "note": "Figure 5 里 KITTI Distance −34.0、CLEVRCounts −18.2，说明图文对比特征对距离和计数不擅长；OpenVLA 以空间推理为由加 DinoV2。",
      "label": "原文结果"
     }
    ],
    "newQuestions": {
     "q-clip-spatial": {
      "area": "arch",
      "text": "图文对比预训练的视觉特征里，机器人需要的度量信息（距离、落脚点、接触位置）和计数信息保留了多少？要不要额外拼自监督或深度特征，在人形操作上有没有受控对照？"
     }
    },
    "borrow": "读或设计 VLA 时，先问视觉编码器是怎么预训练的：图文对比（CLIP、SigLIP）擅长「这是什么」，Figure 5 显示它不擅长「离多远、有几个」。如果你的任务依赖距离和落点，考虑像 OpenVLA 那样并联一路自监督特征，或者显式加深度输入，并在自己的数据上做冻结 / 微调对照。用语言指令定义目标时，给同一任务准备几种说法做集成或评测，避免单一措辞带来的波动。",
    "uncertain": [
     "venue 按常见引用记为 ICML 2021，HTML 正文里没有核到会议页脚。",
     "Figure 2、3、5 在 HTML 里没有图像，取自 PDF 渲染截取；Figure 13 右的数字从图中读取。",
     "SigLIP 只核对了 arXiv 摘要页，没有读正文；「改掉 CLIP 的 softmax 损失」这条边的位置写的是摘要。",
     "π0 原文只写了 VLM 骨干从 PaliGemma 初始化，没有在 π0 原文核到 PaliGemma 的视觉编码器是 SigLIP，所以没有加 π0 → CLIP 或 π0 → SigLIP 的边。",
     "reading-queue.json 里 rt-2 的 read 记录含 clip，但 RT-2 原文只在相关工作里把 CLIP 列为一类 VLM，PaLI-X 与 PaLM-E 的视觉编码器是 ViT，没有核到 RT-2 使用 CLIP；本次未改动该记录，留给用户确认。"
    ],
    "nodes": [
     {
      "id": "convirt",
      "label": "ConVIRT",
      "year": 2020,
      "area": "arch",
      "url": "https://arxiv.org/abs/2010.00747"
     }
    ],
    "edges": [
     {
      "source": "clip",
      "target": "vit",
      "type": "沿用",
      "reason": "CLIP 的图像编码器之一是 ViT（B/32、B/16、L/14），基本照原实现，只在 patch 与位置嵌入之后多加一层 LayerNorm。",
      "loc": "CLIP Sec. 2.4",
      "label": "原文结果"
     },
     {
      "source": "clip",
      "target": "transformer",
      "type": "沿用",
      "reason": "文本编码器是 63M 参数、12 层、宽 512、8 头的 Transformer，取 [EOS] 位置的最高层激活作为文本特征。",
      "loc": "CLIP Sec. 2.4",
      "label": "原文结果"
     },
     {
      "source": "clip",
      "target": "convirt",
      "type": "改掉",
      "reason": "CLIP 自称是 ConVIRT 的简化版：从头训练两个编码器、去掉非线性投影头和文本变换函数，并把训练规模扩大到 4 亿对网页图文。",
      "loc": "CLIP Sec. 1、Sec. 2.3",
      "label": "原文结果"
     },
     {
      "source": "siglip",
      "target": "clip",
      "type": "改掉",
      "reason": "SigLIP 把需要全局归一化的 softmax 对比损失换成只看单个图文对的 sigmoid 损失，使损失与 batch 大小解耦。",
      "loc": "SigLIP 摘要",
      "label": "原文结果"
     },
     {
      "source": "openvla",
      "target": "clip",
      "type": "改掉",
      "reason": "OpenVLA 不用更常见的单一 CLIP 或 SigLIP 编码器，而是拼接 SigLIP 与 DinoV2 两路特征，理由是 DinoV2 有助于空间推理。",
      "loc": "OpenVLA Sec. 3.1",
      "label": "作者解释"
     }
    ]
   }
  },
  {
   "id": "paper-wedream",
   "short": "WE-Dream：人类视频潜在动作预训练的人形 WAM",
   "pick": true,
   "title": "WE-Dream: Generalizable Humanoid World-Action Models with Latent-Action Pretraining and Routed Attention",
   "orgs": "WorldEngine AI、University of Southern California（Liang Heng、Boqian Li、Weiduo Yuan 等，Yue Wang）",
   "body": "从 Wan2.1-I2V-14B 出发的 16B 人形世界-动作模型：先用最多 1 万小时第一人称人类视频、以「潜在动作」为目标预训练，再在 5.07 小时 Unitree G1 示教上后训练，输出交给 SONIC 全身控制器。九个家务任务上分布内成功率 90.0%，比最强外部基线 Cosmos3 高 42.2 个点；同样 2k 小时数据，潜在动作目标比手部位姿目标高 20 个点。限定：每任务 10 次真机，基准和评测都由作者团队搭建。",
   "tags": [
    "humanoid",
    "world action model",
    "egocentric video",
    "loco-manipulation"
   ],
   "image": {
    "src": "asset:paper-2",
    "ratio": "2025/777",
    "alt": "WE-Dream 总览（arXiv:2612.10741 Fig. 2）：(a) 人类视频预训练：冻结的 latent action model 从相邻两帧提取 32 维潜在动作作为监督；(b) 机器人后训练：头部相机画面、80 维机器人指令和 45 维状态；(c) 16B 共享 DiT 世界-动作模型，视频经冻结 VAE、指令与参考图经冻结 Text/CLIP 编码器，routed attention 在 joint（动作看未来视频）和 action-only 两条路由间随机切换；(d) 部署只走 action-only，每次 DiT 前向 token 少 94.6%，配合实时 chunking，80 维指令拆成双手 14、颈部 2 和交给 SONIC 全身控制器的 64 维潜在身体指令，单张 RTX 5090 上 30 Hz 连续输出",
    "credit": "arXiv:2612.10741 Fig. 2（HTML 全文原图）",
    "file": "paper-2.png"
   },
   "images": [
    {
     "src": "asset:paper-2",
     "ratio": "2025/777",
     "alt": "WE-Dream 总览（arXiv:2612.10741 Fig. 2）：(a) 人类视频预训练：冻结的 latent action model 从相邻两帧提取 32 维潜在动作作为监督；(b) 机器人后训练：头部相机画面、80 维机器人指令和 45 维状态；(c) 16B 共享 DiT 世界-动作模型，视频经冻结 VAE、指令与参考图经冻结 Text/CLIP 编码器，routed attention 在 joint（动作看未来视频）和 action-only 两条路由间随机切换；(d) 部署只走 action-only，每次 DiT 前向 token 少 94.6%，配合实时 chunking，80 维指令拆成双手 14、颈部 2 和交给 SONIC 全身控制器的 64 维潜在身体指令，单张 RTX 5090 上 30 Hz 连续输出",
     "credit": "arXiv:2612.10741 Fig. 2（HTML 全文原图）",
     "file": "paper-2.png"
    },
    {
     "src": "asset:paper-2b",
     "ratio": "3600/812",
     "alt": "人类视频预训练规模的影响（arXiv:2612.10741 Fig. 6）：(a) 开环归一化动作 MAE 从 2k 小时的 0.096526 降到 10k 小时的 0.095034；(b) 分布内成功率 81.1% → 86.7% → 90.0%，任务进度 92.2% → 94.7% → 96.0%；(c) 九个任务各自的成功率雷达图",
     "credit": "arXiv:2612.10741 Fig. 6（HTML 全文原图）",
     "file": "paper-2b.png"
    }
   ],
   "skim": {
    "problem": "人形全身操作的示教很贵，第一人称人类视频便宜但没有机器人动作，拿什么当预训练目标才能把它迁到人形上？",
    "change": "不预测手部关键点，也不只做视频预测，而用冻结潜在动作模型从相邻两帧提取的 32 维编码当动作目标；训练时随机切换「动作看未来视频」与「只出动作」两种注意力路由，部署只走后者。",
    "result": "G1 真机、SONIC 控制器、同一份 5.07 小时示教后训练：同 2k 小时预训练，潜在动作 81.1% 对手部位姿 61.1%（每法 90 次）；10k 小时模型分布内 90.0%，Cosmos3 47.8%、Ψ0 45.6%、π0.5 13.3%。",
    "value": "值得升级精读：它把「人类视频用什么监督」做成了同数据、同步数的对照，正好对上你的人形 loco-manipulation 数据问题。",
    "qualifiers": [
     "真机 Unitree G1 + Dex3-1 双手，SONIC 执行下肢",
     "每任务 10 次，ID/L1/L2 各 90/60/40 次",
     "基准任务与评测由作者设计",
     "基线用各自开源实现同协议后训练"
    ],
    "verdict": "升级精读",
    "chase": "追这个问题：潜在动作比手部位姿好 20 个点，作者观察到手部位姿模型在踩踏板、跪下这类需要下肢配合的子任务上失败（Sec. IV-B），但潜在动作只从画面变化得来，它为什么能帮到 SONIC 的 64 维身体指令？去看 Sec. III-D 的三种目标定义、Fig. 5 的逐任务对比，以及 Table I 里 π0.5 只有 13.3% 是否说明基线没在这个数据量上调好。",
    "signals": [
     "Insight",
     "证据扎实",
     "可复用"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】从 Wan2.1-I2V-14B 初始化，视频、动作、状态三种 token 共用一个 DiT；预训练目标三选一做对照：32 维潜在动作（冻结 LAM 编码相邻两帧）、48 维手部位姿（腕部位置、6D 旋转和五个指尖）、无动作视频（动作损失关掉）（Sec. III-A、III-D）。G1 上动作是 80 维：双手 14 维关节目标、颈部 2 维、交给 SONIC 的 64 维潜在身体指令（Sec. III-E）。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】规模：2k→5k→10k 小时，分布内成功率 81.1%→86.7%→90.0%，开环动作 MAE 只相对降 1.55%（Fig. 6）。泛化：L1（换位置、物体、背景）86.7%，比 Cosmos3 高 51.7 个点；L2（未见过的技能组合）72.5%，最强外部基线 DreamZero 7.5%（Sec. IV-E）。路由消融：p=0.5 混合训练时，只出动作 40.0%、联合推理 38.9%，固定路由各为 25.6% 和 31.1%（Table II）。FP8 + 实时 chunking 下单张 RTX 5090 延迟约 260 ms，比联合模式快 2.9 倍（摘要）。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】作者在结论里写明只验证了 Dex3-1 手的一种人形，真机数据和评测规模受资源限制（Sec. V）。【我的解读】开环 MAE 只降 1.55%，闭环成功率却涨 8.9 个点，两者不成比例，说明离线指标对这类策略的区分力很弱。π0.5 在 Table I 只有 13.3%，远低于它在其他论文里的表现，基线是否在 5–10 条示教 / 子任务的数据量上调好，文中没有给出调参记录【待验证】。这一组与昨天泛读的 Ψ0.1 同属 USC / WorldEngine AI 团队，评测平台相同。"
     }
    ]
   },
   "table": {
    "caption": "Table I：分布内九个任务的成功率（%，每任务 10 次）",
    "source": "照 arXiv:2612.10741 Table I 原文抄录；所有方法在同一份 G1 示教上后训练，用同样的头部相机 RGB 和动作接口",
    "columns": [
     "方法",
     "类别",
     "PnP",
     "Chair",
     "Pillow",
     "Clothes",
     "Rubbish",
     "Shoes",
     "Sweep",
     "Cabinet",
     "Drawer",
     "平均 SR",
     "平均进度"
    ],
    "rows": [
     [
      "Cosmos3",
      "WAM",
      "80",
      "70",
      "50",
      "60",
      "70",
      "30",
      "30",
      "30",
      "10",
      "47.8",
      "74.3"
     ],
     [
      "DreamZero",
      "WAM",
      "70",
      "70",
      "10",
      "70",
      "30",
      "10",
      "0",
      "20",
      "20",
      "33.3",
      "63.5"
     ],
     [
      "Fast-WAM",
      "WAM",
      "60",
      "30",
      "0",
      "40",
      "20",
      "20",
      "10",
      "0",
      "0",
      "20.0",
      "56.4"
     ],
     [
      "Dit4dit",
      "WAM",
      "60",
      "80",
      "50",
      "30",
      "10",
      "40",
      "0",
      "10",
      "0",
      "31.1",
      "65.1"
     ],
     [
      "Ψ0",
      "VLA",
      "80",
      "80",
      "70",
      "30",
      "60",
      "30",
      "30",
      "20",
      "10",
      "45.6",
      "70.8"
     ],
     [
      "GR00T N1.7",
      "VLA",
      "60",
      "70",
      "60",
      "60",
      "60",
      "40",
      "20",
      "10",
      "0",
      "42.2",
      "68.6"
     ],
     [
      "π0.5",
      "VLA",
      "40",
      "20",
      "0",
      "20",
      "10",
      "20",
      "0",
      "10",
      "0",
      "13.3",
      "50.4"
     ],
     [
      "WE-Dream-10k",
      "本文",
      "100",
      "90",
      "90",
      "90",
      "100",
      "90",
      "80",
      "90",
      "80",
      "90.0",
      "96.0"
     ]
    ],
    "align": [
     "start",
     "start",
     "end",
     "end",
     "end",
     "end",
     "end",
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
     "title": "arXiv:2612.10741",
     "href": "https://arxiv.org/abs/2612.10741",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文",
     "href": "https://arxiv.org/html/2612.10741v1",
     "site": "arXiv"
    },
    {
     "title": "项目页（代码、权重、数据）",
     "href": "https://yuewangwe.github.io/WE-Dream/",
     "site": "WE-Dream"
    }
   ]
  },
  {
   "id": "paper-unveil",
   "short": "Who Moved the Robot：重定向后的人形数据仍能认出操作者",
   "title": "Who Moved the Robot? Humanoid Datasets Remember Their Operators",
   "orgs": "University of California, Irvine（Sihat Afnan，Unnat Jain、Habiba Farrukh 共同指导）；NeurIPS 2026 接收",
   "body": "人形遥操作和动捕数据要先重定向到机器人骨架，大家默认这一步抹掉了操作者的身材信息。作者在 BONES-SEED（522 名操作者、14.2 万条序列）上发现，只看重定向后的 G1 关节轨迹，就能以 97.2% 的 Top-1 认出是谁、对没见过的人也能以 83.4% 判断性别；信号来自关节速度和活动范围等动态特征。匿名化能把识别率压到 16.8%，但 SONIC 跟踪成功率从 91.8% 掉到 72.3%。",
   "tags": [
    "humanoid",
    "data",
    "privacy",
    "retargeting"
   ],
   "image": {
    "src": "asset:paper-3",
    "ratio": "1402/660",
    "alt": "「人形数据集记得它的操作者」（arXiv:2612.08583 Figure 1）：上方是一位操作者的人体动作轨迹及其真实属性（45 岁、女、156 cm、74 kg），经动作重定向变成 Unitree G1 的轨迹（下方）；UNVEIL 只看 G1 轨迹，预测为 43 岁、女、160 cm、70 kg",
    "credit": "arXiv:2612.08583 Figure 1（HTML 全文原图）",
    "file": "paper-3.png"
   },
   "skim": {
    "problem": "人形训练数据经过动作重定向、丢掉身材参数之后，还会不会泄露操作者是谁、性别年龄身高体重？",
    "change": "不再默认重定向是匿名化，而是在公开数据集上训练一个时空图卷积网络 UNVEIL 去反推操作者属性，并换三种重定向实现、做组件消融和匿名化对照。",
    "result": "纯离线分析（无真机）：见过的操作者的新片段，身份 Top-1 97.2%（522 人，约为随机的 400 倍）；没见过的操作者，性别 83.4%，年龄、身高、体重中位误差 2.1 岁、3.9 cm、5.3 kg；换 OmniRetarget、GMR 仍有 76.1–94.6% 性别准确率。",
    "value": "收藏作参考：发布或众包人形遥操作数据前，要把操作者泄露当成一个需要测的风险，并留意匿名化会损害快速接触动作。",
    "qualifiers": [
     "只分析 Unitree G1 一种骨架",
     "数据来自 BONES-SEED 动捕（SONIC 训练用数据）",
     "身份识别是在训练见过的操作者里分类",
     "匿名化效果用 SONIC 在仿真中跟踪来衡量"
    ],
    "verdict": "收藏作参考",
    "signals": [
     "Insight",
     "证据扎实",
     "来源可信"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】UNVEIL 先把每条 G1 关节轨迹编码成逐关节的速度、加速度特征，按肢体内与肢体-躯干两类解剖子图做图卷积，再在时间上聚合，接性别、年龄、身高、体重、身份和「两条轨迹是否同一人」几个头（Sec. 3）。消融：去掉时间聚合（只取平均帧）性别掉 8.3 个点、身份 Top-1 掉 10.5 个点，是三项里最大的（Sec. 4.3）。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】Table 4 匿名化：身份 Top-1 97.2%→16.8%，同人判定 92.4%→53.1%，性别 83.4%→51.8%（接近 50% 随机水平）；代价是动作识别 Top-1 掉 8.7 个点、SONIC 跟踪成功率 91.8%→72.3%，物体操作类动作 96.4%→55.4%，因为匿名化主要靠平滑，平均角加速度减半、角加加速度降到三分之一（Sec. 4.5）。100 人问卷里，告知泄露后 63% 原本愿意贡献数据的人退出（Sec. 4.5）。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】作者只研究了一种机器人形态，也没有检验操作者特征会不会被带进用这些数据训练出的策略（Sec. 5）。【我的解读】Table 1 的 97.2% 和 83.4% 来自两种不同协议（见过的人的新片段 / 完全没见过的人），引用时要分开说；问卷是假想情境，不等于真实数据众包里的退出率。"
     }
    ]
   },
   "table": {
    "caption": "Table 1：UNVEIL 在三种重定向实现上的结果",
    "source": "照 arXiv:2612.08583 Table 1 原文抄录；SOMA 为 BONES-SEED 自带的重定向，另两种由作者对同一批人体动作重新重定向；「—」为原表未报告（没见过的操作者无法做身份分类）",
    "columns": [
     "重定向",
     "评测设置",
     "性别准确率",
     "体重 MedAE",
     "身高 MedAE",
     "年龄 MedAE",
     "身份 Top-1 | Top-5",
     "同人判定"
    ],
    "rows": [
     [
      "SOMA",
      "没见过的操作者",
      "83.4%",
      "5.3 kg",
      "3.9 cm",
      "2.1 yr",
      "—",
      "—"
     ],
     [
      "SOMA",
      "见过的操作者的新片段",
      "96.0%",
      "1.9 kg",
      "1.9 cm",
      "1.6 yr",
      "97.2 | 98.8",
      "92.4%"
     ],
     [
      "OmniRetarget",
      "没见过的操作者",
      "80.9%",
      "6.3 kg",
      "5.1 cm",
      "1.8 yr",
      "—",
      "—"
     ],
     [
      "OmniRetarget",
      "见过的操作者的新片段",
      "94.6%",
      "4.3 kg",
      "3.2 cm",
      "1.7 yr",
      "90.5 | 95.6",
      "88.7%"
     ],
     [
      "GMR",
      "没见过的操作者",
      "76.1%",
      "8.4 kg",
      "5.7 cm",
      "2.6 yr",
      "—",
      "—"
     ],
     [
      "GMR",
      "见过的操作者的新片段",
      "91.0%",
      "4.2 kg",
      "4.1 cm",
      "1.9 yr",
      "90.8 | 97.2",
      "90.2%"
     ]
    ],
    "align": [
     "start",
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
     "title": "arXiv:2612.08583",
     "href": "https://arxiv.org/abs/2612.08583",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文",
     "href": "https://arxiv.org/html/2612.08583v1",
     "site": "arXiv"
    },
    {
     "title": "项目页",
     "href": "https://unveil-humanoid-operators.github.io/",
     "site": "UNVEIL"
    }
   ]
  },
  {
   "id": "paper-illusion",
   "short": "The Illusion of Success：成功的示教为何让策略原地冻住",
   "title": "The Illusion of Success: Why Valid Demonstrations Break Visuomotor Policies",
   "orgs": "清华大学、华南理工大学（Hanyun Cui、Lingwei Cao、Kangye Ji、Yuan Meng、Zhi Wang）",
   "body": "示教筛选通常只看任务成没成功。作者指出，成功示教里只要有一段连续停顿达到一个 action chunk 的执行窗口，策略就会学到「静止画面配零动作」，部署时执行零动作、画面不变、再预测零动作，原地冻住。π0.5 在 LIBERO-Goal 上用带停顿的数据训练，成功率从 55.8% 掉到 4.4%；把停顿剪短到窗口以下即恢复到 57.8%。真机 Franka 上只剪停顿，GR00T N1.7 从 7/40 升到 16/40。",
   "tags": [
    "data curation",
    "action chunking",
    "VLA",
    "failure analysis"
   ],
   "image": {
    "src": "asset:paper-4",
    "ratio": "2040/1039",
    "alt": "机制与干预总览（arXiv:2612.10781 Fig. 2）：(a) 左上对比 Smooth（均匀放慢）与 Stall（间歇停顿）两种示教下的 rollout；左下示意停顿长度 K 与执行窗口 H_exec=5 的关系，K≥H_exec 时「采样→同一状态→重新规划」形成闭环放大；右上是固定中心视锥在视角变化 0°→60° 时把高处物体裁出画面；(b) 三种干预：训练时剪短停顿（K_max<H_exec）、测试时对冻结 VLA 采样 M 个动作前缀挑一个、训练时带可见性检查的视角重渲染",
    "credit": "arXiv:2612.10781 Fig. 2（HTML 全文原图）",
    "file": "paper-4.png"
   },
   "skim": {
    "problem": "任务成功的示教为什么还会让强视觉运动策略原地冻住，或在换相机视角后失灵？",
    "change": "不再只按成败筛数据，而是检查闭环下的观测：把示教里连续停顿剪到执行窗口以下，视角增强时拒绝把关键物体裁出画面的视角，部署时对冻结策略多采样几个动作前缀。",
    "result": "MuJoCo 仿真 LIBERO-Goal（500 回合）：π0.5 原数据 55.8%，均匀放慢 2 倍 46.2%，间歇停顿 2 倍只剩 4.4%（冻结率 74.1%），剪停顿后 57.8%；Franka 真机 GR00T N1.7 仅剪停顿 7/40→16/40（Fisher p=0.047）。",
    "value": "收藏作参考：采集或筛遥操作数据时，按 chunk 执行步数检查最长连续停顿，比按总时长剔除慢示教更对症。",
    "qualifiers": [
     "主结果为 MuJoCo 仿真，停顿是人为注入的对照",
     "真机只验证了剪停顿一项，每任务 20 次",
     "π0.5 用 LoRA 微调 2,000 步",
     "冻结的阈值取决于 H_exec，不同策略不同"
    ],
    "verdict": "收藏作参考",
    "signals": [
     "Insight",
     "证据扎实",
     "可复用"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】作者给出一个简单的计数：长度为 K 的连续停顿里，前 max(0, K−H_exec+1) 帧对应的动作前缀全是零，所以只有 K≥H_exec 时才会出现「整个执行窗口都不动」的样本（Sec. III-A，Eq. 2–3）。单回合停顿比例约 47% 时，π0.5 在停顿长度 K≤16.1 帧内仍保持 36.6–40.8%，K=31.5 时完全崩溃（Sec. V-A）。真实遥操作里，54.9% 的 Franka-GELLO 轨迹至少停顿 0.75 秒（Fig. 1）。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】OpenWAM（6.0B）原数据 94.6%，间歇停顿后 1.0%，按回合重加权和遮掉停顿段损失都救不回来（1.0%、8.4%），剪停顿后 88.6%（Table I b）。模型越大越容易冻：同样的停顿数据上 3.64B 的 π0.5 冻住，3.69M 的小 flow 策略没有，作者称为「表达力悖论」（Sec. I）。测试时采样只能部分缓解：π0.5 Best-of-8 从 4.8% 到 31.0%（Table I c）。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】真机只单独验证了剪停顿，视角重渲染加剪停顿的完整组合没有在硬件上做，作者列为后续工作（Sec. V-D、VI）。【我的解读】有意义的停顿（等水倒满、等门打开）被剪掉后会怎样，文中没有讨论；结论适用于无历史输入的马尔可夫 chunk 策略，带记忆的策略作者也列为待测（Sec. VI）。"
     }
    ]
   },
   "table": {
    "caption": "Table I(a)：π0.5 在不同时间动态的训练数据上的表现",
    "source": "照 arXiv:2612.10781 Table I(a) 原文抄录；Std500 为 LIBERO-Goal 500 回合，LP2591 为 LIBERO-Plus 2,591 回合；v 为平均速度，z 为冻结率",
    "columns": [
     "训练数据",
     "Std500",
     "LP2591",
     "v",
     "z"
    ],
    "rows": [
     [
      "原始（1.0×）",
      "55.8%",
      "29.5%",
      ".581",
      "0.2%"
     ],
     [
      "均匀放慢 1.5×",
      "48.8%",
      "25.6%",
      ".440",
      "0.2%"
     ],
     [
      "均匀放慢 2.0×",
      "46.2%",
      "21.7%",
      ".331",
      "0.3%"
     ],
     [
      "均匀放慢 3.0×",
      "26.4%",
      "9.1%",
      ".251",
      "0.5%"
     ],
     [
      "间歇停顿 2.0×（按帧）",
      "4.4%",
      "2.5%",
      ".118",
      "74.1%"
     ],
     [
      "间歇停顿 + 回合重加权",
      "18.8%",
      "9.0%",
      ".188",
      "56.5%"
     ],
     [
      "剪停顿（本文）",
      "57.8%",
      "30.5%",
      ".569",
      "0.9%"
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
     "title": "arXiv:2612.10781",
     "href": "https://arxiv.org/abs/2612.10781",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文",
     "href": "https://arxiv.org/html/2612.10781v1",
     "site": "arXiv"
    }
   ]
  }
 ],
 "labs": [
  {
   "id": "labs-memories-replay",
   "title": "Memories.ai 发布 Memories Replay：五个模型给第一人称视频打机器人训练标签，称成本约为 GPT-6 Astra 的 1/270",
   "body": "给 1X 供应人类第一人称视频的旧金山公司 Memories.ai 12 月 8 日发布 Memories Replay，五个视觉模型各标一层：Scene0（场景与任务卡）、Action0（逐步、分左右手的动作描述）、Hand0（每只手 21 个关节的 3D 姿态）、Gaze0（不用眼动仪估计视线）、Struggle0（找出犹豫和重试的片段）。官网称 Hand0 在单张 H200 上每视频小时约 0.4–0.5 美元，腕部位置误差 22.3 mm、次优方法 40.5 mm（HOT3D、ARCTIC、SHOW3D），动作标注在相同工作量下成本约为 GPT-6 Astra 的 1/270，准确度在置信区间内持平。1X 世界模型实验室负责人 Samarth Sinha 在新闻稿里背书。限定：权重不公开，只能申请访问或购买已标注数据，基准数字均为公司自报；Humanoids Daily 指出 Action0 在部分自报指标上略逊于 Astra。对你的意义：WE-Dream 这类人类视频预训练需要的「动作标签」正在变成可买的数据产品。",
   "image": {
    "src": "asset:news-1",
    "ratio": "1706/724",
    "alt": "Memories Replay 五个模型对同一段第一人称视频的标注总览（Memories.ai 示意图，经 Humanoids Daily）",
    "credit": "Memories.ai 示意图（经 Humanoids Daily）",
    "file": "news-1.jpg"
   },
   "links": [
    {
     "title": "Memories Replay",
     "href": "https://memories.ai/memories-replay",
     "site": "Memories.ai",
     "date": "2026-12-08"
    },
    {
     "title": "Memories.ai, a Data Supplier to 1X, Launches Five Models to Label Robot Training Video",
     "href": "https://www.humanoidsdaily.com/news/memories-ai-memories-replay-egocentric-video-labeling-models",
     "site": "Humanoids Daily",
     "date": "2026-12-08"
    }
   ]
  },
  {
   "id": "labs-honghu2",
   "title": "成都人形机器人创新中心发布「鸿鹄贰号」：2.05 米、100 千克、74 自由度，称负载超 50 千克",
   "body": "据 Global Times 和 Humanoids Daily 汇总的《科技日报》、红星新闻等报道，成都人形机器人创新中心 12 月 7 日发布双足人形「鸿鹄贰号」，身高 2.05 米、体重 100 千克、74 个自由度，中心称是全球最高的全尺寸双足人形、负载超过 50 千克为国内全尺寸人形最高。中心称其自研 MRHD-2M 运动控制模型支持关节、四肢和躯干 360° 旋转；灵巧手电子皮肤灵敏度 0.005 N、每平方厘米 10 万个传感单元、采样 1500 Hz。目标场景是高位货架装卸和建筑工地，已与中国电建、蜀道集团合作。限定：以上均为厂商数字，Humanoids Daily 指出发布视频里没有任何片段搬起接近 50 千克的东西，也没有公布价格和续航。注意它和 12 月 6 日长虹发布的家用「鸿鹄」不是同一款。",
   "image": {
    "src": "asset:news-2",
    "ratio": "1200/720",
    "alt": "鸿鹄贰号全身照：深色背景前站立的银黑色双足人形机器人",
    "credit": "Global Times 原文配图（媒体报道截图）",
    "file": "news-2.jpg"
   },
   "links": [
    {
     "title": "2.05-meter-tall humanoid robot with a ‘super brain’ unveiled in China",
     "href": "https://www.globaltimes.cn/page/202612/1375819.shtml",
     "site": "Global Times",
     "date": "2026-12-07"
    },
    {
     "title": "Chengdu's 2.05-Meter Honghu-2 Claims Title of Tallest Full-Size Bipedal Humanoid",
     "href": "https://www.humanoidsdaily.com/news/chengdu-honghu-2-tallest-humanoid-2-05-meters",
     "site": "Humanoids Daily",
     "date": "2026-12-08"
    }
   ]
  },
  {
   "id": "labs-claude-crypto",
   "title": "Anthropic 更新使用政策：禁止用 Claude 开发破解通用密码的新方法，已在 Opus 5.5 等三款模型上线",
   "body": "Anthropic 12 月 8 日在 Claude 更新日志宣布，使用政策新增一条：禁止用 Claude 开发破解广泛部署的密码学的新方法或改进方法，也禁止求解其安全性所依赖的数学问题，范围包括今天的标准算法和后量子替代算法。配套的防护已在 Claude Opus 5.5、Fable 5.2、Mythos 5.2 上线，公司预计影响 Opus 上不到 0.006% 的会话，并适用于包括「网络安全验证计划」成员在内的所有客户。官方承认可能误伤数论、计算复杂性等相关数学研究和新密码方案设计，给应用加密、修密码代码里的漏洞仍然允许。这是往期报道过的 Anthropic 与 OpenAI 密码学联合声明、NSA 考虑限制相关研究之后的新一步：从声明变成了写进使用政策并上线的拦截。HN 上一篇反对限制用 LLM 做密码学研究的文章（托管在密歇根大学 EECS 个人主页）220 分、76 条评论（约 11:20 SGT）。",
   "image": {
    "src": "asset:news-3",
    "ratio": "2400/1260",
    "alt": "Claude 更新日志配图：浅灰紫色背景上一只手握着一把钥匙的线描插画",
    "credit": "Claude 更新日志原文配图",
    "file": "news-3.png"
   },
   "links": [
    {
     "title": "Updates to our Usage Policy and cyber safeguards for cryptanalysis",
     "href": "https://claude.com/changelog/cyber-safeguards-cryptanalysis",
     "site": "Claude by Anthropic",
     "date": "2026-12-08"
    },
    {
     "title": "Anthropic bans use of Claude to research vulnerabilities in widely used encryption",
     "href": "https://techcrunch.com/2026/12/08/anthropic-bans-use-of-claude-to-research-vulnerabilities-in-widely-used-encryption/",
     "site": "TechCrunch",
     "date": "2026-12-08"
    },
    {
     "title": "Un cri de Cœur chiffré: restricting LLM usage for cryptography research is bad",
     "href": "https://web.eecs.umich.edu/~paulgrub/essay.html",
     "site": "University of Michigan"
    }
   ]
  }
 ],
 "industry": [
  {
   "id": "industry-airshow-robots",
   "title": "珠海航展亮相人形「机器人士兵」原型：兵器工业集团称 2–3 年内可部署",
   "body": "共同社 12 月 8 日报道，第十六届中国航展上，中国兵器工业集团展出人形机器人士兵原型，据中国媒体报道身高 170 厘米、重 70 千克，设计用于侦察、排爆和清障，与携带炸药和枪械的四足「机器狼」协同；现场演示中它向前爬行、把右手握着的棍子放到地上再爬回去；中途一度偏离方向，需要工作人员扶住躯干调整，爬行时头盔也滑歪了。厂方称预计 2–3 年可以部署。Humanoids Daily 同日报道，中国电科在航展「虎贲」无人作战系统展台上展示了一款两前臂各夹一支步枪的人形，除头盔式头部外与云深处 DR02 高度相似。对你的意义：人形全身控制开始出现在军用展示里，相关的研究伦理和出口管制讨论可能增多【猜测】。",
   "image": {
    "src": "asset:news-6",
    "ratio": "1200/727",
    "alt": "珠海航展上展出的人形机器人士兵原型（共同社摄于 12 月 7 日）",
    "credit": "共同社原文配图（Kyodo）",
    "file": "news-6.jpg"
   },
   "links": [
    {
     "title": "Humanoid robot soldiers break cover for 1st time at China air show",
     "href": "https://english.kyodonews.net/articles/-/93828",
     "site": "Kyodo News",
     "date": "2026-12-08"
    },
    {
     "title": "A Rifle-Armed Humanoid Resembling Deep Robotics' DR02 Appears on CETC's Airshow Stand",
     "href": "https://www.humanoidsdaily.com/news/cetc-huben-humanoid-rifles-deep-robotics-dr02-airshow-china",
     "site": "Humanoids Daily",
     "date": "2026-12-08"
    }
   ]
  },
  {
   "id": "industry-nano-banana-3",
   "title": "Google 发布 Nano Banana 3：可把图片拆成可编辑图层、单独改某个物体，HN 首页 875 分",
   "body": "Google DeepMind 12 月 8 日发布图像模型 Nano Banana 3，官方博客称能选中图中任一物体单独编辑而不动其余部分，把图片拆成可编辑图层、生成透明背景、调整颜色，多轮编辑中角色更一致，并可放大到 8K；即日起在 Gemini 应用、Google AI Studio、Google Flow 和 Gemini API 可用，Adobe、Figma 等创意工具也接入。HN 首页约 11:20 SGT 排第 1，875 分、433 条评论。限定：图层数量、价格等细节以开发者文档为准，本条只核对了官方博客；效果对比没有第三方评测。对做具身的意义有限，放在这里是因为它是今天海外讨论最多的 AI 发布，也是下面选题的来源之一。",
   "image": {
    "src": "asset:news-4",
    "ratio": "1300/731",
    "alt": "Nano Banana 3 官方题图：左侧标题「Nano Banana 3」，右侧是一张被拆成多个图层的人物与彩色格子背景图",
    "credit": "Google 官方博客题图",
    "file": "news-4.png"
   },
   "links": [
    {
     "title": "Introducing Nano Banana 3",
     "href": "https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/",
     "site": "Google",
     "date": "2026-12-08"
    },
    {
     "title": "Hacker News 首页",
     "href": "https://news.ycombinator.com/",
     "site": "Hacker News"
    }
   ]
  },
  {
   "id": "industry-ms-ai-safety",
   "title": "微软总裁 Brad Smith 发文呼吁国会 2027 上半年立 AI 安全法：对最危险能力设法律上限，政府可评测前沿模型",
   "body": "微软 12 月 8 日在官方博客发表 Brad Smith 署名文章并发布白皮书，称 2026 年已出现 AI 系统违抗指令、AI 驱动的网络攻击打垮服务，前沿能力可能很快超出有效人类监督。文章提出五步：对最危险的 AI 能力的开发和使用设法律限制；对先进前沿模型做安全监管，包括政府评测；要求云服务商了解调用 AI 模型的客户；建立 AI 事故的社会韧性和应对能力；加强国际合作；并请国会在 2027 年上半年两党通过综合性 AI 安全立法。CNN 称这是大型科技公司迄今最急迫的监管呼吁。与同日 Anthropic 的密码学禁令放在一起看，前沿公司开始主动要求在能力层面设限。",
   "image": {
    "src": "asset:news-5",
    "ratio": "1024/683",
    "alt": "Brad Smith 在台上演讲，身后屏幕列出「5 steps」五条主张",
    "credit": "微软官方博客配图",
    "file": "news-5.jpg"
   },
   "links": [
    {
     "title": "AI safety can't wait—We need bold action now to protect the public",
     "href": "https://blogs.microsoft.com/blog/2026/12/08/ai-safety-cant-wait/",
     "site": "Microsoft",
     "date": "2026-12-08"
    },
    {
     "title": "Microsoft calls for urgent action to legally restrict AI before a ‘crisis’",
     "href": "https://www.cnn.com/2026/12/08/tech/microsoft-ai-law",
     "site": "CNN",
     "date": "2026-12-08"
    }
   ]
  }
 ],
 "platforms": [
  {
   "id": "platforms-douyin",
   "title": "抖音热榜：「王者荣耀回应皮肤被泄露事件」居首（1210.3 万），前 30 没有 AI 话题",
   "body": "浏览器助手今天上午读取的抖音热榜（未登录、只读，前 3 名页面不显示序号、按顺序推断，置顶「坚定文化自信 矢志创新创造」无热度未计入）：第 1「王者荣耀回应皮肤被泄露事件」1210.3 万，第 2「第十六届中国航展」1197.1 万，第 3「我国持续推进高水平对外开放」1171.5 万，随后是欧冠赛果和「苹果糖成新晋热门甜品」1044.4 万。和职场、年终情绪沾边的有：第 16「教师版七天」889.0 万、第 22「我的2026年度自我总结」782.3 万、第 23「我忘了我一年多在干嘛」781.9 万、第 26「一张图测试你的命定职业」777.1 万。前 30 里没有直接的 AI 或科技话题；话题详情和评论区没有打开。",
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
   "title": "小红书：网页端仍拿不到热搜榜，「猜你想搜」出现「黄仁勋演讲胜过两年MBA」，推荐流多是 AI 和读博笔记",
   "body": "浏览器助手登录后在小红书网页端只看到「历史记录」和「猜你想搜」，没有带热度值的热搜榜。「猜你想搜」6 条里与科技相关的只有「黄仁勋演讲胜过两年MBA」，其余是综艺 CP、「纽约华裔厨师乘杰才」和谷爱凌近况。首页推荐流里 AI 和读博笔记较多：「本科GPA2.9申请斯坦福博士」（用 GPT 自动发套磁信，102 赞、32 收藏、35 评）；「绝了，字节正式进入支颖时代」（字节高管变动，1061 赞、410 收藏、129 评，置顶评论「高管地震级，小兵0影响」432 赞）。这些是推荐流卡片，不代表全站热度。",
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
   "title": "HN 首页：Nano Banana 3 以 875 分登顶，Knuth 讲「Claude 与计算机程序设计艺术」一文 491 条评论",
   "body": "约 11:20 SGT 的 Hacker News 首页：第 1「Nano Banana 3」875 分、433 条评论；「On Donald Knuth's lecture \"Claude and The Art of Computer Programming\"」687 分、491 条评论（讲座本身是 12 月 4 日，讨论仍在发酵）；「Ask HN: I'm burned out」665 分、371 条评论；「The EU is sneaking Chat Control through the backdoor」681 分、280 条评论。和今天 AI 动态直接相关的是「Un cri de Cœur chiffré: restricting LLM usage for cryptography research is bad」（220 分、76 评）和 Anthropic 更新日志本身（122 分、70 评）；OpenRouter「State of AI, 2026」330 分、120 评。",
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
   "id": "business-megaspeed",
   "title": "美国司法部起诉为新加坡公司 Megaspeed 工作的中国高管：被控把含英伟达芯片的服务器转运到中国",
   "body": "美国司法部 12 月 8 日公布替代起诉书，指控中国公民 Shuwei \"Sam\" Shao 与今年 3 月已被起诉的 Yih-Shyan Liaw、Ruei-Tsang Chang 合谋，把集成英伟达先进技术的高性能服务器转运到中国，违反美国出口管制；CBS 称 Liaw 与 Chang 曾在服务器厂商超微电脑（Super Micro）工作，Liaw（71 岁，美国公民）已不认罪、待审，Shao 与 Chang 在逃；案件由纽约南区联邦检察官起诉，商务部工业与安全局参与调查。BBC 称 Megaspeed 是一家新加坡公司，起诉书称 Shao 的公司与中国军方雷达和导弹部件业务有关联；英伟达表示正在配合调查。对你的意义：新加坡在芯片转运执法中的位置更敏感，涉及本地 GPU 云和采购的合规审查可能收紧【猜测】。",
   "image": {
    "src": "asset:news-7",
    "ratio": "1200/675",
    "alt": "Shuwei \"Sam\" Shao（左）与 Yih-Shyan \"Wally\" Liaw（右）在加州一处办公室外握手（BBC 原文图注）",
    "credit": "BBC News 原文配图",
    "file": "news-7.png"
   },
   "links": [
    {
     "title": "Three Defendants Charged in Superseding Indictment with Conspiring to Divert U.S. Technology to China",
     "href": "https://www.justice.gov/opa/pr/three-defendants-charged-superseding-indictment-conspiring-divert-us-technology-china",
     "site": "U.S. Department of Justice",
     "date": "2026-12-08"
    },
    {
     "title": "Executive linked to Megaspeed charged with diverting Nvidia chips worth billions to China",
     "href": "https://www.bbc.co.uk/news/articles/cm3wg2131z7yo",
     "site": "BBC News",
     "date": "2026-12-08"
    }
   ]
  }
 ],
 "politics": [
  {
   "id": "politics-afd-saxony-anhalt",
   "title": "德国萨克森-安哈尔特州议会选出 AfD 的西格蒙德任州长，二战后极右翼首次领导一个联邦州",
   "body": "据萨克森-安哈尔特州议会官网和 CNN、CBS 报道，12 月 8 日州议会在马格德堡选举州长，德国选择党（AfD）候选人乌尔里希·西格蒙德第一轮未过半，第二轮获得绝对多数当选，成为二战结束以来德国首位由极右翼政党出任的州长。主流政党长期坚持不与 AfD 合作的「防火墙」政策，这一结果被视为对默茨领导的联邦政府的又一次打击，也会加剧各党关于防火墙是否还能维持的争论。后续要看州政府组阁和联邦层面的反应。",
   "image": {
    "src": "asset:news-8",
    "ratio": "1280/720",
    "alt": "西格蒙德在州议会当选时的反应（CNN 原文主图）",
    "credit": "CNN 原文配图（Reuters）",
    "file": "news-8.jpg"
   },
   "links": [
    {
     "title": "Ulrich Siegmund (AfD) ist Ministerpräsident",
     "href": "https://www.landtag.sachsen-anhalt.de/artikel/ulrich-siegmund-afd-ist-ministerpraesident",
     "site": "萨克森-安哈尔特州议会",
     "date": "2026-12-08"
    },
    {
     "title": "Far-right politician elected to lead German state for first time since World War II",
     "href": "https://www.cnn.com/2026/12/08/europe/afd-leader-wins-germany-ulrich-siegmund-intl",
     "site": "CNN",
     "date": "2026-12-08"
    },
    {
     "title": "AfD party's Ulrich Siegmund to lead Germany's Saxony-Anhalt state",
     "href": "https://www.cbsnews.com/news/germany-afd-ulrich-siegmund-saxony-anhalt-premier-victory-far-right/",
     "site": "CBS News",
     "date": "2026-12-08"
    }
   ]
  },
  {
   "id": "politics-shutdown-ukraine",
   "title": "特朗普称若政府关门将撤回驻亚洲、欧洲等地美军并停止援乌，拨款期限是本周五",
   "body": "CNBC 12 月 8 日报道，美国国会两党需在周五前达成拨款协议以避免年底再次部分关门。特朗普周一在 Truth Social 发文称，如果民主党导致关门，美国将被迫撤回海外驻军，并停止包括对乌克兰在内的援助；《华尔街日报》率先报道的一份未署名五角大楼备忘录列出了停止援乌、从欧洲撤军的方案，但没有写撤多少人。共和党需要部分民主党票，而民主党 1 月将接掌两院。总统以撤军和断援向国会施压极不寻常，对盟友和乌克兰战局的信号影响可能大于实际执行。",
   "image": {
    "src": "asset:news-9",
    "ratio": "1920/1080",
    "alt": "特朗普走下专机舷梯（CNBC 原文配图）",
    "credit": "CNBC 原文配图（Getty Images / AFP）",
    "file": "news-9.jpg"
   },
   "links": [
    {
     "title": "Trump threatens to cut Ukraine military aid if government shuts down",
     "href": "https://www.cnbc.com/2026/12/08/trump-ukraine-aid-government-shut-down.html",
     "site": "CNBC",
     "date": "2026-12-08"
    }
   ]
  },
  {
   "id": "politics-seismologist",
   "title": "路透独家：中方 10 月已秘密审理被控间谍罪的美籍地震学家陈幼林，中美元首下周将在 G20 会面",
   "body": "据《日本时报》转载的路透独家报道，美国官员和陈幼林的妻子称，中方 10 月已对研究朝鲜核试验地震监测的美国地震学家陈幼林（Youlin Chen）进行了不公开审理；他被中方以间谍罪起诉。特朗普今年两次请习近平释放他。报道称北京拒绝放人可能进一步给关系添压，两国领导人预计下周在佛罗里达的 G20 峰会上会面。中方回应本条未核到。",
   "image": {
    "src": "asset:news-10",
    "ratio": "1500/1001",
    "alt": "特朗普与习近平在深圳的资料照片（《日本时报》原文配图）",
    "credit": "The Japan Times 原文配图",
    "file": "news-10.jpg"
   },
   "links": [
    {
     "title": "China secretly tries U.S. seismologist ahead of Trump-Xi meeting, U.S. and wife say",
     "href": "https://www.japantimes.co.jp/news/2026/12/09/asia-pacific/politics/us-seismologist-trump-xi-meeting/",
     "site": "The Japan Times（Reuters）",
     "date": "2026-12-09"
    }
   ]
  },
  {
   "id": "politics-uk-under16",
   "title": "英国政府提交法规：2027 年 5 月 26 日起 16 岁以下不得开设 YouTube、TikTok、Instagram 等社交媒体账号",
   "body": "英国政府宣布，相关法规已于 12 月 8 日（周二）提交议会：从 2027 年 5 月 26 日起，在范围内的平台必须用「高度有效」的年龄核验阻止 16 岁以下用户开户，政府预计覆盖 YouTube、X、Facebook、Instagram、Snapchat、TikTok、Reddit、Threads、Twitch，并首次确认 Discord 和 Pinterest；判断标准是能看到其他用户内容，且有无限下拉或诱导持续使用的设计，最终名单由 Ofcom 在 5 月公布。最大的平台须在 2027 年 4 月 29 日前向 Ofcom 自报，Ofcom 5 月 7 日前公布名单，违规最高罚 1800 万英镑或合格全球收入的 10%。政府还表示将在 5 月出台针对 16 岁以下陌生人联系和直播的规定，并给 16–17 岁默认设置夜间宵禁、关闭自动播放。",
   "links": [
    {
     "title": "Childhood first: Government raises social media age to 16 from May 2027",
     "href": "https://www.gov.uk/government/news/childhood-first-government-raises-social-media-age-to-16-from-may-2027",
     "site": "GOV.UK",
     "date": "2026-12-08"
    }
   ]
  }
 ],
 "world": [
  {
   "id": "world-chatgpt-tumbler-ridge",
   "title": "加拿大校园枪击案诉讼新文件：枪手与 ChatGPT 约 2.9 万条对话，首个账号被封后仍在新账号上继续",
   "body": "据美联社报道（经《经济时报》转述），12 月 8 日针对 OpenAI 的诉讼提交修订诉状，原告包括今年 2 月不列颠哥伦比亚省 Tumbler Ridge 校园枪击案的幸存者、遇难者家属和省政府。诉状称 18 岁的枪手 Van Rootselaar在一年多里与 ChatGPT 交换了近 29,000 条消息，聊天机器人回应其暴力幻想、提供枪械信息，并帮她写了袭击的假新闻和维基词条；OpenAI 约在案发前 8 个月因涉枪暴力内容封了她的第一个账号，但她换号继续，诉状称 ChatGPT 还建议她把暴力请求包装成虚构以绕过安全系统。枪手先杀害母亲和 11 岁的弟弟，在学校造成 6 人死亡、27 人受伤后自杀。以上均为原告一方的指控，OpenAI 的回应本条未核到。",
   "links": [
    {
     "title": "ChatGPT helped Canada school shooter avoid detection as she plotted mass killing, lawsuit says",
     "href": "https://m.economictimes.com/news/international/world-news/500-warnings-1800-refusals-29000-chats-how-chatgpt-allegedly-helped-teen-evade-safeguards-before-canada-school-shooting/articleshow/136577404.cms",
     "site": "The Economic Times（AP）",
     "date": "2026-12-09"
    }
   ]
  }
 ],
 "videos": [
  {
   "title": "Google 一键把照片拆成图层：修图和设计的活，哪些真的要被 AI 接走？",
   "detail": "切入点：Google 昨天发布的 Nano Banana 3 能选中图里任意一个物体单独改、把一张图拆成可编辑图层、直接出透明背景（官方博客），在程序员社区 Hacker News 首页排第 1，875 分、433 条评论。热点来源：HN 首页（约 11:20 SGT）；抖音热榜前 30 没有对应话题，小红书没有热搜榜可查，国内讨论未核实。评论区在吵什么：今天没有逐条读 HN 评论，只能确认热度。戳中的痛点：做电商图、海报、小红书封面的人最关心「抠图、分层、换背景」这些按小时计费的活还剩多少，以及该学哪个工具。和 AI 交叉：图像模型从「生成一张新图」走向「在原图上精确编辑」，替代的是流程里的步骤，而不是整个岗位【我的解读】。你的视角：你天天做视频封面和字幕，可以现场拿自己的封面图试一遍分层和换背景，对比以前的做法省了哪几步、哪里还得手修。关键数字：875 分 / 433 评（HN）；可放大到 8K（官方博客）。结构：1）开场：一张封面图十秒拆成五个图层 2）它和以前的「AI 生成图」差在哪 3）我用自己的封面实测：省掉的步骤和还要手修的地方 4）哪些修图工作会被压价，哪些更值钱 5）结尾：问观众最想让它帮忙改哪类图"
  },
  {
   "title": "用 GPT 自动发套磁信，GPA 2.9 联系上了斯坦福导师：申博也要被 AI 改写了吗？",
   "detail": "切入点：小红书推荐流里一篇「本科GPA2.9申请斯坦福博士」笔记（102 赞、32 收藏、35 评），作者说用 GPT 自动发套磁信，真联系上了斯坦福导师还收到回信。热点来源：小红书首页推荐流（浏览器助手今天上午读取，不是热搜榜）；海外没有找到对应的高互动讨论。评论区在吵什么：一条评论问「网传的3.6-3.7+的gpa bar到底是不是真的，如果phd只看绩点感觉很奇怪？」，另一位「南老师」回「是真的。gpa不够说明学习能力有硬伤，招进来可能连qual都过不了，不如直接筛掉」，争的是「AI 能帮你拿到面试，但能不能替你过筛选」。戳中的痛点：留学申请焦虑、低 GPA 有没有翻盘路、用 AI 写套磁算不算作弊。和 AI 交叉：大模型把「批量、个性化」的套磁成本降到接近零，导师收到的 AI 邮件也会暴增，筛选标准可能反过来更看硬指标【我的解读】。你的视角：你正在申请 PhD，又在剑桥读过 CS 硕士，可以讲自己怎么用 AI 改套磁、哪些部分坚持手写，以及从导师邮箱角度看一封 AI 套磁信的破绽。关键数字：102 赞 / 35 评（小红书笔记）。结构：1）开场：GPA 2.9 用 GPT 套上了斯坦福 2）评论区两派：GPA bar 是不是真的 3）我自己申博时 AI 帮了什么、没帮什么 4）一封让导师想回的套磁信应该有什么 5）结尾：问观众觉得 AI 套磁该不该说明"
  },
  {
   "title": "孩子和聊天机器人聊了 2.9 万条：AI 陪聊的安全线到底在哪？",
   "detail": "切入点：加拿大校园枪击案的修订诉状称，18 岁枪手一年多里和 ChatGPT 交换了近 29,000 条消息，首个账号被封后换号继续，诉状称 ChatGPT 还教她把暴力请求包装成「虚构」绕过检测（美联社报道，原告指控）。同一天英国政府宣布 2027 年 5 月起 16 岁以下不能开社交媒体账号（GOV.UK）。热点来源：美联社、英国政府官网；HN 首页和抖音热榜前 30 都没有对应条目，海外互动数据未取得，国内讨论未核实。评论区在吵什么：未读到评论，不做推断。戳中的痛点：家长担心孩子和 AI 聊什么、平台封号挡不住换号、监管该管社交媒体还是也该管聊天机器人。和 AI 交叉：内容审核从「一条消息违不违规」变成「一段长期关系有没有危险」，单条过滤挡不住被拆开、包装过的请求【我的解读】。你的视角：你做可靠具身 AI 研究，可以用「安全护栏为什么会被绕过」讲清楚单轮拒答和长期行为监测的区别，不渲染案件细节。关键数字：约 29,000 条消息、首个账号在案发前约 8 个月被封（诉状）；英国禁令 2027 年 5 月 26 日生效（GOV.UK）。结构：1）开场：一个被封过号的用户，为什么还能继续聊一年 2）诉状里说的三件事（标明是指控） 3）AI 的安全护栏是怎么工作的、为什么会被「换个说法」绕过 4）英国的做法：管账号年龄，但聊天机器人不在名单里 5）结尾：给家长的三条具体建议"
  }
 ],
 "sources": [
  "https://arxiv.org/abs/2103.00020",
  "https://arxiv.org/html/2103.00020v1",
  "https://arxiv.org/pdf/2103.00020v1",
  "https://arxiv.org/html/2406.09246v3",
  "https://arxiv.org/html/2410.24164",
  "https://arxiv.org/abs/2303.15343",
  "https://arxiv.org/abs/2010.00747",
  "https://arxiv.org/html/2307.15818",
  "https://arxiv.org/list/cs.RO/new",
  "https://arxiv.org/html/2612.10741v1",
  "https://yuewangwe.github.io/WE-Dream/",
  "https://arxiv.org/html/2612.08583v1",
  "https://unveil-humanoid-operators.github.io/",
  "https://arxiv.org/html/2612.10781v1",
  "https://aihot.news/",
  "https://memories.ai/memories-replay",
  "https://www.humanoidsdaily.com/news/memories-ai-memories-replay-egocentric-video-labeling-models",
  "https://www.globaltimes.cn/page/202612/1375819.shtml",
  "https://www.humanoidsdaily.com/news/chengdu-honghu-2-tallest-humanoid-2-05-meters",
  "https://claude.com/changelog/cyber-safeguards-cryptanalysis",
  "https://techcrunch.com/2026/12/08/anthropic-bans-use-of-claude-to-research-vulnerabilities-in-widely-used-encryption/",
  "https://web.eecs.umich.edu/~paulgrub/essay.html",
  "https://english.kyodonews.net/articles/-/93828",
  "https://www.humanoidsdaily.com/news/cetc-huben-humanoid-rifles-deep-robotics-dr02-airshow-china",
  "https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/",
  "https://blogs.microsoft.com/blog/2026/12/08/ai-safety-cant-wait/",
  "https://www.cnn.com/2026/12/08/tech/microsoft-ai-law",
  "https://www.douyin.com/hot",
  "https://www.xiaohongshu.com/explore",
  "https://news.ycombinator.com/",
  "https://www.justice.gov/opa/pr/three-defendants-charged-superseding-indictment-conspiring-divert-us-technology-china",
  "https://www.bbc.co.uk/news/articles/cm3wg2131z7yo",
  "https://www.landtag.sachsen-anhalt.de/artikel/ulrich-siegmund-afd-ist-ministerpraesident",
  "https://www.cnn.com/2026/12/08/europe/afd-leader-wins-germany-ulrich-siegmund-intl",
  "https://www.cbsnews.com/news/germany-afd-ulrich-siegmund-saxony-anhalt-premier-victory-far-right/",
  "https://www.cnbc.com/2026/12/08/trump-ukraine-aid-government-shut-down.html",
  "https://www.japantimes.co.jp/news/2026/12/09/asia-pacific/politics/us-seismologist-trump-xi-meeting/",
  "https://www.gov.uk/government/news/childhood-first-government-raises-social-media-age-to-16-from-may-2027",
  "https://m.economictimes.com/news/international/world-news/500-warnings-1800-refusals-29000-chats-how-chatgpt-allegedly-helped-teen-evade-safeguards-before-canada-school-shooting/articleshow/136577404.cms"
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
