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
 "window": "新闻覆盖新加坡时间 12 月 8 日上午约 10:30 至 12 月 9 日上午约 11:30，入选条目都点开了原始报道或官方发布。aihot.news 今天的 curl 抓取只返回一段 JS 校验页，没有拿到条目，AI 线索改用 HN 首页（约 11:20 SGT）、Humanoids Daily、The Robot Report 和网页搜索。路透原文抓取返回 401，涉及路透独家的条目引用的是《日本时报》转载页和其他媒体的原文。加拿大枪击案诉讼一条引用的是《经济时报》对美联社报道的转述（美联社页面抓取返回 403）。论文部分：按你点名重做。精读 Fast-RUA 读 arXiv v2 HTML 全文（正文无附录）、项目页（含 SFT 数据拆分表和高清图）、GitHub README 与 Hugging Face 模型卡；三篇泛读 LocoManiLab（v4）、LocoMan（v2）、HuScale 逐篇读了 HTML 全文和附录，HuScale 的图取自项目页。精读 CLIP 沿用早上的版本（v1 HTML 全文和 PDF）。平台：抖音热榜和小红书来自浏览器助手今天上午的只读抓取（抖音未登录、未打开话题详情；小红书网页端没有热搜榜，只用了「猜你想搜」和推荐流卡片）。",
 "focus": "今天的论文按你点的四篇重做。精读 Fast-RUA：开源 Qwen3.8-27B 每轮写一小段 Python、调 3D 工具控制机械臂，先短推理 SFT 再做 LIBERO 上的 GRPO；要分清 LIBERO 训练套件 88.76%、held-out 的 RoboLab-120 50.8%、真机 70%（每任务 10 次）三个数。CLIP 精读照常保留在后面。泛读三篇都是人形 loco-manipulation 的基准和数据：LocoManiLab 把 12 个策略和 5 个全身控制器放进同一协议，LocoMan 给出 121 个任务的 SONIC 遥操作数据集，HuScale 不靠遥操作批量合成示教。AI 动态看 Memories.ai 的第一人称视频标注模型、成都 2.05 米的鸿鹄贰号，以及 Anthropic 的密码学禁令。",
 "cover": {
  "src": "asset:paper-2",
  "ratio": "1856/612",
  "alt": "Fast-RUA 训练与部署流程（arXiv:2612.06021 Figure 3）：左栏是 RoboDojo 仿真里的示教——读出「9 − 2」、抓起数字 7、填进空位，下方是同一个 Python 会话里第 1、3、4、11 轮的代码（robot.measure 测数字牌和牌位、细化测量、条件闭合夹爪、张开并复位）；中栏是后训练：SFT 用「机器人历史 → 代码加可选文字」和「图像加问题 → 推理加答案」两类样本，RL 按一组 rollout 的成败（1 / 0）给正负优势值，同一 rollout 的策略 token 共用一个优势值；右栏是 Franka 真机部署：RGB-D 画面和工具反馈进入本地推理的 Fast-RUA，输出机械臂和夹爪指令，画面里机器人在白板上解 √x + 1 = 3",
  "credit": "arXiv:2612.06021 Figure 3（项目页高清原图）",
  "file": "paper-2.png"
 },
 "highlights": [
  {
   "lead": "1",
   "title": "精读 Fast-RUA：开源 27B 模型写代码控制机器人，每轮决策不到 1 秒",
   "detail": "held-out 的 RoboLab-120：带工具 20.0→SFT 42.1→SFT+RL 50.8（Fig. 4c）；Franka 真机 35/50 对同一 harness 基础模型 9/50（Table 2）。",
   "meta": "arXiv:2612.06021",
   "target": "paper-fastrua"
  },
  {
   "lead": "2",
   "title": "精读 CLIP：N×N 相似度矩阵，和「零样本匹敌有监督」的边界",
   "detail": "ImageNet 零样本 11.5→76.2（Table 1）；27 个数据集 16 胜 11 负，KITTI Distance −34.0、CLEVRCounts −18.2（Figure 5）。",
   "meta": "arXiv:2103.00020",
   "target": "paper-clip"
  },
  {
   "lead": "3",
   "title": "LocoManiLab：人形策略见过的任务 80%，没见过的场景 8%",
   "detail": "XR-1 见过任务 80.2%、未见任务 25.2%、未见场景 8.2%；控制器里成功率最高的 ALMI 摔倒也更多（Table 2、Sec. 4.3）。",
   "meta": "arXiv:2610.30876",
   "target": "paper-locomanilab"
  },
  {
   "lead": "4",
   "title": "Memories.ai 推出五个第一人称视频标注模型，称成本约为 GPT-6 Astra 的 1/270",
   "detail": "Hand0 腕部位置误差 22.3 mm 对次优 40.5 mm（公司自报）；权重不公开。",
   "meta": "Memories.ai",
   "target": "labs-memories-replay"
  }
 ],
 "callout": "和你最相关：LocoManiLab 值得升级精读。它把人形 loco-manipulation 的两层拆开评：同一批任务上比 12 个策略，再在浴室场景里比 SONIC、AMO、HEFT、ALMI、ScaleBFM 五个全身控制器，并发现成功率最高的控制器未必动作最好（Sec. 4.3）。选底层控制器时可以借它的判据：除了成功率，还要看摔倒次数和机械功率。Fast-RUA 给的是另一条路：把底层能力包成工具，让 VLM 写代码去调；作者自己写明离散工具调用不适合连续全身控制（Sec. 5），这正是人形上要补的那一层。",
 "papersIntro": "今天的论文按你点名重做：精读 Fast-RUA（robot-use agent，按需精读，不占精读计划），三篇泛读都是人形 loco-manipulation 的基准与数据——LocoManiLab、LocoMan、HuScale，首屏按四问写：研究什么、改了什么、关键结果和条件、对你的阅读价值。精读计划里的 CLIP 保留在 Fast-RUA 之后，内容不变。",
 "papers": [
  {
   "id": "paper-fastrua",
   "deepRead": true,
   "onDemand": true,
   "short": "Fast-RUA：实时 robot-use agent 的后训练",
   "title": "Fast-RUA: Post-Training a Real-Time Robot-Use Agent",
   "orgs": "RobotEra Team（项目负责人 Yanjiang Guo；核心贡献 Yanjiang Guo、Haodong Yan、Zhide Zhong；指导 Jianyu Chen）",
   "body": "你点名的精读，不占精读计划的位置。Fast-RUA 把开源的 Qwen3.8-27B 后训练成 robot-use agent：模型每轮写一小段 Python，调用 3D 感知和运动工具，读回执行反馈再写下一轮。两招是把几何计算交给 robot.find / robot.measure，以及用非思考模式 SFT 把每轮推理压到约 100–300 token，之后在 LIBERO 上做 GRPO。重点分清三个数各自回答什么：LIBERO 训练套件上 88.76%、held-out 的 RoboLab-120 上 50.8%、Franka 真机 5 个任务 70%（每任务 10 次）。",
   "tags": [
    "robot-use agent",
    "tool use",
    "RL post-training",
    "VLM"
   ],
   "image": {
    "src": "asset:paper-2",
    "ratio": "1856/612",
    "alt": "Fast-RUA 训练与部署流程（arXiv:2612.06021 Figure 3）：左栏是 RoboDojo 仿真里的示教——读出「9 − 2」、抓起数字 7、填进空位，下方是同一个 Python 会话里第 1、3、4、11 轮的代码（robot.measure 测数字牌和牌位、细化测量、条件闭合夹爪、张开并复位）；中栏是后训练：SFT 用「机器人历史 → 代码加可选文字」和「图像加问题 → 推理加答案」两类样本，RL 按一组 rollout 的成败（1 / 0）给正负优势值，同一 rollout 的策略 token 共用一个优势值；右栏是 Franka 真机部署：RGB-D 画面和工具反馈进入本地推理的 Fast-RUA，输出机械臂和夹爪指令，画面里机器人在白板上解 √x + 1 = 3",
    "credit": "arXiv:2612.06021 Figure 3（项目页高清原图）",
    "file": "paper-2.png"
   },
   "images": [
    {
     "src": "asset:paper-2",
     "ratio": "1856/612",
     "alt": "Fast-RUA 训练与部署流程（arXiv:2612.06021 Figure 3）：左栏是 RoboDojo 仿真里的示教——读出「9 − 2」、抓起数字 7、填进空位，下方是同一个 Python 会话里第 1、3、4、11 轮的代码（robot.measure 测数字牌和牌位、细化测量、条件闭合夹爪、张开并复位）；中栏是后训练：SFT 用「机器人历史 → 代码加可选文字」和「图像加问题 → 推理加答案」两类样本，RL 按一组 rollout 的成败（1 / 0）给正负优势值，同一 rollout 的策略 token 共用一个优势值；右栏是 Franka 真机部署：RGB-D 画面和工具反馈进入本地推理的 Fast-RUA，输出机械臂和夹爪指令，画面里机器人在白板上解 √x + 1 = 3",
     "credit": "arXiv:2612.06021 Figure 3（项目页高清原图）",
     "file": "paper-2.png"
    },
    {
     "src": "asset:paper-2b",
     "ratio": "1856/531",
     "alt": "LIBERO 强化学习的效果与效率（arXiv:2612.06021 Figure 5）：(a) 训练成功率曲线，Fast-RUA 第 30 步到 88.76%，PEAR（xhigh 推理强度）第 225 步 74.4%，红色虚线为 GPT-6 Astra 参考 80.6%，另有 PEAR+Harness 和 PEAR+Harness+CoT Length Penalty 两条；(b) 平均回复长度（对数轴）：PEAR 约 4,670 token，PEAR+Harness 4,574，加长度惩罚 164，Fast-RUA 106；(c) 训练 GPU 小时约 20,000 / 3,200 / 1,700 / 650；(d) 每轮推理延迟约 14.6 / 14.0 / 1 / 1 秒",
     "credit": "arXiv:2612.06021 Figure 5（项目页高清原图）",
     "file": "paper-2b.png"
    }
   ],
   "links": [
    {
     "title": "arXiv:2612.06021",
     "href": "https://arxiv.org/abs/2612.06021",
     "site": "arXiv"
    },
    {
     "title": "HTML 全文（v2）",
     "href": "https://arxiv.org/html/2612.06021v2",
     "site": "arXiv"
    },
    {
     "title": "项目页",
     "href": "https://roboterax.github.io/Fast-RUA/",
     "site": "RobotEra"
    },
    {
     "title": "代码（训练、harness、本地推理）",
     "href": "https://github.com/roboterax/Fast-RUA",
     "site": "GitHub"
    },
    {
     "title": "Fast-RUA-27B-RL 模型卡",
     "href": "https://huggingface.co/Haodong082399/Fast-RUA-27B-RL",
     "site": "Hugging Face"
    }
   ],
   "deep": {
    "scope": "材料范围：arXiv:2612.06021 HTML 全文（v2，Sec. 1–5，含 Table 1–2、Figure 1–6；正文没有附录）；项目页（含 SFT 数据按模拟器的拆分表，以及 Figure 1–6 的高清原图）；GitHub README 的模型清单和发布记录；Hugging Face 上 Fast-RUA-27B-RL 的模型卡。没有读 PEAR、RoboLab、uni-robot-agent 的原文，凡是引用它们的数字都来自本文的转述。",
    "twoThings": [
     "一个 robot-use agent 的「动作」到底是什么：一轮 Python 代码怎样从头部相机画面变成机械臂运动，3D 工具替模型做掉了哪一段计算？",
     "88.76%、50.8%、70% 三个数各自回答什么问题：哪个是训练环境上的成功率、哪个是 held-out 泛化，harness、SFT 和 RL 各自贡献多少？"
    ],
    "opening": [
     "场景：桌上摆着「9 − 2 = □」的数字牌和一块空牌位，指令是把正确的数字放上去（Figure 3 左，RoboDojo 仿真）。VLA 的做法是从画面直接输出末端动作，需要大量同领域示教；robot-use agent（RUA）的做法是让一个 VLM 看图、写代码去调用机器人接口，像 computer-use agent 操作电脑那样操作机器人（Sec. 1、Sec. 2.1）。【原文结果】作者转述的现状是：GPT-6 Astra、Claude Fable 5.2 这类闭源模型当 RUA，在准静态操作上已经很强，但一个桌面任务要几十分钟；开源模型直接当 RUA 很差，Qwen3.8-27B 不带工具在 RoboLab-120 上只有 5.4%（Sec. 1、Fig. 4b）；PEAR 用纯仿真 RL 训练开源模型，作者转述其完整一轮约 30,000 H100 等效 GPU 小时，降低推理强度后 LIBERO 从 74.4% 跌到 21.9%（Sec. 1）。",
     "作者先看闭源模型在推理里做什么：它们大量写代码，用相机内外参、双目三角化、射线与平面求交来恢复物体位置（Sec. 1）。押注有两条：把这类几何计算做成现成的 3D 工具，模型只决定「测哪个、去哪里」；把长推理压成一两句计划加代码，用非思考模式 SFT 学会，再用仿真 RL 提高成功率。如果押注成立，实验里应该看到三件事：只加工具，未训练的模型就明显变好；先 SFT 再 RL 收敛更快、回复更短、每轮延迟降到 1 秒内；在没参与训练的 RoboLab 和真机上也有提升，而不只是 LIBERO 训练曲线变高。"
    ],
    "method": [
     {
      "q": "一轮「动作」长什么样：从头部相机画面到夹爪闭合，经过哪几步？",
      "blocks": [
       {
        "p": "跟着 Figure 3 左边的 RoboDojo 样本走一遍。图里给出了第 1、3、4、11 轮的代码，中间几轮原文没有展示，下面只讲给出的部分。【原文结果】harness 为每个 episode 开一个新的 Python 会话，初始上下文 H₀ 是任务指令和初始相机画面；第 k 轮模型输出 a_k（一段或几段 Python 加可选文字），harness 依次执行，返回打印输出、最后一个表达式的值、报错或模型请求的新画面 o_{k+1}，再按时间顺序拼回上下文（Sec. 3.1，Eq. 1，Figure 2）。"
       },
       {
        "steps": [
         {
          "k": "第 1 轮：测量",
          "v": "【原文结果】模型读出「9 − 2」后写 seven = robot.measure(('head', (380,272))) 和 pad = robot.measure(('head', (392,204)))，参数是头部相机加图上的像素坐标。robot.measure 有深度时用深度点估计物体中心和尺寸，只有 RGB 时用轮廓和相机几何；robot.find 则按文字描述或图像位置返回候选掩码（Sec. 3.1，Figure 3）。这一步替掉的，就是闭源模型原来自己写的内外参换算。"
         },
         {
          "k": "变量留在会话里",
          "v": "【原文结果】Python 会话跨轮保留变量和函数，后面的运动指令可以直接引用 seven 这个测量结果（Sec. 3.1）。第 3 轮靠近之后，模型把存下的 seven 再交给 robot.measure 细化抓取位置（Figure 3 第 [3] 行）。Sec. 3.1 的文字说测的是「6 号牌」，和图里的 7 不一致，这里以图为准。"
         },
         {
          "k": "第 4 轮：带条件执行",
          "v": "【原文结果】if m.ok: g = robot.gripper('right','close'); print(g)：只有上一步检查通过才闭合夹爪，打印结果作为反馈进入下一轮（Figure 3）。Sec. 4.3 描述的一条 LIBERO rollout 也是这个模式：用测到的碗的位置选抓取点，检查候选位姿是否可达，闭合夹爪，只有夹爪报告抓住了才抬起，然后请求新画面。"
         },
         {
          "k": "第 11 轮：放下并复位",
          "v": "【原文结果】在牌位上方 robot.gripper('right','open')，再 robot.home()（Figure 3）。仿真里环境终止或预算用完时循环结束（Sec. 3.1）。"
         },
         {
          "k": "这一刻模型看到什么",
          "v": "【原文结果】模型看到的只有指令、画面和工具反馈，没有模拟器状态。采示教时 harness 保留初始画面，图像超出预算后把较早的后续图像换成文字占位，文字结果全部保留（Sec. 3.1）。真机上可以在两次运动之间请求外部或腕部 RGB-D 相机的新画面（Sec. 3.1）。"
         }
        ]
       },
       {
        "figure": {
         "img": {
          "src": "asset:paper-2",
          "ratio": "1856/612",
          "alt": "Fast-RUA 训练与部署流程（arXiv:2612.06021 Figure 3）：左栏是 RoboDojo 仿真里的示教——读出「9 − 2」、抓起数字 7、填进空位，下方是同一个 Python 会话里第 1、3、4、11 轮的代码（robot.measure 测数字牌和牌位、细化测量、条件闭合夹爪、张开并复位）；中栏是后训练：SFT 用「机器人历史 → 代码加可选文字」和「图像加问题 → 推理加答案」两类样本，RL 按一组 rollout 的成败（1 / 0）给正负优势值，同一 rollout 的策略 token 共用一个优势值；右栏是 Franka 真机部署：RGB-D 画面和工具反馈进入本地推理的 Fast-RUA，输出机械臂和夹爪指令，画面里机器人在白板上解 √x + 1 = 3",
          "credit": "arXiv:2612.06021 Figure 3（项目页高清原图）",
          "file": "paper-2.png"
         },
         "read": "怎么读这张图：从左往右三栏。左栏上半是仿真里的三帧（读出 9 − 2、抓起 7、填空），下半是同一个 Python 会话里的代码，方括号是轮次。中栏是两种训练：SFT 用「机器人历史 → 代码加可选文字」和「图像加问题 → 推理加答案」两类样本，RL 按一组 rollout 的成败给正负优势值。右栏是真机部署，向下的箭头是 RGB-D 画面和工具反馈进入模型，向上的是机械臂和夹爪指令。中栏底部那句要记住：一次 rollout 里所有策略 token 共用同一个优势值。"
        }
       }
      ]
     },
     {
      "q": "SFT 的「正确答案」从哪来，为什么要关掉思考模式？",
      "blocks": [
       {
        "p": "【原文结果】示教来自 GPT-6 Astra：给它同一个 harness，在 RoboDojo、LIBERO-PRO、RoboTwin 2.0、RoboCasa 四个模拟器里做任务，并要求它在每个代码块之前只写简短推理。用模拟器的终局判定挑出成功轨迹，判定本身不放进交互历史。每一轮 (H_k, a_k) 是一个训练对，目标 a_k 是老师的代码加文字，按学生的部署格式写，思考关闭（Sec. 3.2、Sec. 4.1）。"
       },
       {
        "table": {
         "caption": "SFT 示教数据按模拟器拆分",
         "source": "照项目页 Supervised fine-tuning 一节的表原样抄录；arXiv 正文只给合计（Sec. 4.1）",
         "columns": [
          "模拟器",
          "任务设定",
          "轨迹",
          "决策步"
         ],
         "rows": [
          [
           "RoboDojo",
           "50",
           "594",
           "11,803"
          ],
          [
           "LIBERO-PRO",
           "155",
           "1,240",
           "8,929"
          ],
          [
           "RoboTwin 2.0",
           "50",
           "482",
           "4,341"
          ],
          [
           "RoboCasa",
           "51",
           "477",
           "8,859"
          ],
          [
           "合计",
           "306",
           "2,793",
           "33,932"
          ]
         ],
         "align": [
          "start",
          "end",
          "end",
          "end"
         ]
        },
        "read": "怎么读这张表：先看最后一列和轨迹列的比值（我按表中数字自算）：RoboDojo 和 RoboCasa 每条轨迹约 19–20 个决策步，LIBERO-PRO 约 7 步，RoboTwin 2.0 约 9 步，所以长任务主要来自前两者。再对照后面的实验：RL 用的是 LIBERO 四个标准套件，SFT 里用的是 LIBERO-PRO，两者不是同一份任务表；RoboLab 不在这张表里，所以它能当 held-out。"
       },
       {
        "p": "【作者解释】为什么用非思考模式：老师的简短推理和 Qwen 自己在思考模式下的长推理差别很大，所以只监督空思考块之后的 token，每个目标是一两句推理加可执行代码（Sec. 3.2）；每个回复约 100–300 token，能在 1 秒内生成（Sec. 1）。为了不忘掉通用视觉能力，同时训练 FineVision 和 LLaVA-OneVision-1.5 的 VQA 样本，目标是基础模型开着思考模式自己生成的完整回答；两类样本数量 1:1，损失在每个来源内部按 token 数归一化后各占一半（Eq. 2），这样 VQA 回答更长也不会压过机器人样本。"
       }
      ]
     },
     {
      "q": "RL 阶段的奖励从哪来，一条轨迹的成败怎样分到每个 token？",
      "blocks": [
       {
        "p": "【原文结果】从 SFT checkpoint 出发，在 LIBERO 四个套件上收集 rollout，思考仍关闭。每个 episode 只有一个终局奖励：完成任务为 1，否则为 0。每个任务和初始状态采 8 条 rollout，只保留有成有败的组；8 条全成功的初始状态之后少采（Sec. 3.3）。算法是 GRPO：优势值等于本条奖励减组均值、再除以组标准差加 10⁻⁶，乘一个掩码，只有模型生成的 token 为 1，工具输出和相机画面只作上下文（Eq. 3）。所以同一条 rollout 里每一轮的代码和文字共用同一个优势值。"
       },
       {
        "p": "【我的解读】信用分配完全交给组内对比：一条十几轮的 rollout 里到底哪一轮写错了，RL 并不知道，只知道整条比同组其他条好还是差。回复短、轮次少在这里有两层好处：rollout 便宜，组内对比的信号也更集中。原文没有做按轮分配奖励的对照，这一点只是推测。"
       }
      ]
     }
    ],
    "experiments": [
     {
      "title": "Figure 5：LIBERO 上收敛更快，功劳是 harness、SFT，还是「回复变短」？",
      "question": "要区分三种解释：收敛快是因为 3D 工具让任务本身变简单；是因为 SFT 给了好起点；还是只是因为回复变短、rollout 变便宜。最后一种如果成立，直接给 RL 加长度惩罚就能得到同样的效果。",
      "setup": "Figure 5 四条曲线都在 LIBERO 四个标准套件上：PEAR（xhigh 推理强度，用的是 PEAR 论文报告的曲线，不是重跑）、PEAR+Harness（同样做直接 RL，但换成本文的工具接口）、PEAR+Harness+CoT Length Penalty（再对超过 400 token 的回复按超出量线性扣奖励，扣到超出 1,200 token 为止）、Fast-RUA（先 SFT 再 RL）。(a) 训练成功率，(b) 平均回复长度（对数轴），(c) 估算的训练 GPU 小时，(d) 每轮推理延迟（Sec. 4.2、Sec. 4.3）。注意 (a) 是 RL 正在训练的那个环境上的成功率。",
      "observed": "【原文结果】Fast-RUA 第 30 次更新到 88.76%，约 10 小时、约 650 GPU 小时；PEAR 直接 RL 收敛到 74.4%；GPT-6 Astra 最大推理强度的参考线是 80.6%（Sec. 4.2，Fig. 5a、5c）。只换工具接口：第 30 次更新时 PEAR+Harness 约 65%，原接口的 PEAR 还不到 20%；未训练的基础模型在第 0 步就从 1.6% 升到约 20%（Sec. 4.3）。回复长度依次约 4,670（PEAR 报告值）、4,574、164、106 token；训练成本约 20,000、3,200、1,700、650 GPU 小时；每轮延迟约 14.6、14.0、1、1 秒（Fig. 5b–d 的数值标签）。本文三条曲线分别在第 50、80、30 次更新收敛（Fig. 5 图注）。",
      "verdict": "在 LIBERO 训练环境上，从 PEAR 到 PEAR+Harness 的大跳跃归因于工具接口；把延迟降到约 1 秒的是回复变短，长度惩罚单独就能做到；SFT 额外带来的是收敛更快（30 对 80 次更新）、成本更低（约 650 对约 1,700 GPU 小时），以及下一组 RoboLab 上 50.8% 对 45.0% 的差别。",
      "lookAgain": "【待验证】PEAR 的成本有两个说法：Sec. 1 写完整 PEAR 约 30,000 H100 等效 GPU 小时，Fig. 5c 标的是约 20,000，Sec. 4.2 写的是 Fast-RUA 少 30 倍，原文没有说明口径。Hugging Face 上发布的 Fast-RUA-27B-RL 模型卡写的是 44 次 RL 更新，和正文的 30 次不同，不清楚发布版和论文报告的是不是同一个 checkpoint。Fig. 5 没有误差带，也没写每次更新评估了多少个 episode。",
      "figure": {
       "img": {
        "src": "asset:paper-2b",
        "ratio": "1856/531",
        "alt": "LIBERO 强化学习的效果与效率（arXiv:2612.06021 Figure 5）：(a) 训练成功率曲线，Fast-RUA 第 30 步到 88.76%，PEAR（xhigh 推理强度）第 225 步 74.4%，红色虚线为 GPT-6 Astra 参考 80.6%，另有 PEAR+Harness 和 PEAR+Harness+CoT Length Penalty 两条；(b) 平均回复长度（对数轴）：PEAR 约 4,670 token，PEAR+Harness 4,574，加长度惩罚 164，Fast-RUA 106；(c) 训练 GPU 小时约 20,000 / 3,200 / 1,700 / 650；(d) 每轮推理延迟约 14.6 / 14.0 / 1 / 1 秒",
        "credit": "arXiv:2612.06021 Figure 5（项目页高清原图）",
        "file": "paper-2b.png"
       },
       "read": "怎么读这张图：先看 (a)。金色是 Fast-RUA，深灰是 PEAR，深蓝和浅蓝是本文接口下的两种直接 RL，红色虚线是 GPT-6 Astra 的 80.6%。比较同一个横坐标 30 上的四条线，不要只比各自的终点，因为它们的收敛步数不同（30、50、80、225）。再看 (b)：浅蓝和金色都压到 200 token 以下，说明长度惩罚也能把回复变短。最后对照 (c)(d)：两者延迟都是约 1 秒，差别在训练 GPU 小时（约 1,700 对约 650）。"
      }
     },
     {
      "title": "Figure 4(b)(c)：在没参与训练的 RoboLab-120 上，SFT 和 RL 各贡献多少？",
      "question": "LIBERO 上的高分可能只是对训练环境的拟合。要区分：后训练学到的是能迁移的工具使用习惯，还是只记住了 LIBERO 和 SFT 那四个模拟器里的任务。",
      "setup": "Figure 4(c) 与 Sec. 4.2：RoboLab-120 不在 SFT 数据里，也不是 RL 环境；120 个任务、每个任务 2 个种子、默认布局，SFT 和 SFT+RL 两个 checkpoint 用同样的提示、工具和解码设置。模型规模一组用同一份 SFT 数据训 4B、9B、27B，思考关闭（Sec. 4.3）。Figure 4(b) 里的外部基线（π0.5、Cosmos3-Nano-Policy、PEAR）数字取自 PEAR 论文和 RoboLab 排行榜（图注），不是本文在同一协议下重跑的。",
      "observed": "【原文结果】Qwen3.8-27B 带工具 20.0%，SFT 后 42.1%，再做 LIBERO RL 后 50.8%；同一底座不经 SFT 直接 RL 是 45.0%（Fig. 4c，Sec. 4.2、Sec. 4.3）。同一份 SFT 数据：4B 18.3%、9B 30.8%、27B 42.1%；9B 的 SFT 模型已高于 π0.5 的 28.0% 和只在 LIBERO 上训练的 PEAR 的 22.1%（Sec. 4.3）。每个数字对应 120 个任务 × 2 个种子共 240 个 episode，原文没有给置信区间。",
      "verdict": "在 RoboLab-120 这个仿真 held-out 基准上，SFT 是最大的一步（+22.1 个点），LIBERO 上的 RL 增益也迁移了过来（+8.7 个点）。【我的解读】45.0% 对 50.8% 在 240 个 episode 上约是 14 个 episode 的差别，是否超出种子带来的波动，原文没有给出判断依据。",
      "lookAgain": "【待验证】RoboLab 与 SFT 用到的 RoboCasa 是否共享物体资产或场景，原文只说 RoboLab 的任务没有出现在 SFT 数据和 RL 环境里（Sec. 4.2），没有讨论资产重叠。另外，真机那个 checkpoint 在 SFT 阶段额外加了 RoboLab 的轨迹（Sec. 4.4），所以「RoboLab 是 held-out」只对这张图里的 checkpoint 成立。4B 的 SFT 模型（18.3%）比不训练、只带工具的 27B（20.0%）还低，规模本身的作用不能忽略。",
      "table": {
       "caption": "Figure 4(b)(c)：RoboLab-120 零样本成功率（%）",
       "source": "数字从 arXiv:2612.06021 Figure 4 柱子上的数值标签抄录（用项目页高清版核对）；标「引用」的行由本文引自 PEAR 与 RoboLab 排行榜",
       "columns": [
        "模型 / 训练阶段",
        "成功率"
       ],
       "rows": [
        [
         "Qwen3.8-27B，不带工具（引用）",
         "5.4"
        ],
        [
         "Qwen3.8-27B 基础模型 + harness",
         "20.0"
        ],
        [
         "Qwen3.5-4B，SFT",
         "18.3"
        ],
        [
         "Qwen3.5-9B，SFT",
         "30.8"
        ],
        [
         "Qwen3.8-27B，SFT",
         "42.1"
        ],
        [
         "Qwen3.8-27B，直接 RL（无 SFT）",
         "45.0"
        ],
        [
         "Fast-RUA：Qwen3.8-27B，SFT + RL",
         "50.8"
        ],
        [
         "π0.5（引用）",
         "28.0"
        ],
        [
         "Cosmos3-Nano-Policy（引用）",
         "36.8"
        ],
        [
         "PEAR，仅 LIBERO（引用）",
         "22.1"
        ],
        [
         "PEAR，LIBERO + RoboDojo（引用）",
         "37.3"
        ]
       ],
       "align": [
        "start",
        "end"
       ]
      },
      "read": "怎么读这张表：先看 27B 的四行：基础模型带工具 20.0，SFT 42.1，SFT + RL 50.8，直接 RL 45.0。SFT 贡献 22.1 个点，LIBERO 上的 RL 再加 8.7 个点；不做 SFT 直接 RL 比先 SFT 再 RL 低 5.8 个点。再看 4B：18.3 比不训练的 27B 带工具还低。最后看「引用」行：它们不是同一协议下跑的，只能当量级参考。"
     },
     {
      "title": "Table 2：真机上的 70% 对 18%，比较的是什么？",
      "question": "要区分：真机上的提升来自后训练，还是来自 harness 本身。如果主要来自 harness，那带着同样工具的基础模型也应该接近。",
      "setup": "Table 2 与 Sec. 4.4：Franka Research 3（DROID 布置，外部和腕部 RGB-D 相机），5 个训练里没出现过的任务，每个任务 10 次；两列用完全相同的 3D 感知与控制 harness，只差在模型是否经过后训练。真机 checkpoint 没用任何真机数据，但 SFT 阶段额外加了与真机同为 DROID 布置的 RoboLab 仿真轨迹。没有在真机上和 VLA 或闭源模型对比。",
      "observed": "【原文结果】合计 35/50（70%）对 9/50（18%），五个任务全部提升；颜色匹配抽屉 50% 对 0%，按盖色分拣试管 80% 对 30%；每轮决策延迟低于 1 秒（Table 2，Sec. 4.4）。另有两个只做定性展示的任务：读手写方程 √x + 1 = 3 并用马克笔写出 4，以及三盘汉诺塔七步移完、约 3.5 分钟（Figure 6A–B，Sec. 4.4）。",
      "verdict": "在同一套工具下，后训练让真机成功率从 18% 升到 70%（各 50 次）。这个对照固定了 harness，所以增益可以归到后训练；但它回答不了 RUA 和 VLA 谁更强，也拆不出 RL 在真机上的贡献：原文没写真机 checkpoint 是否做过 RL，也没有只做 SFT 的真机对照。",
      "lookAgain": "手写方程和汉诺塔是挑选出来的定性演示（项目页也注明这两个是 qualitative），不计入 70%。每格只有 10 次，一格差 10 个百分点就是一次试验。",
      "table": {
       "caption": "Table 2：Franka Research 3 真机零样本成功率（%，每任务 10 次）",
       "source": "照 arXiv:2612.06021 Table 2 原文抄录；两列使用同一套 3D 感知与控制 harness",
       "columns": [
        "任务",
        "Qwen3.8-27B + Harness",
        "Fast-RUA"
       ],
       "rows": [
        [
         "(C) Color-matched drawers",
         "0",
         "50"
        ],
        [
         "(D) Sorting tubes",
         "30",
         "80"
        ],
        [
         "(E) Marker in cup",
         "20",
         "70"
        ],
        [
         "(F) Tree handover",
         "30",
         "70"
        ],
        [
         "(G) Tile equation",
         "10",
         "80"
        ],
        [
         "Overall",
         "18",
         "70"
        ]
       ],
       "align": [
        "start",
        "end",
        "end"
       ]
      },
      "read": "怎么读这张表：先看最后一行 18 对 70，也就是 9/50 对 35/50。再逐行看：提升最大的是 Tile equation（10 → 80）和 Color-matched drawers（0 → 50）；后者是唯一要开关抽屉的多步任务，也是 Fast-RUA 成功率最低的一项，和下面的失败案例对得上。"
     }
    ],
    "failure": {
     "title": "抽屉任务：模型反复用水平姿态去够把手，为什么自己改不过来？",
     "task": "【原文结果】开抽屉（Sec. 4.4 的 Steerability 一段）。对应的定量任务是 Table 2 的 Color-matched drawers：把方块放进同色抽屉再关上，Fast-RUA 10 次成功 5 次，是五个任务里最低的。",
     "right": "【原文结果】感知和计划这一层没出问题：模型找到了把手，也给出了接近动作的代码。",
     "wrong": "【原文结果】它一再以 pitch = 0°（水平）去接近把手，触发逆运动学（IK）报错；人给出「用 60° pitch 接近」这句提示之后，它才调整过来并完成任务（Sec. 4.4）。",
     "cause": "【作者解释】作者把这个例子当作 RUA 的优点「可引导性」来写：语言提示或技能可以帮它改策略。原文没有分析它为什么收到 IK 报错后不会自己换角度。【我的解读】harness 已经把执行错误作为反馈返回给模型（Sec. 3.1），问题出在下一轮的决策上；作者在局限里也写到，难的规划和失败恢复可能需要更多推理，而 Fast-RUA 为了速度把每轮推理压得很短（Sec. 5）。【待验证】Table 2 里抽屉任务那 5 次失败有多少属于这一类，原文没有拆分。",
     "lesson": "这个案例帮读者区分两种失败：没看懂场景，和看懂了却不会根据工具报错换做法。后者正是用短推理换速度的代价所在。评测 RUA 时只看成功率，会把这两种失败记成同一个 0，值得单独统计「收到报错之后有没有换策略」。"
    },
    "takeaways": [
     "在准静态的桌面操作上（Franka 真机 5 个任务，仿真 LIBERO 与 RoboLab），把几何计算交给 3D 工具、把每轮推理压到一两句，再做仿真 RL，开源 27B 模型可以做到每轮不到 1 秒的决策：RoboLab-120 从 20.0% 到 50.8%，真机从 18% 到 70%（Fig. 4c、Table 2）。",
     "延迟降到约 1 秒的直接原因是回复变短，长度惩罚单独也能做到；SFT 的作用是让 RL 起点更高、收敛更快（30 对 80 次更新），在 held-out 的 RoboLab 上也更好（50.8% 对 45.0%）。88.76% 是 LIBERO 训练套件上的成功率，不能当泛化指标（Fig. 5、Sec. 4.3）。"
    ],
    "lookHere": "Figure 5 的 (b)–(d)，加上 Sec. 4.3「Effectiveness of SFT」一段。带着这个问题去看：长度惩罚已经把回复压到 164 token、延迟约 1 秒，那 SFT 相对它到底多给了什么？答案只在收敛步数、GPU 小时和 RoboLab 上 45.0 对 50.8 这三处。",
    "research": "【我的解读】和你的人形 loco-manipulation 的联系在「工具」这一层。Fast-RUA 的工具是机械臂的 IK、抓取和 RGB-D 测量；作者自己在局限里写，离散的 Python 调用不适合连续力控和动态技能，下一步可以把学到的视觉运动策略作为可调用的技能接进 harness（Sec. 5）。放到人形上，对应的做法是把导航、全身控制器（例如 SONIC 的参考跟踪）和抓取策略包成工具，agent 只决定调用顺序和目标。要补的条件有两个：一个随机体移动而更新相机外参的 measure 工具（Fast-RUA 用的是固定外部相机加腕部相机）；一个能执行代码调用、带逐任务成功判据的人形仿真当 RL 环境。今天泛读的 LocoMan 和 LocoManiLab 都在 MuJoCo 里给了逐任务的成功判据，能不能拿来当终局奖励还要看它们的接口【待验证】。HuScale 已经让 GPT6 Astra 通过工具调用标定人形原子技能（HuScale Sec. 3.1），是 RUA 思路在人形数据生成上的一个用法。",
    "history": "【原文结果】按本文 Sec. 2.1 的梳理：用代码或结构化 3D 表示把语言接到机器人控制的思路，来自 Code as Policies 和 VoxPoser；CodeAct 把可执行代码当成 agent 的动作接口；之后闭源前沿模型当 RUA 在零样本操作上表现很强，uni-robot-agent 用统一 harness 让开源权重模型也能零样本操作，PEAR 则用不带工具的仿真 RL 训练开源 VLM。Fast-RUA 的位置是把工具、短推理 SFT 和仿真 RL 放到一起，目标是本地部署和实时决策。这些前作本次都没有打开原文核对。",
    "followups": [
     {
      "name": "Fast-RUA-Qwen4-35B-A3B-SFT（同团队 2026-12-07 发布的模型，不是论文）",
      "href": "https://github.com/roboterax/Fast-RUA",
      "kept": "【作者解释】从名字和 README 的发布记录看，沿用同一套 harness 和 SFT 流程，只是还没做 RL【待验证】。",
      "changed": "【作者解释】底座换成 Qwen4-35B-A3B；README 自报 RoboLab 成功率比 Fast-RUA-27B-SFT 更高、中位推理延迟不到它的一半，没有给出具体数字。"
     }
    ],
    "corrections": [
     "「开源 RUA 在 LIBERO 上超过 GPT-6 Astra」这句话要加条件：88.76% 是 RL 训练套件上的成功率，80.6% 是 PEAR 论文报告的 GPT-6 Astra 参考值，两者不是同一协议下的 held-out 对比（Sec. 4.2）。",
     "Table 1 的通用能力保持（MMMU 80.78、RealWorldQA 81.83、ERQA 64.25，基础模型为 80.70、84.10、68.50）来自一个单独训练的 SFT checkpoint，不是 RL 之后的 Fast-RUA，虽然表注写的是 SFT+RL 流程（Sec. 4.2）。"
    ]
   },
   "library": {
    "id": "fast-rua",
    "short": "Fast-RUA",
    "title": "Fast-RUA: Post-Training a Real-Time Robot-Use Agent",
    "year": 2026,
    "venue": "arXiv 2612.06021（v2）",
    "orgs": "RobotEra",
    "links": [
     {
      "title": "arXiv:2612.06021",
      "href": "https://arxiv.org/abs/2612.06021"
     },
     {
      "title": "HTML 全文 v2",
      "href": "https://arxiv.org/html/2612.06021v2"
     },
     {
      "title": "项目页",
      "href": "https://roboterax.github.io/Fast-RUA/"
     },
     {
      "title": "代码",
      "href": "https://github.com/roboterax/Fast-RUA"
     }
    ],
    "areas": [
     {
      "area": "sys2",
      "sub": "sys2-rua"
     },
     {
      "area": "sys2",
      "sub": "sys2-reasoning"
     },
     {
      "area": "arch",
      "sub": "fnd-rl"
     }
    ],
    "whatItDoes": "把开源的 Qwen3.8-27B 后训练成 robot-use agent：模型每轮写一小段 Python，调用 3D 感知（find、measure）和运动工具，读回执行反馈再决定下一轮；先用 GPT-6 Astra 在四个模拟器里的简短示教做非思考模式 SFT，再在 LIBERO 上做 GRPO，部署时每轮决策不到 1 秒。",
    "mechanism": "持久 Python 会话的 harness 把相机几何、深度测量和 IK 做成工具，模型只输出一两句计划加代码；SFT 只监督空思考块之后的 token，并以 1:1 混入基础模型自己生成的 VQA 回答防遗忘；RL 用 0/1 终局奖励、每组 8 条 rollout、只保留有成有败的组，同一 rollout 的所有生成 token 共用一个优势值。",
    "keyResults": [
     {
      "text": "LIBERO 四个套件上第 30 次 RL 更新训练成功率 88.76%，约 650 GPU 小时；PEAR 直接 RL 74.4%，GPT-6 Astra 参考 80.6%。",
      "loc": "Sec. 4.2，Figure 5a、5c"
     },
     {
      "text": "held-out 的 RoboLab-120：基础模型带工具 20.0%，SFT 42.1%，SFT + RL 50.8%；不经 SFT 直接 RL 45.0%；同样 SFT 数据下 4B / 9B / 27B 为 18.3% / 30.8% / 42.1%。",
      "loc": "Figure 4c，Sec. 4.2、Sec. 4.3"
     },
     {
      "text": "只加 3D 工具：未训练的基础模型 RoboLab-120 从 5.4% 到 20.0%，LIBERO 第 0 步从 1.6% 到约 20%；第 30 次更新时 PEAR+Harness 约 65%，原接口 PEAR 不到 20%。",
      "loc": "Sec. 4.3，Figure 1、Figure 4"
     },
     {
      "text": "平均回复长度 Fast-RUA 106 token、加长度惩罚的直接 RL 164、PEAR+Harness 4,574；每轮延迟约 1 / 1 / 14.0 秒。",
      "loc": "Figure 5b、5d"
     },
     {
      "text": "Franka Research 3 真机 5 个未见任务、每任务 10 次：Fast-RUA 35/50（70%），同一 harness 的基础模型 9/50（18%）。",
      "loc": "Table 2，Sec. 4.4"
     }
    ],
    "limitations": [
     {
      "label": "原文结果",
      "text": "88.76% 是 RL 训练所用的 LIBERO 套件上的成功率，Figure 5 没有误差带；held-out 证据只有 RoboLab-120 的 240 个 episode 和 50 次真机试验。",
      "source": "Sec. 4.2、Figure 5、Table 2"
     },
     {
      "label": "原文结果",
      "text": "外部基线（π0.5、Cosmos3-Nano-Policy、PEAR）的 RoboLab 数字引自 PEAR 和排行榜，不是同一协议下重跑；真机没有和 VLA 或闭源模型对比。",
      "source": "Figure 4 图注、Sec. 4.4"
     },
     {
      "label": "作者解释",
      "text": "离散的 Python 调用不适合连续力控、动态或灵巧技能；对 3D 感知的依赖使执行对 RGB-D 噪声、遮挡、反光和标定漂移敏感；难的规划和失败恢复可能需要更多推理。",
      "source": "Sec. 5 Limitations"
     },
     {
      "label": "我的解读",
      "text": "开抽屉时模型反复以水平姿态接近把手、触发 IK 报错，要人给提示才改过来，说明短推理下的失败恢复是薄弱环节；真机抽屉任务 50% 是五项里最低。",
      "source": "Sec. 4.4、Table 2"
     },
     {
      "label": "待验证",
      "text": "PEAR 训练成本在 Sec. 1（约 30,000 GPU 小时）和 Figure 5c（约 20,000）不一致；Hugging Face 上 RL 模型写的是 44 次更新，正文是 30 次。",
      "source": "Sec. 1、Figure 5c、Hugging Face 模型卡"
     }
    ],
    "openQuestions": [
     {
      "qid": "q-rua-reasoning-budget",
      "note": "Fast-RUA 关掉思考换来了不到 1 秒的决策，但开抽屉的失败要人提示才能恢复；作者提出按轮自适应分配思考 token，没有给出实验。",
      "label": "作者解释"
     },
     {
      "qid": "q-cotrain-forgetting",
      "note": "Fast-RUA 直接测了通用能力：VQA 联合训练的 SFT checkpoint 在 MMMU 上与基础模型相差 0.1 个点以内，RealWorldQA −2.27、ERQA −4.25；但测的是单独训练的 SFT checkpoint，不是 RL 后的模型。",
      "label": "原文结果"
     },
     {
      "qid": "q-trials",
      "note": "真机每任务 10 次、RoboLab 每任务 2 个种子，RoboLab 上 45.0% 对 50.8% 约为 240 个 episode 中 14 个的差别，原文没有置信区间。",
      "label": "我的解读"
     },
     {
      "qid": "q-rua-whole-body",
      "note": "作者建议把学到的视觉运动策略作为可调用技能接进 harness；人形上这意味着把全身控制器和导航包成工具，测量工具还要随机体移动更新外参。",
      "label": "我的解读"
     }
    ],
    "newQuestions": {
     "q-rua-reasoning-budget": {
      "area": "sys2",
      "text": "robot-use agent 什么时候需要长推理、什么时候一两句就够？短推理换来的实时性，代价主要落在失败恢复上吗？按轮自适应分配思考 token 有没有受控对照？"
     },
     "q-rua-whole-body": {
      "area": "sys2",
      "text": "把全身控制器、导航和学到的操作策略包成可调用工具后，robot-use agent 能不能做人形 loco-manipulation？离散工具调用和连续全身控制之间的接口该放在哪一层？"
     }
    },
    "borrow": "如果要做或评估「VLM 调工具控制机器人」：先像 Figure 4c 那样把三个数分开报告——只加工具、SFT 之后、RL 之后，并把 held-out 基准和 RL 训练环境分开；延迟和长度要和「直接对 RL 加长度惩罚」这个简单基线比（Figure 5）。设计 RL 时可以照抄它的组采样规则：每组 8 条 rollout，只保留有成有败的组，全成功的初始状态降采样。评测时单独统计「收到工具报错之后是否换了策略」，不要只看成功率。",
    "uncertain": [
     "PEAR 原文没有打开，PEAR 的成本、曲线和 74.4% / 21.9% 都来自本文转述；Sec. 1 与 Figure 5c 的 GPU 小时口径不一致。",
     "Figure 4 和 Figure 5 的数字从图上的数值标签读出（项目页高清版），正文只给了部分数字。",
     "真机 checkpoint（Hugging Face 上的 27B-Real）是否经过 RL，正文没有写明；README 的模型表在抓取时被 GitHub 速率限制截断，没读全。",
     "Sec. 3.1 文字写测量的是「6 号牌」，Figure 3 图中是 7，两者不一致，精读里以图为准。",
     "π0.5 → Fast-RUA 的边只依据 Fast-RUA Figure 4b 把 π0.5 列为 RoboLab 基线；π0.5 原文此前已精读，但 RoboLab 上 28.0% 这个数字没有在 π0.5 原文里出现。"
    ],
    "nodes": [],
    "edges": [
     {
      "source": "fast-rua",
      "target": "pi0-5",
      "type": "作为基线",
      "reason": "RoboLab-120 零样本对比里把 π0.5（28.0%）列为 VLA 基线，数字引自 RoboLab 排行榜；9B 的 SFT 模型 30.8% 已高于它。",
      "loc": "Fast-RUA Figure 4b、Sec. 4.3",
      "label": "原文结果"
     }
    ]
   }
  },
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
    "scope": "材料范围：arXiv:2103.00020 HTML 全文（v1，Sec. 1–8 与附录）和 PDF（48 页，用来读 HTML 里缺图的 Figure 2、3、5）。重点读了 Sec. 2.2–2.5（数据、目标、模型、训练）、Sec. 3.1（零样本，含 Table 1、Figure 4–6）、Sec. 3.3（分布偏移，Figure 13–14）、Sec. 5（数据重叠，Figure 17）和 Sec. 6（局限）。「与你的研究」另外打开核对了 OpenVLA（arXiv:2406.09246 v3 HTML Sec. 1、3.1）、π0（arXiv:2410.24164 HTML）、SigLIP（arXiv:2303.15343 摘要页）、ConVIRT（arXiv:2010.00747 摘要页）和 12 月 8 日 arXiv 新批次里的 WE-Dream（arXiv:2612.10741 Figure 2）。没有跑代码，也没有复现。",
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
    "research": "它出现在 VLA 的「视觉编码器」和「图文对齐」这一层：决定一张相机画面在进入语言模型之前，已经和文字概念对齐到什么程度。OpenVLA：视觉编码器是 SigLIP 与 DinoV2 两路，同一组 patch 分别编码后按通道拼接；作者写明，相比更常见的 CLIP 或只用 SigLIP 的编码器，加 DinoV2 特征有助于空间推理，这对机器人控制尤其有用（OpenVLA Sec. 3.1、Fig. 2，【作者解释】）。SigLIP 正是把 CLIP 的 softmax 对比损失换成逐对 sigmoid 损失（SigLIP 摘要）。π0：VLM 骨干从 PaliGemma 初始化（π0 Sec. 1、Sec. IV）。12 月 8 日 arXiv 新批次里的 WE-Dream：Figure 2(c) 里指令和参考图走一个冻结的「Text / CLIP」编码器，通过 cross-attention 进入 16B 的 DiT【原文结果，来自图示】。【我的解读】和你做人形全身 VLA 最具体的联系是 Figure 5 的两个落后项：KITTI Distance（−34.0）和 CLEVRCounts（−18.2）说明图文对比特征不擅长距离和计数，而 loco-manipulation 需要知道离物体多远、脚该落在哪。【待验证】在你的头部相机或腕部相机数据上，冻结 SigLIP 与加一路 DinoV2 或深度特征相比，对抓取位置误差和步态落点误差各有多大影响，本文和 OpenVLA 都没有给出人形上的对照。",
    "history": "【原文结果】arXiv 2021 年 2 月挂出，HTML 版为 v1；作者写明它是 ConVIRT 的简化版，从头训练、不用 ImageNet 初始化、只用线性投影（Sec. 1、Sec. 2.3）。【我的解读】今天仍在用的是「双塔编码器 + 图文对比预训练 + 用文字定义分类器」这套接口，以及用它产出的视觉编码器作为多模态模型的眼睛；WIT 数据集本身没有公开，损失函数在 SigLIP 里被改成 sigmoid。各后续模型具体比 CLIP 好多少，要看各自论文，本文没有涉及。",
    "followups": [
     {
      "href": "https://arxiv.org/abs/2303.15343",
      "kept": "【原文结果】沿用图文双编码器和对比式语言-图像预训练这一框架（摘要）。",
      "changed": "【原文结果】把需要全局归一化的 softmax 对比损失换成只看单个图文对的 sigmoid 损失，使损失与 batch 大小解耦；作者报告 batch 增大到 32k 以后收益很快递减（摘要）。",
      "name": "SigLIP: Sigmoid Loss for Language Image Pre-Training（arXiv:2303.15343）"
     },
     {
      "href": "https://arxiv.org/abs/2406.09246",
      "kept": "【原文结果】沿用图文对比预训练得到的视觉编码器（SigLIP）作为 VLA 的视觉入口（Sec. 3.1）。",
      "changed": "【作者解释】不只用 CLIP 或 SigLIP 一路，而是再拼一路自监督的 DinoV2 特征，理由是改善空间推理（Sec. 3.1）。",
      "name": "OpenVLA: An Open-Source Vision-Language-Action Model（arXiv:2406.09246）"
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
   "id": "paper-locomanilab",
   "short": "LocoManiLab：234 任务、12 策略、5 控制器的人形基准",
   "pick": true,
   "title": "LocoManiLab: Benchmarking Humanoid Loco-Manipulation Policies and Whole-Body Controllers",
   "orgs": "中国电信人工智能研究院（TeleAI）、中国科学技术大学、香港大学、浙江大学、上海交通大学、上海科技大学、宇树科技、Gamma Robotics（Dewei Wang、Jinrui Han 等；通讯 Chenjia Bai、Xuelong Li）",
   "body": "G1 仿真上 13 个场景、234 个任务（102 个原子、132 个组合），51.5 小时遥操作示教加约 9 小时真机数据，统一评测 12 个策略和 5 个全身控制器。见过的任务 XR-1 有 80.2%，没见过的任务掉到 25.2%、没见过的场景 8.2%；控制器里成功率最高的 ALMI 摔倒也更多。",
   "tags": [
    "humanoid",
    "loco-manipulation",
    "benchmark",
    "whole-body controller"
   ],
   "image": {
    "src": "asset:paper-4",
    "ratio": "1256/641",
    "alt": "LocoManiLab 总览（arXiv:2610.30876 Figure 1）：13 个场景、234 个任务（102 个原子任务、132 个组合任务）的 Unitree G1 仿真 loco-manipulation 基准，示教来自 VR 遥操作、数据增强和动作生成，评测 12 个策略和 5 个全身控制器，并配有真机对照",
    "credit": "arXiv:2610.30876 Figure 1（HTML 全文原图）",
    "file": "paper-4.png"
   },
   "images": [
    {
     "src": "asset:paper-4",
     "ratio": "1256/641",
     "alt": "LocoManiLab 总览（arXiv:2610.30876 Figure 1）：13 个场景、234 个任务（102 个原子任务、132 个组合任务）的 Unitree G1 仿真 loco-manipulation 基准，示教来自 VR 遥操作、数据增强和动作生成，评测 12 个策略和 5 个全身控制器，并配有真机对照",
     "credit": "arXiv:2610.30876 Figure 1（HTML 全文原图）",
     "file": "paper-4.png"
    }
   ],
   "skim": {
    "problem": "人形 loco-manipulation 的上层策略和底层全身控制器各自报分，缺一个能把两层放在同一协议下一起比较的基准。",
    "change": "13 个场景、234 个任务的 G1 仿真基准，同协议评 12 个策略和 SONIC 等 5 个控制器，并配真机对照。",
    "result": "XR-1 见过的任务 80.2%，未见任务 25.2%、未见场景 8.2%；sim 与真机平均 76.7 对 70.0（Table 2、6）。",
    "value": "最贴你的方向：它把底层控制器单独拿出来比，还给了泛化分层，正好能用来检验你选哪个底层、策略到底泛化到哪一层。",
    "qualifiers": [
     "仿真为主，见过的任务每任务 20 次、未见 10 次",
     "训练只用一个随机种子",
     "控制器对比只在浴室场景 5 个原子加 5 个组合任务上做",
     "真机只比 3 个策略"
    ],
    "verdict": "升级精读",
    "chase": "追这个问题：Sec. 4.3 说 GR00T N1.7 在原子任务上成功率最高的控制器是 ALMI，但它成功的回合里摔倒比 SONIC 多，SONIC 的机械输出功率又最低，那「控制器好坏」该用什么指标定？去看 Sec. 4.3 的控制器对比、Fig. 3 和 Fig. 4 的逐指标结果，再对照 Table 4：GR00T 加入增强和生成数据后总分从 82.0 掉到 46.2，而 π0.5 只从 89.2 到 84.5，数据来源对两类策略的影响为什么差这么多。",
    "signals": [
     "证据扎实",
     "可复用",
     "Insight"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】示教三种来源：VR 遥操作 51.5 小时、在遥操作轨迹上做的数据增强、用 Kimodo 等动作生成模型合成（Sec. 3）。控制器 5 个：SONIC、AMO、HEFT、ALMI、ScaleBFM，统一 50 Hz（Sec. 3.3）。测试分三层：见过的任务（100 个）、没见过的任务（123 个）、没见过的场景（11 个），外加低、中、高三档扰动（Table 2、Table 3）。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】Table 2 总分前四：XR-1 47.9、DM0.5 42.7、π0.5 36.5、GR00T N1.7 35.5；Diffusion Policy 7.1 垫底。扰动越强排名越变：低扰动 XR-1 第一，中、高扰动 DM0.5 第一（Table 3）。数据来源：只用遥操作时 π0.5 总分 89.2、GR00T 82.0；三种数据全加后 π0.5 84.5、GR00T 46.2（Table 4）。动作生成模型 Kimodo 全量微调后成功率 39.7→90.7（Table 5）。仿真与真机：XR-1 76.7/70.0、GR00T 53.3/53.3、Fast-WAM 50.0/46.7；真机策略各用每任务 50 条真机示教训练（Table 6）。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】杯子任务上仿真与真机的排名反转：仿真 Fast-WAM 85 高于 GR00T 80，真机 GR00T 60 高于 Fast-WAM 50（Table 6）。训练设置里只写了一个随机种子（seed 42），评测用 EMA 权重（附录训练设置），没有多种子重复，所以单个格子的差距里有训练随机性。控制器对比中每个策略按对应控制器的指令格式、用各自的示教重训（Sec. 4.3），比较的是「策略加控制器加数据」的组合。【我的解读】未见场景只有 11 个任务，8.2% 对应的样本量很小。sim-to-real 一致性只在 3 个策略、少量任务上验证，用它给真机选型还要谨慎。"
     }
    ]
   },
   "table": {
    "caption": "Table 2：LocoManiLab 各策略平均成功率（%）",
    "source": "照 arXiv:2610.30876 Table 2 的平均列抄录；任务数：见过 100、未见任务 123、未见场景 11，总计 234",
    "columns": [
     "策略",
     "见过的任务",
     "未见任务",
     "未见场景",
     "总分"
    ],
    "rows": [
     [
      "XR-1",
      "80.2",
      "25.2",
      "8.2",
      "47.9"
     ],
     [
      "DM0.5",
      "77.9",
      "16.6",
      "15.5",
      "42.7"
     ],
     [
      "π0.5",
      "67.7",
      "13.3",
      "11.8",
      "36.5"
     ],
     [
      "GR00T N1.7",
      "68.2",
      "11.5",
      "6.4",
      "35.5"
     ],
     [
      "InternVLA-A1.5",
      "53.7",
      "10.5",
      "8.2",
      "28.8"
     ],
     [
      "SmolVLA",
      "45.7",
      "4.1",
      "3.6",
      "21.8"
     ],
     [
      "Fast-WAM",
      "40.7",
      "5.5",
      "2.7",
      "20.4"
     ],
     [
      "PRTS",
      "35.7",
      "5.7",
      "2.7",
      "18.4"
     ],
     [
      "Ψ0",
      "32.1",
      "4.1",
      "0.0",
      "15.8"
     ],
     [
      "X-VLA",
      "30.3",
      "3.7",
      "2.7",
      "15.0"
     ],
     [
      "StarVLA-α",
      "30.6",
      "3.3",
      "2.7",
      "14.9"
     ],
     [
      "Diffusion Policy",
      "14.7",
      "1.5",
      "0.0",
      "7.1"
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
     "title": "arXiv:2610.30876",
     "href": "https://arxiv.org/abs/2610.30876",
     "site": "arXiv"
    },
    {
     "title": "项目页",
     "href": "https://locomanilab.github.io/",
     "site": "项目页"
    },
    {
     "title": "代码",
     "href": "https://github.com/Gamma-Robot/LocoManiLab",
     "site": "GitHub"
    },
    {
     "title": "数据集",
     "href": "https://huggingface.co/datasets/GammaRobotics/LocoManiLab",
     "site": "Hugging Face"
    }
   ]
  },
  {
   "id": "paper-locoman",
   "short": "LocoMan：121 任务的人形全身操作仿真基准",
   "pick": false,
   "title": "LocoMan: A Simulation Benchmark and Dataset for Humanoid Whole-Body Loco-Manipulation",
   "orgs": "上海交通大学、香港大学、阿联酋大学、浙江大学、百度、北京中关村学院（Tengjie Zhu、Guanzhu Ren 等；通讯 Yichao Yan、Yao Mu）",
   "body": "用动捕加 SONIC 遥操作 29 自由度 G1，采了 121 个任务、14,510 条轨迹、42.37 小时的全身示教，场景是 384 个 3DGS 重建，MuJoCo 算物理、Isaac Sim 渲染。在同一协议下比较 VLA 与 WAM：WB-WAM 总分 62.95%，π0.5 48.02%，Ψ0 27.28%；把控制器从 SONIC 换成 ScaleBFM，WB-WAM 跌到 21.32%。",
   "tags": [
    "humanoid",
    "loco-manipulation",
    "benchmark",
    "SONIC"
   ],
   "image": {
    "src": "asset:paper-3",
    "ratio": "1421/389",
    "alt": "LocoMan 的数据采集框架（arXiv:2612.01678 Figure 3）：左边是穿动捕服、戴 PICO VR 头显的操作者，全身动作经 SONIC 编码成 64 维运动 token，驱动改装的 29 自由度 Unitree G1（头部 ZED 2i 相机）在 MuJoCo 物理里执行；同时用 Isaac Sim 渲染 3DGS 重建的真实场景，记录 400 Hz 状态和 50 Hz 图像",
    "credit": "arXiv:2612.01678 Figure 3（HTML 全文原图）",
    "file": "paper-3.png"
   },
   "images": [
    {
     "src": "asset:paper-3",
     "ratio": "1421/389",
     "alt": "LocoMan 的数据采集框架（arXiv:2612.01678 Figure 3）：左边是穿动捕服、戴 PICO VR 头显的操作者，全身动作经 SONIC 编码成 64 维运动 token，驱动改装的 29 自由度 Unitree G1（头部 ZED 2i 相机）在 MuJoCo 物理里执行；同时用 Isaac Sim 渲染 3DGS 重建的真实场景，记录 400 Hz 状态和 50 Hz 图像",
     "credit": "arXiv:2612.01678 Figure 3（HTML 全文原图）",
     "file": "paper-3.png"
    }
   ],
   "skim": {
    "problem": "人形全身操作要腿、躯干和双手一起动，现有基准任务窄、真机评测又贵，缺一个能在同一协议下比较策略、又能复现的仿真基准。",
    "change": "用动捕加 SONIC 遥操作 29 自由度 G1，采集 121 个任务、42 小时全身示教，用 3DGS 场景渲染画面，在同一协议下评测 VLA 与 WAM。",
    "result": "WB-WAM 总分 62.95%，π0.5 48.02%；控制器换成 ScaleBFM 后 WB-WAM 跌到 21.32%（Table 3、4）。",
    "value": "可以当你的评测和数据参考，尤其是逐任务的成功判据；但示教本身是用 SONIC 采的，换控制器那组对比天然偏向它。",
    "qualifiers": [
     "全部是仿真评测，每任务 20 个配置",
     "示教用 SONIC 遥操作采集",
     "真机只测了 4 个任务、每策略 10 次",
     "WB-WAM 是引用的外部方法 [31]"
    ],
    "verdict": "收藏作参考",
    "signals": [
     "数据集",
     "可复用",
     "有混淆"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】改装的 29 自由度 G1，头部 ZED 2i 相机，手是固定的闭链结构；操作者穿动捕服、戴 PICO VR，全身动作被 SONIC 编码成 64 维 token（Sec. 3）。策略输入头部图像、语言和 46 维状态，输出 40 步 × 66 维：64 维 SONIC token 加左右手各 1 维开合指令（Eq. 1）。规模：6 类任务（下肢 22、上肢 23、姿态 25、全身协调 15、双手 23、长时程 13）共 121 个，301 个物体，400 Hz 状态、50 Hz 图像，超过 760 万帧（Sec. 3、Table 1）。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】Table 3 六类成功率里，WB-WAM 在姿态（51.00）、全身（55.67）、双手（59.78）、长时程（42.04）都最高，下肢 GR00T N1.7 最高（87.50）。改用 ScaleBFM 时策略输出的是从机器人轨迹得到的 47 维位姿，WB-WAM 降到 21.32、GR00T 17.35（Table 4）；越障任务 SONIC 80%、ScaleBFM 0%（Fig. 5）；跟踪误差 MPJPE 1.556 对 7.561 mm（Table 5）。仿真与真机：3 个策略平均，仿真 53.75%、真机 47.50%（Fig. 7）。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】一旦满足判据即记为成功、之后不要求保持，容差 8 或 30 mm；长时程任务按完成子目标的比例计分；推理频率 10 Hz（GR00T、Ψ0）或 5 Hz（附录 C.2）。【我的解读】示教是用 SONIC 采的，策略学的是 SONIC token，换成 ScaleBFM 后输出空间也变了，所以 Table 4 混合了「控制器差」和「输出接口变了」两个因素，不能直接读成 ScaleBFM 不行。组合泛化 Table 6 里所有策略都在 5% 以下（GR00T 5.00、WB-WAM 1.25）。与今天泛读的 HuScale 共享 4 位作者（同为 Yao Mu 组）。"
     }
    ]
   },
   "table": {
    "caption": "Table 3：LocoMan 六类任务的成功率（%，SONIC 控制器）",
    "source": "照 arXiv:2612.01678 Table 3 原文抄录；每任务 20 个评测配置，任务等权平均",
    "columns": [
     "策略",
     "下肢 LBC",
     "姿态 PA",
     "全身 WBC",
     "上肢 UBM",
     "双手 BC",
     "长时程 LHE",
     "总分"
    ],
    "rows": [
     [
      "π0.5",
      "75.45",
      "39.20",
      "40.00",
      "58.26",
      "42.61",
      "19.28",
      "48.02"
     ],
     [
      "GR00T N1.7",
      "87.50",
      "38.20",
      "31.00",
      "53.26",
      "42.61",
      "28.03",
      "48.88"
     ],
     [
      "Ψ0",
      "80.23",
      "11.00",
      "22.33",
      "25.87",
      "8.70",
      "10.08",
      "27.28"
     ],
     [
      "MotionWAM",
      "71.36",
      "24.80",
      "34.67",
      "36.52",
      "32.83",
      "15.10",
      "37.20"
     ],
     [
      "OpenWAM",
      "79.09",
      "11.80",
      "24.67",
      "32.39",
      "17.83",
      "13.32",
      "30.85"
     ],
     [
      "WB-WAM",
      "85.68",
      "51.00",
      "55.67",
      "73.91",
      "59.78",
      "42.04",
      "62.95"
     ]
    ],
    "align": [
     "start",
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
     "title": "arXiv:2612.01678",
     "href": "https://arxiv.org/abs/2612.01678",
     "site": "arXiv"
    },
    {
     "title": "项目页",
     "href": "https://zhutengjie.github.io/LocoMan_page/",
     "site": "项目页"
    },
    {
     "title": "数据集",
     "href": "https://huggingface.co/datasets/Zhutengjie/LocoMan",
     "site": "Hugging Face"
    }
   ]
  },
  {
   "id": "paper-huscale",
   "short": "HuScale：不靠遥操作批量合成人形全身示教",
   "pick": false,
   "title": "HuScale: Scalable Humanoid Loco-Manipulation Data Generation",
   "orgs": "上海交通大学、浙江大学（Guanyu Cai、Zheng Cao 等；通讯 Yao Mu）",
   "body": "每个物体先由人或 GPT6 Astra 在 Viser 里标定几个原子技能，再用 A* 加 SONIC 运动先验和 50 Hz 全身 IK 自动拼出完整轨迹，一张 RTX 4090 每小时约 683 条。用 1.2 万条合成示教训练的 KeypointVLA 在六个任务上可用，真机三项零样本 8/10、7/10、4/10。",
   "tags": [
    "humanoid",
    "data generation",
    "loco-manipulation",
    "VLA"
   ],
   "image": {
    "src": "asset:paper-7",
    "ratio": "1920/1373",
    "alt": "HuScale 框架（arXiv:2611.36260 Figure 2）：在 Viser 界面里由人或 GPT6 Astra 为每个物体标定原子技能（抓取位姿、接近方向），A* 加 SONIC 运动先验生成导航段，在线全身 IK 以 50 Hz 拼接成完整的人形 loco-manipulation 轨迹，再由共享的跟踪控制器在仿真中执行，批量生成示教，用于训练 KeypointVLA",
    "credit": "arXiv:2611.36260 Figure 2（项目页原图，WebP 转 PNG）",
    "file": "paper-7.png"
   },
   "images": [
    {
     "src": "asset:paper-7",
     "ratio": "1920/1373",
     "alt": "HuScale 框架（arXiv:2611.36260 Figure 2）：在 Viser 界面里由人或 GPT6 Astra 为每个物体标定原子技能（抓取位姿、接近方向），A* 加 SONIC 运动先验生成导航段，在线全身 IK 以 50 Hz 拼接成完整的人形 loco-manipulation 轨迹，再由共享的跟踪控制器在仿真中执行，批量生成示教，用于训练 KeypointVLA",
     "credit": "arXiv:2611.36260 Figure 2（项目页原图，WebP 转 PNG）",
     "file": "paper-7.png"
    }
   ],
   "skim": {
    "problem": "人形全身操作的示教目前主要靠遥操作，又慢又贵，能不能每个物体只做少量标定，就自动批量生成可用的示教？",
    "change": "由人或 GPT6 Astra 在 Viser 里标定原子技能，再用 A* 加 SONIC 运动先验和全身 IK 自动拼出完整轨迹。",
    "result": "标定 7.3 分钟后 50 条示教只需 4.4 分钟；KeypointVLA 对 GR00T+SONIC 为 78.1 对 24.8（Table 2、Fig. 8）。",
    "value": "数据管线和标定接口可以参考；但全文没有和同样条数的遥操作数据比，合成数据到底值多少还不知道。",
    "qualifiers": [
     "仿真评测，每任务 30 个留出场景 × 3 个起点",
     "没有遥操作数据对照",
     "真机每任务 10 次",
     "与 LocoMan 共享 4 位作者"
    ],
    "verdict": "收藏作参考",
    "signals": [
     "数据管线",
     "可复用",
     "缺对照"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】原子技能在 Viser 里标定（抓取位姿、接近方向），人工或让 GPT6 Astra 通过工具调用完成，41 个技能覆盖 37 个物体，共 1.87 小时（Sec. 3.1）。导航段用 A* 规划加 SONIC 运动先验，操作段用 50 Hz 在线全身 IK，再由共享的 SuperMimic 式跟踪器在仿真执行（Sec. 3.2）。KeypointVLA 每 0.3 秒输出 45 步 × 62 维（6 个关键点、6 维腕部、14 维手指），以上一段最后 30 步为条件、前 15 步做实时 chunking 前缀（Sec. 4）。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】Table 2 的时间（分钟，标定 / 生成 50 条）：LEGS <15 / 30，SIMPLE 6.6 / 125，HuScale 交互式 7.3 / 4.4、复用标定 0 / 4.4，让 GPT6 Astra 端到端生成 50 条要 324.9。每任务 2,000 条、共 12,000 条示教训练三个 VLA：GR00T 在 T1–T6 为 93.3、90.0、65.6、53.3、46.7、70.0（Fig. 5）。KeypointVLA 78.1 对 GR00T+SONIC 24.8；低随机化时后者靠 RL 适配器和 200 条示教到 50.4（Fig. 8）。真机：Box 9/10 采集、8/10 零样本，Cabinet 7/10、7/10，Bin 5/10、4/10（Table 3）。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】作者列出的失败原因：视觉误差累积，以及下蹲、单腿站立时电机过热（Sec. 5）。【我的解读】所有策略对比都用 HuScale 自己生成的数据，没有「同样条数的遥操作示教」对照，所以只能说明管线能产出可学的数据，说明不了合成数据和遥操作数据谁更值。GPT6 Astra 端到端 324.9 分钟对交互式 4.4 分钟，比的是生成方式，不是质量。"
     }
    ]
   },
   "table": {
    "caption": "Figure 5：三个 VLA 用 HuScale 合成数据训练后的六任务成功率（%）",
    "source": "从 arXiv:2611.36260 Figure 5 柱子上的数值标签抄录；每任务 30 个留出场景 × 3 个起点 = 90 次",
    "columns": [
     "任务",
     "GR00T",
     "π0.5",
     "ψ0"
    ],
    "rows": [
     [
      "T1",
      "93.3",
      "83.3",
      "72.2"
     ],
     [
      "T2",
      "90.0",
      "81.1",
      "81.1"
     ],
     [
      "T3",
      "65.6",
      "38.9",
      "62.2"
     ],
     [
      "T4",
      "53.3",
      "11.1",
      "12.2"
     ],
     [
      "T5",
      "46.7",
      "64.4",
      "34.4"
     ],
     [
      "T6",
      "70.0",
      "54.4",
      "21.1"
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
     "title": "arXiv:2611.36260",
     "href": "https://arxiv.org/abs/2611.36260",
     "site": "arXiv"
    },
    {
     "title": "项目页",
     "href": "https://guanyucai-sjtu.github.io/huscale-project-page/",
     "site": "项目页"
    },
    {
     "title": "代码",
     "href": "https://github.com/GuanyuCai-SJTU/Huscale",
     "site": "GitHub"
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
  "https://arxiv.org/abs/2612.06021",
  "https://roboterax.github.io/Fast-RUA/",
  "https://github.com/roboterax/Fast-RUA",
  "https://huggingface.co/Haodong082399/Fast-RUA-27B-RL",
  "https://arxiv.org/abs/2610.30876",
  "https://locomanilab.github.io/",
  "https://arxiv.org/abs/2612.01678",
  "https://zhutengjie.github.io/LocoMan_page/",
  "https://arxiv.org/abs/2611.36260",
  "https://guanyucai-sjtu.github.io/huscale-project-page/",
  "https://arxiv.org/html/2103.00020v1",
  "https://arxiv.org/pdf/2103.00020v1",
  "https://arxiv.org/html/2406.09246v3",
  "https://arxiv.org/html/2410.24164",
  "https://arxiv.org/abs/2303.15343",
  "https://arxiv.org/abs/2010.00747",
  "https://arxiv.org/html/2307.15818",
  "https://arxiv.org/list/cs.RO/new",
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
