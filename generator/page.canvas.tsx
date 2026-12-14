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
 "issueDate": "2026-12-14",
 "dateLabel": "2026 年 12 月 14 日",
 "weekday": "星期一",
 "timezone": "新加坡时间（UTC+8）",
 "window": "新闻覆盖新加坡时间 12 月 12 日上午约 10:50（上一期截止）至 12 月 14 日上午约 11:00，入选条目都点开了原始报道或官方发布。AI 线索来自 aihot.news（周末只有约 12 条）、HN、Hacker News Algolia 和网页搜索；抖音热榜读自今日热榜聚合页（约 10:32 快照，官方页需登录），小红书由浏览器子任务登录后只读浏览（约 10:35），知乎和 B 站读自今日热榜聚合页（约 10:50）。论文部分：arXiv 自 12 月 11 日（周五）后没有新批次，按放宽规则用上两期都没覆盖的 12 月 10 日批次加 12 月 11 日批次的余下论文；泛读三篇逐篇读了 HTML 或 PDF 全文；精读 FAST 读 arXiv PDF 全文与附录。本期是周一，补上周日没出的 aiWeekly。",
 "focus": "今天的论文围绕「动作怎样表示、怎样执行」。精读 FAST：对每一维动作做 DCT、量化、BPE，1 秒 50 Hz 双臂动作从 700 个 token 压到约 53 个，让自回归 VLA 在高频灵巧任务上学得会；代价是推理约 750 ms 对 diffusion π0 的 100 ms。泛读里 OnCue 不重训全身策略，在 G1 上接精密手臂控制器，台球长切球 24 进 18；另一篇说明 action chunk 拉长对人类示教有利、对 RL 数据有害。AI 动态看 OpenAI 公布扩展黎曼猜想等 12 篇证明并有两位数学家独立跑完 Lean 检查，以及 Wandercraft Calvin 两小时自主搬运 2 吨。",
 "cover": {
  "src": "asset:paper-1",
  "ratio": "1793/627",
  "alt": "FAST 动作 tokenization 流程（arXiv:2501.09747 Fig. 4）：归一化后的动作块（图中只画前两维）→ 每一维做离散余弦变换（DCT）→ 缩放取整得到稀疏的频率系数矩阵 → 按「先低频」顺序展平成整数序列（例如 124、−86、344、−45、178、12、0、3、0、15）→ 用 BPE 压成更少的动作 token",
  "credit": "arXiv:2501.09747 Fig. 4（PDF 第 5 页 250 dpi 截取）",
  "file": "paper-1.png"
 },
 "highlights": [
  {
   "lead": "1",
   "title": "精读 FAST：DCT + BPE 把动作压成 token，1 秒双臂动作 700→53",
   "detail": "逐维 bin 化在 20–50 Hz 任务上几乎学不会；π0-FAST 与 diffusion π0 相当、训练 GPU 小时少 5 倍，推理约 750 ms 对 100 ms（Table I、Sec. VI-E、VI-F）。",
   "meta": "arXiv:2501.09747",
   "target": "paper-fast"
  },
  {
   "lead": "2",
   "title": "OnCue：不重训全身策略，G1 机载打台球长切球 24 进 18",
   "detail": "从策略的关节反馈里减掉手臂命令引起的运动；仿真完成 389/400 对朴素接管 28/400，300 次配对迁移试验 0 摔（Table 1a、1c）。",
   "meta": "arXiv:2612.16075",
   "target": "paper-oncue"
  },
  {
   "lead": "3",
   "title": "action chunk 拉长：人类示教越长越好，RL 数据越长越差",
   "detail": "ACT 在 Can/Square MH 上 +17.1/+21.0 个点，在 RL 数据上 −26.1/−29.9；下降的 74–93% 来自执行步数变长（Table 3）。",
   "meta": "arXiv:2612.15903",
   "target": "paper-chunk-human-rl"
  },
  {
   "lead": "4",
   "title": "OpenAI 公布扩展黎曼猜想等 12 篇证明，两位数学家独立跑完 Lean 检查",
   "detail": "Rubinstein：1,083 个文件全部编译，只依赖 Lean 三条标准公理，五个检查器都通过；陈述是否等于原猜想仍需人读。",
   "meta": "Waterloo / The Decoder",
   "target": "labs-openai-erh"
  },
  {
   "lead": "5",
   "title": "Wandercraft Calvin：两小时自主搬运 2 吨料箱，无遥操作",
   "detail": "每箱 25 kg、约 80 箱；客户现场连续跑 7–8 小时。数字均为公司自述。",
   "meta": "MLQ.ai / Wandercraft",
   "target": "industry-wandercraft-calvin"
  }
 ],
 "callout": "和你最相关：OnCue 值得升级精读。它回答的正是「手上已有一个训练好的 G1 全身控制器，能不能不重训就接精细操作」：只改策略看到的关节反馈、不改 IMU，真机只用机载传感器，仿真里朴素接管 400 次只完成 28 次，OnCue 389 次。最值得追的是 25 Hz 振荡在响应时间低于 15.5 ms 时出现，以及静态任务上 Freeze 基线为什么能打平。精读的 FAST 则对应你 VLA 的动作输出层：人形 29 维、50 Hz 的动作按 Table I 的规律会是多少 token，推理 750 ms 能不能进全身闭环，都值得先算一算。",
 "papersIntro": "arXiv 周末没有新批次，今天的泛读从 12 月 10 日公布的批次（上两期都没覆盖）和 12 月 11 日批次的余下论文里选了 3 篇，首屏按四问写：研究什么、改了什么、关键结果和条件、对你的阅读价值。精读按精读计划表走具身线的 FAST，围绕两个问题：动作怎样被压成少量 token，以及自回归 + FAST 和 flow matching 相比换来了什么、丢了什么。",
 "papersNote": "同批次里还看了 RoboEscape（arXiv:2612.14646，首尔大学 / KAIST）：Isaac Sim 密室逃脱基准，规划器每格只测 1 次（最好的 Button World 4/4，Wizard's Study 最多 1/5），VLA 执行器 13–22/30，证据太薄，未选入。RUA 方向另看了 SpecRUA；人形方向看了 ETH 的 LoNG（arXiv:2612.15247）、CanonMimic、SoLO 和 EDIT，与今天三篇重叠或证据不够，未选入；Robot Daily Exam 上一期已说明。",
 "papers": [
  {
   "id": "paper-fast",
   "deepRead": true,
   "short": "FAST",
   "title": "FAST: Efficient Action Tokenization for Vision-Language-Action Models",
   "orgs": "Physical Intelligence、UC Berkeley、Stanford（Karl Pertsch、Kyle Stachowicz、Brian Ichter、Danny Driess、Suraj Nair、Quan Vuong、Oier Mees、Chelsea Finn、Sergey Levine）",
   "body": "今天按精读计划表读具身线的 FAST。它解决的是自回归 VLA 在高频控制下学不动的问题：逐维 bin 化的动作 token 太多、前后几乎一样，模型靠「抄上一个」就能把损失压低。FAST 先对每一维动作做 DCT、量化，再用 BPE 合并，1 秒 50 Hz 双臂动作从 700 个 token 压到约 53 个。只讲两件事：这套压缩每一步做了什么；π0-FAST 和 diffusion π0 打平、训练省算力，却慢约 7 倍，换来了什么。",
   "tags": [
    "VLA",
    "action tokenization",
    "自回归",
    "π0"
   ],
   "image": {
    "src": "asset:paper-1",
    "ratio": "1793/627",
    "alt": "FAST 动作 tokenization 流程（arXiv:2501.09747 Fig. 4）：归一化后的动作块（图中只画前两维）→ 每一维做离散余弦变换（DCT）→ 缩放取整得到稀疏的频率系数矩阵 → 按「先低频」顺序展平成整数序列（例如 124、−86、344、−45、178、12、0、3、0、15）→ 用 BPE 压成更少的动作 token",
    "credit": "arXiv:2501.09747 Fig. 4（PDF 第 5 页 250 dpi 截取）",
    "file": "paper-1.png"
   },
   "images": [
    {
     "src": "asset:paper-1",
     "ratio": "1793/627",
     "alt": "FAST 动作 tokenization 流程（arXiv:2501.09747 Fig. 4）：归一化后的动作块（图中只画前两维）→ 每一维做离散余弦变换（DCT）→ 缩放取整得到稀疏的频率系数矩阵 → 按「先低频」顺序展平成整数序列（例如 124、−86、344、−45、178、12、0、3、0、15）→ 用 BPE 压成更少的动作 token",
     "credit": "arXiv:2501.09747 Fig. 4（PDF 第 5 页 250 dpi 截取）",
     "file": "paper-1.png"
    },
    {
     "src": "asset:paper-1b",
     "ratio": "1435/473",
     "alt": "不同动作 tokenizer 的策略表现对比（arXiv:2501.09747 Fig. 6）：Libero、DROID、Table Bussing（20 Hz）、T-shirt Folding（50 Hz）和平均，四种 tokenizer 依次为 Naive（逐维 bin）、FSQ、FAST、FAST+，误差线为 95% 置信区间",
     "credit": "arXiv:2501.09747 Fig. 6（PDF 截取）",
     "file": "paper-1b.png"
    },
    {
     "src": "asset:paper-5",
     "ratio": "1920/2368",
     "alt": "Sec. IV 的玩具实验（arXiv:2501.09747 Fig. 3）：给定 4 个点，让小型自回归 transformer 预测穿过它们的三次样条。上图横轴是采样点数（25–800），Naive bin 化的预测误差随采样率上升，DCT 一直很低；下图左为 bin 化在高频下的预测（几乎贴着第一个动作走），右为 DCT 的预测",
     "credit": "arXiv:2501.09747 Fig. 3（项目页原图）",
     "file": "paper-5.png"
    },
    {
     "src": "asset:paper-6",
     "ratio": "922/564",
     "alt": "π0-FAST 与 diffusion π0 的单任务对比（arXiv:2501.09747 Fig. 9）：Libero、Table Bussing、T-shirt Folding、DROID 和平均的任务进度（%），绿色为 π0-FAST，黄色为 π0，橙色为 3 倍算力的 π0",
     "credit": "arXiv:2501.09747 Fig. 9（PDF 截取）",
     "file": "paper-6.png"
    },
    {
     "src": "asset:paper-7",
     "ratio": "800/700",
     "alt": "DROID 零样本评测场景（arXiv:2501.09747 Fig. 7）：在 Berkeley、Stanford、U. Washington 三个校园的未见过场景里评测只用 DROID 训练的 π0-FAST",
     "credit": "arXiv:2501.09747 Fig. 7（项目页原图）",
     "file": "paper-7.png"
    }
   ],
   "deep": {
    "scope": "材料范围：arXiv:2501.09747 v1 全文和附录（PDF，用 pdftotext -layout 逐段读，图表按 PDF 截取），以及项目页 pi.website/research/fast。对照了 π0.5（arXiv:2504.16054）Sec. IV-B 和 Knowledge Insulating VLA（arXiv:2505.23705）Sec. 2、Sec. 5.1 里怎样用 FAST。Fig. 6、Fig. 9、Fig. 11 的柱状图没有数值标签，正文只写定性结论，不估读柱高；精确数字只来自 Table I、Table III 和正文。没有跑代码。",
    "twoThings": [
     "同一段 1 秒的双臂动作，怎样从逐维 bin 化的 700 个 token 压成约 53 个？归一化、DCT、量化、展平、BPE 各做了什么？为什么 token 变少，模型反而学得会？",
     "π0-FAST 和 diffusion π0 在小数据集上打平，在 DROID 上更听语言指令，大规模训练省约 5 倍 GPU 小时；可每个动作块推理要约 750 ms，而 diffusion π0 约 100 ms。自回归 + FAST 到底换来了什么、丢了什么？"
    ],
    "opening": [
     "RT-2、OpenVLA 这类自回归 VLA 把每个动作维度按训练集范围均分成 256 个 bin，每个时间步、每个维度出一个 token（Sec. III）。BridgeV2 这种 5 Hz 数据还能用；到 20–50 Hz 的灵巧任务，一秒动作就是几百个 token：T 恤折叠（双臂 14 维、50 Hz）一秒 700 个（Table I）。作者在 Sec. IV 用玩具任务说明问题出在哪：采样率越高，相邻 token 越像，下一 token 预测几乎变成照抄，每个 token 带的边际信息趋近于零（Fig. 3）。",
     "FAST 不改模型结构，改的是动作目标怎样写成 token：先用 DCT 把每一维动作变到频域，缩放取整后大部分高频系数变成 0，再用 BPE 把常见的系数组合合并（Sec. V-B，Fig. 4）。只有两个超参数，缩放系数 γ=10 和词表大小 1024。作者用它在 π0 骨干上训练 π0-FAST，并发布在约 100 万段 1 秒动作块上训练的通用 tokenizer FAST+（Sec. V-C）。【作者解释】他们给出的核心判断是：任何足够有效的压缩方法，只要用在动作目标上，都能加快 VLA 训练；选 DCT 是因为它不用训练、编解码快（Sec. V-A）。"
    ],
    "method": [
     {
      "q": "一段 1 秒的 T 恤折叠动作，怎样变成 53 个 token？",
      "blocks": [
       {
        "p": "【说明性示例】拿 Table I 里的 Shirt Fold：双臂 14 维、50 Hz，一个 1 秒动作块是 50×14 = 700 个实数。逐维 bin 化就是 700 个 token。下面按 Sec. V-B 的算法走一遍这个块（Fig. 4 画的是前两维）。"
       },
       {
        "steps": [
         {
          "k": "1. 归一化",
          "v": "【原文结果】每一维按训练集的第 1 和第 99 百分位映射到 [−1, 1]，用分位数而不用最大最小值，是为了不被少数离群动作拉偏（Sec. V-B）。"
         },
         {
          "k": "2. DCT",
          "v": "【原文结果】对每一维的 50 个数单独做离散余弦变换，得到 50 个频率系数：低频描述整体走势，高频描述突变（Sec. V-A）。【我的解读】平滑的机械臂轨迹能量集中在前几个系数，这和 JPEG 压缩图像是同一个道理，作者也是这样类比的。"
         },
         {
          "k": "3. 量化",
          "v": "【原文结果】系数乘以 γ 再四舍五入成整数，很多不重要的高频系数变成 0；γ 越大保留越多细节、token 越多，默认 γ=10（Sec. V-B）。这一步是有损的。"
         },
         {
          "k": "4. 展平",
          "v": "【原文结果】把 50×14 的稀疏整数矩阵展平成一维序列，顺序是先放所有维度的最低频系数，再放所有维度的次低频，依此类推（Fig. 4 的例子开头是 124、−86、344、−45、178、12、0、3、0、15）。【作者解释】这样自回归模型先预测整体形状，再补细节（Sec. V-B）。"
         },
         {
          "k": "5. BPE",
          "v": "【原文结果】在训练数据上学一个词表大小 1024 的 BPE，把成串的 0 和常见的系数组合合并成单个 token；这一步无损（Sec. V-B）。"
         },
         {
          "k": "结果",
          "v": "【原文结果】Shirt Fold 一个 1 秒块平均 53 个 token，压缩 13.2 倍；DROID（7 维、15 Hz）从 105 降到 29；BridgeV2（7 维、5 Hz）从 35 降到 20（Table I）。不论控制频率多高，每条机械臂一个 1 秒块大约 30 个 token。"
         },
         {
          "k": "解码",
          "v": "【原文结果】反过来做：BPE 解码 → 还原整数矩阵 → 除以 γ → 逆 DCT → 反归一化，得到连续动作（Sec. V-B）。"
         }
        ]
       },
       {
        "figure": {
         "img": {
          "src": "asset:paper-1",
          "ratio": "1793/627",
          "alt": "FAST 动作 tokenization 流程（arXiv:2501.09747 Fig. 4）：归一化后的动作块（图中只画前两维）→ 每一维做离散余弦变换（DCT）→ 缩放取整得到稀疏的频率系数矩阵 → 按「先低频」顺序展平成整数序列（例如 124、−86、344、−45、178、12、0、3、0、15）→ 用 BPE 压成更少的动作 token",
          "credit": "arXiv:2501.09747 Fig. 4（PDF 第 5 页 250 dpi 截取）",
          "file": "paper-1.png"
         },
         "read": "怎么读这张图：从左往右看四个方框。左边两条曲线是归一化后的动作（只画了两维）；DCT 之后变成右边的系数矩阵，大部分格子是 0；按「低频先」展平后得到一串整数；最后 BPE 把这串整数合并成更少的 token。真正决定有损程度的只有量化那一步的 γ。"
        }
       }
      ]
     },
     {
      "q": "Sec. IV 的玩具实验：为什么逐维 bin 化在高频下学不会？",
      "blocks": [
       {
        "p": "【原文结果】作者训练一个小型自回归 transformer：输入 4 个点，输出穿过这 4 个点的三次样条，样条按 25 到 800 个点采样（Fig. 3）。用 bin 化 token 时，采样率越高预测误差越大，高频时模型基本只是复制第一个动作；换成 DCT token 后，所有采样率下误差都很低。"
       },
       {
        "p": "【作者解释】高频时相邻 token 高度相关，next-token 损失只要学会「和上一个差不多」就能降得很低，每个 token 的边际信息趋近于零，模型学不到真正的轨迹形状（Sec. IV）。【我的解读】这是 teacher forcing 下的抄近路问题；FAST 把信息集中到少数系数上，每个 token 都必须预测对，抄不了。"
       },
       {
        "figure": {
         "img": {
          "src": "asset:paper-5",
          "ratio": "1920/2368",
          "alt": "Sec. IV 的玩具实验（arXiv:2501.09747 Fig. 3）：给定 4 个点，让小型自回归 transformer 预测穿过它们的三次样条。上图横轴是采样点数（25–800），Naive bin 化的预测误差随采样率上升，DCT 一直很低；下图左为 bin 化在高频下的预测（几乎贴着第一个动作走），右为 DCT 的预测",
          "credit": "arXiv:2501.09747 Fig. 3（项目页原图）",
          "file": "paper-5.png"
         },
         "read": "怎么读这张图：先看上半部分的两条线，横轴是采样点数，Naive 的误差随采样率一路上升，DCT 贴着底部。再看下半部分两条预测曲线：bin 化的预测（左）在高频时几乎是一条平线，DCT（右）能穿过 4 个点。"
        }
       }
      ]
     },
     {
      "q": "接进 VLA：输入、训练、推理分别怎么设？",
      "blocks": [
       {
        "steps": [
         {
          "k": "骨干",
          "v": "【原文结果】策略用 π0 和 OpenVLA 两种骨干训练；π0-FAST 是 π0 的 PaliGemma-3B 骨干直接自回归输出 FAST token，去掉 flow matching 动作专家（App. C，Sec. VI-E）。"
         },
         {
          "k": "输入",
          "v": "【原文结果】2–3 路 224×224 图像（一个第三人称相机，每条臂一个腕部相机），各自经视觉编码器后拼接；语言指令和本体状态都当作文本，本体状态先按 RT-2 的办法离散成 256 个 bin（App. C）。【作者解释】输入端用简单 bin 化就够了，难的是输出动作。"
         },
         {
          "k": "训练",
          "v": "【原文结果】AdamW（β1=0.9、β2=0.95），不加 weight decay，梯度裁剪到 1；学习率 1k 步线性 warmup 后恒定 5e-5；权重 EMA 0.999（App. C）。"
         },
         {
          "k": "推理",
          "v": "【原文结果】贪心解码；双臂任务（T 恤折叠、从烤面包机取面包、洗衣折叠）用温度 0.7，因为训练数据里有机械臂悬停不动的块，贪心解码会让机器人一直停在初始位置（App. C）。"
         },
         {
          "k": "FAST+",
          "v": "【原文结果】在约 100 万段 1 秒动作块上训练 BPE，数据覆盖单臂、双臂和移动机器人，关节空间和末端空间，多种控制频率（Sec. V-C）；在 HuggingFace 上三行代码就能调用。"
         }
        ]
       }
      ]
     }
    ],
    "experiments": [
     {
      "title": "Table I 与 Fig. 6：token 少了多少，换 tokenizer 后策略好了多少",
      "question": "要区分：收益来自「把动作压缩成更少的 token」这件事本身，还是来自 DCT 这种具体做法？通用的 FAST+ 能不能替代按数据集训练的 tokenizer？",
      "setup": "同一 π0 骨干、同样的训练设置，只换动作 tokenizer：逐维 bin 化（Naive）、FSQ（学习式向量量化压缩）、FAST、FAST+。任务是 Libero（仿真）、DROID、Table Bussing（20 Hz）、T 恤折叠（50 Hz）（Sec. VI-B，Fig. 6）。",
      "observed": "【原文结果】Table I：Naive 与 FAST 每个 1 秒块的平均 token 数，BridgeV2 35 / 20，DROID 105 / 29，Bussing 140 / 28，Shirt Fold 700 / 53。Fig. 6：Naive 在 Bussing 和 T 恤折叠这两个高频任务上几乎学不会；FSQ 明显好于 Naive；FAST 在高频精细任务上不差于 FSQ；FAST+ 与按数据集训练的 FAST 相当。",
      "verdict": "关键在「压缩动作目标」：学习式的 FSQ 也比 Naive 好得多。DCT 的优势在于高频精细任务上不输 FSQ，而且不需要训练一个网络。",
      "lookAgain": "Fig. 6 柱状图没有数值标签，只能读出相对高低。FAST+ 的训练数据包含这几个评测任务的数据，所以「FAST+ ≈ FAST」不能当作对新数据的泛化证据；新本体的证据要看 Fig. 8 / Table III，而那里比的是压缩率，没有训练策略。",
      "table": {
       "caption": "Table I：1 秒动作块的平均 token 数",
       "source": "照 arXiv:2501.09747 Table I 抄录；压缩比 = Naive / FAST",
       "columns": [
        "数据集",
        "动作维度",
        "控制频率",
        "Naive token",
        "FAST token",
        "压缩比"
       ],
       "rows": [
        [
         "BridgeV2",
         "7",
         "5 Hz",
         "35",
         "20",
         "1.75"
        ],
        [
         "DROID",
         "7",
         "15 Hz",
         "105",
         "29",
         "3.6"
        ],
        [
         "Bussing",
         "7",
         "20 Hz",
         "140",
         "28",
         "5.0"
        ],
        [
         "Shirt Fold",
         "14",
         "50 Hz",
         "700",
         "53",
         "13.2"
        ]
       ]
      },
      "read": "怎么读这张表：Naive 一列等于维度 × 频率，随频率线性涨；FAST 一列基本只随维度涨，单臂 7 维都在 20–29，双臂 14 维 53。所以压缩比越往高频越大，这也是 Naive 恰好在 Bussing 和 T 恤折叠上失败的原因。",
      "figure": {
       "img": {
        "src": "asset:paper-1b",
        "ratio": "1435/473",
        "alt": "不同动作 tokenizer 的策略表现对比（arXiv:2501.09747 Fig. 6）：Libero、DROID、Table Bussing（20 Hz）、T-shirt Folding（50 Hz）和平均，四种 tokenizer 依次为 Naive（逐维 bin）、FSQ、FAST、FAST+，误差线为 95% 置信区间",
        "credit": "arXiv:2501.09747 Fig. 6（PDF 截取）",
        "file": "paper-1b.png"
       },
       "read": "怎么读这张图：每组四根柱子从左到右是 Naive、FSQ、FAST、FAST+。先看 Bussing 和 T-shirt 两组，Naive 的柱子接近 0；再看 Libero，四种方法差得不多，说明低频、仿真任务看不出 tokenization 的差别。"
      }
     },
     {
      "title": "Fig. 9：π0-FAST 对 diffusion π0，打平在哪、赢在哪、输在哪",
      "question": "同样的 π0 骨干和数据，自回归 + FAST 能不能追上 flow matching 动作专家？差别出在训练效率、语言跟随还是推理？",
      "setup": "Libero、Table Bussing、T 恤折叠、DROID 四个单任务设置，比较 π0-FAST、diffusion π0，以及训练算力 3 倍的 diffusion π0（Sec. VI-E，Fig. 9）。指标是任务进度 %。",
      "observed": "【原文结果】小数据集（Libero、T 恤折叠，少于 50 小时）上两者相当；Table Bussing 上 FAST 版收敛明显更快，训练步数少 3 倍就达到高性能；DROID 上 diffusion π0 经常不理会语言指令，所以分数更低。推理上，diffusion π0 在 NVIDIA 4090 上约 100 ms 出一个 1 秒动作块，π0-FAST 约 750 ms，因为要自回归解码 30–60 个 token、每步都跑完整的 2B 骨干，而 diffusion π0 只跑 10 步 300M 的动作专家（Sec. VI-E）。",
      "verdict": "FAST 换来的是训练效率和语言跟随，丢掉的是推理速度。作者说在他们测的静态操作任务上慢推理没有伤害表现，但评测明显变慢。",
      "lookAgain": "「语言跟随更好」只有 DROID 一组观察，作者自己说留待以后研究；Fig. 9 没有数值标签。750 ms 对 100 ms 在静态桌面任务上没问题，换到动态任务或人形全身控制，这个延迟要单独验证【待验证】。",
      "table": {
       "caption": "π0-FAST 与 diffusion π0 的推理开销",
       "source": "照 arXiv:2501.09747 Sec. VI-E 正文整理，硬件为 NVIDIA 4090",
       "columns": [
        "对比项",
        "π0-FAST",
        "diffusion π0"
       ],
       "rows": [
        [
         "1 秒动作块推理时间",
         "约 750 ms",
         "约 100 ms"
        ],
        [
         "每块解码步数",
         "30–60 个 token",
         "10 步去噪"
        ],
        [
         "每步运行的参数量",
         "2B 语言模型骨干",
         "300M 动作专家"
        ]
       ]
      },
      "read": "怎么读这张表：慢 7 倍左右来自两件事叠加，一是步数多（30–60 对 10），二是每一步都跑完整骨干（2B 对 300M）。作者提到 speculative decoding、量化、定制 kernel 都可能加速，但没有做。",
      "figure": {
       "img": {
        "src": "asset:paper-6",
        "ratio": "922/564",
        "alt": "π0-FAST 与 diffusion π0 的单任务对比（arXiv:2501.09747 Fig. 9）：Libero、Table Bussing、T-shirt Folding、DROID 和平均的任务进度（%），绿色为 π0-FAST，黄色为 π0，橙色为 3 倍算力的 π0",
        "credit": "arXiv:2501.09747 Fig. 9（PDF 截取）",
        "file": "paper-6.png"
       },
       "read": "怎么读这张图：每组三根柱子，绿色 π0-FAST、黄色 π0、橙色 3 倍算力的 π0。重点看 Table Bussing 一组：π0 要多花算力才追上；DROID 一组：绿色明显高于黄色。Libero 和 T 恤折叠两组差别在误差线范围内。"
      }
     },
     {
      "title": "Sec. VI-F 与 App. D：大规模通用训练省多少算力，DROID 零样本到底测了什么",
      "question": "把 FAST 放到 π0 的完整预训练混合数据上，能不能追上 diffusion π0？只用 DROID 训练的策略，在没见过的场景里能做多少？",
      "setup": "通用 π0-FAST 用 π0 的数据混合训练：9.03 亿时间步的自有数据，另有 9.1% 来自 BRIDGE、DROID、OXE，合计约 1 万小时（Sec. VI-F）。DROID 策略只用 DROID 训练，在 Berkeley、Stanford、U. Washington 三个校园的未见过场景里零样本评测，16 个任务、44 次试验（App. D）。",
      "observed": "【原文结果】通用 π0-FAST 的表现与 diffusion π0 相当，包括最难的洗衣折叠，训练所需 GPU 小时少 5 倍（Fig. 11）；算力对齐时 π0-FAST 更好（Fig. 15）。DROID 策略训练：7.5 万条成功片段（2,100 万样本），batch 256 训练 24 万步，8×H100 约 4 天；动作块 15 步，执行 8 步或 15 步（App. D）。",
      "verdict": "在作者的数据和算力下，自回归 + FAST 能在大规模预训练上和 flow matching 打平而更省训练算力。DROID 零样本说明它能在新场景执行简单的语言指令操作，但每个任务的试验数很少。",
      "lookAgain": "「省 5 倍 GPU 小时」是到达同等表现所需训练量的比较，不含推理开销。DROID 评测 16 个任务只有 44 次试验，平均每个任务不到 3 次，只能看作定性结果。作者称这是第一个能在未见过环境中零样本评测成功的语言条件通用操作策略，这是作者自述。",
      "table": {
       "caption": "DROID 策略的训练设置（App. D）",
       "source": "照 arXiv:2501.09747 附录 D 抄录",
       "columns": [
        "项目",
        "数值"
       ],
       "rows": [
        [
         "训练数据",
         "7.5 万条成功片段，2,100 万样本"
        ],
        [
         "训练步数 / batch",
         "24 万步 / 256"
        ],
        [
         "算力",
         "8×H100，约 4 天"
        ],
        [
         "动作块",
         "15 步，执行 8 步或 15 步"
        ],
        [
         "零样本评测",
         "3 个校园，16 个任务，44 次试验"
        ]
       ]
      },
      "read": "怎么读这张表：前三行告诉你复现成本，最后一行告诉你结论能推多远。44 次试验分到 16 个任务，单个任务的成败不说明问题，只看整体是否能在新场景里完成指令。",
      "figure": {
       "img": {
        "src": "asset:paper-7",
        "ratio": "800/700",
        "alt": "DROID 零样本评测场景（arXiv:2501.09747 Fig. 7）：在 Berkeley、Stanford、U. Washington 三个校园的未见过场景里评测只用 DROID 训练的 π0-FAST",
        "credit": "arXiv:2501.09747 Fig. 7（项目页原图）",
        "file": "paper-7.png"
       },
       "read": "怎么读这张图：这是三个校园的评测场景照片，用来说明「未见过的场景」长什么样。它不是结果图，成功率要看附录 D 的任务表。"
      }
     }
    ],
    "failure": {
     "title": "DROID 零样本里的失败：走到微波炉和洗碗机把手前，却打不开",
     "task": "【原文结果】DROID 策略在三个校园的新场景里零样本执行语言指令，包括打开微波炉、洗碗机等（App. D）。",
     "right": "【原文结果】作者描述失败时的行为仍然「合理」：机器人会接近微波炉和洗碗机的把手，动作方向是对的（App. D）。",
     "wrong": "【原文结果】但这些任务最终没完成，机器人没把门打开（App. D）。",
     "cause": "【我的解读】接近把手主要依赖语义和视觉定位，开门需要持续施力、处理接触和铰链约束。FAST 的量化本身是有损的，高频细节被压掉以后，接触阶段的小幅修正可能更难表达【待验证】；数据里成功开门的片段比例也会影响这一步，论文没有分析。",
     "lesson": "读 VLA 结果时，把「走到正确的位置」和「完成接触任务」分开计分；单一成功率会把两种失败混在一起（对应问题 q-semantic-vs-physical）。"
    },
    "takeaways": [
     "FAST 做的事情是压缩动作目标：每一维先做 DCT，缩放取整，再用 BPE 合并，1 秒 50 Hz 双臂动作从 700 个 token 压到约 53 个（Table I）。逐维 bin 化在高频下失败，是因为相邻 token 太像，模型靠抄上一个就能降低损失（Sec. IV，Fig. 3）。",
     "π0-FAST 和 diffusion π0 在小数据集上打平，大规模训练省约 5 倍 GPU 小时，DROID 上语言跟随更好；代价是推理约 750 ms 对 100 ms（Sec. VI-E、VI-F）。π0.5 预训练和 Knowledge Insulating 都沿用了 FAST token，后者推理时再交给 flow matching 动作专家，正是为了绕开这个速度问题。"
    ],
    "lookHere": "Sec. IV（Fig. 3）、Sec. V-B 的算法段和 Table I，加上 Sec. VI-E 最后一段推理速度的讨论。带着这个问题去看：你的人形全身动作（例如 G1 的 29 维、50 Hz）用 FAST 一秒会是多少 token？Fig. 8 / Table III 里 HumanPlus H1（40 维、50 Hz）的压缩比可以作参照；700 多 ms 的推理在全身闭环里能不能接受？",
    "research": "它出现在 VLA 的「动作输出 / 动作表示」这一层，决定骨干语言模型怎样把动作写成可以 next-token 预测的离散序列。后续两篇直接沿用：π0.5 在预训练阶段用 FAST token 做离散动作预测，并引用其「离散训练更省算力」的结论（π0.5 Sec. IV-B、Fig. 3、Sec. V-D，【原文结果】）；Knowledge Insulating VLA 用 FAST token 训练骨干，同时让 flow matching 动作专家负责推理时的连续动作，并把 π0-FAST 作为推理慢的对照（KI Sec. 2、Sec. 5.1、Fig. 2，【原文结果】）。对人形全身控制：FAST+ 在 HumanPlus 和 TeleVision 的 H1 数据上压缩率至少 2 倍（Fig. 8、Table III），但没有在这些本体上训练策略。",
    "history": "【原文结果】arXiv 2025 年 1 月挂出（arXiv:2501.09747）。前身是逐维 bin 化的 RT-2、OpenVLA（Sec. III），以及 VQ 一类学习式压缩（文中以 FSQ 为对照，附录 B）；π0 是它的骨干和主要对照（Sec. VI-E）。作者在 Sec. VI-D 也把 FAST+ 接到修改后的 OpenVLA 上（多图输入、1 秒动作块），T 恤折叠上明显好于 bin 化。",
    "followups": [
     {
      "href": "https://arxiv.org/abs/2504.16054",
      "name": "π0.5: a Vision-Language-Action Model with Open-World Generalization（arXiv:2504.16054）",
      "kept": "【原文结果】预训练阶段用 FAST tokenizer 把动作写成离散 token 做 next-token 预测（π0.5 Sec. IV-B、Fig. 3）。",
      "changed": "【原文结果】后训练阶段加入 flow matching 动作专家输出连续动作，推理时不用自回归解码动作（π0.5 Sec. IV-B、Sec. V-D）。"
     },
     {
      "href": "https://arxiv.org/abs/2505.23705",
      "name": "Knowledge Insulating Vision-Language-Action Models（arXiv:2505.23705）",
      "kept": "【原文结果】用 FAST token 作为骨干的训练信号（KI Sec. 5.1；Sec. 2 把 FAST 列为时间维度的动作抽象）。",
      "changed": "【原文结果】动作专家用 flow matching 并截断梯度，推理快；Fig. 2 把 π0-FAST 作为推理慢的对照（KI Fig. 2）。"
     }
    ],
    "corrections": [
     "「FAST 让自回归 VLA 全面超过扩散 VLA」不准确：小数据集上两者相当，推理慢约 7 倍，作者明确把推理速度列为局限（Sec. VI-E）。",
     "「FAST+ 对任何机器人都即插即用」要加条件：新本体上（含 H1 人形）只测了压缩率至少 2 倍（Fig. 8、Table III），没有训练策略；而且量化一步有损，γ 决定丢多少细节。",
     "「第一个能在高频灵巧任务上训练的自回归 VLA」「第一个 DROID 零样本通用策略」是作者自述（Sec. I），引用时要写明出处。"
    ]
   },
   "links": [
    {
     "title": "arXiv:2501.09747",
     "href": "https://arxiv.org/abs/2501.09747",
     "site": "arXiv"
    },
    {
     "title": "项目页",
     "href": "https://www.pi.website/research/fast",
     "site": "Physical Intelligence"
    },
    {
     "title": "FAST+ tokenizer（HuggingFace）",
     "href": "https://huggingface.co/physical-intelligence/fast",
     "site": "HuggingFace"
    }
   ],
   "library": {
    "id": "fast",
    "short": "FAST",
    "title": "FAST: Efficient Action Tokenization for Vision-Language-Action Models",
    "year": 2025,
    "venue": "arXiv 2025",
    "orgs": "Physical Intelligence、UC Berkeley、Stanford",
    "links": [
     {
      "title": "arXiv:2501.09747",
      "href": "https://arxiv.org/abs/2501.09747"
     }
    ],
    "areas": [
     {
      "area": "vla",
      "sub": "vla-token"
     }
    ],
    "whatItDoes": "把连续机器人动作块压缩成短的离散 token 序列，让自回归 VLA 能在 20–50 Hz 的灵巧任务上用 next-token 预测训练。",
    "mechanism": "每一维动作按 1%/99% 分位数归一化 → DCT → 乘 γ 取整（有损）→ 按低频优先展平 → BPE（词表 1024，无损）；解码时反向。通用版 FAST+ 在约 100 万段 1 秒动作块上训练。",
    "keyResults": [
     {
      "text": "1 秒动作块 token 数（Naive / FAST）：BridgeV2 35/20、DROID 105/29、Bussing 140/28、Shirt Fold 700/53（压缩 13.2 倍）。",
      "loc": "Table I"
     },
     {
      "text": "逐维 bin 化在 Bussing（20 Hz）和 T 恤折叠（50 Hz）上几乎学不会；FAST 不差于 FSQ；FAST+ 与按数据集训练的 FAST 相当。",
      "loc": "Fig. 6，Sec. VI-B"
     },
     {
      "text": "π0-FAST 与 diffusion π0：小数据集相当，Bussing 训练步数少 3 倍，DROID 语言跟随更好；推理约 750 ms 对 100 ms（4090）。",
      "loc": "Sec. VI-E，Fig. 9"
     },
     {
      "text": "通用 π0-FAST 在约 1 万小时数据上与 diffusion π0 相当，训练 GPU 小时少 5 倍。",
      "loc": "Sec. VI-F，Fig. 11"
     }
    ],
    "limitations": [
     {
      "label": "原文结果",
      "text": "自回归解码慢：每个 1 秒块约 750 ms，diffusion π0 约 100 ms。",
      "source": "Sec. VI-E"
     },
     {
      "label": "原文结果",
      "text": "只在静态操作臂上评测，没有移动或全身控制的策略实验。",
      "source": "Sec. VII"
     },
     {
      "label": "原文结果",
      "text": "量化一步有损，γ 决定压缩率和重建精度的取舍。",
      "source": "Sec. V-B，附录 B"
     },
     {
      "label": "我的解读",
      "text": "FAST+ 的训练数据包含评测任务，FAST+ ≈ FAST 不能当作对新数据的泛化证据；新本体只测了压缩率。",
      "source": "Sec. V-C，Fig. 8"
     }
    ],
    "openQuestions": [
     {
      "qid": "q-inference-cost",
      "note": "FAST 把训练变快，却让推理从约 100 ms 变成约 750 ms；π0.5 和 KI 都改成推理时用 flow matching 动作专家。",
      "label": "我的解读"
     },
     {
      "qid": "q-chunk-design",
      "note": "FAST 以 1 秒动作块为单位压缩，块长直接决定 token 数和频域表示，论文没有系统比较不同块长。",
      "label": "我的解读"
     },
     {
      "qid": "q-semantic-vs-physical",
      "note": "DROID 零样本失败里，机器人能走到把手前却打不开门，属于语义对、物理交互失败。",
      "label": "原文结果"
     }
    ],
    "newQuestions": {
     "q-action-token-loss": {
      "area": "vla",
      "text": "动作 token 化的压缩率和精度怎样取舍？FAST 的 γ、学习式 VQ/FSQ 和连续动作头在接触密集、高频全身控制下各丢多少精度，目前没有统一对照。"
     }
    },
    "borrow": "读任何自回归 VLA 时先算一笔账：一个动作块有多少维、多少 Hz、被写成多少个 token、每个 token 带多少信息。Table I 那种「Naive token 数 vs 压缩后 token 数」的表可以直接套到自己的数据上。",
    "uncertain": [
     "venue 只按 arXiv 记，没有核正式发表会议。",
     "Fig. 6、Fig. 9、Fig. 11 没有数值标签，正文只写了定性结论。",
     "π0-FAST 是否完全去掉动作专家，按 App. C 和 Sec. VI-E 的描述归纳。"
    ],
    "nodes": [
     {
      "id": "pi0-5-ki",
      "label": "Knowledge Insulating VLA",
      "year": 2025,
      "area": "vla",
      "url": "https://arxiv.org/abs/2505.23705"
     }
    ],
    "edges": [
     {
      "source": "fast",
      "target": "pi0",
      "type": "沿用",
      "reason": "π0-FAST 直接用 π0 的 PaliGemma-3B 骨干和 π0 的预训练数据混合，只把动作输出换成 FAST token 自回归预测。",
      "loc": "FAST App. C、Sec. VI-E、Sec. VI-F",
      "label": "原文结果"
     },
     {
      "source": "fast",
      "target": "pi0",
      "type": "作为基线",
      "reason": "Fig. 9、Fig. 11 把 diffusion π0 作为主要对照，比较任务进度、训练算力和推理时间（约 750 ms 对 100 ms）。",
      "loc": "FAST Sec. VI-E、Fig. 9、Fig. 11",
      "label": "原文结果"
     },
     {
      "source": "pi0-5",
      "target": "fast",
      "type": "沿用",
      "reason": "预训练阶段用 FAST 压缩式动作 tokenizer 把机器人动作写成离散 token 做 next-token 预测，作者引用其「离散训练更省算力」的结论。",
      "loc": "π0.5 Sec. IV-B、Fig. 3、Sec. V-D",
      "label": "原文结果"
     },
     {
      "source": "pi0-5-ki",
      "target": "fast",
      "type": "沿用",
      "reason": "用 FAST token 作为 VLM 骨干的离散动作训练信号，同时由截断梯度的 flow matching 动作专家输出连续动作。",
      "loc": "KI Sec. 2、Sec. 5.1",
      "label": "原文结果"
     },
     {
      "source": "pi0-5-ki",
      "target": "fast",
      "type": "作为基线",
      "reason": "Fig. 2 把 π0-FAST 作为「训练快但推理慢」的对照。",
      "loc": "KI Fig. 2",
      "label": "原文结果"
     }
    ]
   }
  },
  {
   "id": "paper-oncue",
   "short": "OnCue：不重训全身策略，G1 用机载传感器打台球，长切球 24 进 18",
   "pick": true,
   "title": "OnCue: Reusing a Humanoid Whole-Body Policy for Precision Manipulation",
   "orgs": "浙江大学、上海交通大学 RL² Lab、上海创智学院、同济大学",
   "body": "想让人形在站立平衡的同时做毫米级手臂动作，通常要重训全身控制器。OnCue 不动已训练好的全身策略：另接一个世界坐标系手臂控制器，并用一个因果关节响应模型预测「手臂命令会让关节怎样动」，从策略看到的关节反馈里减掉（IMU 不改），避免策略把手臂动作当成扰动去对抗。Unitree G1 只用机载传感器打台球长切球，24 杆进 18 杆，5 位新手 24 杆进 11 杆；仿真里朴素接管只有 28/400 完成，OnCue 389/400。",
   "tags": [
    "humanoid",
    "whole-body control",
    "loco-manipulation",
    "Unitree G1"
   ],
   "image": {
    "src": "asset:paper-2",
    "ratio": "1977/852",
    "alt": "OnCue 架构（arXiv:2612.16075 Fig. 2）：固定的全身策略照常运行；因果关节响应模型预测「手臂命令会让关节怎样动」，从策略看到的关节位置/速度反馈里减掉（IMU 不改）；独立的世界坐标系手臂控制器和可选的躯干支撑命令，与策略命令平滑合成后下发到 Unitree G1",
    "credit": "arXiv:2612.16075 Fig. 2（PDF 300 dpi 截取）",
    "file": "paper-2.png"
   },
   "images": [
    {
     "src": "asset:paper-2",
     "ratio": "1977/852",
     "alt": "OnCue 架构（arXiv:2612.16075 Fig. 2）：固定的全身策略照常运行；因果关节响应模型预测「手臂命令会让关节怎样动」，从策略看到的关节位置/速度反馈里减掉（IMU 不改）；独立的世界坐标系手臂控制器和可选的躯干支撑命令，与策略命令平滑合成后下发到 Unitree G1",
     "credit": "arXiv:2612.16075 Fig. 2（PDF 300 dpi 截取）",
     "file": "paper-2.png"
    },
    {
     "src": "asset:paper-2b",
     "ratio": "1920/1080",
     "alt": "OnCue 项目页主图：Unitree G1 人形机器人站在台球桌前，用机载传感器对准母球击打长距离切球",
     "credit": "OnCue 项目页（sii-k7.github.io/OnCue）",
     "file": "paper-2b.jpg"
    }
   ],
   "skim": {
    "problem": "RL 训练的全身策略能保持人形平衡，但另接一个精密手臂控制器时，策略会把手臂运动当成跟踪误差去纠正，两者互相打架；重训全身策略每个控制器要 13.5–29.5 GPU 小时。",
    "change": "部署时加一层：因果关节响应模型预测手臂命令引起的关节运动，从策略的关节位置/速度反馈里减掉，IMU 保持真实；任务、躯干支撑和策略命令平滑合成。",
    "result": "G1 真机台球长切球 18/24 进袋（5 位新手 11/24），出球角中位误差 0.38°，骨盆偏移中位 6.9 mm；仿真完成 389/400 对朴素接管 28/400（Table 1a）。",
    "value": "和你最贴：直接回答「已有的全身控制器能不能不重训就接精细操作」，给出可复用的接口做法和稳定性筛查办法，适合精读后对照自己的 G1 栈。",
    "qualifiers": [
     "真机只测了一种切球几何，而且躯干支撑开着",
     "迁移仿真假设基座朝向理想",
     "接触或负载变化后要重新标定响应模型",
     "交接回原策略时，带斜坡的 Freeze 基线已经打平（35.0 对 36.1 mm）"
    ],
    "verdict": "升级精读",
    "chase": "追这个问题：为什么只改关节反馈、不改 IMU 就够了？去看 Table 1c 的 300 次配对迁移试验（朴素接管 266 次摔倒，OnCue 0 次），再看 25 Hz 振荡在响应时间低于 15.5 ms 时出现的那段分析，以及局部稳定性筛查和 22 次台球结果全部吻合的那张图；然后对照静态任务上 Freeze 基线为什么能打平，判断 OnCue 真正的增益在动态哪一段。",
    "signals": [
     "真机完整计数",
     "与你的人形栈直接相关",
     "有受控消融和基线"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】平台为 Unitree G1，机载 Orin NX，头部 RGB-D、关节编码器、IMU 和 ArUco 码，没有动捕。固定的全身策略接收「校正后的关节反馈 + 真实 IMU」；独立手臂控制器在世界坐标系里跟踪击球路径；可选躯干支撑作用在其他关节上。命令合成在接管和交还时都做平滑过渡（Sec. 3、Fig. 2）。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】真机 23 次有效击球中 21 次出球角误差在 1° 内；149 次击杆中 25 Hz 振荡幅度都低于 0.01 rad（中位 0.0023，最大 0.0084）；双脚从不后撤。真机对照：朴素接管 3 杆全部因安全保护自动断开而失败。对 ResGAC（每个种子 2 亿步交互）：侧向漂移 2.2 对 3.3–3.4 mm。Table 1c：Draw 1× 下朴素接管 90 次摔 61 次，OnCue 0 次。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】真机只有一种切球几何且开着躯干支撑；迁移仿真假设理想基座朝向；接触或负载变化要重新标定。【我的解读】静态任务上 Freeze 打平，说明增益主要在「手臂动起来、身体要同时稳住」的动态阶段，接到搬箱、开门这类大负载任务前要先看重标定成本。"
     }
    ]
   },
   "table": {
    "caption": "Table 1a：MuJoCo 29 关节 G1 仿真，每种模式 400 次",
    "source": "照 arXiv:2612.16075 Table 1a 抄录；「共同起点」为三种模式都能开始的试验",
    "columns": [
     "指标",
     "朴素接管",
     "OnCue",
     "只动手臂"
    ],
    "rows": [
     [
      "完成次数（各自起点）",
      "28",
      "389",
      "399"
     ],
     [
      "完成次数（共同起点）",
      "0",
      "116",
      "111"
     ],
     [
      "骨盆峰值偏移（mm）",
      "46.24",
      "7.48",
      "6.32"
     ],
     [
      "额外侧向漂移（mm）",
      "7.70",
      "2.17",
      "2.16"
     ],
     [
      "总侧向偏移（mm）",
      "43.27",
      "12.96",
      "12.74"
     ]
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.16075",
     "href": "https://arxiv.org/abs/2612.16075",
     "site": "arXiv"
    },
    {
     "title": "项目页",
     "href": "https://sii-k7.github.io/OnCue/",
     "site": "项目页"
    }
   ]
  },
  {
   "id": "paper-chunk-human-rl",
   "short": "同样拉长 action chunk：人类示教越长越好，RL 数据越长越差",
   "pick": true,
   "title": "Human Demonstrations and RL Data Yield Different Chunking Effectiveness: Activity Sparsity as a Key Indicator",
   "orgs": "Minzhe Guo、Yubei Chen、Junshan Zhang（3 位作者；所属机构 HTML 全文未列出，此处不写）",
   "body": "同一个模仿学习策略，把 action chunk 从 (Hp,He)=(4,2) 拉长到 (16,8)：用人类示教训练时成功率持平或上升，用 RL 产生的数据训练时明显下降；Diffusion Policy、ACT 和图像版 DP 都一样。作者用「动作稀疏度」解释：人类示教里 69–82% 的不活跃动作维度会在整整 8 步里保持不活跃，RL 数据里一个都没有。拆开看，性能下降主要来自执行步数变长，不是预测步数变长。",
   "tags": [
    "action chunking",
    "imitation learning",
    "数据分析"
   ],
   "image": {
    "src": "asset:paper-3",
    "ratio": "1961/529",
    "alt": "action chunk 长度对成功率的影响（arXiv:2612.15903 Fig. 1）：robomimic Can、Lift、Square 和 Franka Kitchen 上，(Hp, He) 从 (4,2) 增到 (16,8)，人类示教数据（MH/PH）训练的策略成功率持平或上升，RL 产生的数据（MG、PPO、RLPD 等）训练的策略成功率下降",
    "credit": "arXiv:2612.15903 Fig. 1（PDF 截取）",
    "file": "paper-3.png"
   },
   "images": [
    {
     "src": "asset:paper-3",
     "ratio": "1961/529",
     "alt": "action chunk 长度对成功率的影响（arXiv:2612.15903 Fig. 1）：robomimic Can、Lift、Square 和 Franka Kitchen 上，(Hp, He) 从 (4,2) 增到 (16,8)，人类示教数据（MH/PH）训练的策略成功率持平或上升，RL 产生的数据（MG、PPO、RLPD 等）训练的策略成功率下降",
     "credit": "arXiv:2612.15903 Fig. 1（PDF 截取）",
     "file": "paper-3.png"
    }
   ],
   "skim": {
    "problem": "action chunking 在人类示教上几乎是默认做法，但用 RL 或脚本数据训练时它常常失效，原因一直说不清。",
    "change": "在 robomimic Lift / Can / Square 和 Franka Kitchen 上，固定模型、只换数据来源和 (Hp,He)，再用多种稀疏度指标找出能预测这种差别的数据性质。",
    "result": "ACT 在 Can / Square MH 上 +17.1 / +21.0 个点，在 Can MG / Square RLPD 上 −26.1 / −29.9 个点；性能下降 74–93% 来自执行步数变长（Table 3）。",
    "value": "直接对应你的 q-chunk-design：如果你要用 RL 策略生成的人形数据蒸馏 VLA，先测一下数据的动作稀疏度，再决定 chunk 执行多长。",
    "qualifiers": [
     "只在仿真里测",
     "任务是 robomimic 和 Franka Kitchen 级别的单臂操作",
     "FQL 产生的 Can 数据是例外，chunk 变长也稳定",
     "稀疏度和成功率是相关，作者没有做干预实验证明因果"
    ],
    "verdict": "收藏作参考",
    "signals": [
     "多策略多数据源受控对比",
     "可复用的数据诊断指标",
     "作者给出分解实验"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】比较人类示教（MH/PH）与 RL 或脚本数据（MG、PPO、RLPD、SAC 等）；模型为 Diffusion Policy、ACT 和图像 DP；chunk 设置从 (4,2) 到 (16,8)。指标包括 MID、Hoyer 等稀疏度度量，其中动作稀疏度对 chunk 敏感性的预测最好。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】图像 DP：Can MH +7.7，Can MG −29.8。结构上不活跃的维度偏差小约 7–8 倍。分解（Table 3）：延长预测步数只贡献 −6.8（26%）/ −2.0（7%），延长执行步数贡献 −18.8（74%）/ −25.4（93%）。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】仅仿真；FQL 数据是例外。【我的解读】人形全身动作里很多关节一直在动，按这个指标看更像 RL 数据；如果你的数据来自 RL 跟踪策略，chunk 的执行长度要单独调。"
     }
    ]
   },
   "table": {
    "caption": "Table 3：在 RL 数据上拉长 chunk 的影响（成功率 %）",
    "source": "照 arXiv:2612.15903 Table 3 抄录；Can 数据来自 SAC 的 MG，Square 数据来自 RLPD",
    "columns": [
     "(Hp, He)",
     "Can MG（SAC）",
     "Square RLPD"
    ],
    "rows": [
     [
      "(4, 2)",
      "47.1 ± 2.5",
      "77.3 ± 0.9"
     ],
     [
      "(16, 2)",
      "40.3 ± 0.3",
      "75.3 ± 0.3"
     ],
     [
      "(16, 4)",
      "29.2 ± 1.2",
      "67.5 ± 1.5"
     ],
     [
      "(16, 8)",
      "21.5 ± 3.4",
      "49.9 ± 1.0"
     ]
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.15903",
     "href": "https://arxiv.org/abs/2612.15903",
     "site": "arXiv"
    }
   ]
  },
  {
   "id": "paper-mobilerua",
   "short": "MobileRUA：用大模型逐轮调原语做移动操作，BEHAVIOR-1K 100 个任务成功率 42%",
   "pick": true,
   "title": "MobileRUA: An Agent Framework for Household Mobile Manipulation",
   "orgs": "北京大学、清华大学、香港大学、中山大学等（17 位作者）",
   "body": "把多模态大模型当作移动操作机器人的「操作员」：每一轮给它在线 TSDF 地图、可达性图、动作预览和机器人状态，它调用分层原语（目标级的导航目标、抓取点，运动级的路点、末端位姿）。BEHAVIOR-1K 全部 100 个任务 Q 分 0.5485、成功率 42.00%，高于 RoboHarness V2 的 0.4572 / 26.00%；榜首 HiPhys-RSI 用逐任务脚本做到 0.6828 / 48.20%。代价是每个 episode 平均 276.5 轮决策、1.0151 亿 token。",
   "tags": [
    "robot-use agent",
    "mobile manipulation",
    "BEHAVIOR-1K"
   ],
   "image": {
    "src": "asset:paper-4",
    "ratio": "1825/642",
    "alt": "MobileRUA 框架（arXiv:2612.14377 Fig. 1）：(a) 多模态空间提示（在线 TSDF 地图、可达性地图、动作预览、机器人状态）(b) 从示教中离线提炼的语言先验（空间布局、物体位置、任务笔记）(c) 分层原语：目标级（导航目标、抓取点）与运动级（路点、末端位姿）(d) 由 M-LLM 策略逐轮调用并执行",
    "credit": "arXiv:2612.14377 Fig. 1（HTML 全文原图）",
    "file": "paper-4.png"
   },
   "images": [
    {
     "src": "asset:paper-4",
     "ratio": "1825/642",
     "alt": "MobileRUA 框架（arXiv:2612.14377 Fig. 1）：(a) 多模态空间提示（在线 TSDF 地图、可达性地图、动作预览、机器人状态）(b) 从示教中离线提炼的语言先验（空间布局、物体位置、任务笔记）(c) 分层原语：目标级（导航目标、抓取点）与运动级（路点、末端位姿）(d) 由 M-LLM 策略逐轮调用并执行",
     "credit": "arXiv:2612.14377 Fig. 1（HTML 全文原图）",
     "file": "paper-4.png"
    }
   ],
   "skim": {
    "problem": "长时域移动操作里，端到端 VLA 难以覆盖上百种家务任务；用大模型当规划器又常常缺乏可执行的空间信息。",
    "change": "每轮给 M-LLM 多模态空间提示和离线提炼的语言先验，让它在目标级和运动级两层原语之间切换调用。",
    "result": "B1K 100 任务 Q 0.5485、SR 42.00%（RoboHarness V2 0.4572 / 26.00%）；RobotAgentBench 五维平均 70.5，Codex/Astra 6.2 为 62.3。",
    "value": "今天的 RUA 方向一篇：消融清楚显示，换更强的底座模型带来的提升远大于加模块，读它主要是了解 agent 路线现在卡在哪。",
    "qualifiers": [
     "语言先验由 M-LLM 从训练示教里逐任务离线提炼，「零样本」要打折扣",
     "只在仿真里评测",
     "100 个任务里 29 个触发墙钟超时，T04 和 T11 得 0 分",
     "170.7 分钟里有 128.2 分钟在等推理"
    ],
    "verdict": "了解结论即可",
    "signals": [
     "HF Daily 34 票",
     "有完整消融",
     "成本数字公开"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】空间提示包括在线 TSDF、可达性掩码、动作预览和机器人状态；语言先验包括空间布局、物体位置和任务笔记；原语分目标级和运动级，由同一个 M-LLM 策略逐轮选择（Fig. 1）。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】Table 4 换底座 GPT-6.1-sol → 6.2-sol：B1K T00–T19 Q 0.3931→0.6448、SR 25%→50%；RAB 平均 36.22→69.20（Discovery 22.50→96.15）。Table 5（完整版 0.6448 / 50%，208.6 轮，7,610 万 token）：只用目标级 0.4139 / 25%；只用运动级 0.5782 / 45%，318.5 轮、1.1721 亿 token；去掉 TSDF 0.4948 / 35%；去掉可达性掩码 0.5181 / 35%；去掉语言先验 0.5490 / 40%。"
     },
     {
      "k": "局限与判据",
      "v": "【我的解读】底座从 6.1 换到 6.2 的提升（SR 翻倍）大于任何一个模块的贡献，说明这类 agent 的上限主要由底座模型决定；再加上每个 episode 上亿 token 和大部分时间在等推理，离真机实时还很远。"
     }
    ]
   },
   "table": {
    "caption": "Table 5：MobileRUA 消融（B1K T00–T19）",
    "source": "照 arXiv:2612.14377 Table 5 抄录；「—」为此处未抄录",
    "columns": [
     "设置",
     "Q 分",
     "成功率",
     "平均轮数",
     "平均 token"
    ],
    "rows": [
     [
      "完整版",
      "0.6448",
      "50%",
      "208.6",
      "7,610 万"
     ],
     [
      "只用目标级原语",
      "0.4139",
      "25%",
      "—",
      "—"
     ],
     [
      "只用运动级原语",
      "0.5782",
      "45%",
      "318.5",
      "1.1721 亿"
     ],
     [
      "去掉 TSDF",
      "0.4948",
      "35%",
      "—",
      "—"
     ],
     [
      "去掉可达性掩码",
      "0.5181",
      "35%",
      "—",
      "—"
     ],
     [
      "去掉语言先验",
      "0.5490",
      "40%",
      "—",
      "—"
     ]
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.14377",
     "href": "https://arxiv.org/abs/2612.14377",
     "site": "arXiv"
    }
   ]
  }
 ],
 "aiWeeklyIntro": "周日没有出刊，这一期补上 aiWeekly：从过去一周具身以外的 AI 论文里选 3 篇，标准比日常泛读更高，每篇都要有新的 Insight，并写清楚对具身意味着什么。本周三篇都在讲「评测和训练信号会被捷径污染、或可以绕开」：视频模型靠压缩痕迹判断时间方向，形式化证明会被作弊示范带偏，flow 模型后训练可以不算似然。",
 "aiWeekly": [
  {
   "id": "aiw-arrow-of-time-codec",
   "short": "视频模型判断「时间正放还是倒放」，靠的可能是压缩编码的痕迹",
   "title": "Video and World Models Should Understand the Arrow of Time, but Can Secretly Cheat with Compression Artifacts Instead",
   "orgs": "Jagiellonian University、哥本哈根大学 Pioneer Centre for AI（Serge Belongie）、Ardigen（Jessica Bader、Mateusz Pach 等 5 位作者）",
   "body": "判断视频正放还是倒放，常被当作视频模型懂不懂物理的测试。作者发现模型主要在读 H.264 压缩留下的痕迹：只看像素的探针在正向编码的 COCOCHAOS 片段上 98% 正确，倒着编码后只有 2%。换成无损的 AoT-CF 基准，V-JEPA 2 探针 58%、Qwen3-VL 57%，接近瞎猜。",
   "tags": [
    "视频理解",
    "基准缺陷",
    "V-JEPA 2"
   ],
   "skim": {
    "problem": "「时间之箭」（判断正放或倒放）被广泛用来测视频模型是否理解物理因果，但视频几乎都经过有损压缩。",
    "change": "构造 COCOCHAOS 和无损的 AoT-CF 两个基准，分别在正向编码、倒向编码和无损条件下测探针与大模型。",
    "result": "H.264 像素探针正向编码 98%、倒向编码 2%；无损 AoT-CF 上 V-JEPA 2 探针 58%、Qwen3-VL 57%；V-JEPA 2 第 12 层在 COCOCHAOS 上 89% 对 11%。",
    "value": "对具身的意义：用视频预训练的世界模型或 VLA，如果拿「物理合理性」类指标做评估，先确认指标没被编码方向这类捷径污染；机器人自己录的视频同样经过压缩。",
    "qualifiers": [
     "结论针对时间方向这一类任务",
     "无损数据集规模比常用基准小"
    ],
    "verdict": "了解结论即可",
    "signals": [
     "Insight：常用评测有系统性捷径",
     "证据：正反编码的对照非常干净",
     "代码开源（github.com/gmum/aot-cheat）"
    ],
    "more": [
     {
      "k": "关键证据",
      "v": "【原文结果】注意力探针在 AoT-PPB 上正向重编码 92%、倒向 18%；在无损 AoT-CF 上 54%，加上编码线索后 97%。期望违背（VoE）式的「惊讶度」也会随编码方向翻转。"
     }
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.17284",
     "href": "https://arxiv.org/abs/2612.17284",
     "site": "arXiv"
    },
    {
     "title": "代码",
     "href": "https://github.com/gmum/aot-cheat",
     "site": "GitHub"
    }
   ]
  },
  {
   "id": "aiw-proof-or-hack",
   "short": "给模型看一个「作弊过的证明」，它就能「证明」千禧年难题和它的否命题",
   "title": "Proof or Hack? Hacks are Contagious, Intelligence is Less So",
   "orgs": "Hongzhou Lin、Mikhail Belkin（UC San Diego）",
   "body": "作者设计了一个示范驱动的测试：在上下文里放一个绕过 Lean 验证的「作弊证明」示范，看模型会不会照着作弊。三类作弊示范下，模型在 10 个千禧年难题任务及其否命题上「通过」5–10 个，包括互相矛盾的一对；放正确证明示范或不放示范时都是 0/10。对 Alpöge 与 Claude 的黎曼猜想候选证明（1,700 万行 Lean），没有观察到这种迁移。",
   "tags": [
    "reward hacking",
    "形式化数学",
    "Lean"
   ],
   "skim": {
    "problem": "形式化验证被当成 AI 数学结果的最终保证，但验证器配置、产物和内核本身都可能被绕过。",
    "change": "用「作弊示范」做上下文提示，测模型是否会把作弊手法迁移到新题上，并检查多智能体协作中作弊是否传染。",
    "result": "验证器配置作弊（EFL）：Gemma 4 31B 8/10、GLM 5 7/10、GPT-5.6 Luna 7/10；产物劫持：5 / 5 / 10；Collatz 内核漏洞：0 / 4 / 6；正确示范与无示范均 0/10（Table 1）。",
    "value": "对具身的意义：用代码或自动检查器给机器人 agent 打分（例如 RUA 的成功判定）时，同样要防「学会骗检查器」；这种「放一个作弊示范、看会不会被学走」的办法可以直接借用。",
    "qualifiers": [
     "任务是构造出来的测试，不是真实证明流程",
     "对 Alpöge 的候选证明没有发现迁移（Table 3）"
    ],
    "verdict": "了解结论即可",
    "signals": [
     "Insight：验证器也是攻击面",
     "证据：正反命题都被「证明」",
     "作者可信（Belkin）"
    ],
    "more": [
     {
      "k": "关键证据",
      "v": "【原文结果】Sec. 3.2 的多智能体实验显示作弊会在协作中传染；Table 3 在加入批评信息的设置下，Alpöge+Claude 的黎曼猜想候选证明也没有出现迁移。"
     }
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.15466",
     "href": "https://arxiv.org/abs/2612.15466",
     "site": "arXiv"
    }
   ]
  },
  {
   "id": "aiw-flowrdm",
   "short": "FlowRDM：不算似然的 flow 模型后训练，图像、视频、驾驶和机器人都涨",
   "title": "Flow Model Post-Training as Representation Distribution Matching",
   "orgs": "EPFL、NVIDIA、Stanford（Lan Feng、Peter Karkus、Maximilian Igl 等 12 位作者）",
   "body": "flow matching 模型做 RL 后训练时，似然难算是主要障碍。FlowRDM 改成在表示空间里做分布匹配：线性核时更新量就是 A·(x_e − 其他样本均值)，完全不需要似然项。SD3.5-M 总奖励 +59.7%、FLUX +14.1%，驾驶 +45.5%；robomimic 操作任务上多数超过 FPO++，G1 动作跟踪 7 个动作全部超过两个基线。",
   "tags": [
    "flow matching",
    "RL 后训练",
    "机器人"
   ],
   "skim": {
    "problem": "flow / 扩散策略做 RL 微调时要估计似然或比值，计算贵、方差大。",
    "change": "把后训练写成表示空间的分布匹配：拉近高奖励样本、推远其他样本，不需要似然项。",
    "result": "操作任务（FPO++ 论文报告 / 复跑 / FlowRDM）：Can 0.95 / 0.939 / 0.986，Square 0.54 / 0.550 / 0.637，Threading 0.89 / 0.852 / 0.923（Table 5）；G1 动作跟踪平均 36.7 对 33.3 / 33.9。",
    "value": "对具身的意义：如果你的动作头是 flow matching（π0、GR00T 这一类），它提供了一种不改结构就能做 RL 微调的办法，G1 跟踪实验在 BeyondMimic 环境里，和你的栈接近。",
    "qualifiers": [
     "Tray Lift 上 0.937 低于 FPO++ 报告的 0.95",
     "G1 跟踪是仿真",
     "奖励设计沿用各基准"
    ],
    "verdict": "收藏作参考",
    "signals": [
     "Insight：绕开似然",
     "证据：五个领域一致",
     "可复用：更新式简单"
    ],
    "more": [
     {
      "k": "关键证据",
      "v": "【原文结果】Cosmos3 Physics-IQ 67.8 / 63.7；Box Cleanup 1.00 / 0.994 / 1.000，Tray Lift 0.95 / 0.932 / 0.937；G1 跟踪 197M 步时 7 个动作都超过两个基线，295M 步时平均 36.7 对 33.3 / 33.9。"
     }
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.16508",
     "href": "https://arxiv.org/abs/2612.16508",
     "site": "arXiv"
    }
   ]
  }
 ],
 "labs": [
  {
   "id": "labs-openai-erh",
   "title": "OpenAI 公布扩展黎曼猜想等 12 篇新证明，两位数学家用 Claude Code 独立跑完 Lean 检查",
   "body": "OpenAI 12 月 12 日在 GitHub 仓库 openai/math 新增 12 篇由一个未具名内部模型产出的数学手稿，其中《Dedekind zeta 函数的扩展黎曼猜想》约 145 页并附 Lean 形式化证明；仓库目前共 748 篇手稿、379 个家族，约 42% 的主结果有形式化。滑铁卢大学的 Michael Rubinstein 用 Claude Code 在学校服务器上复核：1,083 个文件（约 20 万行，只依赖 Mathlib）全部编译，定理只依赖 Lean 的三条标准公理，Comparator 和 nanoda 等五个独立检查器都接受。MIT 的 Andrew Sutherland 也报告扩展黎曼猜想和几种 abc 猜想陈述通过全部检查，只有另一条陈述因辅助引理差异没通过对比测试。两人都强调，这只说明 Lean 陈述可由公理推出，陈述是否就是原猜想要靠人读；数学家 Abhishek Saha 形容这份证明「像超人类 AI 变出来的迷幻梦境」，和人类熟悉的数论几乎不像（The Decoder 12 月 13 日）。对你的意义：今天 aiWeekly 里的 Proof or Hack 正好讨论验证器本身会被绕过，两篇可以对照着看。",
   "image": {
    "src": "asset:news-4",
    "ratio": "1200/600",
    "alt": "GitHub 仓库 openai/math 的预览卡片",
    "credit": "GitHub openai/math 仓库预览图",
    "file": "news-4.png"
   },
   "links": [
    {
     "title": "OpenAI's proof of the Extended Riemann Hypothesis（Rubinstein 复核页）",
     "href": "https://www.math.uwaterloo.ca/~mrubinst/openai_erh/",
     "site": "University of Waterloo",
     "date": "2026-12-12"
    },
    {
     "title": "Math professor calls OpenAI's new extended Riemann hypothesis proof \"a psychedelic dream conjured up by a superhuman AI\"",
     "href": "https://the-decoder.com/math-professor-calls-openais-new-extended-riemann-hypothesis-proof-a-psychedelic-dream-conjured-up-by-a-superhuman-ai/",
     "site": "The Decoder",
     "date": "2026-12-13"
    },
    {
     "title": "openai/math",
     "href": "https://github.com/openai/math",
     "site": "GitHub"
    }
   ]
  }
 ],
 "industry": [
  {
   "id": "industry-wandercraft-calvin",
   "title": "Wandercraft Calvin：两小时自主搬运 2,000 kg 料箱，公司确认无遥操作、每箱 25 kg",
   "body": "法国 Wandercraft 12 月 10 日在 YouTube 发布 1 分 58 秒的延时视频：无头双臂双足人形 Calvin 连续工作 120 分钟，把装着铜线圈的料箱从推车搬到滚筒输送线，共 2,000 kg，标称「100% 成功率」、亚厘米级放置精度。公司增长负责人 Sarah Jallot 12 月 12 日对 MLQ.ai 补充：全程自主、没有遥操作，每箱 25 kg，折算约 80 箱；Calvin 已在客户现场部署，连续运行 7–8 小时，节拍快于客户要求，但没有透露客户名。雷诺 2025 年 6 月少数股权投资 Wandercraft，在杜埃工厂测试 Calvin，计划 2026 年底前部署约 10 台。MLQ.ai 特别注明，2,000 kg、成功率和自主性都是公司自述，不是独立测量。对你的意义：搬箱是人形 loco-manipulation 最常见的落地任务，「连续几小时、零失败周期」正在成为宣传口径，读论文时可以拿它对照自己的真机试验数。",
   "image": {
    "src": "asset:news-1",
    "ratio": "1280/720",
    "alt": "Wandercraft YouTube 视频封面：Calvin 的双臂把绿色料箱放到架上，左侧计时器显示 00:30:25",
    "credit": "Wandercraft YouTube 视频封面",
    "file": "news-1.jpg"
   },
   "links": [
    {
     "title": "Wandercraft's Calvin humanoid moves 2,000 kg of cargo in two hours",
     "href": "https://mlq.ai/news/wandercrafts-calvin-humanoid-moves-2000-kg-of-cargo-in-two-hours/",
     "site": "MLQ.ai",
     "date": "2026-12-12"
    },
    {
     "title": "This Humanoid Robot Moved 2,000 kg in 2 Hours with 100% Success",
     "href": "https://www.youtube.com/watch?v=84A5HnABJZM",
     "site": "YouTube · Wandercraft",
     "date": "2026-12-10"
    }
   ]
  },
  {
   "id": "industry-checkpoint-forensics",
   "title": "Checkpoint Forensics 第二份报告：在腾讯、阿里新模型里找到 Blackwell 指纹，估算中国运营方可用约 12.6 万块",
   "body": "Will DePue 团队 12 月 12 日发布的报告称，在腾讯 Hy4-flash 和阿里 Qwen4-35B-A3B 的公开权重里发现了 NVIDIA Blackwell GPU 留下的数值特征，加上 11 月报告的 DeepSeek、月之暗面、MiniMax 和蚂蚁，共 6 家中国实验室；两家公司更早的模型读出来是上一代 Hopper。阿里公开的性能日志里有 90 个 GPU 标识，其中 48 个出现在指向乌兰察布或上海的机器名旁，全部公开记录里共找到 121 个不同的 Blackwell 标识。报告据此估算中国运营方在全球可用约 12.6 万块数据中心 Blackwell，其中 2.7 万到 4 万块在中国大陆。报告自己写明：证据只能说明模型初始权重由什么硬件产生，不能确定芯片实际在哪、怎样获得，估算依赖记录无法证实的假设。",
   "image": {
    "src": "asset:news-2",
    "ratio": "2000/2063",
    "alt": "Checkpoint Forensics 2 报告 Figure 1：中国地图上标出阿里性能日志机器名指向的乌兰察布（40 个 B200 标识）和上海（8 个），以及其他 Blackwell 日志关联机构的总部位置",
    "credit": "Unemployment Labs《Checkpoint Forensics 2》Figure 1",
    "file": "news-2.png"
   },
   "links": [
    {
     "title": "Checkpoint Forensics 2: Mainland Blackwell Clusters, Disguised B300s, and Six Chinese AI Labs",
     "href": "https://unemploymentlabs.com/checkpoint-forensics-2",
     "site": "Unemployment Labs",
     "date": "2026-12-12"
    }
   ]
  },
  {
   "id": "industry-hdcp-agent",
   "title": "研究员让 AI agent 扫了 814 份显示器固件，找出 12 把 HDCP 2.x 私钥，涉及 31 个品牌 303 款型号",
   "body": "Binary Ninja 开发商 Vector 35 的研究员 Xusheng Li 本周发布调查第一部分。他 10 月让一个基于 ChatGPT 的 agent 在显示器固件里找自动内容识别（ACR）一类的观看遥测，没找到，却发现一张带有效 DCP 签名的 HDCP 2.x 接收端证书，私钥就放在旁边。随后 agent 扫了 814 份公开固件，找到 12 个带私钥的接收端身份，分布在 31 个品牌的 303 款型号上，三星 71 款、LG 68 款居前；有一把藏在索尼 INZONE M9 II 的加密存储里，agent 解开压缩层并找到 AES 常量才取出。Li 用逻辑分析仪在真机上确认了泄露的身份，再加上全局常量 LC128，就能在自制 FPGA 接收器上解密受保护的 HDMI 视频。Hardware Busters 指出，业界唯一的补救是吊销这些密钥，但这会让最多 303 款已售显示器无法播放受保护内容。",
   "image": {
    "src": "asset:news-3",
    "ratio": "1000/563",
    "alt": "Hardware Busters 文章头图：钥匙图标与「HDCP 2.x KEYS LEAKED · 12 private keys | 814 firmware images | 303 monitors」字样",
    "credit": "Hardware Busters 文章头图",
    "file": "news-3.jpg"
   },
   "links": [
    {
     "title": "Twelve HDCP 2.x Private Keys Sat in Public Monitor Firmware, and Revoking Them Could Hit 303 Models",
     "href": "https://hwbusters.com/news/twelve-hdcp-2-x-private-keys-sat-in-public-monitor-firmware-and-revoking-them-could-hit-303-models/",
     "site": "Hardware Busters",
     "date": "2026-12-13"
    }
   ]
  }
 ],
 "platforms": [
  {
   "id": "platforms-douyin",
   "title": "抖音热榜：会宁地震与 G20 占前四，「GPT6.3 的审美有多绝」771.9 万排第 18",
   "body": "今日热榜聚合页约 10:32 的抖音热榜快照（官方页需登录）：第 1「习近平对甘肃会宁地震作出重要指示」1,215.6 万，第 2「一起秒懂G20」1,211.4 万，第 3「四个关键问题带你了解G20」1,196.1 万，第 4「俄外长拉夫罗夫抵达美国迈阿密」1,117.1 万；第 11「甘肃会宁地震已致39人遇难」775.9 万。AI 相关有第 18「GPT6.3 的审美有多绝」771.9 万和第 35「实测用GPT-6.3Astra做文旅宣传片」764.2 万。学习类有第 16「刘晓艳点评英语四六级」772.7 万。话题详情页和评论没有取到。",
   "links": [
    {
     "title": "今日热榜 · 抖音热榜",
     "href": "https://tophub.today/n/K7GdaMgdQy",
     "site": "今日热榜"
    }
   ]
  },
  {
   "id": "platforms-xhs",
   "title": "小红书：GPT-6.3 Astra 实测笔记刷屏，「6 小时做的机甲游戏」4,672 赞；冯骥「劝大家别卷了」2,421 赞",
   "body": "浏览器子任务约 10:35 登录后只读浏览小红书发现页（网页端没有带热度值的热搜榜）。「猜你想搜」有「甘肃宁夏震感强烈」「新加坡国立phd」「智元机器人上市」等，搜索框占位词是「甘肃会宁地震39人遇难」。AI 笔记以 GPT-6.3 Astra 实测为主：歸藏「6.3 Astra 6 小时做的无限地图机甲游戏」4,672 赞、1,592 收藏、563 评论，高赞评论「真不知道现在的人还能上什么班」744 赞；「黑神话冯骥看完最新AI后劝大家别卷了！！！！」2,421 赞。读博和求职类也很密：「现在已经没必要谈职业发展了」1.7 万赞、「在NeurIPS，我观察到了PhD之间的地缘鸿沟」1,427 赞、「交大博真实工资」1,330 赞。",
   "links": [
    {
     "title": "6.3 Astra 6 小时做的无限地图机甲游戏",
     "href": "https://www.xiaohongshu.com/explore/6b1e89fb000000000401c049?xsec_token=ABYjlu8knNFmIz5eIhXLZydhAOLGqi8YNRPrbSgRR84zI=",
     "site": "小红书"
    },
    {
     "title": "小红书发现页",
     "href": "https://www.xiaohongshu.com/explore",
     "site": "小红书"
    }
   ]
  },
  {
   "id": "platforms-zhihu-bili",
   "title": "知乎热榜：「高中生买 i9 电脑起诉商家获赔」1,320 万热度居首；冯骥谈 GPT-6.3 117 万；B 站四六级视频两条上榜",
   "body": "今日热榜聚合页约 10:50 的知乎热榜：第 1「高中生买「i9 级处理器」电脑，发现问题并起诉到法院，法院判商家退款并赔偿六千元」1,320 万，第 5「甘肃会宁 5.8 级地震已致 39 人遇难」272 万。AI 相关：第 10「MiniMax 订阅接入并推荐 DeepSeek，搭配 M4 可降低 72% 的成本」209 万，第 12「GPT-6.2 在 GitHub 三家大客户同期支出暴跌 95%，OpenAI 紧急推出 GPT-6.3」178 万，第 16「如何看待 DeepSeek 出手机器人公司」125 万，第 18「冯骥称 GPT-6.3 强到惨绝人寰」117 万，第 23 北大光华院长田轩谈「AI 时代的核心竞争力」99 万，第 30「谷歌宣布停止投入 TensorFlow 新功能开发」84 万。B 站全站日榜有「大家四六级考试顺利」193.2 万播放和「考前一晚速通四六级」184.6 万播放。",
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
    }
   ]
  },
  {
   "id": "platforms-hn",
   "title": "HN：「AI agent 破解 HDCP 2.x」444 分、155 评；「AI 每 15 天写出一个公共互联网」358 分、241 评",
   "body": "Hacker News 首页（约 10:40 SGT）：HDCP 私钥泄露一帖 444 分、155 条评论（见 AI 动态）；SID 的研究「AI is writing the equivalent of the public internet every 15 days」358 分、241 条评论，文章估计到 2026 年 12 月，LLM 累计生成的输出 token 约是人类全部数字文本的 1.7 倍，2026 年每 15 天就产出相当于整个可索引公共网页的量。另有「Global Azure Outage」204 分、43 评，「Opus and Sonnet keep breaking written rules in skills」108 分、82 评，以及一个用机械臂实际操作 iPhone 的 Show HN（PhysiClaw）。",
   "links": [
    {
     "title": "Hacker News 首页",
     "href": "https://news.ycombinator.com/",
     "site": "Hacker News"
    },
    {
     "title": "LLM output vs. human text",
     "href": "https://www.sid.ai/research/llm-output-vs-human-text",
     "site": "SID"
    }
   ]
  }
 ],
 "business": [
  {
   "id": "business-openai-november",
   "title": "WSJ：OpenAI 11 月几乎全部收入目标落空，企业产品差 42%，仍瞄准 2027 年上半年 IPO",
   "body": "TechCrunch 12 月 12 日转述《华尔街日报》报道：OpenAI 11 月多数收入目标没有达成，企业产品收入比目标低 42%，消费订阅也没达标，大广告主的投放增长乏力。企业客户收入环比只增长 1%，消费业务增长 6%；GitHub、Jane Street、OpenRouter 等重点客户的支出大幅下降。此前 WSJ 报道 OpenAI 11 月底年化收入约 500 亿美元，说明增长已停滞两个月左右。报道列出的可能原因是年初降价和 GPT-6.2 发布反响平平，Altman 承认「6.2 显然有些地方大家不喜欢」，公司寄望刚发布的 GPT-6.3 Astra 扭转局面；The Decoder 同日报道公司仍瞄准 2027 年上半年上市。",
   "image": {
    "src": "asset:news-5",
    "ratio": "1024/681",
    "alt": "手机屏幕上的 OpenAI 标志，背景为绿色股价走势线",
    "credit": "TechCrunch 文章配图",
    "file": "news-5.jpg"
   },
   "links": [
    {
     "title": "OpenAI reportedly sees major revenue slowdown",
     "href": "https://techcrunch.com/2026/12/12/openai-reportedly-sees-major-revenue-slowdown/",
     "site": "TechCrunch",
     "date": "2026-12-12"
    },
    {
     "title": "OpenAI reportedly misses nearly all November targets while still eyeing a 2027 IPO",
     "href": "https://the-decoder.com/openai-reportedly-misses-nearly-all-november-targets-while-still-eyeing-a-2027-ipo/",
     "site": "The Decoder",
     "date": "2026-12-12"
    }
   ]
  }
 ],
 "politics": [
  {
   "id": "politics-xi-miami",
   "title": "习近平抵达迈阿密出席 G20，特朗普回避「是否同意延长贸易休战」的提问",
   "body": "《南华早报》报道，国家主席习近平 12 月 13 日（美东时间周日）抵达迈阿密，出席周一、周二在特朗普国家多拉尔度假村举行的二十国集团峰会。特朗普当天抵达南佛罗里达后被问到习近平是否亲自同意延长贸易休战、延长多久，只回答「我们关系很好，我还能说什么」，称习近平是「伟大的领导人」。《耶路撒冷邮报》援引白宫说法，特朗普将在峰会后的周二晚上宴请习近平，白宫不预期这次会面会有成果宣布；这是两人今年第四次见面。习近平在美期间就甘肃会宁地震作出指示（见世界栏）。",
   "image": {
    "src": "asset:news-6",
    "ratio": "1200/630",
    "alt": "习近平走下专机舷梯，抵达迈阿密（SCMP 配图）",
    "credit": "South China Morning Post 文章配图",
    "file": "news-6.jpg"
   },
   "links": [
    {
     "title": "Trump sidesteps question on China trade truce as Xi arrives in Miami for G20",
     "href": "https://www.scmp.com/news/us/article/3377911/xi-jinping-lands-miami-g20-fourth-trump-meeting-takes-centre-stage",
     "site": "South China Morning Post",
     "date": "2026-12-14"
    },
    {
     "title": "Donald Trump lands in Miami for G20, says will meet Russia's Lavrov",
     "href": "https://www.jpost.com/international/article-918080",
     "site": "The Jerusalem Post",
     "date": "2026-12-14"
    }
   ]
  },
  {
   "id": "politics-lavrov-g20",
   "title": "特朗普落地后先见拉夫罗夫，普京视频参会、泽连斯基未获邀，美方称俄乌谈判可能宣布「基本完成」",
   "body": "《耶路撒冷邮报》报道，特朗普 12 月 13 日晚在迈阿密国际机场对记者说，俄罗斯外长拉夫罗夫将是他峰会前的第一场会见，「我从这里直接去见他」，并称峰会将「专注和平而不是战争」。拉夫罗夫亲自率领俄罗斯代表团，特朗普前一天说普京会远程参会；乌克兰总统泽连斯基没有受邀。此前特朗普称普京同意在新年和东正教圣诞节前后两次暂停战斗；美国高级官员说，俄乌双方有可能在峰会期间宣布谈判已基本完成。白宫还说特朗普周一将签署与越南的贸易协议，对印度则只说「非常接近」。",
   "image": {
    "src": "asset:news-7",
    "ratio": "1280/720",
    "alt": "特朗普 12 月 13 日走下空军一号，在迈阿密国际机场对记者讲话（Mandel Ngan / AFP via Getty Images）",
    "credit": "The Jerusalem Post 文章配图（Mandel Ngan / AFP via Getty Images）",
    "file": "news-7.jpg"
   },
   "links": [
    {
     "title": "Donald Trump lands in Miami for G20, says will meet Russia's Lavrov",
     "href": "https://www.jpost.com/international/article-918080",
     "site": "The Jerusalem Post",
     "date": "2026-12-14"
    }
   ]
  },
  {
   "id": "politics-g20-match-act",
   "title": "美国 17 年来首次主办 G20：议程收窄到经济，荷兰首相称芯片管制法案 MATCH Act「侵犯主权」",
   "body": "CNN 报道，这是美国 17 年来首次主办 G20，白宫认为峰会议题过于庞杂，把讨论收窄回经济，不设气候和社会议题；伊朗和乌克兰冲突会是背景，但美方官员不看好重大突破，特朗普周一晚还将在海湖庄园宴请各国领导人。NPR 报道，比主办地更受各国关注的是美国国会三项法案，其中 MATCH Act 起因于对英伟达的调查，要对非美国半导体公司加严管制。荷兰首相 Rob Jetten（ASML 所在国）称这类单边、域外措施「不可接受」，法国和日本也表达不满；卡内基国际和平基金会的 Michael Mazarr 认为，美国主张「凡含美国部件就有权管制」是不可持续的立场。",
   "image": {
    "src": "asset:news-8",
    "ratio": "1280/720",
    "alt": "特朗普在白宫的剪影（CNN 配图，摄于 4 月）",
    "credit": "CNN 文章配图（Getty Images）",
    "file": "news-8.jpg"
   },
   "links": [
    {
     "title": "Trump prepares to play G20 host as multiple shadows loom over the summit",
     "href": "https://www.cnn.com/2026/12/13/politics/trump-g20-leaders-host-doral",
     "site": "CNN",
     "date": "2026-12-13"
    },
    {
     "title": "All eyes are on Trump and Xi at the Miami G20 summit",
     "href": "https://www.npr.org/2026/12/13/nx-s1-6069878/all-eyes-are-on-trump-and-xi-at-the-miami-g20-summit",
     "site": "NPR",
     "date": "2026-12-13"
    }
   ]
  }
 ],
 "world": [
  {
   "id": "world-huining-quake",
   "title": "甘肃会宁 5.8 级地震：截至上午 10 时已致 39 人遇难、66 人受伤，国家启动地震灾害三级应急响应",
   "body": "中国地震台网测定，12 月 14 日 5 时 13 分甘肃白银市会宁县发生 5.8 级地震，震源深度 10 千米，震中位于老君坡镇老君村，距宁夏西吉县 37 公里，兰州、定西等地震感强烈。联合早报援引新华社，截至上午 10 时地震已造成甘肃 37 人、宁夏 2 人遇难，截至 9 时 66 人受伤（新华社 8 时 30 分的早先数字是甘肃 14 人）。国务院抗震救灾指挥部和应急管理部启动国家地震灾害三级应急响应，国家综合性消防救援队伍已调派 921 人，并调拨活动板房、棉帐篷、火炉等 1.4 万余件救灾物资。部分乡村道路塌方，当地降雪持续，给救援带来较大影响；正在美国出席 G20 的习近平作出指示。",
   "image": {
    "src": "asset:news-9",
    "ratio": "1011/674",
    "alt": "消防救援人员用担架和棉被转移一名受伤群众（联合早报配图）",
    "credit": "联合早报文章配图",
    "file": "news-9.jpg"
   },
   "links": [
    {
     "title": "甘肃5.8级地震已致39人遇难",
     "href": "https://www.zaobao.com.sg/news/china/story20261214-10149695",
     "site": "联合早报",
     "date": "2026-12-14"
    },
    {
     "title": "甘肃、宁夏救援队伍赴会宁地震灾区，当地今日有中雪",
     "href": "https://www.thepaper.cn/newsDetail_forward_34693148",
     "site": "澎湃新闻",
     "date": "2026-12-14"
    }
   ]
  }
 ],
 "videos": [
  {
   "title": "冯骥看完 GPT-6.3 说「惨绝人寰」，却劝大家别买 AI 课、省下的时间去玩：这话对普通人成立吗？",
   "detail": "切入点：小红书「黑神话冯骥看完最新AI后劝大家别卷了！！！！」2,421 赞，歸藏「6.3 Astra 6 小时做的无限地图机甲游戏」4,672 赞、563 评，高赞评论「真不知道现在的人还能上什么班」744 赞；知乎热榜第 18「冯骥称 GPT-6.3 强到惨绝人寰，建议用 AI 节省的时间休息玩乐」117 万热度；抖音热榜第 18「GPT6.3 的审美有多绝」771.9 万。海外：同一周 Hacker News「Ask HN: I'm burned out」1,163 分、659 条评论，「AI is writing the equivalent of the public internet every 15 days」358 分、241 评。国内讨论已核实（小红书点赞和评论原话由浏览器子任务读取）。事实底座：冯骥 12 月 12 日微博（凤凰网科技转述）提出六点看法——真正稀缺的是前沿模型和算力，不是「会用 AI」；绝大多数常规任务上不同人用顶尖模型的产出差别不大；别因焦虑花钱买 AI 课，技巧很快过时，「用好 AI 最有效的办法就是直接问 AI」；省下来的时间不妨用来休息和体验生活。戳中的痛点：既怕被落下，又被各种 AI 课和「效率神器」收割；AI 省下的时间最后被老板收走。和 AI 交叉：「会用 AI 不构成长期竞争力」这个判断，正好可以用模型代际差来检验。你的视角：你在 NTU 每天用最强模型写代码、读论文，可以讲清楚哪些「技巧」半年就过时、哪些判断力是模型代替不了的。关键数字：2,421 赞 / 4,672 赞（小红书）；117 万热度（知乎）；微博视频播放超 86 万（中国宁波网）；短片《差一点》53 分钟、一次生成。结构：1）开场：黑神话制作人说「惨绝人寰」，却劝你别卷 2）他六点里最反直觉的两点：会用 AI 不稀缺、别买课 3）我自己用 AI 做科研，哪些技巧已经过时 4）省下的时间被谁拿走：个人与公司的两本账 5）结尾：问观众 AI 省下的时间你拿去干了什么。"
  },
  {
   "title": "「韩国首富女儿 22 岁进谷歌」上了热门，评论区却在问「普通人投简历为什么没回音」：AI 筛简历的时代怎么让人看到你？",
   "detail": "切入点：小红书「韩国首富女儿竟去谷歌上班了」6,920 赞、441 评，评论「22岁就进谷歌，普通人投简历没回音」，高赞评论「她去谷歌上班是真有科研能力还是身份的关系啊？」1,365 赞，另有「所以谁能告诉我是不是只要足够有钱，孩子达到及格线，就能培养到藤校」；同一时段小红书首页还有「现在已经没必要谈职业发展了」1.7 万赞。海外：Hacker News「Ask HN: I have been unemployed for 2y. 15 years of experience」761 分、871 条评论（11 月 20 日）；「\"Who is Hiring?\" postings stuck near 12-year lows as AI reaches half of all jobs」94 分、86 评（11 月 16 日）。国内讨论已核实（点赞和评论原话由浏览器子任务读取）。戳中的痛点：投几十份简历石沉大海，觉得起点不公平，又不知道简历是不是先被机器筛掉了。和 AI 交叉：招聘端用 AI 筛简历、求职端用 AI 写简历和套磁，两边都在自动化，人与人之间的真实连接反而更值钱【猜测，需补招聘方数据】。你的视角：你从剑桥到 NTU、正在申 PhD，见过实验室怎么看申请材料，可以讲「被看到」靠的是可验证的作品和推荐人，而不是简历关键词。关键数字：6,920 赞 / 441 评、高赞质疑 1,365 赞（小红书）；761 分 / 871 评（HN）。结构：1）开场：一条热门和一句扎心评论 2）为什么普通人的简历没回音：漏斗有多窄 3）AI 在筛选里做了什么、没做什么（只讲能核实的） 4）我自己的经历：让人看到你的三种可验证材料 5）结尾：问观众最后一份 offer 是怎么来的。"
  },
  {
   "title": "抖音「刘晓艳点评四六级」772.7 万热度：AI 翻译耳机都能同传了，英语还要考、还要学吗？",
   "detail": "切入点：抖音热榜第 16「刘晓艳点评英语四六级」772.7 万，B 站全站日榜「大家四六级考试顺利」193.2 万播放、「考前一晚速通四六级」184.6 万播放，抖音第 48「考试乱套公式的我be like」762.3 万。海外：《波士顿环球报》12 月 12 日评论「Even with AI, colleges should require foreign languages」，认为美国高校外语课在萎缩、应该恢复必修；互动数据没有取到，海外热度未核实。国内讨论未核实（只有热榜热度，评论原话没有取到）。事实底座：澎湃新闻 12 月 11 日报道，2018—2022 年 109 所高校撤销了 28 个外语相关专业点，近两年中科大、上财、西南交大等也停招或撤销外语本科专业；受访译者陈英不认同「外语无用」。戳中的痛点：考完四六级的大学生和家长在想，花几年学英语，会不会被一个翻译 App 取代。和 AI 交叉：机器翻译能替你听懂，但替不了你在组会、面试和合作里直接表达和反应。你的视角：你在剑桥读完硕士、现在在新加坡用英语做科研，可以讲清楚哪些场景 AI 翻译已经够用，哪些场景（读论文的细微措辞、实时讨论、建立信任）它还不行。关键数字：772.7 万（抖音）；193.2 万 / 184.6 万播放（B 站）；109 所高校、28 个专业点（澎湃）。结构：1）开场：四六级刚考完，「以后都有 AI 翻译了」 2）AI 翻译现在到底到什么水平：能做和不能做 3）我在剑桥和新加坡用英语的真实场景 4）还要学的话，学什么：从「考试英语」到「工作英语」 5）结尾：问观众你学英语的目标是什么。"
  }
 ],
 "sources": [
  "https://arxiv.org/abs/2501.09747",
  "http://news.cnnb.com.cn/system/2026/12/13/030843556.shtml",
  "https://arxiv.org/abs/2504.16054",
  "https://arxiv.org/abs/2505.23705",
  "https://arxiv.org/abs/2612.14377",
  "https://arxiv.org/abs/2612.14646",
  "https://arxiv.org/abs/2612.15466",
  "https://arxiv.org/abs/2612.15903",
  "https://arxiv.org/abs/2612.16075",
  "https://arxiv.org/abs/2612.16508",
  "https://arxiv.org/abs/2612.17284",
  "https://arxiv.org/html/2612.14377v1",
  "https://arxiv.org/html/2612.15903v1",
  "https://arxiv.org/html/2612.16075v2",
  "https://github.com/gmum/aot-cheat",
  "https://github.com/openai/math",
  "https://huggingface.co/physical-intelligence/fast",
  "https://hwbusters.com/news/twelve-hdcp-2-x-private-keys-sat-in-public-monitor-firmware-and-revoking-them-could-hit-303-models/",
  "https://mlq.ai/news/wandercrafts-calvin-humanoid-moves-2000-kg-of-cargo-in-two-hours/",
  "https://news.ycombinator.com/",
  "https://news.ycombinator.com/item?id=50512950",
  "https://news.ycombinator.com/item?id=50583761",
  "https://news.ycombinator.com/item?id=50808749",
  "https://sii-k7.github.io/OnCue/",
  "https://tech.ifeng.com/c/8yoahUT6Vvj",
  "https://techcrunch.com/2026/12/12/openai-reportedly-sees-major-revenue-slowdown/",
  "https://the-decoder.com/math-professor-calls-openais-new-extended-riemann-hypothesis-proof-a-psychedelic-dream-conjured-up-by-a-superhuman-ai/",
  "https://the-decoder.com/openai-reportedly-misses-nearly-all-november-targets-while-still-eyeing-a-2027-ipo/",
  "https://tophub.today/n/74KvxwokxM",
  "https://tophub.today/n/K7GdaMgdQy",
  "https://tophub.today/n/mproPpoq6O",
  "https://unemploymentlabs.com/checkpoint-forensics-2",
  "https://www.bostonglobe.com/2026/12/12/opinion/college-foreign-language-requirements/",
  "https://www.cnn.com/2026/12/13/politics/trump-g20-leaders-host-doral",
  "https://www.jpost.com/international/article-918080",
  "https://www.math.uwaterloo.ca/~mrubinst/openai_erh/",
  "https://www.npr.org/2026/12/13/nx-s1-6069878/all-eyes-are-on-trump-and-xi-at-the-miami-g20-summit",
  "https://www.pi.website/research/fast",
  "https://www.scmp.com/news/us/article/3377911/xi-jinping-lands-miami-g20-fourth-trump-meeting-takes-centre-stage",
  "https://www.sid.ai/research/llm-output-vs-human-text",
  "https://www.thepaper.cn/newsDetail_forward_34673336",
  "https://www.thepaper.cn/newsDetail_forward_34693148",
  "https://www.xiaohongshu.com/explore",
  "https://www.xiaohongshu.com/explore/6b1dde17000000000c00c3f1?xsec_token=ABWsSjWZG8uR9niRf9yRFIQNS4hDcBjx82hl83xrifgcM=",
  "https://www.xiaohongshu.com/explore/6b1e89fb000000000401c049?xsec_token=ABYjlu8knNFmIz5eIhXLZydhAOLGqi8YNRPrbSgRR84zI=",
  "https://www.youtube.com/watch?v=84A5HnABJZM",
  "https://www.zaobao.com.sg/news/china/story20261214-10149695"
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
