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
 "issueDate": "2026-12-04",
 "dateLabel": "2026年12月4日（星期五）",
 "weekday": "星期五",
 "timezone": "新加坡时间（Asia/Singapore，UTC+8）",
 "window": "新闻覆盖新加坡时间 12 月 3 日上午约 11:00 至 12 月 4 日上午约 10:45，入选条目都点开了原始报道或官方发布。aihot.news 今天返回反爬脚本页，没有能用作线索，改用 HN 首页、网页搜索和机器人新闻汇总找线索，再逐条打开原文核实。论文部分：12 月 4 日约 10:37 读取 arXiv cs.RO 12 月 3 日新批次（86 篇新投稿 + 26 篇交叉投稿），入选三篇逐篇读了 HTML 全文（Not Where You Think 读了正文和附录目录、Table 1–3）；精读 π0.5 读的是 arXiv HTML 全文和附录，定量结果只以柱状图给出，文中百分比标为图上读数。平台热榜：抖音用公开热榜接口（10:37），并与浏览器代理用已登录账号读取的 douyin.com/hot（约 10:40）核对；小红书网页版没有热搜榜，只记录「猜你想搜」和推荐流数字；HN 为 Algolia API 首页数据（约 10:38）。今天交付晚于 10:30。",
 "focus": "今日精读 π0.5：数据配方的受控消融；新论文三篇：VLA 最脆弱的时刻在抓取前、Amazon FAR 的安全条件全身跟踪、Runway 开源的视频世界动作模型 Praxis-1；工信部人形机器人伦理强制标准征求意见；开源模型扎堆发布。",
 "cover": {
  "src": "asset:paper-1b",
  "ratio": "1250/225",
  "alt": "π0.5 在训练数据里没有的厨房执行四个子任务（arXiv:2504.16054 Fig. 2）：close the cabinets、put the items in the drawer、wipe the spill、place the dishes in the sink",
  "credit": "arXiv:2504.16054 Figure 2（HTML 全文原图）",
  "file": "paper-1b.png"
 },
 "highlights": [
  {
   "lead": "1",
   "title": "精读 π0.5：在没见过的家里干活，靠的是「别处的数据」",
   "detail": "去掉其他机器人的数据，新家任务进度显著下降（p<0.001）；去掉网页数据在端到端分数上不显著（p=0.385），它的作用体现在认新物体上。",
   "meta": "arXiv:2504.16054",
   "target": "paper-pi05"
  },
  {
   "lead": "2",
   "title": "VLA 最脆弱的时刻不是抓取，而是抓取前 0.7 秒",
   "detail": "仿真里接近物体时推手约 4 cm，成功率损失 34.1 个点，抓取时只有 13.6 个点；原因是闭环纠偏太慢，夹爪不等对齐就合上。",
   "meta": "arXiv:2612.03212",
   "target": "paper-nwyt"
  },
  {
   "lead": "3",
   "title": "工信部就 9 项人形机器人强制性国家标准征求意见",
   "detail": "开机要声明机器身份，亲密接触前要用户确认，情感模式要能一键关闭；征求意见到 12 月 9 日。",
   "meta": "China Daily / BBC",
   "target": "industry-miit-humanoid"
  },
  {
   "lead": "4",
   "title": "开源模型扎堆：Qwen4、MiniMax-M4、Prelude 9B 同日发布",
   "detail": "Raschka 的统计显示，中国开源领先者落后闭源前沿 93 天。",
   "meta": "HN / Hugging Face",
   "target": "industry-openweight-gap"
  }
 ],
 "callout": "和你最相关：今天的 Not Where You Think 值得升级精读。π0.5 在 LIBERO-Long 上，接近阶段推扰的损失是 19.6 个点，抓取时是 11.0 个点；但在 RoboCasa、SimplerEnv 上差异不显著，精读时要追问这是策略的性质还是控制器跟踪太慢。π0.5 精读里，Fig. 8 / Fig. 10 那种「固定样本数、去掉某类数据」的消融，可以直接用来设计人形数据配方实验。",
 "papersIntro": "今天 arXiv cs.RO 有新批次（12 月 3 日公布，86 篇新投稿）。按三层筛选留下 3 篇，首屏按四问写：研究什么、改了什么、关键结果和条件、对你的阅读价值。精读 π0.5 围绕两个问题展开：子任务和动作怎样在同一个模型里先后生成，泛化该归功于哪几类数据。另外看过但没进前三的有：Asimov 1 开源人形的 sim-to-real 经验、人形羽毛球、AnyH 可变执行时域、Robots' Last Exam。",
 "papers": [
  {
   "id": "paper-pi05",
   "deepRead": true,
   "short": "π0.5",
   "title": "π0.5: a Vision-Language-Action Model with Open-World Generalization",
   "orgs": "Physical Intelligence（Kevin Black、Danny Driess、Chelsea Finn、Karol Hausman、Brian Ichter、Sergey Levine、Karl Pertsch 等），arXiv 2025-04",
   "body": "今天精读 π0.5，只讲两件事：第一，同一个模型怎样先说出「下一步该干什么」，再把这句话变成 50 步连续动作；第二，「在没见过的家里能干活」这一结论，到底该归功于哪几类数据。论文的关键证据都在柱状图里，原文没有给出精确数值表，下面引用的 p 值和顺序都可以在图上核对。",
   "tags": [
    "VLA",
    "cross-embodiment",
    "mobile manipulation",
    "co-training"
   ],
   "image": {
    "src": "asset:paper-1",
    "ratio": "2028/844",
    "alt": "π0.5 模型总览（arXiv:2504.16054 Fig. 3）：左为预训练，网页数据与多种机器人数据都写成离散 token（语言子任务、FAST 动作 token、开放词表描述、边界框）；右为后训练与推理，同一个 VLA 先输出子任务文本「pick up the pillow」，再由 300M 的 action expert 用 flow matching 从噪声生成连续动作",
    "credit": "arXiv:2504.16054 Figure 3（HTML 全文原图）",
    "file": "paper-1.png"
   },
   "images": [
    {
     "src": "asset:paper-1",
     "ratio": "2028/844",
     "alt": "π0.5 模型总览（arXiv:2504.16054 Fig. 3）：左为预训练，网页数据与多种机器人数据都写成离散 token（语言子任务、FAST 动作 token、开放词表描述、边界框）；右为后训练与推理，同一个 VLA 先输出子任务文本「pick up the pillow」，再由 300M 的 action expert 用 flow matching 从噪声生成连续动作",
     "credit": "arXiv:2504.16054 Figure 3（HTML 全文原图）",
     "file": "paper-1.png"
    },
    {
     "src": "asset:paper-1b",
     "ratio": "1250/225",
     "alt": "π0.5 在训练数据里没有的厨房执行四个子任务（arXiv:2504.16054 Fig. 2）：close the cabinets、put the items in the drawer、wipe the spill、place the dishes in the sink",
     "credit": "arXiv:2504.16054 Figure 2（HTML 全文原图）",
     "file": "paper-1b.png"
    },
    {
     "src": "asset:paper-5",
     "ratio": "1576/966",
     "alt": "训练地点数量与新家庭任务进度（arXiv:2504.16054 Fig. 8）：黄色折线为 3、12、22、53、82、104 个地点；右侧三根柱分别是用测试家庭数据训练、测试家庭数据但不预训练、104 地点但不预训练",
     "credit": "arXiv:2504.16054 Figure 8（HTML 全文原图）",
     "file": "paper-5.png"
    },
    {
     "src": "asset:paper-6",
     "ratio": "2640/1540",
     "alt": "数据配方消融（arXiv:2504.16054 Fig. 10）：π0.5、no WD、no CE、no ME、no CE or ME 的平均任务进度柱状图，柱上标注相对 π0.5 的 p 值（0.385、<0.001、<0.001、<0.001）",
     "credit": "arXiv:2504.16054 Figure 10（HTML 全文原图）",
     "file": "paper-6.png"
    },
    {
     "src": "asset:paper-7",
     "ratio": "2611/1986",
     "alt": "高层推理消融（arXiv:2504.16054 Fig. 13）：π0.5、implicit HL、no HL、no VI、no WD、GPT-4 HL、human HL 的平均任务进度，p 值依次为 0.144、0.011、0.009、0.008、0.002、0.016",
     "credit": "arXiv:2504.16054 Figure 13（HTML 全文原图）",
     "file": "paper-7.png"
    },
    {
     "src": "asset:news-11",
     "ratio": "2407/1161",
     "alt": "π0.5 与 π0 系列在四个任务上的对比（arXiv:2504.16054 Fig. 12）：dishes in sink、items in drawer、laundry basket、make bed，每组四根柱为 π0.5、π0-FAST+Flow（no HL）、π0 300k、π0 80k",
     "credit": "arXiv:2504.16054 Figure 12（HTML 全文原图）",
     "file": "news-11.png"
    }
   ],
   "video": {
    "title": "Physical Intelligence 官方博客：π0.5 在新家庭里收拾厨房和卧室的视频",
    "href": "https://pi.website/blog/pi05",
    "site": "pi.website",
    "caption": "论文首页给出的项目链接；视频为作者发布的演示"
   },
   "deep": {
    "scope": "材料范围：arXiv:2504.16054 v1 HTML 全文，包括 Sec. I–VI、附录 A-B 评分规则、A-C 语言跟随实验、A-D 分任务结果、A-E 模型细节；逐张看了 Fig. 3、8、10、12、13 的原图。原文的定量结果只以柱状图给出（带误差条和 p 值），没有数值表，所以下面凡是具体百分比都标为「图上读数」，以 p 值和相对顺序为准。后续工作只读了 π*0.6（arXiv:2511.14759）的摘要，以及今天两篇把 π0.5 当被测策略的新论文。",
    "twoThings": [
     "同一个模型怎样先说出「下一步：pick up the pillow」，再把这句话变成 50 步连续动作？训练时这两件事分别由谁监督？",
     "「在没见过的家里能干活」这一结论，该归功于哪几类数据？哪些结论有受控消融，哪些只是作者解释？"
    ],
    "opening": [
     "场景：一台双臂移动机械臂被推进一个训练里从没出现过的真实厨房（Sec. V-A、Fig. 2），只收到一句「place the dishes in the sink」。它要自己决定先拿哪只杯子、什么时候去开抽屉，整段任务持续 2 到 5 分钟，全程只靠四路相机和本体状态，底层由简单 PD 控制器跟踪目标位姿，没有轨迹规划和碰撞检测（Sec. IV-E）。这里的「泛化」具体指：新房子、新布局、新物体实例和部分新物体类别，但任务种类和机器人本体都在训练范围之内。",
     "最自然的做法是像 π0 那样，在大量目标机器人数据上直接训练一个 VLA。卡在哪里：目标平台的移动操作数据只有约 400 小时、约 100 个家庭（Sec. IV-C），而一个新家里的抽屉把手、碗的样子都可能没见过。作者押注的是「混合训练」：第一阶段 97.6% 的训练样本不来自这台移动机械臂，而是别的机器人、实验室任务、网页图文和人工标注的子任务（Sec. I）。如果押对了，实验里应该看到：去掉这些「别处的数据」，新家里的表现明显下降；只靠目标平台数据，换了家就不行。"
    ],
    "method": [
     {
      "q": "一句「把碗放进水槽」，怎样变成这一刻的两只手、底盘和升降柱的动作？",
      "blocks": [
       {
        "p": "【原文结果】沿着 Fig. 3 右半边读：输入是四路相机图像（前、后、两只手腕）、本体状态和总指令 ℓ（如「clean the bedroom」）。模型先用自回归文本解码输出一个子任务 ℓ̂（如「pick up the pillow」），然后只以图像、状态和 ℓ̂ 为条件，由 action expert 做 10 步 flow-matching 去噪，输出 50 步的动作块 a_{t:t+H}（H=49，附录 A-E）。论文把分布写成 π(a|o, ℓ̂)·π(ℓ̂|o, ℓ)：动作只依赖子任务，不直接依赖总指令（Sec. IV-A）。"
       },
       {
        "steps": [
         {
          "k": "看",
          "v": "高层推理用全部四路相机，低层推理只用两只腕部相机和前向相机（Sec. IV-E）。本体状态被离散化后当作文本 token 输入（Sec. IV-A）。"
         },
         {
          "k": "想",
          "v": "同一个 PaliGemma 骨干（2B VLM，附录 A-E）先说出子任务文本；预训练时它还会先输出相关物体的边界框，再输出子任务（Sec. IV-C）。"
         },
         {
          "k": "动",
          "v": "一个约 300M 参数的 action expert 读取骨干的表示，用 flow matching 生成 18–19 维的连续目标（双臂关节、夹爪、底盘速度、升降柱），以 50 Hz 下发，由 PD 控制器跟踪（Sec. IV-E）。"
         },
         {
          "k": "再看",
          "v": "动作块执行一段后重新观测、重新推理子任务，所以子任务会随场景变化而切换。"
         }
        ]
       },
       {
        "figure": {
         "img": {
          "src": "asset:paper-1",
          "ratio": "2028/844",
          "alt": "π0.5 模型总览（arXiv:2504.16054 Fig. 3）：左为预训练，网页数据与多种机器人数据都写成离散 token（语言子任务、FAST 动作 token、开放词表描述、边界框）；右为后训练与推理，同一个 VLA 先输出子任务文本「pick up the pillow」，再由 300M 的 action expert 用 flow matching 从噪声生成连续动作",
          "credit": "arXiv:2504.16054 Figure 3（HTML 全文原图）",
          "file": "paper-1.png"
         },
         "read": "怎么读这张图：先看虚线左边，预训练时所有东西都被写成 token，包括动作（FAST 离散 token）、子任务、图像描述和边界框，它们只是同一个 VLM 的不同「问题」。再看右边，后训练加了一个独立的 action expert（框内 300M），它从噪声出发，经过几次迭代变成连续动作。注意中间那条虚线箭头：高层输出的子任务文本被喂回去，作为低层的条件。"
        }
       },
       {
        "p": "【原文结果】训练时的「正确答案」有三种来源：动作来自遥操作示教（归一化到 1%–99% 分位数，Sec. IV-C）；子任务标签是人工对机器人数据逐段标注的语义描述；后训练另外收集了「语言示教」（verbal instructions，VI），由专家用语言一步步指挥已经训练好的低层策略完成任务，相当于给高层策略的示教（Sec. IV-D）。"
       }
      ]
     },
     {
      "q": "为什么先用离散 token 训练，后训练再换成 flow matching？",
      "blocks": [
       {
        "p": "【作者解释】离散的 FAST token 训练更快、更稳，语言跟随也更好；但自回归解码动作 token 太慢，不适合实时控制（Sec. IV-B）。所以预训练 280k 步只用 next-token 预测（式 1 中 α=0）；后训练再加 80k 步，同时优化文本交叉熵和 flow-matching 损失（α=10），action expert 在后训练开始时随机初始化（Sec. IV-D）。注意力掩码让 action expert 看不到 FAST token，防止两种动作表示互相泄露（附录 A-E、Fig. 18）。"
       },
       {
        "p": "【原文结果】有对照：π0-FAST+Flow 使用同样的混合离散/连续训练配方，但只用含动作的数据。论文报告，π0.5 显著优于 π0 和 π0-FAST+Flow；即使把 π0 训到 300k 步，结论仍然成立（Sec. V-D、Fig. 12）。【我的解读】这组对比同时改变了两件事：训练方式（FAST 预训练）和数据（是否加入 HL、WD）。Fig. 12 里 π0-FAST+Flow 普遍高于 π0，说明训练方式本身有贡献；π0.5 又高于 π0-FAST+Flow，则对应额外数据和高层推理的贡献。论文没有做「保持数据不变、只换训练方式」的完全单变量对照。"
       },
       {
        "figure": {
         "img": {
          "src": "asset:news-11",
          "ratio": "2407/1161",
          "alt": "π0.5 与 π0 系列在四个任务上的对比（arXiv:2504.16054 Fig. 12）：dishes in sink、items in drawer、laundry basket、make bed，每组四根柱为 π0.5、π0-FAST+Flow（no HL）、π0 300k、π0 80k",
          "credit": "arXiv:2504.16054 Figure 12（HTML 全文原图）",
          "file": "news-11.png"
         },
         "read": "怎么读这张图：每组四根柱，从左到右是 π0.5（黄）、π0-FAST+Flow（灰白，无高层推理）、π0 300k、π0 80k。第一眼会看到 π0.5 全面领先。第二眼看 items in drawer：π0 80k 的柱几乎贴底，π0-FAST+Flow 已经很高，说明这个任务里大部分差距来自训练方式；再看 dishes in sink，π0.5 和 π0-FAST+Flow 之间的差距最大，这里额外的数据和高层推理贡献更明显。"
        }
       }
      ]
     }
    ],
    "experiments": [
     {
      "title": "Fig. 8：训练地点从 3 个增加到 104 个，新家里的表现怎样变化？",
      "question": "要区分两种解释：新家里表现好，是因为见过足够多不同的家；还是只要数据量够，地点多少无所谓。",
      "setup": "看 Fig. 8 左边的黄色折线：后训练的移动操作数据分别来自 3、12、22、53、82、104 个地点，训练步数固定为 40k，使每个模型看到的样本数相同（Sec. V-B）。为了节省算力，这组实验的预训练不含移动操作数据，和完整配方不同。右侧三根柱是对照：在测试家庭数据上训练（深绿）、测试家庭数据但不做预训练（浅绿）、104 个地点但不做预训练（浅黄）。评测在 mock 房间里进行，四个任务各 10 次（附录 A-B）。",
      "observed": "【原文结果】平均任务进度大体随地点数增加而上升；104 个地点的模型与直接用测试家庭数据训练的对照接近（Sec. V-B）。两个「不预训练」的基线明显更差，其中「104 地点但不预训练」最低。【图上读数】折线从 3 个地点的不到 20% 升到 104 个地点的 80% 以上，82 个地点处有一次回落；「104 地点不预训练」不到 10%，「测试家庭数据不预训练」约 40%。",
      "verdict": "在相同样本数下，地点越多，新家表现越好，而且这需要预训练配方配合；这说明「多样性」而不只是数据量起了作用，但只覆盖这四个家务任务和这一种移动平台。",
      "lookAgain": "82 个地点低于 53 个地点（图上读数约 66% 对 75%），误差带有重叠；作者没有解释。别把这条曲线读成平滑的 scaling law。",
      "figure": {
       "img": {
        "src": "asset:paper-5",
        "ratio": "1576/966",
        "alt": "训练地点数量与新家庭任务进度（arXiv:2504.16054 Fig. 8）：黄色折线为 3、12、22、53、82、104 个地点；右侧三根柱分别是用测试家庭数据训练、测试家庭数据但不预训练、104 地点但不预训练",
        "credit": "arXiv:2504.16054 Figure 8（HTML 全文原图）",
        "file": "paper-5.png"
       },
       "read": "怎么读这张图：先看黄色折线的两端（3 个地点和 104 个地点），再看水平虚线，它是「在测试家庭数据上训练」的水平，104 个地点的点已经碰到它。第二眼看右边最矮的浅黄柱：同样是 104 个地点的数据，不做预训练就几乎为零。这才是这张图最重要的信息，多样的目标数据必须和预训练配方一起用才有效。"
      }
     },
     {
      "title": "Fig. 10：去掉哪类「别处的数据」，新家里的表现掉得最多？",
      "question": "要区分：泛化来自目标平台自己的数据，还是来自其他机器人（ME：别的家里的固定机械臂；CE：实验室里的多种机器人）和网页数据（WD）。",
      "setup": "Fig. 10 比较完整 π0.5 和四个去掉部分数据的变体：no WD、no ME、no CE、no CE or ME。每个策略在 mock 家庭的四个任务上各测 10 次（图注）。柱上的 p 值是与完整 π0.5 的双侧 t 检验（附录 A-B）。条件一致：同样的评测房间、物品和交替执行顺序。",
      "observed": "【原文结果】去掉 CE、去掉 ME、两者都去掉，p 值都小于 0.001，显著变差，两者都去掉时最差；去掉网页数据 p=0.385，不显著（Fig. 10）。但在语言跟随实验里，去掉网页数据会让分布外物体（训练中没有的物体类别）上的表现显著下降（Fig. 11、Sec. V-C）。【图上读数】π0.5 约 78%，no CE 约 51%，no ME 约 54%，no CE or ME 约 40%。",
      "verdict": "对这四个家务任务的端到端完成度来说，其他机器人的数据是关键；网页数据的作用主要体现在认新物体和高层推理上，端到端分数里看不出来。",
      "lookAgain": "附录 Fig. 16 按任务拆开后，Items in Drawer 对去掉 WD 也敏感，而 Dishes in Sink 几乎不受影响。平均分把这个差别抹平了。",
      "read": "怎么读这张表：先看 p 值，而不是柱子的高低。no WD 的柱只比 π0.5 矮一点，p=0.385，按论文自己的标准不算差异；三个去掉机器人数据的变体都是 p<0.001。第二眼再看误差条：每根柱只有 40 次评测（4 个任务 × 10 次），误差条宽约 ±5 个点，所以 no CE 和 no ME 之间的差距不要细读。",
      "figure": {
       "img": {
        "src": "asset:paper-6",
        "ratio": "2640/1540",
        "alt": "数据配方消融（arXiv:2504.16054 Fig. 10）：π0.5、no WD、no CE、no ME、no CE or ME 的平均任务进度柱状图，柱上标注相对 π0.5 的 p 值（0.385、<0.001、<0.001、<0.001）",
        "credit": "arXiv:2504.16054 Figure 10（HTML 全文原图）",
        "file": "paper-6.png"
       },
       "read": "怎么读这张图：最左黄柱是完整模型，后面四根绿柱各去掉一类数据。读法见上方「怎么读这张表」。"
      }
     },
     {
      "title": "Fig. 13：自己说出子任务，比用 GPT-4 或真人指挥更好吗？",
      "question": "要区分：高层推理的收益来自「运行时先说出子任务」，还是来自「训练时见过子任务标注」；以及高层策略需不需要用机器人数据训练。",
      "setup": "所有变体使用同一个 π0.5 低层策略，只换高层（Sec. V-E）：完整 π0.5、implicit HL（训练时有子任务数据，运行时不推理子任务）、no HL（训练和运行都没有）、no VI、no WD、GPT-4 HL（给任务描述和常用标签列表）、human HL（专家人工给子任务）。",
      "observed": "【原文结果】完整 π0.5 最好，甚至高于 human HL（p=0.016）。第二名是 implicit HL（p=0.144，不显著）；no HL（p=0.011）、no VI（p=0.009）、no WD（p=0.008）显著更差，GPT-4 HL 最差（p=0.002）。语言示教 VI 只占高层移动操作样本的约 11%，去掉它影响却很明显（Sec. V-E）。",
      "verdict": "高层收益的相当一部分在训练时就得到了：只把子任务预测放进训练数据，不在运行时推理，也拿回了大部分收益。零样本的通用大模型当高层不如在机器人数据上训练过的高层。",
      "lookAgain": "「超过真人指挥」要谨慎理解：真人给的子任务不一定是这个低层策略最擅长执行的说法，所以这更像是在比「高层和低层是否配套」，而不是比谁的规划更聪明。论文没有分析人工指令为何更差。【待验证】让人工高层只从训练中出现过的子任务标签里选，再比一次，才能区分「规划差」和「说法不配套」。",
      "figure": {
       "img": {
        "src": "asset:paper-7",
        "ratio": "2611/1986",
        "alt": "高层推理消融（arXiv:2504.16054 Fig. 13）：π0.5、implicit HL、no HL、no VI、no WD、GPT-4 HL、human HL 的平均任务进度，p 值依次为 0.144、0.011、0.009、0.008、0.002、0.016",
        "credit": "arXiv:2504.16054 Figure 13（HTML 全文原图）",
        "file": "paper-7.png"
       },
       "read": "怎么读这张图：先看第二根 implicit HL，它和最左的完整模型只差一点且不显著，这是这张图最反直觉的地方。再看最右两根：GPT-4 HL 最低，human HL 也明显低于 π0.5。"
      }
     }
    ],
    "failure": {
     "title": "讨论一节的三类失败：认对了任务，卡在哪一步？",
     "task": "【原文结果】Sec. VI 列出的持续性困难：陌生的抽屉把手、物理上很难打开的柜门；部分可观测（机械臂挡住了需要擦的污渍）；高层子任务推理容易「分心」，例如收东西时反复开关抽屉。",
     "right": "【原文结果】在这些失败里，模型通常已经接受了正确的总任务，也能在新家里导航到相关位置；Fig. 7 的真实家庭评测显示，它在三套厨房和三套卧室中都能完成「物品进抽屉」「衣服进篮子」「碗进水槽」（按评分规则计分）。",
     "wrong": "【原文结果】出错位置分两类：一类在接触和操作层（陌生把手、难开的柜门）；另一类在高层的时序决策（反复开关抽屉），也就是子任务没有推进。【我的解读】后一类和模型的上下文很短直接相关：作者自己写明模型只用「相对有限的上下文」，没有记忆（Sec. VI），它不记得自己刚刚已经开过抽屉。",
     "cause": "【作者解释】作者把这些归因于数据和迁移还不够，并提出更好的混合训练、更大的数据，以及更长的上下文和记忆（Sec. VI）。这些原因没有被单独的实验验证，论文也没有给出失败类型的统计。【待验证】加长上下文能否减少反复开关抽屉，需要按失败类型统计后才能判断。",
     "lesson": "这个案例提醒读者区分两种「没做完」：动作层没打开柜门，和高层不知道该进入下一步。附录 A-B 的评分规则按步骤给分，例如抽屉任务拿起 +1、开抽屉 +1、放入 +1、关上 +1，所以平均进度 70% 可能来自前几步都做好、卡在最后，也可能来自每次都在不同地方出错。",
     "figure": {
      "img": {
       "src": "asset:paper-1b",
       "ratio": "1250/225",
       "alt": "π0.5 在训练数据里没有的厨房执行四个子任务（arXiv:2504.16054 Fig. 2）：close the cabinets、put the items in the drawer、wipe the spill、place the dishes in the sink",
       "credit": "arXiv:2504.16054 Figure 2（HTML 全文原图）",
       "file": "paper-1b.png"
      },
      "read": "怎么读这张图：这是论文里的成功示例（新厨房四个子任务）。把它和失败描述对照着看：「close the cabinets」和「put the items in the drawer」正是失败清单里把手和反复开关抽屉出问题的环节。原文没有提供失败帧，这里只能说明失败可能发生在哪个子任务上。"
     }
    },
    "takeaways": [
     "在同样的移动操作数据量下，加入其他机器人在别处、别的任务上的数据，新家里的端到端完成度显著更高（Fig. 10，p<0.001）；网页数据主要帮助认新物体和高层推理（Fig. 11、13）。这个结论限定于四个家务任务、两种同构移动平台，每个设置 40 次评测。",
     "把「子任务预测」放进训练数据，本身就带来大部分高层收益（implicit HL 与完整模型差异不显著，p=0.144）；在机器人数据上训练的高层，优于零样本 GPT-4 和人工指挥。"
    ],
    "lookHere": "打开附录 Fig. 16 和 Fig. 17（分任务结果），带着这个问题看：平均分里的差距，主要是哪一个任务贡献的？Items in Drawer 对去掉网页数据和去掉高层都很敏感，Laundry Basket 几乎不敏感。看完会知道「数据配方很重要」这句话该加什么限定。",
    "research": "和人形 loco-manipulation 最具体的联系是数据配方实验：如果手上只有少量目标人形数据，可以仿照 Fig. 8 / Fig. 10 做受控消融，固定样本数，分别去掉「其他本体数据」和「多场景数据」，看新场景下的表现变化。前提是有按步骤计分的评分规则（附录 A-B 那种），以及每个设置至少几十次评测；π0.5 的平台用的是 50 Hz 目标位姿加 PD 跟踪，人形全身控制通常还需要一个下层 WBC 来承接这些目标。",
    "history": "【原文结果】π0.5 建立在 π0（同一团队，2024）之上，沿用 PaliGemma 骨干和 flow-matching action expert，新增的是异构数据混合训练、FAST 离散预训练和同一模型内的分层推理（Sec. III–IV）。论文摘要称，这是端到端学习系统在全新家庭中完成清理厨房、卧室这类长时程灵巧任务的首个展示。【我的解读】这类优先权说法以作者陈述为准，本简报没有核对；更可靠的贡献是那组受控的数据消融（Fig. 8、10、13）。",
    "followups": [
     {
      "name": "π*0.6: a VLA That Learns From Experience（2025，arXiv:2511.14759）",
      "href": "https://arxiv.org/abs/2511.14759",
      "kept": "【原文结果】仍是 Physical Intelligence 的通用 VLA 路线，并沿用异构数据混合的思路，把示教、在线采集和专家干预数据都放进训练（摘要）。",
      "changed": "【原文结果】加入 RECAP：用优势条件化（advantage conditioning）在真实部署中做强化学习，先离线 RL 预训练，再在机器人上采数据专门化；摘要报告在最难的任务上吞吐量提高到两倍以上、失败率约减半。只读了摘要，具体对比设置未核对。"
     },
     {
      "name": "今天的两篇新论文把 π0.5 当被测策略：Not Where You Think（arXiv:2612.03212）与 AnyH（arXiv:2612.04360）",
      "href": "https://arxiv.org/abs/2612.03212",
      "kept": "【原文结果】两篇都直接用 π0.5 的公开 LIBERO 检查点（或作为三个骨干之一）做实验，π0.5 已经成为测量类研究的常用基准策略。",
      "changed": "【原文结果】Not Where You Think 发现 π0.5 在 LIBERO-Long 上，接近物体前约 4 cm 的推扰造成 19.6 个百分点的成功率损失，抓取时的同样推扰只造成 11.0 个点（Table 2）；AnyH 把执行时域变成运行时命令，π0.5 是被改造的骨干之一（摘要）。"
     }
    ],
    "corrections": [
     "常见说法「π0.5 用的全是家庭数据」不对：第一阶段 97.6% 的训练样本不来自移动操作机器人做家务（Sec. I），目标平台数据约 400 小时。",
     "常见说法「网页数据对泛化至关重要」需要拆开：在四个家务任务的端到端分数上，去掉网页数据不显著（p=0.385）；显著的是分布外物体的语言跟随（Fig. 11）和高层推理（Fig. 13）。"
    ]
   },
   "library": {
    "id": "pi0-5",
    "short": "π0.5",
    "title": "π0.5: a Vision-Language-Action Model with Open-World Generalization",
    "year": 2025,
    "venue": "arXiv 2025（预印本）",
    "orgs": "Physical Intelligence",
    "links": [
     {
      "title": "arXiv:2504.16054",
      "href": "https://arxiv.org/abs/2504.16054"
     },
     {
      "title": "官方博客",
      "href": "https://pi.website/blog/pi05"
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
     },
     {
      "area": "loco",
      "sub": "loco-mobile"
     },
     {
      "area": "eval",
      "sub": "eval-generalization"
     }
    ],
    "whatItDoes": "在 π0 的基础上，用异构数据混合训练一个双臂移动机械臂的 VLA：目标平台约 400 小时家庭数据，加上其他机器人、实验室任务、网页图文和人工子任务标注，第一阶段 97.6% 的样本不来自目标平台。在训练中没出现过的真实家庭里，完成 2–5 分钟的收拾厨房、卧室等多步任务。",
    "mechanism": "同一个 PaliGemma 骨干先自回归输出子任务文本（如 pick up the pillow），再由 300M 的 action expert 以子任务为条件、用 10 步 flow matching 生成 50 步连续动作。预训练 280k 步只用离散 FAST token 和 next-token 预测，后训练 80k 步再加入 flow-matching 损失；注意力掩码防止两种动作表示互相泄露。",
    "keyResults": [
     {
      "text": "去掉 CE、ME 或两者，新家端到端任务进度都显著下降（p<0.001），两者都去掉时最差；去掉网页数据不显著（p=0.385），但分布外物体的语言跟随显著变差。",
      "loc": "Fig. 10、Fig. 11，Sec. V-C"
     },
     {
      "text": "训练地点从 3 增到 104（样本数固定），平均进度大体上升，104 地点接近用测试家庭数据训练的对照；不做预训练的 104 地点基线几乎为零。",
      "loc": "Fig. 8，Sec. V-B"
     },
     {
      "text": "implicit HL 与完整模型差异不显著（p=0.144）；no HL p=0.011、no VI p=0.009、no WD p=0.008、GPT-4 HL p=0.002，human HL 也低于 π0.5（p=0.016）。",
      "loc": "Fig. 13，Sec. V-E"
     },
     {
      "text": "π0.5 显著优于 π0 和 π0-FAST+Flow，π0 训到 300k 步也一样。",
      "loc": "Fig. 12，Sec. V-D"
     }
    ],
    "limitations": [
     {
      "label": "原文结果",
      "text": "作者列出的持续失败：陌生把手和难开的柜门、机械臂遮挡污渍造成的部分可观测、高层子任务推理分心（反复开关抽屉）；上下文较短，没有记忆。",
      "source": "Sec. VI"
     },
     {
      "label": "原文结果",
      "text": "定量结果只以柱状图给出（每个设置约 40 次，4 任务 × 10 次），没有数值表；显著性用双侧 t 检验。",
      "source": "附录 A-B，Fig. 8/10/13"
     },
     {
      "label": "我的解读",
      "text": "与 π0 的对比同时改变了训练方式和数据，没有完全的单变量对照；82 个地点低于 53 个地点，曲线不是平滑的 scaling law。",
      "source": "Fig. 8、Fig. 12"
     },
     {
      "label": "待验证",
      "text": "按步骤计分的平均进度无法区分「每次卡在最后一步」和「每次在不同地方出错」；需要按失败类型和步骤统计。",
      "source": "附录 A-B 评分规则"
     }
    ],
    "openQuestions": [
     {
      "qid": "q-xemb",
      "note": "π0.5 有去掉 ME / CE 的受控消融（Fig. 10），给出了跨本体正迁移的直接证据，但只在四个家务任务、同构移动平台上。",
      "label": "原文结果"
     },
     {
      "qid": "q-data-weight",
      "note": "给出了「有 / 无某类数据」的消融，没有给出各类数据的比例怎样选。",
      "label": "我的解读"
     },
     {
      "qid": "q-semantic-vs-physical",
      "note": "Sec. VI 的失败同时包含操作层（把手）和高层时序（反复开抽屉），评分规则按步骤给分但没有失败分类统计。",
      "label": "我的解读"
     },
     {
      "qid": "q-hl-implicit",
      "note": "implicit HL 拿回大部分收益（p=0.144），运行时显式推理子任务的边际价值有多大？",
      "label": "原文结果"
     }
    ],
    "newQuestions": {
     "q-hl-implicit": {
      "area": "vla",
      "text": "分层 VLA 的高层收益，有多少来自训练时的子任务标注、有多少来自运行时显式推理子任务？π0.5 的 implicit HL 与完整模型差异不显著。"
     }
    },
    "borrow": "做人形数据配方时照搬它的受控消融方式：固定总样本数，分别去掉「其他本体」「多场景」「网页 / 语言标注」数据，用按步骤计分的评分规则在新场景测几十次，看哪一类数据真正影响泛化。前提：有一套可复现的新场景评测和每步的计分规则。",
    "uncertain": [
     "venue：论文 v1 只标为 arXiv 预印本，本次未核对是否在会议发表",
     "后续工作 π*0.6 只读了摘要"
    ],
    "nodes": [
     {
      "id": "pi0-fast",
      "label": "FAST / π0-FAST",
      "year": 2025,
      "area": "vla",
      "url": "https://arxiv.org/abs/2501.09747"
     }
    ],
    "edges": [
     {
      "source": "pi0-5",
      "target": "pi0",
      "type": "作为基线",
      "reason": "在同一套跨本体机器人数据、相近训练步数下，与 π0（80k / 300k 步）和改进版 π0-FAST+Flow 对比，π0.5 显著更好。",
      "loc": "Sec. V-D，Fig. 12",
      "label": "原文结果"
     },
     {
      "source": "pi0-5",
      "target": "pi0",
      "type": "改掉",
      "reason": "π0 全程用 action expert 训练；π0.5 改为先用离散 FAST token 预训练、后训练才加入随机初始化的 action expert，并用单独的 MLP + adaptive RMSNorm 注入 flow 时间步。",
      "loc": "Sec. IV-B、IV-D，附录 A-E",
      "label": "原文结果"
     },
     {
      "source": "pi0-5",
      "target": "pi0-fast",
      "type": "沿用",
      "reason": "预训练阶段用 FAST 压缩式动作 tokenizer 把机器人动作写成离散 token 做 next-token 预测，作者引用其「离散训练更省算力」的结论。",
      "loc": "Sec. IV-B、Fig. 3、Sec. V-D",
      "label": "原文结果"
     }
    ]
   },
   "links": [
    {
     "title": "arXiv:2504.16054",
     "href": "https://arxiv.org/abs/2504.16054",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文",
     "href": "https://arxiv.org/html/2504.16054v1",
     "site": "arXiv"
    },
    {
     "title": "Physical Intelligence 博客",
     "href": "https://pi.website/blog/pi05",
     "site": "pi.website"
    },
    {
     "title": "π*0.6（后续工作）",
     "href": "https://arxiv.org/abs/2511.14759",
     "site": "arXiv"
    },
    {
     "title": "FAST（沿用的 tokenizer）",
     "href": "https://arxiv.org/abs/2501.09747",
     "site": "arXiv"
    }
   ]
  },
  {
   "id": "paper-nwyt",
   "short": "推扰在哪一步最致命",
   "pick": true,
   "title": "Not Where You Think: Which Steps Matter to Robot Policies",
   "orgs": "清华大学等（Haoyun Yang、Ziheng Huang、Ruixi Zhou、Junhao Wu、Xueyang Zhou、Yi Ding、Yongchao Chen）",
   "body": "在仿真 LIBERO 等八个任务套件上测四个 VLA 和两个 WAM：在接近物体时把手横向推开约 4 cm，成功率损失最大，大于抓取那一刻。原因是闭环纠偏太慢，夹爪又不等对齐就合上。限定：仿真为主，真机只有一个策略。",
   "tags": [
    "VLA",
    "world model",
    "benchmark",
    "failure analysis"
   ],
   "image": {
    "src": "asset:paper-2",
    "ratio": "825/234",
    "alt": "「Breaking / Fixing」方法图（arXiv:2612.03212 Fig. 2）：(a) 一次 OpenVLA-OFT rollout 被分成 free motion、approach、grasp、release 四个阶段；(b) 从同一个存档状态分出未推和被推 4.7 cm 的两支，被推的一支失败；(c) 残差策略只在一个窗口内（如 GRASP1）或全程（ALL）起作用",
    "credit": "arXiv:2612.03212 Figure 2（HTML 全文原图）",
    "file": "paper-2.png"
   },
   "skim": {
    "problem": "闭环 VLA / WAM 执行任务时，哪一步出错代价最大、哪一步最值得纠正：抓取接触那一刻，还是接近物体的过程？",
    "change": "不再整段报成功率，而是从同一存档状态分叉、只在某一阶段推手约 4 cm（Breaking），并训练只在 0.8 s 窗口内起作用的 RL 残差（Fixing）。",
    "result": "仿真 LIBERO-Long、6 个官方检查点：接近时推扰损失 34.1 个百分点，抓取时 13.6（Table 2，p<0.001）；八个套件里六个显著。抓取窗口的残差 RL 最难学，比自由运动少 10.3 个点。",
    "value": "值得升级精读，重点看 Sec. 5 的闭环模型：每步只恢复 ≤3.9% 偏移，夹爪按图像「看着够近」就合上。",
    "qualifiers": [
     "仿真为主（LIBERO、RoboCasa、SimplerEnv、VLABench）",
     "横向推扰，竖直 / 旋转推扰结论不同",
     "真机只有 π0.5、288 次 rollout",
     "残差不能改夹爪命令"
    ],
    "verdict": "升级精读",
    "chase": "追这个问题：「接近阶段最脆弱」到底是策略的性质，还是 LIBERO 控制器跟踪太慢（每个控制步只执行 26.5% 的指令）造成的？去看 Sec. 5「Slow tracking」「Loop interventions」和附录 S5.6（改增益、换控制器），以及 Table 1 里 RoboCasa、SimplerEnv 上差异不显著的几行。",
    "signals": [
     "Insight",
     "证据扎实",
     "可复用"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】Breaking：从同一存档状态跑一支不推、四支推（±x、±y），所有分支共享策略的随机种子，差值就是该阶段推扰的代价；LIBERO-Long 上共 11,254 个起点（Sec. 3.2）。Fixing：冻结策略，只在一个 16 步窗口内用 GRPO 训练一个小残差，减去未训练残差的「噪声救回」，得到学习到的救回量（Sec. 3.3）。阶段由仿真器状态定义：闭合 g 是物体在 12 cm 内时最早一次夹爪闭合指令，approach 起点在 g 前 0.5–0.85 s。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】Table 2：OpenVLA-OFT 接近 41.1 对抓取 16.2，π0 27.3 对 12.4，π0.5 19.6 对 11.0，GR00T N1.7 35.7 对 13.5，Cosmos Policy 27.3 对 11.0，RynnVLA-002 53.0 对 17.1。推扰损失在闭合前约 0.7 s 达到峰值（31.3 个点），闭合时降到 12.5。等位移对照下，接近仍比抓取多 13.1 个点（四个 VLA，p<0.001）。真机：双臂 Franka 上 π0.5 共 288 次，接近阶段扰动 96 次中失败 16 次，抓取 4 次；去掉「夹爪命令取反」这类扰动后，差异不再显著（p=0.17）。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】作者写明：Breaking 和 Fixing 都在仿真里做，用的是已发布检查点和规则定义的阶段；LIBERO 之外每个套件只测 1–3 个策略；闭环模型只覆盖 LIBERO-Long 和它的控制器（Sec. 6）。【我的解读】RoboCasa、SimplerEnv 上接近与抓取的差异不显著（p=0.21、0.43），说明结论可能和控制器或任务有关；真机部分只能给出方向，给不出大小。"
     }
    ]
   },
   "table": {
    "caption": "Table 1：约 4 cm 横向推扰造成的成功率损失（百分点）",
    "source": "数字从论文原文抄录（arXiv:2612.03212 Table 1）",
    "columns": [
     "基准",
     "策略",
     "无推扰成功率",
     "接近 A",
     "抓取 G",
     "A−G",
     "p"
    ],
    "rows": [
     [
      "LIBERO-Long",
      "4 VLA + 2 WAM",
      "91%",
      "34.1",
      "13.6",
      "20.1",
      "<0.001"
     ],
     [
      "LIBERO-Spatial",
      "同上",
      "98%",
      "24.6",
      "5.6",
      "18.7",
      "<0.001"
     ],
     [
      "LIBERO-Object",
      "同上",
      "97%",
      "23.7",
      "4.5",
      "18.5",
      "<0.001"
     ],
     [
      "LIBERO-Goal",
      "同上",
      "96%",
      "26.2",
      "5.2",
      "21.1",
      "<0.001"
     ],
     [
      "RoboCasa",
      "Cosmos Policy、GR00T N1.6",
      "63%",
      "12.6",
      "9.3",
      "2.5",
      "0.21"
     ],
     [
      "RoboCasa365",
      "π0、π0.5、GR00T N1.6",
      "57%",
      "7.4",
      "4.8",
      "2.3",
      "0.013"
     ],
     [
      "SimplerEnv",
      "GR00T N1.7",
      "62%",
      "8.1",
      "4.4",
      "3.8",
      "0.43"
     ],
     [
      "VLABench",
      "π0、π0.5",
      "42%",
      "18.6",
      "6.4",
      "11.0",
      "<0.001"
     ]
    ],
    "align": [
     "start",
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
     "title": "arXiv:2612.03212",
     "href": "https://arxiv.org/abs/2612.03212",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文",
     "href": "https://arxiv.org/html/2612.03212v1",
     "site": "arXiv"
    }
   ]
  },
  {
   "id": "paper-safetrack",
   "short": "安全条件全身跟踪",
   "title": "Safety-Conditioned Motion Tracking for Humanoid Robots",
   "orgs": "Amazon FAR / Stanford / UC Berkeley / NVIDIA（Daniel Morton、Marco Pavone、Carmelo Sferrazza、Koushil Sreenath）",
   "body": "给已经训练好的 G1 动作跟踪策略加一组「离障碍多近、往哪边安全」的观测，再经过惩罚和终止两段课程微调，仿真里八段 LAFAN1 动作的平均违例减少约 97%。真机避障靠动捕，只有定性演示。",
   "tags": [
    "humanoid",
    "WBC",
    "motion tracking",
    "safety"
   ],
   "image": {
    "src": "asset:paper-3",
    "ratio": "801/319",
    "alt": "上排：未修改的 LAFAN1 参考动作在障碍物和围栏附近直接跟踪会撞上；下排：Unitree G1 真机安全条件跟踪，分别演示工作区边界、避开锥桶和远离障碍时正常跟踪（arXiv:2612.03087 Fig. 1）",
    "credit": "arXiv:2612.03087 Figure 1（HTML 全文原图）",
    "file": "paper-3.png"
   },
   "skim": {
    "problem": "人形全身动作跟踪策略看不见环境，跟踪舞蹈、格斗等参考动作时会撞到障碍物或冲出工作区。",
    "change": "相对推理时套 CBF 安全滤波的 ConstrainedMimic，把安全写进策略：在已训好的 BeyondMimic 式跟踪器上加零初始化的安全观测，先惩罚、再按违例概率终止。",
    "result": "仿真 MuJoCo、Unitree G1、8 段 LAFAN1 动作：球形障碍平均违例从 1.75 降到 0.06 m·s（97.35%，Table II），没见过的圆柱、盒子场景也降 97% 以上；sprint1 只降 86%。",
    "value": "收藏作参考：想给 WBC 加避障又不想依赖精确接触模型时，这套观测设计可以直接借用。",
    "qualifiers": [
     "主要结果为仿真 sim-to-sim",
     "真机障碍与机器人位置靠动捕",
     "真机只有定性视频",
     "无严格安全保证"
    ],
    "verdict": "收藏作参考",
    "signals": [
     "可复用",
     "来源可信",
     "证据扎实"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】机器人用 10 个球近似（手、脚、膝、肘、骨盆、躯干），对最近 3 个障碍取 softmin 距离，再映射成接近度 p（无障碍时为 0，安全边界上为 1，进入不安全区后线性增长）；每个球观测 p、ṗ、∇p，以及按参考动作推演 0.5 s、1.0 s 后的 p（式 1–3）。障碍按「如果继续跟踪参考，2–4 s 后会在哪里」对抗采样（Table I）。第一层新增权重零初始化，所以空场景下输出与原策略完全一致（Sec. II-C2）。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】Table II 三个场景的平均违例：球形 1.75 → 0.46（惩罚）→ 0.06（终止），圆柱（分布外）1.95 → 0.07，盒子工作区（分布外）20.00 → 0.27。作者报告，只用惩罚时策略会「花一点违例换跟踪奖励」，终止阶段才接近零违例；先惩罚后终止比直接终止好约 5–10%。空场景下 MPJPE 只增加几个百分点（Fig. 3）。与 CBF 方法在 karate-chop 上对比：通用跟踪器加安全适配后穿透降到约 35%，再微调 1000 步（约 10 分钟）才完全避免碰撞，且比 CBF 更保守（Fig. 4）。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】作者写明放弃严格安全保证以换取更少的建模假设；sprint1 这类前倾高速动作仍难保证安全；感知改为机载 RGBD / 激光雷达留作后续工作。【我的解读】评测指标是积分违例距离，没有报告接触力或损坏风险；真机没有量化数字。"
     }
    ]
   },
   "video": {
    "title": "项目页：安全条件跟踪与盲跟踪的真机对比视频",
    "href": "https://amazon-far.github.io/safe_motion_tracking",
    "site": "amazon-far.github.io",
    "caption": "论文摘要给出的代码与视频页（本次未打开项目页，视频内容未核对）"
   },
   "links": [
    {
     "title": "arXiv:2612.03087",
     "href": "https://arxiv.org/abs/2612.03087",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文",
     "href": "https://arxiv.org/html/2612.03087v1",
     "site": "arXiv"
    }
   ]
  },
  {
   "id": "paper-praxis1",
   "short": "Praxis-1（Runway）",
   "title": "Praxis-1: From Video Pretraining to Robot Control",
   "orgs": "Runway（Anastasis Germanidis 等 27 位作者）",
   "body": "Runway 在 27B MoE 视频基础模型上接一个 314M 的动作专家，边想象未来视频边出动作。离线诊断显示，用真实未来读动作误差 1.14 cm，用自己想象的未来是 5.71 cm，瓶颈在视频预测。开源四个检查点，Apache 2.0。",
   "tags": [
    "world model",
    "VLA",
    "open-source",
    "human video"
   ],
   "image": {
    "src": "asset:paper-4",
    "ratio": "780/360",
    "alt": "Praxis-1 从同一张 DROID 场景首帧出发，按两条指令分别「想象」出 12.6 s 的未来：橙子放到盘子上，或放到砧板上；上为外部相机、下为腕部相机，首帧之后全部是生成画面（arXiv:2612.04352 Fig. 6）",
    "credit": "arXiv:2612.04352 Figure 6（HTML 全文原图）",
    "file": "paper-4.png"
   },
   "skim": {
    "problem": "在视频生成模型上做机器人策略（world action model）时，剩下的动作误差主要来自哪里，下一份算力该投到哪？",
    "change": "沿用 mimic-video 的做法，比较「从真实未来视频读动作」和「从模型自己想象的视频读动作」；视频骨干从不接收动作 token，动作专家只读它的中间层。",
    "result": "32 个留出 DROID 窗口：真实未来 1.14 cm，想象未来 5.71 cm（约 5 倍，Sec. 1）。RoboLab-120 官方协议 555/1200（46.25%），高于 FLUX 3 Action 42.9%、π0.5 28.0%（Table 5）；真机 Franka 88/100 对 80/100，p=0.18。",
    "value": "收藏作参考：「误差主要来自视频预测」这一诊断方法可以借用；真机对比只是持平。",
    "qualifiers": [
     "离线误差以遥操作示教为真值",
     "真机领先不显著（p=0.18）",
     "真机开发轮每任务 5 次",
     "RoboLab 榜首为驱动前沿大模型的智能体"
    ],
    "verdict": "收藏作参考",
    "signals": [
     "可复用",
     "Insight"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】先把全注意力预训练的视频骨干改成 chunk-causal 世界模型，再接动作专家，两者对同一块视频和动作联合去噪（Sec. 2）。中期训练数据中第一视角人类视频约占 48% token，机器人视频 37%，通用视频 14%（Sec. 1）。DROID 和 YAM 检查点只需两步联合去噪；单张 H100 上一次调用返回 1.6 s 动作，往返 0.14–0.18 s（Sec. 9）。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】Table 5：RoboLab-120 555/1200，95% Wilson 区间 [43.4, 49.1]；MolmoSpaces 147/320（45.9%）；SimplerEnv Google robot 80.0，同数据微调的 FLUX 3 Action 为 39.7；Noble Machines 机器人只用 29 分钟数据微调，仿真 15/15。与 GPT-6 Astra 在同一台 YAM 上比较：完成一个任务 Astra 慢 16.4 倍、贵 58 倍（Table 8）。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】作者写明：在测试规模内，更多预训练时长没有缩小想象与真实之间的差距；多步任务一句话指令 0/2；换一个相机位置成功率从 29/35 掉到 2/15；RoboLab 开发轮每任务只测 5 次（Sec. 13）。【我的解读】「瓶颈在视频预测」是离线代理指标上的结论，闭环成功率是否同样受它限制，还没有直接证明。"
     }
    ]
   },
   "table": {
    "caption": "Table 5 主结果（成功数 / 总数）",
    "source": "数字从论文原文抄录（arXiv:2612.04352 Table 5）",
    "columns": [
     "基准（协议）",
     "Praxis-1",
     "对照"
    ],
    "rows": [
     [
      "RoboLab-120（官方，每任务 10 次）",
      "555/1200（46.25%）",
      "FLUX 3 Action 42.9%，DreamZero 25.7%，π0.5 28.0%，GR00T N1.6 7.2%"
     ],
     [
      "MolmoSpaces（320 回合）",
      "147/320（45.9%）",
      "FLUX 3 Action 24.1%，π0.5 17.8%"
     ],
     [
      "真机 Franka FR3，10 任务 × 10 次",
      "88/100",
      "FLUX 3 Action 80/100"
     ],
     [
      "SimplerEnv Google robot（RT-1 微调）",
      "80.0",
      "FLUX 3 Action 39.7，RT-1 52.4"
     ]
    ],
    "align": [
     "start",
     "end",
     "start"
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.04352",
     "href": "https://arxiv.org/abs/2612.04352",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文",
     "href": "https://arxiv.org/html/2612.04352v1",
     "site": "arXiv"
    },
    {
     "title": "代码 runwayml/praxis-1-oss",
     "href": "https://github.com/runwayml/praxis-1-oss",
     "site": "GitHub"
    }
   ]
  }
 ],
 "labs": [
  {
   "id": "labs-prelude",
   "title": "欧盟资助的 OpenEuroLLM 发布首个开源模型 Prelude 9B：数据、代码、训练日志全部公开，登上 HN 首页第一（819 分）",
   "body": "OpenEuroLLM 联盟发布 Prelude 9B，是一个稠密、纯文本的基座模型，架构基本沿用 Qwen 3（36 层）。它在意大利 CINECA 的 Leonardo 超算上用 1,024 块 GPU 训练了约 10T token，覆盖 35 种语言，其中 80% 是英语、数学和代码。随模型一起公开的还有退火前后的检查点、训练数据、配置与代码、W&B 日志和评测结果，许可证为 Apache 2.0。官方说明它还没有做指令微调和安全对齐，不能直接当聊天机器人用，后训练版本将在几周内发布。HN 上该帖 819 分、206 条评论，是 12 月 4 日上午首页第一。",
   "image": {
    "src": "asset:news-4",
    "ratio": "1200/630",
    "alt": "OpenEuroLLM 标志",
    "credit": "OpenEuroLLM 官网 og:image",
    "file": "news-4.jpg"
   },
   "links": [
    {
     "title": "Prelude 9B: the first open model from OpenEuroLLM",
     "href": "https://openeurollm.eu/blog/prelude-announcement",
     "site": "OpenEuroLLM",
     "date": "2026-12-03"
    },
    {
     "title": "HN 讨论（819 分）",
     "href": "https://news.ycombinator.com/item?id=50749376",
     "site": "Hacker News",
     "date": "2026-12-03"
    }
   ]
  },
  {
   "id": "labs-minimax-m4",
   "title": "MiniMax 公布 M4 技术报告：2.74T 总参数、每 token 激活 66B、100 万上下文，KV cache 可以直接卸载到 SSD",
   "body": "MiniMax 在 GitHub 发布 MiniMax-M4 技术报告，这是一个原生多模态的 MoE 模型，总参数 2.74T，每个 token 激活 66B，上下文 100 万 token。报告称，为了缓解多种加速卡上的 HBM 容量限制，团队提出 MiniMax Sparse Attention 2（MSA2）和 MFlashKV，让运行时的 KV cache 能卸载到 SSD 而不增加延迟；强化学习部分采用「先扩展、再收缩」的策略。仓库目前写着「We will release the weights soon」，权重尚未放出。HN 帖子 420 分、145 条评论。",
   "links": [
    {
     "title": "MiniMax-AI/MiniMax-M4（技术报告）",
     "href": "https://github.com/MiniMax-AI/MiniMax-M4",
     "site": "GitHub",
     "date": "2026-12-03"
    },
    {
     "title": "HN 讨论（420 分）",
     "href": "https://news.ycombinator.com/item?id=50747624",
     "site": "Hacker News",
     "date": "2026-12-03"
    }
   ]
  },
  {
   "id": "labs-qwen4",
   "title": "Qwen4 开源系列首个模型上线：35B 总参数、激活 3B，线性注意力与稀疏注意力混合，原生 100 万上下文",
   "body": "Qwen 团队在 Hugging Face 放出 Qwen4-35B-A3B 的后训练权重，模型卡称这是 Qwen4 开源系列的开端，旗舰为闭源的 Qwen4-Max。参数结构是 35B 总参数、3B 激活，另有 20B 的 n-gram embedding 和 2B 的 MTP 模块；40 层按「3 层 Gated DeltaNet + 1 层 Qwen Sparse Attention」交替排列，原生支持 100 万 token 上下文，并带视觉编码器。模型卡强调长时程智能体任务和 token 效率，每轮思考更短。可以用 Transformers、vLLM、SGLang 部署，Qwen Cloud 的 API 将随后上线。",
   "links": [
    {
     "title": "Qwen/Qwen4-35B-A3B 模型卡",
     "href": "https://huggingface.co/Qwen/Qwen4-35B-A3B",
     "site": "Hugging Face",
     "date": "2026-12-04"
    }
   ]
  },
  {
   "id": "labs-crashtral",
   "title": "Mistral 发布首个物理基础模型 Crashtral：几秒内预测整车正面碰撞变形，明年 1 月开源权重",
   "body": "Mistral 发布 Mistral Crash Dynamics（Crashtral），定位为「物理基础模型」，能在几秒内预测车辆结构在正面碰撞中的完整变形过程，并能在不同车型之间泛化。官方称模型在 8 款车型的 40,000 次整车碰撞仿真上预训练，并在研究中把类似 LLM 的 scaling law 带到了整车碰撞仿真里。目前是早期预览，权重计划于 2027 年 1 月在 Hugging Face 开放；企业可以通过 Mistral Forge 用自有碰撞数据微调。对具身方向的启发是：用大规模仿真数据训练替代型物理模型，这条路线正在从流体、气象扩展到结构力学。",
   "image": {
    "src": "asset:news-5",
    "ratio": "2400/1440",
    "alt": "Mistral 博客题图：浅蓝底上的像素风小汽车图标",
    "credit": "Mistral 官网新闻配图",
    "file": "news-5.png"
   },
   "links": [
    {
     "title": "Mistral Crash Dynamics (Crashtral)",
     "href": "https://mistral.ai/news/mistral-crash-dynamics/",
     "site": "Mistral AI",
     "date": "2026-12-03"
    }
   ]
  }
 ],
 "industry": [
  {
   "id": "industry-miit-humanoid",
   "title": "工信部就 9 项人形机器人强制性国家标准征求意见：开机须声明机器身份，亲密接触前须用户确认，情感模式要能一键关闭",
   "body": "中国日报报道，工信部发布人形机器人伦理设计要求的强制性国家标准草案，征求意见期从 12 月 3 日到 12 月 9 日。草案要求机器人开机时明确声明机器身份、限制过度情感陪伴、亲密肢体接触前获得用户明确确认、提供一键关闭情感模式，并禁止诱导用户产生情感依赖；数据方面要求采集前知情同意、生物特征加密存储，退役时不可逆销毁全部数据。这项伦理标准是同时发布征求意见的 9 项强制性国家标准之一，其余包括电气安全、机械安全、电磁兼容和敏感个人信息保护，起草单位包括中国电子技术标准化研究院、优必选、北京大学、宇树和智元，制定周期 18 个月。BBC 报道称，中国预计今年人形机器人产量超过 10 万台。",
   "image": {
    "src": "asset:news-1",
    "ratio": "1024/576",
    "alt": "戴蓝色护目镜的仿人机器人头部特写（BBC 报道题图）",
    "credit": "BBC News 原文配图",
    "file": "news-1.jpg"
   },
   "links": [
    {
     "title": "China proposes mandatory ethical rules for humanoid robots",
     "href": "https://www.chinadaily.com.cn/a/202612/03/WS6b1149e5e4b03ebf851a0247.html",
     "site": "China Daily",
     "date": "2026-12-03"
    },
    {
     "title": "China seeks to regulate relationships between humans and robots",
     "href": "https://www.bbc.com/news/articles/ckpdwyxg0nn7o",
     "site": "BBC",
     "date": "2026-12-03"
    }
   ]
  },
  {
   "id": "industry-agility-usaf",
   "title": "Agility 的 Digit 人形机器人进入美国空军项目：在罗宾斯空军基地参与飞机检查，为期 18 个月",
   "body": "The Robot Report 报道，Asylon Robotics 拿到美国空军数百万美元的 SBIR Direct-to-Phase II 合同，将把 Agility 的 Digit 接入自家 DroneIQ 指挥平台，在佐治亚州罗宾斯空军基地 Warner Robins 航空后勤中心参与飞机检查。Digit 负责无人机和四足机器人做不了的精细动手工作，和 Asylon 的 Guardian 无人机、DroneDog 四足机器人配合；合同还包括开发一个智能体式机队管理器，让一名操作员同时调度空中、地面和人形机器人，目标是把任务完成时间缩短最多 50%。这是 Digit 首次离开物流场景，此前它主要在 GXO、丰田加拿大等工厂搬运周转箱，累计真实运行超过 65,000 小时。Agility 上个月通过 SPAC 在纳斯达克上市，12 月 3 日收盘价 8.77 美元。",
   "links": [
    {
     "title": "U.S. Air Force to test Agility's Digit humanoid in aircraft inspections",
     "href": "https://www.therobotreport.com/u-s-air-force-to-test-agilitys-digit-humanoid-in-aircraft-inspections/",
     "site": "The Robot Report",
     "date": "2026-12-03"
    }
   ]
  },
  {
   "id": "industry-cloudflare-pq",
   "title": "Cloudflare 把「全面后量子」目标从 2029 年提前到 2027 年，理由之一是 AI 加速了密码分析研究",
   "body": "Cloudflare 博客宣布，原定 2029 年完成的全面后量子迁移提前到 2027 年，所有依赖 RSA 或椭圆曲线的系统都要换掉。文章写明，提速的原因除了量子计算，还有「AI 加速的研究」，并引用前一天 NSA、CISA 与国家网络总监办公室的联合声明：新发现「影响部分在用密码的安全」，但目前「不构成迫在眉睫的普遍威胁」。Cloudflare 称目前 73% 的人类发起的连接已经使用后量子加密，下一步是用 Merkle Tree Certificates 等方案把身份认证也迁移到后量子。HN 上该帖 766 分、410 条评论；同一天 Tailscale 也发布了后量子密钥交换（324 分）。",
   "image": {
    "src": "asset:news-2",
    "ratio": "1200/628",
    "alt": "Cloudflare 博客题图：Project Quantum Leap: Cloudflare will be fully post-quantum in 2027",
    "credit": "Cloudflare 博客 og:image",
    "file": "news-2.png"
   },
   "links": [
    {
     "title": "Cloudflare will be fully post-quantum in 2027",
     "href": "https://blog.cloudflare.com/project-quantum-leap/",
     "site": "Cloudflare",
     "date": "2026-12-03"
    },
    {
     "title": "Post-quantum key exchange in Tailscale v1.106",
     "href": "https://tailscale.com/blog/pqc-key-exchange",
     "site": "Tailscale",
     "date": "2026-12-03"
    }
   ]
  },
  {
   "id": "industry-openweight-gap",
   "title": "Sebastian Raschka 量化开源与闭源差距：Kimi K3.1 Pro 落后 93 天，Amazon Ergo 落后 177 天",
   "body": "Sebastian Raschka 用 Artificial Analysis Progress Index v1 画出 2024 年 5 月到 2026 年 12 月开源权重模型相对闭源前沿的「落后天数」：以开源模型权重公开当天为准，往回找第一个达到同等分数的闭源模型。截至 12 月 3 日，闭源前沿 Claude Fable 5.2 得 368 分；中国开源领先者 Kimi K3.1 Pro 337 分，相当于 9 月 1 日的 Claude Fable 5.1，落后 93 天；美国开源领先者 Amazon Ergo 323 分，落后 177 天。历史上 Llama 3.1 405B 落后 71 天，DeepSeek-R1 落后 130 天。作者提醒，各家实验室可能更早在内部模型上达到过这些分数。HN 532 分、440 条评论。",
   "image": {
    "src": "asset:news-3",
    "ratio": "1410/1748",
    "alt": "开源权重模型落后闭源前沿的时间线图，下方表格列出 Claude Fable 5.2（368 分）、Kimi K3.1 Pro（337 分，落后 93 天）、Amazon Ergo（323 分，落后 177 天）",
    "credit": "Sebastian Raschka 博客原图",
    "file": "news-3.png"
   },
   "table": {
    "caption": "12 月 3 日的具体差距",
    "source": "数字从原文配图表格抄录（sebastianraschka.com）",
    "columns": [
     "领先模型",
     "分数",
     "首个达到同分的闭源模型",
     "落后"
    ],
    "rows": [
     [
      "Claude Fable 5.2（美国闭源）",
      "368",
      "基准",
      "0 天"
     ],
     [
      "Kimi K3.1 Pro（中国开源）",
      "337",
      "Claude Fable 5.1（2026-09-01）",
      "93 天"
     ],
     [
      "Amazon Ergo（美国开源）",
      "323",
      "Claude Fable 5（2026-06-09）",
      "177 天"
     ]
    ],
    "align": [
     "start",
     "end",
     "start",
     "end"
    ]
   },
   "links": [
    {
     "title": "How Far Behind Are Open-Weight Models?",
     "href": "https://sebastianraschka.com/blog/2026/how-far-behind-are-open-weight-models.html",
     "site": "Sebastian Raschka",
     "date": "2026-12-03"
    },
    {
     "title": "HN 讨论（532 分）",
     "href": "https://news.ycombinator.com/item?id=50748168",
     "site": "Hacker News",
     "date": "2026-12-03"
    }
   ]
  }
 ],
 "platforms": [
  {
   "id": "platforms-douyin",
   "title": "抖音热榜：前 50 只有一条 AI 词条，「AI女主米珂穿搭走进现实」第 7（865.9 万）；对应视频 13.8 万赞",
   "body": "抖音公开热榜接口在 10:37 返回的前 50 中，第 1 是「张安达6:1赵心童」1210.7 万；浏览器代理约 10:40 用已登录账号读取 douyin.com/hot，置顶多了一条「良法善治」（无热度），之后的排名整体后移一位，热度基本一致。直接和 AI 相关的只有第 7「AI女主米珂穿搭走进现实」865.9 万，搜索到的最热相关视频《没有不爱上米珂穿搭的义务！！》13.8 万赞、1.6 万评论，评论区高赞是「全世界都磕满分情侣姜叙臣米珂」（1,392 赞），讨论集中在角色 CP，而不是 AI 技术本身。其他上榜的有第 9「金正恩参观天津市有关企业」，以及短池世锦赛的两条（第 4、第 15）。第 18「科学修仙秘诀涨粉20万」可能和知识类账号有关，但没有读到对应视频。",
   "table": {
    "caption": "抖音热榜中与 AI / 时政 / 体育相关的条目（公开接口 10:37 排名）",
    "source": "抖音公开热榜接口（iesdouyin billboard）；与浏览器代理 10:40 读取的 douyin.com/hot 核对，后者排名多 1 位",
    "columns": [
     "排名",
     "词条",
     "热度"
    ],
    "rows": [
     [
      "7",
      "AI女主米珂穿搭走进现实",
      "865.9 万"
     ],
     [
      "9",
      "金正恩参观天津市有关企业",
      "859.3 万"
     ],
     [
      "4",
      "唐钱婷获短池世锦赛中国队首金",
      "1120.3 万"
     ],
     [
      "15",
      "张展硕破男子400自世界纪录",
      "781.7 万"
     ],
     [
      "18",
      "科学修仙秘诀涨粉20万",
      "776.6 万"
     ],
     [
      "33",
      "金铲铲PC版正式上线",
      "771.2 万"
     ]
    ],
    "align": [
     "end",
     "start",
     "end"
    ]
   },
   "links": [
    {
     "title": "抖音热榜",
     "href": "https://www.douyin.com/hot",
     "site": "抖音",
     "date": "2026-12-04"
    },
    {
     "title": "热榜第 7 相关视频：没有不爱上米珂穿搭的义务",
     "href": "https://www.douyin.com/video/7715006057328764480",
     "site": "抖音",
     "date": "2026-12-03"
    }
   ]
  },
  {
   "id": "platforms-xhs",
   "title": "小红书：仍然读不到热搜榜；「猜你想搜」出现「黄仁勋审查」「剑桥大学phd」，推荐流里黄仁勋听证会笔记 1,441 赞",
   "body": "浏览器代理打开小红书网页版，搜索框下只有历史记录和「猜你想搜」，没有热榜和热度值；公开聚合页 tophub 上的小红书榜仍停在 2026-06-07，不能当今天的数据。「猜你想搜」里和科技、学习相关的是「黄仁勋审查」和「剑桥大学phd」。推荐流里最集中的话题是黄仁勋国会听证会：《总觉得手头的杂活掉价？听听黄仁勋怎么回答》1,564 赞、602 收藏、169 评论；《黄仁勋听证会看了》1,441 赞、161 评论，评论区最高赞是「升职评审会的场景也差不多，帮忙的评委要尽可能把恶意评委发问时间挤掉」（1,420 赞）。以上都是页面上的互动数字，笔记内容本身没有逐条核实。",
   "links": [
    {
     "title": "小红书 探索页",
     "href": "https://www.xiaohongshu.com/explore",
     "site": "小红书",
     "date": "2026-12-04"
    },
    {
     "title": "笔记：黄仁勋听证会看了",
     "href": "https://www.xiaohongshu.com/explore/6b11d2e70000000028011d59",
     "site": "小红书",
     "date": "2026-12-04"
    },
    {
     "title": "笔记：总觉得手头的杂活掉价？听听黄仁勋怎么回答",
     "href": "https://www.xiaohongshu.com/explore/6b0faa8c000000002c019d71",
     "site": "小红书",
     "date": "2026-12-04"
    }
   ]
  },
  {
   "id": "platforms-hn",
   "title": "Hacker News 首页：开源模型扎堆，Prelude 9B 819 分、MiniMax-M4 420 分；黄仁勋听证会 99 分却有 287 条评论",
   "body": "约 10:38 通过 HN Algolia API 读取首页：第一是 OpenEuroLLM 的 Prelude 9B（819 分、206 条评论），第二是 Cloudflare 后量子提前到 2027 年（766 分、410 条评论），Raschka「开源模型落后多少」532 分、440 条评论，MiniMax-M4 420 分。后量子仍是安全圈的主线，Tailscale 后量子密钥交换 324 分。AI 与工作类有「I quit big tech to build with AI」92 分；Politico 关于黄仁勋参议院听证的报道 99 分，但有 287 条评论，评论数与分数之比是首页最高的。「Unmodified 748B DeepSeek-v4.1-Flash on one RTX 4090」209 分。",
   "table": {
    "caption": "HN 首页 AI / 安全相关帖子（约 10:38 读取）",
    "source": "HN Algolia API front_page 数据",
    "columns": [
     "帖子",
     "分数",
     "评论"
    ],
    "rows": [
     [
      "Prelude 9B open European model",
      "819",
      "206"
     ],
     [
      "Cloudflare will be fully post-quantum in 2027",
      "766",
      "410"
     ],
     [
      "How far behind are open-weight models?",
      "532",
      "440"
     ],
     [
      "MiniMax-M4, an open-weight multimodal MoE",
      "420",
      "145"
     ],
     [
      "Post-quantum key exchange in Tailscale v1.106",
      "324",
      "51"
     ],
     [
      "DeepSeek-v4.1-Flash on one RTX 4090",
      "209",
      "45"
     ],
     [
      "Jensen Huang's defiant approach before Senate committee",
      "99",
      "287"
     ]
    ],
    "align": [
     "start",
     "end",
     "end"
    ]
   },
   "links": [
    {
     "title": "Hacker News 首页",
     "href": "https://news.ycombinator.com/",
     "site": "Hacker News",
     "date": "2026-12-04"
    },
    {
     "title": "Jensen Huang Senate hearing（HN 讨论）",
     "href": "https://news.ycombinator.com/item?id=50753804",
     "site": "Hacker News",
     "date": "2026-12-03"
    }
   ]
  }
 ],
 "business": [
  {
   "id": "business-cognition",
   "title": "Cognition 三个月内估值从 480 亿涨到 780 亿美元：新融资超过 30 亿美元，年化收入超过 14 亿美元",
   "body": "Devin 的开发商 Cognition 宣布完成超过 30 亿美元的新融资，估值 780 亿美元，投资方包括 Founders Fund、General Catalyst、Lightspeed、Khosla Ventures 和 Avenir。TechCrunch 指出，这距离它 9 月以 480 亿美元估值融资 20 亿美元只有三个月，而 9 月那轮距离 5 月的 260 亿美元估值又只有四个月。公司称年化收入从 9 月的近 9 亿美元增长到超过 14 亿美元，每日合并的 Devin PR 增长 95%。新资金将投向「像同事团队一样工作的 AI」和软件安全两个方向，理由是模型找漏洞的能力已经非常强。",
   "image": {
    "src": "asset:news-6",
    "ratio": "1920/1080",
    "alt": "Cognition 标志题图：深色纹理背景上的 Cognition 字样",
    "credit": "Cognition 官方博客配图",
    "file": "news-6.png"
   },
   "links": [
    {
     "title": "Cognition at $78B",
     "href": "https://cognition.com/blog/cognition-at-78b",
     "site": "Cognition",
     "date": "2026-12-03"
    },
    {
     "title": "Cognition reaches $78B valuation just 3 months after hitting $48B",
     "href": "https://techcrunch.com/2026/12/03/cognition-reaches-78b-valuation-just-3-months-after-hitting-48b/",
     "site": "TechCrunch",
     "date": "2026-12-03"
    }
   ]
  },
  {
   "id": "business-baseten",
   "title": "推理平台 Baseten 完成 30 亿美元 G 轮，分两档估值 260 亿和 300 亿美元，净收入留存超过 400%",
   "body": "TechCrunch 报道，AI 推理基础设施公司 Baseten 完成 30 亿美元 G 轮融资，分两笔，估值分别为 260 亿和 300 亿美元，由 Sands Capital 和 Altimeter 领投，NVIDIA、CapitalG、Greylock 等参投。距离它 6 月以 110 亿、130 亿美元估值融资 15 亿美元只有半年。公司称年化收入比上一轮时增长到 3 倍，过去 12 个月净收入留存超过 400%，企业业务环比增长 6 倍，客户包括 Canva、Cognition、Coinbase。它的卖点之一是帮企业从闭源模型转向开源模型，并用自有数据做后训练。",
   "links": [
    {
     "title": "Inference startup Baseten raises $3B at $30B valuation",
     "href": "https://techcrunch.com/2026/12/03/inference-startup-baseten-raises-3b-at-30b-valuation/",
     "site": "TechCrunch",
     "date": "2026-12-03"
    },
    {
     "title": "Baseten Raises $3 Billion（新闻稿）",
     "href": "https://www.globenewswire.com/news-release/2026/12/03/3415029/0/en/baseten-raises-3-billion-to-help-companies-build-durable-intelligence.html",
     "site": "GlobeNewswire",
     "date": "2026-12-03"
    }
   ]
  },
  {
   "id": "business-xpeng-iron",
   "title": "何小鹏：IRON 人形机器人国内定价将超过 30 万元、毛利率约 50%，3–5 年内利润有望超过汽车业务",
   "body": "CnEVPost 援引证券时报报道，小鹏汽车董事长何小鹏表示，人形机器人 IRON 在国内的定价将高于 30 万元，毛利率可能在 50% 左右，并预计机器人业务利润在 3 到 5 年内超过汽车业务。按现有计划，约 98% 的机器人将供给外部商业伙伴，现阶段导购、讲解等商业服务场景最有经济性，之后再逐步进入工业场景。IRON 计划 2027 年 1 月硬件量产、一季度进店实习、二季度正式发布。他也承认触觉感知仍是主要技术难点。小鹏高管此前确认，12 月 29 日生效的足式机器人出口管制不影响整机出口。",
   "image": {
    "src": "asset:news-7",
    "ratio": "1600/900",
    "alt": "小鹏展厅：两台 IRON 人形机器人与四足机器人并排展示",
    "credit": "CnEVPost 原文配图",
    "file": "news-7.jpg"
   },
   "links": [
    {
     "title": "Xpeng humanoid robot to be priced over $44,740, CEO sees 50% margin",
     "href": "https://cnevpost.com/2026/12/03/xpeng-humanoid-robot-to-be-priced-over-usd-44740/",
     "site": "CnEVPost",
     "date": "2026-12-03"
    }
   ]
  }
 ],
 "politics": [
  {
   "id": "politics-huang-hearing",
   "title": "黄仁勋出席参议院银行委员会芯片出口管制听证：称「直到最近才看清英伟达在地缘政治中的位置」，司法部已就出口管制向英伟达发出传票",
   "body": "NPR 报道，美国参议院银行委员会 12 月 3 日举行题为「保护美国的 AI 优势：美国出口管制监督」的听证会，黄仁勋是唯一证人。他在开场陈述中说，自己「直到最近才看清英伟达在地缘政治中的位置」，公司正在加强防范。委员会主席 Tim Scott 和资深成员 Elizabeth Warren 分别追问先进芯片如何流入中国，以及他与客户公司高管 Alice Huang 的关系；美方官员称 Alice Huang 与中国情报机构有过接触，其公司正因涉嫌走私芯片接受调查。NPR 援引知情人士称，司法部已就可能违反出口管制向英伟达发出传票，公司在配合调查，且不被视为调查对象。这是黄仁勋本周第二次到国会，周二他已出席众议院两个委员会的闭门会议。",
   "links": [
    {
     "title": "Nvidia CEO Jensen Huang testifies to Senate committee",
     "href": "https://www.npr.org/2026/12/03/nx-s1-6058837/nvidia-jensen-huang-senate-hearing",
     "site": "NPR",
     "date": "2026-12-03"
    },
    {
     "title": "Protecting America's AI Advantage: Oversight of U.S. Export Controls（听证会页面）",
     "href": "https://www.banking.senate.gov/hearings/protecting-americas-ai-advantage-oversight-of-us-export-controls%E2%81%A0",
     "site": "US Senate Banking Committee",
     "date": "2026-12-03"
    }
   ]
  },
  {
   "id": "politics-israel",
   "title": "以色列组阁再生变数：贝内特拒绝依靠阿拉伯政党，他所在党团其余 6 名议员集体倒戈，直接与艾森科特谈判",
   "body": "半岛电视台报道，10 月 27 日大选后受命组阁的艾森科特原计划组建少数派政府，靠两个阿拉伯政党在信任投票中支持。12 月 2 日，前总理贝内特宣布不支持依赖阿拉伯政党联盟 Joint List 的政府。12 月 3 日上午，贝内特党团的其余 6 名议员联名表示将「独立继续」与艾森科特的 Yashar 党谈判，贝内特在党内被孤立。两个阿拉伯政党此次共获创纪录的 19 席；没有贝内特一方的 7 席，艾森科特阵营即使加上阿拉伯政党也只有 60 席，差 1 席过半。总统赫尔佐格给艾森科特的组阁期限到本周日。",
   "image": {
    "src": "asset:news-8",
    "ratio": "1920/1440",
    "alt": "贝内特（左）与艾森科特（右）交谈（路透社照片）",
    "credit": "半岛电视台原文配图（Reuters）",
    "file": "news-8.jpg"
   },
   "links": [
    {
     "title": "Israel's Bennett rejects an Eisenkot government backed by Arab parties",
     "href": "https://www.aljazeera.com/news/2026/12/3/israels-bennett-rejects-an-eisenkot-government-backed-by-arab-led-parties",
     "site": "Al Jazeera",
     "date": "2026-12-03"
    },
    {
     "title": "Bennett's party dumps him: What it means for Eisenkot, Israel gov't talks",
     "href": "https://www.aljazeera.com/news/2026/12/3/bennetts-party-dumps-him-what-it-means-for-eisenkot-israel-govt-talks",
     "site": "Al Jazeera",
     "date": "2026-12-03"
    }
   ]
  },
  {
   "id": "politics-kyiv",
   "title": "俄军空袭基辅，德国驻乌大使馆外立面受损、国家歌剧院一名乐手遇难，德国召见俄大使",
   "body": "BBC 报道，12 月 2 日俄军对乌克兰多地发动空袭，基辅至少 10 人死亡；德国驻基辅大使馆外立面受损，但无人受伤。俄军无人机还击中正在排练圣诞演出的乌克兰国家歌剧院，80 岁的低音提琴手 Oleksandr Melnyk 遇难，他自 1980 年起在该团演奏，剧院暂停全部演出。同一天哈尔科夫汽车总站遇袭，6 人死亡、34 人受伤，全国受伤人数超过 90 人。德国随后召见俄罗斯驻德大使，泽连斯基称这是「蓄意、公然而卑劣的俄罗斯恐怖行为」。",
   "image": {
    "src": "asset:news-9",
    "ratio": "1024/576",
    "alt": "基辅遇袭后建筑起火冒出浓烟，街头民众神情凝重（BBC 报道题图）",
    "credit": "BBC News 原文配图",
    "file": "news-9.jpg"
   },
   "links": [
    {
     "title": "German embassy in Kyiv damaged as 25 killed in Russian attacks across Ukraine",
     "href": "https://www.bbc.com/news/articles/cx7v2m90p87qo",
     "site": "BBC",
     "date": "2026-12-02"
    }
   ]
  },
  {
   "id": "politics-kim-tianjin",
   "title": "金正恩结束三天两夜国事访华，最后一站天津：参观乳品企业和天津港，抖音热榜第 9",
   "body": "澎湃新闻 12 月 3 日发布视频，金正恩当天参观天津市有关企业。据韩国《今日亚洲》中文版报道，天津考察是这次为期三天两夜的国事访问的最后一站：3 日上午他与夫人李雪主参观国企天津海河乳品有限公司，随后参观天津港；前一天由全国政协主席王沪宁陪同参观城市规划展览馆和古文化街。中国外交部发言人毛宁 3 日下午表示「此次访问已经结束」。报道称，朝鲜最高领导人上一次以国事访问形式访华是 1982 年。这条在抖音热榜排第 9，热度 859.3 万。",
   "image": {
    "src": "asset:news-10",
    "ratio": "700/589",
    "alt": "金正恩一行夜间步行参观天津古文化街",
    "credit": "韩国《今日亚洲》中文版原文配图",
    "file": "news-10.jpg"
   },
   "links": [
    {
     "title": "视频丨金正恩参观天津市有关企业",
     "href": "https://www.thepaper.cn/newsDetail_forward_34615263",
     "site": "澎湃新闻",
     "date": "2026-12-03"
    },
    {
     "title": "金正恩结束首次国事访华启程回国 天津考察为行程收官",
     "href": "https://cn.asiatoday.co.kr/view.php?key=20261204000934581",
     "site": "今日亚洲",
     "date": "2026-12-04"
    }
   ]
  }
 ],
 "world": [
  {
   "id": "world-swim",
   "title": "短池游泳世锦赛「水立方」一日双金：19 岁张展硕 3 分 31 秒 81 打破尘封 14 年的 400 米自由泳世界纪录",
   "body": "新华社报道，12 月 3 日在国家游泳中心「水立方」进行的 2026 年短池游泳世锦赛上，中国队一天拿下两金。张展硕以 3 分 31 秒 81 夺得男子 400 米自由泳冠军，打破保持了 14 年的 3 分 32 秒 25 世界纪录；唐钱婷以 1 分 02 秒 62 卫冕女子 100 米蛙泳，为中国队拿下本届首金，她前一晚的半决赛游出 1 分 02 秒 17，打破了保持 13 年的世界纪录。当天美国女子 4×200 米自由泳接力以 7 分 27 秒 66 夺冠，把本队的世界纪录缩短了 2.47 秒。抖音热榜上，唐钱婷首金排第 4（1120.3 万），张展硕破纪录排第 15。",
   "links": [
    {
     "title": "短池游泳世锦赛：张展硕破世界纪录 唐钱婷卫冕",
     "href": "https://www.xinhuanet.com/sports/20261204/2f86aaa932ae435881570c9529928b97/c.html",
     "site": "新华网",
     "date": "2026-12-04"
    }
   ]
  }
 ],
 "videos": [
  {
   "title": "「升职答辩也是这样」：黄仁勋在参议院被连番追问，普通人能从中学到怎样回答尖锐问题？",
   "detail": "切入点：小红书推荐流今天最集中的话题是黄仁勋国会听证，《黄仁勋听证会看了》1,441 赞，评论区最高赞是「升职评审会的场景也差不多，帮忙的评委要尽可能把恶意评委发问时间挤掉」（1,420 赞），另一条「毕业论文评审也一样」（264 赞）；「猜你想搜」里出现「黄仁勋审查」。海外：HN 上 Politico 报道 99 分、287 条评论，NPR 报道他开场就承认「直到最近才看清英伟达在地缘政治中的位置」。热点来源：小红书推荐流和猜你想搜（浏览器代理读取，12 月 4 日约 10:40），NPR 12 月 3 日报道。评论区在吵什么：大家把听证会当成「答辩现场」，讨论怎样在被围攻时控制节奏，也有人只记住了他早年刷厕所的经历。戳中的痛点：读研答辩、升职评审、面试被追问时不知道怎么接。和 AI 交叉：听证会的核心是 AI 芯片出口管制和走私，背后是中美 AI 竞争；可以顺带讲清楚这件事为什么影响国内买卡和用模型。你的视角：作为准备 PhD 申请和组会汇报的研究者，可以对照学术答辩讲三种回答技巧。关键数字：1,441 赞 / 1,420 赞评论；HN 287 条评论；本周第二次到国会。结构：1）念高赞评论开场：「这不就是答辩现场吗」 2）30 秒讲清听证会在问什么：芯片怎么流到中国 3）他用了哪几种回答方式：承认事实、划定边界、表态配合 4）对应到答辩：先承认局限，再讲你能保证什么 5）AI 芯片管制对普通开发者的实际影响"
  },
  {
   "title": "AI 角色「米珂」的穿搭走进现实冲上热榜，工信部同一天出草案：机器人要「限制过度情感陪伴」",
   "detail": "切入点：抖音热榜第 7「AI女主米珂穿搭走进现实」865.9 万热度，最热相关视频 13.8 万赞、1.6 万评论，评论区高赞「全世界都磕满分情侣姜叙臣米珂，姜叙臣米珂就是天生一对！！！」（1,392 赞）、「结婚！原地结婚！」（444 赞）。同一天，工信部发布人形机器人伦理强制性国家标准草案：开机要声明机器身份，要限制过度情感陪伴，要能一键关闭情感模式，还不得诱导情感依赖（征求意见到 12 月 9 日）。热点来源：抖音公开热榜接口（12 月 4 日 10:37）和浏览器代理读取的相关视频；中国日报、BBC 12 月 3 日报道。海外讨论：BBC 以「中国要管人和机器人之间的关系」为题报道。评论区在吵什么：观众把 AI 角色当真人嗑 CP；米珂具体出自哪部 AI 作品，本次没有核实【待验证】。戳中的痛点：对虚拟角色的情感投入、AI 陪伴的边界。和 AI 交叉：同样的情感投射放到有实体的人形机器人上，监管已经开始划线。你的视角：做人形机器人的研究者，可以讲清楚现在的人形机器人能做什么、不能做什么，「情感模式」技术上是怎么实现的。关键数字：865.9 万热度；13.8 万赞；9 项强制性国家标准；征求意见期 7 天。结构：1）米珂热榜开场：大家在嗑一个 AI 角色 2）同一天的工信部草案，四条要求念给观众听 3）为什么要管：中国今年预计产量超过 10 万台（BBC） 4）研究者视角：今天的人形机器人离「陪伴」还差什么 5）提问观众：你能接受机器人陪伴家里的老人吗"
  },
  {
   "title": "开源模型只比最强闭源晚 3 个月？一天之内 Qwen4、MiniMax-M4、欧洲 Prelude 扎堆发布",
   "detail": "切入点：Sebastian Raschka 12 月 3 日的统计，中国开源领先者 Kimi K3.1 Pro 只落后闭源前沿 93 天，美国开源领先者 Amazon Ergo 落后 177 天；同一天 Qwen4-35B-A3B（激活 3B、原生 100 万上下文）上线，MiniMax-M4 公布 2.74T 参数的技术报告，欧盟资助的 Prelude 9B 登上 HN 第一（819 分）。热点来源：HN 首页（Algolia API，12 月 4 日约 10:38）：Raschka 文章 532 分 / 440 条评论，MiniMax-M4 420 分。国内热榜：抖音前 50 没有对应词条，小红书推荐流有 DeepSeek 相关内容（浏览器代理旁证），热度以海外数据为准。评论区在吵什么：开源到底是「追上了」还是「永远慢半拍」，以及作者提醒的实验室内部模型可能更早达到这些分数。戳中的痛点：普通人和小团队该用闭源 API 还是自己部署开源模型。和 AI 交叉：Baseten 刚融 30 亿美元，卖点就是帮企业从闭源转到开源。你的视角：在实验室自己部署过模型，可以讲 3B 激活的模型在一张消费级显卡上意味着什么。关键数字：93 天 / 177 天；368 对 337 分；Qwen4 激活 3B；HN 819 分。结构：1）一张图看懂「落后多少天」 2）同一天的三个开源发布各有什么不同 3）为什么分数接近不等于好用：上下文、工具调用、中文 4）普通人怎么选：三种场景 5）研究者提醒：基准分是代理指标"
  }
 ],
 "sources": [
  "https://arxiv.org/list/cs.RO/new",
  "https://arxiv.org/abs/2504.16054",
  "https://arxiv.org/html/2504.16054v1",
  "https://pi.website/blog/pi05",
  "https://arxiv.org/abs/2511.14759",
  "https://arxiv.org/abs/2501.09747",
  "https://arxiv.org/html/2612.03212v1",
  "https://arxiv.org/html/2612.03087v1",
  "https://arxiv.org/html/2612.04352v1",
  "https://github.com/runwayml/praxis-1-oss",
  "https://aihot.news/",
  "https://news.ycombinator.com/",
  "https://hn.algolia.com/api/v1/search?tags=front_page",
  "https://openeurollm.eu/blog/prelude-announcement",
  "https://github.com/MiniMax-AI/MiniMax-M4",
  "https://huggingface.co/Qwen/Qwen4-35B-A3B",
  "https://mistral.ai/news/mistral-crash-dynamics/",
  "https://www.chinadaily.com.cn/a/202612/03/WS6b1149e5e4b03ebf851a0247.html",
  "https://www.bbc.com/news/articles/ckpdwyxg0nn7o",
  "https://www.therobotreport.com/u-s-air-force-to-test-agilitys-digit-humanoid-in-aircraft-inspections/",
  "https://blog.cloudflare.com/project-quantum-leap/",
  "https://tailscale.com/blog/pqc-key-exchange",
  "https://sebastianraschka.com/blog/2026/how-far-behind-are-open-weight-models.html",
  "https://www.douyin.com/hot",
  "https://www.iesdouyin.com/web/api/v2/hotsearch/billboard/word/",
  "https://www.douyin.com/video/7715006057328764480",
  "https://www.xiaohongshu.com/explore",
  "https://www.xiaohongshu.com/explore/6b11d2e70000000028011d59",
  "https://www.xiaohongshu.com/explore/6b0faa8c000000002c019d71",
  "https://cognition.com/blog/cognition-at-78b",
  "https://techcrunch.com/2026/12/03/cognition-reaches-78b-valuation-just-3-months-after-hitting-48b/",
  "https://techcrunch.com/2026/12/03/inference-startup-baseten-raises-3b-at-30b-valuation/",
  "https://cnevpost.com/2026/12/03/xpeng-humanoid-robot-to-be-priced-over-usd-44740/",
  "https://www.npr.org/2026/12/03/nx-s1-6058837/nvidia-jensen-huang-senate-hearing",
  "https://www.banking.senate.gov/hearings/protecting-americas-ai-advantage-oversight-of-us-export-controls%E2%81%A0",
  "https://www.aljazeera.com/news/2026/12/3/bennetts-party-dumps-him-what-it-means-for-eisenkot-israel-govt-talks",
  "https://www.bbc.com/news/articles/cx7v2m90p87qo",
  "https://www.thepaper.cn/newsDetail_forward_34615263",
  "https://cn.asiatoday.co.kr/view.php?key=20261204000934581",
  "https://www.xinhuanet.com/sports/20261204/2f86aaa932ae435881570c9529928b97/c.html"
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
