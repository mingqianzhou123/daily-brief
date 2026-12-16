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
 "issueDate": "2026-12-16",
 "dateLabel": "2026 年 12 月 16 日",
 "weekday": "星期三",
 "timezone": "新加坡时间（UTC+8）",
 "window": "新闻覆盖新加坡时间 12 月 14 日上午约 11:00（上一期截止）至 12 月 16 日上午约 11:00，入选条目都点开了原始报道或官方发布。AI 线索来自 aihot.news（精选和全量 7 天窗口），配合 Hacker News 首页、X 搜索和网页搜索；抖音热榜约 10:31–10:45 未登录读取，小红书热榜聚合页已过期，改用 rebang.today 的阅读列表。论文部分：常规新论文只取 48 小时内的 MATCHA；本期额外做「最近 4–6 周 RUA 和蒸馏论文」盘点，从 Hugging Face Daily Papers、alphaXiv / X 讨论和 arXiv 关键词里筛出 7 篇写成泛读卡（RUA 4 篇、蒸馏 3 篇），逐篇读了 HTML 全文的方法和实验部分。从本期起不再收 VLA 和 WAM 方向的论文。精读计划给的 SigLIP 是只为读懂 VLA 而排的前置，按新规则跳过，改为按需精读 Lento 1.0，读 HTML 全文和附录。本期是周三，没有 aiWeekly。",
 "focus": "今天的论文围绕「怎样让开源模型会用机器人」。精读 Lento 1.0：先在 GPT-6 Astra 上扫接口复杂度，五个原语的最小完备接口几乎不损失上限（61.3% 对 63.5%）；再把前沿模型的成功闭环轨迹去掉思维链蒸馏进 27B，真机零样本 82.5%、单步 0.89 s，剩下的差距在 3D 相对运动。盘点里 RUIBench 发现只换接口 Claude Code 从 45.3% 到 80.7%，Neso 显示 27B 蒸馏到 4B 后换个模拟器就塌到 2.9。新论文 MATCHA 学会在四个现成人形 tracker 间交接，G1 真机 28/30。AI 动态看 OpenAI Skydive 语音实时操作电脑和 Agility 定档 CES 首发 Digit 5。",
 "cover": {
  "src": "asset:paper-1",
  "ratio": "1600/900",
  "alt": "Lento 1.0 总览（arXiv:2612.18627 Fig. 1）：(a) 只在 LIBERO、RoboTwin、RoboCasa、RoboPainter 四个仿真来源上训练，零样本部署到 Franka、ARX X5、YAM 三台真机和六个没见过的仿真划分；(b) 最小完备接口 I* 只有 ground、move_pose、move_delta、set_gripper、finish 五个原语，对应语义-空间定位、3D 相对运动、闭环自我纠错三项能力；(c) 真机单步端到端时间 Astra 11.10 s、Base Qwen 2.53 s、Lento 0.89 s（不含网络上传），以及泛化-速度平面上 Lento 落在「真机可部署区」",
  "credit": "arXiv:2612.18627 Fig. 1（HTML 原图）",
  "file": "paper-1.png"
 },
 "highlights": [
  {
   "lead": "1",
   "title": "精读 Lento 1.0：接口收窄到五个原语，把前沿模型的闭环轨迹蒸馏进开源 27B",
   "detail": "仿真十个划分平均 52.44 对 Astra 54.40；真机 Franka 零样本 82.5% 对 97.5%，单步 0.89 s 对 11.10 s；差距集中在 3D 相对运动（Table 1–3）。",
   "meta": "arXiv:2612.18627",
   "target": "paper-lento"
  },
  {
   "lead": "2",
   "title": "MATCHA：不训新 tracker，学会在四个现成 tracker 间交接，G1 真机 28/30",
   "detail": "长任务完成率 84.1%（IsaacSim）/ 68.5%（MuJoCo）；特权硬切换基线真机 14/30（Table IV、Table VI）。",
   "meta": "arXiv:2612.22832",
   "target": "paper-matcha"
  },
  {
   "lead": "3",
   "title": "RUIBench：只换接口，Claude Code 从 45.3% 到 80.7%，仿真优势上真机会翻转",
   "detail": "650 个真机 episode；失败 episode 里 82.1% / 70.9% 以 agent 宣称完成收尾。",
   "meta": "arXiv:2611.31115",
   "target": "paper-ruibench"
  },
  {
   "lead": "4",
   "title": "OpenAI Skydive：语音实时操作 Mac，最快档每分钟点击 300 次",
   "detail": "Normal 比现有 Computer Use 快至多 17 倍、Fastest 26 倍；安全改为激活探针 + 推理复核两段式。",
   "meta": "TechCrunch / MacStories",
   "target": "labs-openai-skydive"
  },
  {
   "lead": "5",
   "title": "Agility 定档 CES 2027 首发 Digit 5，称有超过 3 亿美元有条件多年订单",
   "detail": "2027 上半年开放早期使用、年底全面上市；订单需满足合同里程碑才兑现。",
   "meta": "Agility Robotics",
   "target": "industry-agility-digit5"
  }
 ],
 "callout": "和你最相关：MATCHA 值得升级精读。你手上如果已有几个各有所长的 G1 tracker，它给出的是「不重训、学交接」的做法：每 0.2 s 选 tracker 和参考起始帧，人拉住机器人 2 秒后靠倒带把滞后从 51.6 cm 收到 10.9 cm；最该追的是 Table IV 里去掉未来/滞后特征后 Stairs 从 84.5 掉到 39.9。精读的 Lento 则给 RUA 线一个可复用的方法：先用最强模型扫接口复杂度找最窄的够用接口，再在上面收集轨迹训小模型；把它和 RUIBench、Neso 放在一起看，接口宽度和学生规模是 RUA 蒸馏能否泛化的两个关键变量。",
 "papersIntro": "今天的论文分三块。精读：精读计划给的是 SigLIP（FAST 用到的 PaliGemma 的视觉编码器，属于只为读懂 VLA 而排的前置），按新规则跳过，改为按需精读 RUA 线的 Lento 1.0，围绕两个问题：接口该给多宽，以及去掉思维链的轨迹蒸馏换来了什么。常规新论文只有 48 小时内的 MATCHA（人形 tracker 组合）。其余 7 篇是本期额外的「最近 4–6 周比较火的 RUA 和蒸馏论文」盘点，每张卡的「为什么火」写了可核实的热度和链接；首屏按四问写：研究什么、改了什么、关键结果和条件、对你的阅读价值。从本期起不再收 VLA 和 WAM 方向的论文。",
 "papersNote": "之前几期写过的 RUA 论文这次不重复写卡：Fast-RUA（12-09 按需精读）、Robota-RSI、PyRUA-Coder、MobileRUA（12-14）、PyRUA-Dex，以及前几期提到过的 SpecRUA 和 Robot Daily Exam。看过但没写卡的：TurboRUA（arXiv:2612.21840，只有仿真）、EmbodyAgent、X-Harness 研究、Cléo、LEAP、PyRUA-DataFarm、See2Push、SPAR、Super Visual Mimic（只有仿真）；蒸馏方向的「特权老师 / 思考开关」（arXiv:2611.38946，有 insight 但热度很低，HF 4 赞）和「紧凑 VLM 规划器的 on-policy 蒸馏」（arXiv:2612.03077，没找到热度信号）。之前 aiWeekly 写过的特权 OPD 论文（arXiv:2611.36826）和 Emelia（arXiv:2612.16207）也不重复。领域地图 A 档目前 110 篇，未超过 150。",
 "planSkip": {
  "skipped": "siglip",
  "reason": "精读计划 12-15 起给的是 SigLIP（FAST 用到 PaliGemma，先读它的前置），属于只为读懂 VLA 而排的前置；按 12-16 起「不收 VLA / WAM」的规则跳过，未改 reading-queue.json 的顺序",
  "replacement": "lento"
 },
 "papers": [
  {
   "id": "paper-lento",
   "deepRead": true,
   "onDemand": true,
   "short": "Lento 1.0",
   "title": "Lento 1.0: An Open-Weight Real-Time Robot-Use Agent at the Minimal-Complete Agent-Robot Interface",
   "orgs": "清华大学、Striding AI、无问芯穹（Infinigence）、中关村学院（通讯作者 Chao Yu）",
   "body": "今天的精读计划给的是 SigLIP（FAST 用到的 PaliGemma 视觉编码器，属于只为读懂 VLA 而排的前置），按新规则跳过，改读 RUA 线的 Lento 1.0。它把「接口该给多少」当成偏差-方差取舍：接口太窄，强模型也做不成；接口太宽，小模型学不会。作者在五个原语的最小完备接口上，用 GPT-6 Astra 和 Claude Opus 5.5 的 6,584 条成功闭环轨迹，去掉思维链后蒸馏进 Qwen3.8-27B，只在仿真里训练，真机 Franka 四组平均 82.5%，单步 0.89 s。",
   "tags": [
    "robot-use agent",
    "蒸馏",
    "Agent-Robot Interface",
    "Franka"
   ],
   "image": {
    "src": "asset:paper-1",
    "ratio": "1600/900",
    "alt": "Lento 1.0 总览（arXiv:2612.18627 Fig. 1）：(a) 只在 LIBERO、RoboTwin、RoboCasa、RoboPainter 四个仿真来源上训练，零样本部署到 Franka、ARX X5、YAM 三台真机和六个没见过的仿真划分；(b) 最小完备接口 I* 只有 ground、move_pose、move_delta、set_gripper、finish 五个原语，对应语义-空间定位、3D 相对运动、闭环自我纠错三项能力；(c) 真机单步端到端时间 Astra 11.10 s、Base Qwen 2.53 s、Lento 0.89 s（不含网络上传），以及泛化-速度平面上 Lento 落在「真机可部署区」",
    "credit": "arXiv:2612.18627 Fig. 1（HTML 原图）",
    "file": "paper-1.png"
   },
   "images": [
    {
     "src": "asset:paper-1",
     "ratio": "1600/900",
     "alt": "Lento 1.0 总览（arXiv:2612.18627 Fig. 1）：(a) 只在 LIBERO、RoboTwin、RoboCasa、RoboPainter 四个仿真来源上训练，零样本部署到 Franka、ARX X5、YAM 三台真机和六个没见过的仿真划分；(b) 最小完备接口 I* 只有 ground、move_pose、move_delta、set_gripper、finish 五个原语，对应语义-空间定位、3D 相对运动、闭环自我纠错三项能力；(c) 真机单步端到端时间 Astra 11.10 s、Base Qwen 2.53 s、Lento 0.89 s（不含网络上传），以及泛化-速度平面上 Lento 落在「真机可部署区」",
     "credit": "arXiv:2612.18627 Fig. 1（HTML 原图）",
     "file": "paper-1.png"
    },
    {
     "src": "asset:paper-1b",
     "ratio": "2400/1126",
     "alt": "接口复杂度的倒 U 形（arXiv:2612.18627 Fig. 2）：横轴是 Agent-Robot Interface（ARI）复杂度，从直接给位姿、到最小完备区、再到工具箱和不受限写代码；虚线是 GPT-6 Astra 零样本加权成功率（Open Loop 18.1%、3D Relative Motion 41.2%、最小完备 I* 61.3%、不受限写代码 63.5%），实线是小模型 SFT 的示意曲线，在最小完备区达到顶点后下降；左侧阴影标「近似偏差」，右侧标「学习方差」",
     "credit": "arXiv:2612.18627 Fig. 2（HTML 原图）",
     "file": "paper-1b.png"
    }
   ],
   "links": [
    {
     "title": "arXiv:2612.18627",
     "href": "https://arxiv.org/abs/2612.18627",
     "site": "arXiv"
    },
    {
     "title": "项目页",
     "href": "https://lento-1.github.io",
     "site": "项目页"
    },
    {
     "title": "代码 RLinf/RPent",
     "href": "https://github.com/RLinf/RPent",
     "site": "GitHub"
    },
    {
     "title": "推理服务 RLinf/RUAInfer",
     "href": "https://github.com/RLinf/RUAInfer",
     "site": "GitHub"
    },
    {
     "title": "Hugging Face 论文页（57 赞）",
     "href": "https://huggingface.co/papers/2612.18627",
     "site": "Hugging Face"
    }
   ],
   "deep": {
    "scope": "材料范围：arXiv:2612.18627 HTML 全文和附录（Sec. 1–6、App. 10–14），逐段读；图取自 HTML 原图。没有跑代码，也没有核对 RPent 仓库里的训练配置。表格数字照原文 Table 1–7 重打。",
    "twoThings": [
     "给 VLM 的机器人接口为什么不是越强越好？Fig. 2/3 里「近似偏差」和「学习方差」各指什么，五个原语的最小完备接口 I* 怎样在 Astra 上保住 61.3% 对 63.5% 的上限？",
     "把前沿模型的闭环轨迹去掉思维链、蒸馏进 27B 开源模型，换来了什么、没换来什么？仿真总平均 52.44 对 Astra 54.40、真机 82.5% 对 97.5%，差距落在哪一项能力上？"
    ],
    "opening": [
     "Robot-use agent（RUA）让 VLM 通过调用感知和运动工具来操作机器人，泛化好，但慢：GPT-6 Astra 在真机上每一步要 11.10 s（Table 3，已扣掉网络上传）。开源小模型快，可零样本几乎不会用这些工具：同一接口下 Base Qwen 加权成功率 3.3%，Astra 61.3%（Fig. 3b）。",
     "Lento 的思路分两步。先在 Astra 上扫接口复杂度，找到一个「刚好够用」的接口 I*；再在 I* 上收集前沿模型的成功闭环轨迹，去掉思维链，只对动作单元做 SFT，把能力蒸馏进 Qwen3.8-27B（Sec. 2、Sec. 4）。所以这篇同时属于 RUA 和蒸馏两条线。"
    ],
    "method": [
     {
      "q": "为什么接口不是越强越好？",
      "blocks": [
       {
        "p": "【原文结果】作者把 VLM 和机器人之间的动作与反馈层叫 Agent-Robot Interface（ARI），类比软件 agent 的 ACI（Sec. 1、Sec. 2.1）。Fig. 3a 让零样本 GPT-6 Astra 在 LIBERO-Pro、RoboTwin、RoboCasa 上按 0.45 / 0.275 / 0.275 加权，逐步加大接口：只开环一次出完 18.1%，只给相对运动 41.2%，最小完备 I* 61.3%，不受限写代码 63.5%。"
       },
       {
        "figure": {
         "img": {
          "src": "asset:paper-1b",
          "ratio": "2400/1126",
          "alt": "接口复杂度的倒 U 形（arXiv:2612.18627 Fig. 2）：横轴是 Agent-Robot Interface（ARI）复杂度，从直接给位姿、到最小完备区、再到工具箱和不受限写代码；虚线是 GPT-6 Astra 零样本加权成功率（Open Loop 18.1%、3D Relative Motion 41.2%、最小完备 I* 61.3%、不受限写代码 63.5%），实线是小模型 SFT 的示意曲线，在最小完备区达到顶点后下降；左侧阴影标「近似偏差」，右侧标「学习方差」",
          "credit": "arXiv:2612.18627 Fig. 2（HTML 原图）",
          "file": "paper-1b.png"
         },
         "read": "怎么读这张图：只有虚线是实测的 Astra 数据点；实线是作者画的小模型示意曲线，右半段下降的证据只有 Table 4 的一组对照（不受限接口 SFT 24.45 对语义查询 51.00）。左边阴影是「接口缺能力，模型再强也做不到」，右边阴影是「同一个动作有太多种写法，有限数据学不稳」。"
        }
       },
       {
        "p": "【作者解释】接口太窄会带来近似偏差：去掉 move_pose（有定位的伸手）或多轮反馈，成功率大幅下降。接口太宽会带来学习方差：冗余 API 和自由写代码几乎不提高上限，却让同一个物理动作对应很多种代码写法，有限数据下小模型更难学（Sec. 2.1）。【我的解读】这和软件 agent 里「工具越少越精，小模型越好用」的经验一致，但这里右半段只有 LIBERO 单数据集的一组证据，倒 U 的形状本身还算假设。"
       }
      ]
     },
     {
      "q": "最小完备接口 I* 里有哪五个原语、要模型学会哪三件事？",
      "blocks": [
       {
        "steps": [
         {
          "k": "ground",
          "v": "【原文结果】用自然语言语义查询找目标，由 MolmoPoint 出像素点，再用标定过的 RGB-D 反投影成 3D 坐标（App. 10.2）。模型不直接报像素：Table 4 里直接报像素 29.46，语义查询 51.00。"
         },
         {
          "k": "move_pose / move_delta",
          "v": "【原文结果】前者走到定位得到的位姿，后者做规范化的相对位移；双臂和移动底盘只扩展参数，不加新能力类型（Fig. 4）。"
         },
         {
          "k": "set_gripper / finish",
          "v": "【原文结果】开合夹爪和宣布完成。过早 finish 是附录失败分类里的第 (v) 类（App. 14.2）。"
         }
        ]
       },
       {
        "p": "【原文结果】在 I* 下，操作归结为三项核心能力：语义-空间定位、3D 相对运动、闭环自我纠错（Fig. 1b、Sec. 2.2）。Table 2 按这三项分别打分，后面的失败分析就是从这里来的。"
       }
      ]
     },
     {
      "q": "前沿模型的能力怎样蒸馏进 27B？",
      "blocks": [
       {
        "p": "【原文结果】数据：在 I* 上让 GPT-6 Astra 和 Claude Opus 5.5 在仿真里闭环执行，只留成功轨迹，去掉思维链，共 6,584 条轨迹、108,251 个代码单元；来源 LIBERO-130 1,649 条、RoboTwin 2,296、RoboCasa 1,870、RoboPainter 769。训练：从 Qwen3.8-27B 初始化，冻结 ViT，LoRA，只在动作单元 token 上算 SFT 损失（Sec. 4.1–4.2、App. 9）。"
       },
       {
        "table": {
         "caption": "训练数据来源（四个仿真来源，全部为成功闭环轨迹）",
         "source": "照 arXiv:2612.18627 Sec. 1 / Sec. 4.1 / App. 9 抄录",
         "columns": [
          "来源",
          "本体",
          "轨迹数"
         ],
         "rows": [
          [
           "LIBERO-130",
           "单臂",
           "1,649"
          ],
          [
           "RoboTwin",
           "双臂",
           "2,296"
          ],
          [
           "RoboCasa",
           "轮式移动",
           "1,870"
          ],
          [
           "RoboPainter",
           "单臂绘画",
           "769"
          ],
          [
           "合计",
           "—",
           "6,584（108,251 个单元）"
          ]
         ]
        },
        "read": "怎么读这张表：没有一条真机数据，真机结果全部是零样本迁移；每个来源一两千条，比 VLA 动辄几万条示教少一个量级，这也是作者强调接口要收窄、降低学习方差的原因。"
       },
       {
        "p": "【我的解读】这是一种「行为蒸馏」：老师是闭源前沿模型的闭环轨迹，学生只学最终动作、不学推理文本。好处是推理时不用长思维链，延迟低；代价是老师在哪类任务上本身就弱，学生就继承不到。RoboCasa 上 Astra 只有 55.88，Lento 39.21，就是一个例子。"
       }
      ]
     },
     {
      "q": "单步怎样压到 1 秒以内？",
      "blocks": [
       {
        "p": "【原文结果】RUAInfer 做多模型云端服务（策略模型和 MolmoPoint 并行）、前缀上下文管理和云边重叠执行：机器人执行当前动作时，云端已在算下一步。仿真里 1×B300 上动作间延迟 0.57 s；Table 7 中等待时间从 1,380 ms 降到 97 ms。真机计时从云端收到完整观测算起，Lento 和 Base Qwen 用 8×H100 服务（Sec. 5.1–5.2、App. 13、App. 14.2）。"
       },
       {
        "p": "【待验证】0.89 s 不含网络上传，Astra 的 11.10 s 也扣掉了平均 1.143 s 的图片上传；在实验室外的网络条件下端到端延迟会是多少，论文没有给。"
       }
      ]
     }
    ],
    "experiments": [
     {
      "title": "Table 1：十个仿真划分上，学生追上老师了吗",
      "question": "只在四个仿真来源上训练，Lento 在见过和没见过的划分上分别离 Astra 多远？和此前开源 RUA 比呢？",
      "setup": "同一评测框架、3 个种子；Base Qwen 和 Lento 用 I*，Astra 用不受限接口、低推理强度。「此前开源最好」取 PEAR、CaPtain、RoMA、MotorMind、Guava 逐项最好值（Table 1、Sec. 3.1，明细在 App. 12 Table 13）。",
      "observed": "【原文结果】见过的划分平均 Base Qwen 1.68、Astra 53.78、Lento 56.90；没见过的划分平均 10.62、54.82、49.47；全部 7.04、54.40、52.44。Lento 在 LIBERO（84.87 对 80.00）、RoboTwin（64.00 对 54.00）、RoboPainter 上高于 Astra，在 RoboCasa-Seen（39.21 对 55.88）、LIBERO-Pro、VLABench、RoboLab、RoboColiseum 上低于 Astra。",
      "verdict": "在训练分布内学生能超过老师（老师的轨迹经过成功筛选）；出了分布就落后约 5 个点，VLABench 差 14.3 个点。和此前开源 RUA 比，LIBERO 84.87 对 74.4、LIBERO-Pro 76.67 对 68.6。",
      "table": {
       "caption": "Table 1 节选：仿真成功率（%，RoboPainter 为 IoU），3 个种子",
       "source": "照 arXiv:2612.18627 Table 1 抄录；「/」为该本体不支持或不适用，「–」为未报告",
       "columns": [
        "划分",
        "此前开源最好",
        "Base Qwen",
        "GPT-6 Astra",
        "Lento"
       ],
       "rows": [
        [
         "LIBERO",
         "74.4（PEAR）",
         "5.38",
         "80.00",
         "84.87"
        ],
        [
         "RoboTwin",
         "22.6（CaPtain）",
         "1.33",
         "54.00",
         "64.00"
        ],
        [
         "RoboCasa-Seen",
         "/",
         "0.00",
         "55.88",
         "39.21"
        ],
        [
         "RoboPainter-Seen（IoU）",
         "/",
         "0.00",
         "25.25",
         "39.50"
        ],
        [
         "LIBERO-Pro",
         "68.6（CaPtain）",
         "6.41",
         "84.00",
         "76.67"
        ],
        [
         "RoboCasa-Unseen",
         "/",
         "0.00",
         "4.17",
         "8.33"
        ],
        [
         "RoboPainter-Unseen（IoU）",
         "/",
         "0.00",
         "20.94",
         "31.82"
        ],
        [
         "VLABench",
         "–",
         "14.00",
         "79.80",
         "65.50"
        ],
        [
         "RoboLab",
         "39.3（RoMA）",
         "10.56",
         "63.89",
         "55.50"
        ],
        [
         "RoboColiseum",
         "/",
         "32.75",
         "76.10",
         "59.00"
        ],
        [
         "见过平均",
         "/",
         "1.68",
         "53.78",
         "56.90"
        ],
        [
         "没见过平均",
         "/",
         "10.62",
         "54.82",
         "49.47"
        ],
        [
         "全部平均",
         "/",
         "7.04",
         "54.40",
         "52.44"
        ]
       ]
      },
      "read": "怎么读这张表：先看最后三行，见过的划分 Lento 高于 Astra，没见过的划分低约 5 个点；再看 RoboCasa 两行，Seen 39.21、Unseen 8.33，轮式移动长程任务是两边都没解决的部分。「此前开源最好」各自用自己的接口和设置，不是同一框架下复跑。",
      "lookAgain": "Astra 用的是不受限接口和低推理强度，Lento 用 I*；两者接口不同，「学生超过老师」要结合 Fig. 3a 里 Astra 在 I* 上本身就只损失 2.2 个点来理解。"
     },
     {
      "title": "Table 4：收益来自接口，还是来自闭环监督",
      "question": "同样只在 LIBERO 上做 SFT，换接口写法、换数据形式（开环 / 离线编译 / 闭环），分数怎样变？",
      "setup": "只用 LIBERO 数据训练的消融，评测 LIBERO、LIBERO-Pro、RoboLab、VLABench 四个划分取平均（Table 4，Sec. 4.3）。",
      "observed": "【原文结果】直接报像素 29.46 对语义查询 51.00；Qwen 在不受限接口上 SFT 只有 24.45；Astra 单轮开环轨迹 35.47；离线编译的代码单元 14.08。作为参照，Astra 在不受限接口上 76.92、在 I* 上 74.81。",
      "verdict": "接口写法和闭环数据都重要：同一个 Qwen，接口从不受限收窄到 I*，平均翻倍；开环和离线编译的数据明显不如闭环轨迹。",
      "table": {
       "caption": "Table 4：只用 LIBERO 做 SFT 的消融（成功率 %）",
       "source": "照 arXiv:2612.18627 Table 4 抄录",
       "columns": [
        "设置",
        "LIBERO",
        "LIBERO-Pro",
        "RoboLab",
        "VLABench",
        "平均"
       ],
       "rows": [
        [
         "Astra 不受限接口（参照）",
         "80.00",
         "84.00",
         "63.89",
         "79.80",
         "76.92"
        ],
        [
         "Astra 在 I*（参照）",
         "77.00",
         "81.25",
         "61.00",
         "80.00",
         "74.81"
        ],
        [
         "Qwen SFT：直接报像素",
         "37.69",
         "37.50",
         "26.67",
         "16.00",
         "29.46"
        ],
        [
         "Qwen SFT：语义查询（I*）",
         "76.80",
         "76.20",
         "35.00",
         "16.00",
         "51.00"
        ],
        [
         "Qwen SFT：不受限接口",
         "31.54",
         "23.75",
         "20.00",
         "22.50",
         "24.45"
        ],
        [
         "Qwen SFT：Astra 单轮开环轨迹",
         "67.95",
         "33.75",
         "14.17",
         "26.00",
         "35.47"
        ],
        [
         "Qwen SFT：离线编译单元",
         "30.00",
         "21.30",
         "2.50",
         "2.50",
         "14.08"
        ]
       ]
      },
      "read": "怎么读这张表：先比第 4、5 行，同一数据量下接口收窄让平均从 24.45 到 51.00，这是倒 U 右半段唯一的实测证据；再比第 4、6、7 行看数据形式。VLABench 一列语义查询也只有 16.00，说明只用 LIBERO 训练时出分布泛化仍然很弱。",
      "lookAgain": "【我的解读】离线编译那一行不是干净的单变量对照：附录（App. 9.1）给出它的原语构成（move_pose 1.57% 对 19.80%，move_delta 81.49% 对 51.88%）、轨迹数（5,139 对 1,649）和条件分支比例（0% 对 22.12%）都和闭环数据不同，所以 14.08 的低分不能全算在「没有闭环」头上。"
     },
     {
      "title": "Table 3：零样本上真机，速度和成功率各换了多少",
      "question": "只在仿真里训练，到单臂 Franka 上零样本能做成多少？和 Astra 比慢多少、快多少？",
      "setup": "单臂 Franka，四组桌面任务各 10 个 episode，相同初始摆放和相机位置；E2E 为稳态单步延迟（去掉首步和网络上传），Episode 为整段时长（Table 3、Sec. 3.4，App. 14.2）。",
      "observed": "【原文结果】平均成功率 Base Qwen 30.0%、Lento 82.5%、Astra 97.5%；单步延迟 2.53 s、0.89 s、11.10 s；整段时长 83.4 s、70.8 s、165.9 s。Lento 差距主要在光照扰动（7/10 对 10/10）、桌布扰动（8/10 对 10/10）和指令跟随（8/10 对 9/10）。",
      "verdict": "仿真蒸馏的能力能零样本迁到真机，速度比 Astra 快一个量级，整段时间不到一半；代价是成功率少 15 个点，而且每组只有 10 次。",
      "table": {
       "caption": "Table 3：单臂 Franka 零样本，每组 10 个 episode",
       "source": "照 arXiv:2612.18627 Table 3 抄录",
       "columns": [
        "模型",
        "多物体",
        "光照扰动",
        "桌布扰动",
        "指令跟随",
        "平均 %",
        "单步 s",
        "整段 s"
       ],
       "rows": [
        [
         "Base Qwen",
         "7/10",
         "2/10",
         "2/10",
         "1/10",
         "30.0",
         "2.53",
         "83.4"
        ],
        [
         "Lento",
         "10/10",
         "7/10",
         "8/10",
         "8/10",
         "82.5",
         "0.89",
         "70.8"
        ],
        [
         "GPT-6 Astra",
         "10/10",
         "10/10",
         "10/10",
         "9/10",
         "97.5",
         "11.10",
         "165.9"
        ]
       ]
      },
      "read": "怎么读这张表：每格只有 10 次，7/10 和 10/10 之间的差别统计上不算稳；看趋势就好。最后两列说明 Lento 的速度优势在整段时长上被物理运动时间稀释，从 11 倍缩到约 2.3 倍。",
      "lookAgain": "四组任务都是桌面抓放，第四组考相对位置指令；双臂 ARX X5、YAM 和白板画画、解数独等只有定性展示（Fig. 9、Fig. 10），没有计数。"
     }
    ],
    "failure": {
     "title": "定位和纠错追上了老师，3D 相对运动没追上",
     "task": "【原文结果】Table 2 把三项核心能力分开打分：目标定位准确率（在 LIBERO 和 LIBERO-Pro 上测）、只靠相对运动的成功率、出错后恢复的成功率（定义见 App. 12）。",
     "right": "【原文结果】出错后恢复的成功率 Lento 46.55%、Astra 47.31%，几乎打平；定位准确率从 Base Qwen 的 21.07% 升到 60.31%（Astra 78.83%）。",
     "wrong": "【原文结果】只靠相对运动的成功率 Lento 39.35%、Astra 51.21%，差 11.9 个点；作者在 Sec. 6 明确写 3D 相对运动和细粒度接触对准仍是主要差距。",
     "cause": "【作者解释】去掉思维链的闭环 SFT 能把定位和自我纠错学到接近前沿模型，但单步 3D 位移需要空间推理，靠模仿最终动作学不全；任务层面靠闭环纠错把单步误差补回来，所以整体成功率接近 Astra（Sec. 3.2）。【我的解读】这也解释了 RoboCasa-Seen 39.21 对 55.88：移动底盘加长程任务，相对运动出错的机会更多。",
     "lesson": "评测蒸馏出来的 RUA 时，别只看总成功率，要像 Table 2 这样分能力打分：闭环纠错能掩盖单步误差，换到接触多、纠错机会少的任务上（例如人形全身操作），掩盖不了。"
    },
    "takeaways": [
     "接口设计本身是一个可以实验的变量：在 Astra 上扫接口复杂度，最小完备的五原语接口几乎不损失上限（61.3% 对 63.5%），却让 27B 学生在同样数据下平均从 24.45 升到 51.00（Fig. 3a、Table 4）。",
     "去掉思维链、只学动作的闭环轨迹蒸馏，能让开源 27B 在仿真总平均接近老师（52.44 对 54.40）、真机零样本 82.5% 且单步 0.89 s；剩下的差距集中在 3D 相对运动（Table 1–3、Sec. 6）。"
    ],
    "lookHere": "Fig. 3（接口扫描和 Base Qwen 3.3%）、Table 2（三项能力分开打分）和 Table 4（接口与数据形式的消融），再看 App. 14.2 的失败分类。带着这个问题去读：如果把你的人形全身控制器和导航包成 RUA 的工具，最小完备接口应该给哪几个原语？相对运动的差距在全身操作里会不会更大？",
    "research": "它在 sys2-rua 这一层：VLM 通过少量原语调用机器人，而不是端到端出关节动作。和此前读过的 Fast-RUA 是两条互补路线：Fast-RUA 用 RL 后训练、关掉思考换实时性；Lento 用前沿模型的闭环轨迹做 SFT 蒸馏、靠收窄接口降低学习难度【我的解读】。今天的盘点里 RUIBench 从评测角度得出相近结论（只换接口，Claude Code 45.3% 到 80.7%），Neso 则显示 27B 蒸馏到 4B 后在新场景上会塌。",
    "history": "【原文结果】arXiv 2026 年 12 月挂出（arXiv:2612.18627），Hugging Face 57 赞。作者把 Code as Policies、PIVOT 列为早期的代码生成和视觉提示路线，把 PEAR、CaPtain、RoMA、MotorMind、Guava 作为此前的开源 SFT / RL RUA 对照（Sec. 7、Table 1）；接口概念借自软件 agent 的 Agent-Computer Interface。",
    "followups": [],
    "corrections": [
     "「Lento 超过 GPT-6 Astra」要加条件：只在训练分布内的几个划分上（LIBERO、RoboTwin、RoboPainter）；没见过的划分平均 49.47 对 54.82，真机 82.5% 对 97.5%（Table 1、Table 3）。",
     "「倒 U 形已被证实」不准确：左半段是 Astra 的实测，右半段小模型那条线是示意，只有 LIBERO 单数据集上的一组对照（Fig. 2 图注、Table 4）。",
     "「0.89 s 端到端」不含网络上传，且服务端是 8×H100；作者把它称为第一个同时满足泛化和延迟要求的 RUA，属于作者自述（Sec. 6）。"
    ]
   },
   "library": {
    "id": "lento",
    "short": "Lento 1.0",
    "title": "Lento 1.0: An Open-Weight Real-Time Robot-Use Agent at the Minimal-Complete Agent-Robot Interface",
    "year": 2026,
    "venue": "arXiv 2026",
    "orgs": "清华大学、Striding AI、无问芯穹、中关村学院",
    "links": [
     {
      "title": "arXiv:2612.18627",
      "href": "https://arxiv.org/abs/2612.18627"
     },
     {
      "title": "项目页",
      "href": "https://lento-1.github.io"
     },
     {
      "title": "代码 RLinf/RPent",
      "href": "https://github.com/RLinf/RPent"
     }
    ],
    "areas": [
     {
      "area": "sys2",
      "sub": "sys2-rua"
     },
     {
      "area": "arch",
      "sub": "arch-vlm"
     },
     {
      "area": "eval",
      "sub": "eval-failure"
     }
    ],
    "whatItDoes": "开源 27B 的实时 robot-use agent：在五个原语的最小完备接口上，把 GPT-6 Astra 和 Claude Opus 5.5 的成功闭环轨迹去掉思维链后蒸馏进 Qwen3.8-27B，只用仿真数据训练，零样本上真机。",
    "mechanism": "先在 Astra 上扫接口复杂度，找到近似偏差和学习方差的平衡点 I*（ground、move_pose、move_delta、set_gripper、finish，语义定位交给 MolmoPoint + RGB-D 反投影）；在 I* 上收集 6,584 条成功闭环轨迹、108,251 个代码单元，冻结 ViT、LoRA、只对动作单元做 SFT；推理用 RUAInfer 多模型并行、前缀上下文管理和云边重叠。",
    "keyResults": [
     {
      "text": "Astra 零样本加权成功率：开环 18.1%、只给相对运动 41.2%、I* 61.3%、不受限写代码 63.5%；同一 I* 下 Base Qwen 3.3%。",
      "loc": "Fig. 3"
     },
     {
      "text": "仿真十个划分平均 Base Qwen 7.04、Astra 54.40、Lento 52.44；见过 56.90 对 53.78，没见过 49.47 对 54.82；LIBERO 84.87、LIBERO-Pro 76.67。",
      "loc": "Table 1"
     },
     {
      "text": "三项能力：定位准确率 60.31%（Astra 78.83%），只靠相对运动 39.35%（51.21%），出错后恢复 46.55%（47.31%）。",
      "loc": "Table 2"
     },
     {
      "text": "单臂 Franka 零样本四组各 10 次：平均 82.5%（Astra 97.5%、Base Qwen 30.0%），单步 0.89 s 对 11.10 s。",
      "loc": "Table 3"
     },
     {
      "text": "只用 LIBERO SFT：语义查询接口 51.00、不受限接口 24.45、直接报像素 29.46、离线编译单元 14.08。",
      "loc": "Table 4"
     }
    ],
    "limitations": [
     {
      "label": "原文结果",
      "text": "只针对平行夹爪和运动学原语；灵巧手、可变形物体、力控装配会重新引入近似偏差。",
      "source": "Sec. 6"
     },
     {
      "label": "原文结果",
      "text": "3D 相对运动和细粒度接触对准是主要剩余差距。",
      "source": "Sec. 6，Table 2"
     },
     {
      "label": "原文结果",
      "text": "真机每组只有 10 次；0.89 s 不含网络上传，服务端为 8×H100。",
      "source": "Table 3，App. 14.2"
     },
     {
      "label": "我的解读",
      "text": "倒 U 的右半段只有 LIBERO 单数据集一组对照；离线编译基线在原语构成、轨迹数、条件分支上都和闭环数据不同，不是单变量消融。",
      "source": "Fig. 2，Table 4，App. 9"
     }
    ],
    "openQuestions": [
     {
      "qid": "q-rua-reasoning-budget",
      "note": "Lento 推理时完全不写思维链，定位和纠错接近 Astra，但单步 3D 相对运动差 11.9 个点；说明省掉的推理代价主要落在空间推理上。",
      "label": "我的解读"
     },
     {
      "qid": "q-trials",
      "note": "真机四组各 10 次，7/10 对 10/10 这类差距没有置信区间。",
      "label": "我的解读"
     },
     {
      "qid": "q-rua-whole-body",
      "note": "作者把 I* 扩展到双臂和轮式移动只加参数、不加能力类型；人形全身操作要不要新增原语类型，论文没有涉及。",
      "label": "我的解读"
     },
     {
      "qid": "q-rua-interface",
      "note": "接口复杂度对强模型几乎无损、对小模型学习难度影响很大（24.45 对 51.00）。",
      "label": "原文结果"
     }
    ],
    "newQuestions": {
     "q-rua-interface": {
      "area": "sys2",
      "text": "给 VLM 的机器人接口应该多宽？最小完备接口对前沿模型几乎无损、对小模型影响很大，这个结论在人形、灵巧手和接触多的任务上还成立吗？怎样系统地扫接口复杂度？"
     }
    },
    "borrow": "做 RUA 或任何「模型调工具控机器人」的系统时，先像 Fig. 3a 那样用最强的模型扫一遍接口复杂度，找到上限几乎不掉的最窄接口，再在这个接口上收集数据训练小模型；评测时像 Table 2 那样把定位、相对运动、纠错分开打分。",
    "uncertain": [
     "venue 只按 arXiv 记。",
     "三项能力指标的完整定义在 App. 12，按 Table 2 图注和正文归纳。",
     "Table 1 里「此前开源最好」各自用自己的设置，没有在同一框架下复跑。"
    ],
    "nodes": [
     {
      "id": "code-as-policies",
      "label": "Code as Policies",
      "year": 2022,
      "area": "sys2",
      "url": "https://arxiv.org/abs/2209.07753"
     }
    ],
    "edges": [
     {
      "source": "lento",
      "target": "code-as-policies",
      "type": "同一问题的不同路线",
      "reason": "作者把 Code as Policies 列为早期用代码生成操控机器人的路线；Lento 改为固定五个原语、用闭环轨迹 SFT 训练开源模型。",
      "loc": "Lento Sec. 7（Related Work）",
      "label": "原文结果"
     }
    ]
   }
  },
  {
   "id": "paper-matcha",
   "short": "MATCHA：不训新 tracker，学会在四个现成 tracker 之间交接，G1 真机 28/30",
   "pick": true,
   "title": "Playing to Their Strengths: Matching Task Objectives to Humanoid Motion-Tracker Capabilities",
   "orgs": "Amazon FAR、UIUC、UCSD、Stanford（Xialin He、Runpei Dong、Saurabh Gupta、Ruihan Yang、C. Karen Liu）",
   "body": "现成的人形动作 tracker 各有所长：有的手腕准，有的能搬箱，有的上楼梯稳。MATCHA 不训新 tracker，而是学一个调度器：每 0.2 s 决定用哪个 tracker、什么时候交接、参考动作从哪一帧继续；用户或 LLM agent 只需给四个目标的权重，不用点名 tracker。仿真长任务完成率 IsaacSim 84.1%、MuJoCo 68.5%；G1 真机 10 条短参考各 3 次，28/30，对照的特权硬切换 14/30。",
   "tags": [
    "humanoid",
    "whole-body control",
    "motion tracking",
    "Unitree G1"
   ],
   "image": {
    "src": "asset:paper-2",
    "ratio": "821/371",
    "alt": "MATCHA 真机演示（arXiv:2612.22832 Fig. 1）：Unitree G1 依次完成 (a) 爬楼梯后在空中画心形（手腕轨迹与参考几乎重合）、(b) 搬箱子后敲门、(c) 爬楼梯后搬箱子、(d) 下台阶后推门；轨迹上的颜色标出每段由哪个现成 tracker 控制（SONIC、HERO-S、GAC、SceneBot）以及交接时刻",
    "credit": "arXiv:2612.22832 Fig. 1（HTML 原图）",
    "file": "paper-2.png"
   },
   "images": [
    {
     "src": "asset:paper-2",
     "ratio": "821/371",
     "alt": "MATCHA 真机演示（arXiv:2612.22832 Fig. 1）：Unitree G1 依次完成 (a) 爬楼梯后在空中画心形（手腕轨迹与参考几乎重合）、(b) 搬箱子后敲门、(c) 爬楼梯后搬箱子、(d) 下台阶后推门；轨迹上的颜色标出每段由哪个现成 tracker 控制（SONIC、HERO-S、GAC、SceneBot）以及交接时刻",
     "credit": "arXiv:2612.22832 Fig. 1（HTML 原图）",
     "file": "paper-2.png"
    }
   ],
   "skim": {
    "problem": "长程人形任务同时要手腕准、能搬重物、脚下踩得准，现成 tracker 各只擅长一部分；手写规则切换，交接时机和状态一不对就摔。",
    "change": "只在 IsaacSim 用分支 rollout 学每个 tracker 的能力，训练调度器选 tracker、选交接时刻、必要时把参考「倒带」回去；用户用四个目标权重表达偏好。",
    "result": "长任务完成率 84.1%（IsaacSim）/ 68.5%（MuJoCo，同一 checkpoint），去掉倒带降到 75.4 / 58.9；G1 真机 28/30，特权硬切换 14/30（Table IV、Table VI）。",
    "value": "直接对应你的 loco-manipulation：已有多个 tracker 时，组合它们可能比重训一个通用控制器划算；目标权重接口也适合给 RUA 当工具。",
    "qualifiers": [
     "真机只有 10 条短参考、各 3 次",
     "依赖 tracker 库本身的能力，加新 tracker 要重新做分支 rollout 并重训",
     "需要事先给参考动作",
     "完成率不检查舞蹈和手部精度，另看跟踪误差"
    ],
    "verdict": "升级精读",
    "chase": "追这个问题：调度器到底学到了什么？先看 Table IV 的消融（去掉未来/滞后特征，Stairs 从 84.5 掉到 39.9），再看 Sec. IV 里人拉住机器人 2 秒的倒带实验（滞后 51.6 cm 降到 10.9 cm，不倒带时 130 cm 被倾角保护叫停），判断交接成功靠的是状态特征还是倒带。",
    "signals": [
     "证据扎实：真机 + 两个仿真器 + 消融",
     "来源可信：Amazon FAR / Karen Liu",
     "可复用：目标权重接口能接 LLM agent"
    ],
    "more": [
     {
      "k": "方法要点",
      "v": "【原文结果】四个冻结 tracker：HERO-S（走路和搬箱）、SceneBot（楼梯）、SONIC（舞蹈）、GAC（桌面手部动作）。调度器每 0.2 s 输出 tracker 选择和参考起始帧；目标权重覆盖世界坐标身体位置、姿态、手腕位姿、箱子位置与倾斜（Sec. III）。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】Table IV：MATCHA 在 Long / Handover / Box / Stairs 上 84.1 / 87.7 / 92.0 / 84.5（IsaacSim），68.5 / 77.7 / 66.7 / 76.5（MuJoCo）；去掉分支 rollout 75.5 / 81.9 / 89.1 / 77.4。把权重从 Posture 换成 Wrist，舞蹈中手腕世界坐标误差 8.35 cm 降到 5.93 cm（Sec. IV）。"
     },
     {
      "k": "局限与判据",
      "v": "【原文结果】受 tracker 库能力限制；加 tracker 要重训；假设已有参考动作（Sec. V）。【我的解读】真机 30 次都是短参考，长程组合的真机证据还只有 Fig. 1 的演示，要看后续计数。"
     }
    ]
   },
   "table": {
    "caption": "Table IV：held-out 片段新组合上的整任务完成率（%），3 个评测种子",
    "source": "照 arXiv:2612.22832 Table IV 抄录（均值，省略标准差）",
    "columns": [
     "方法",
     "IsaacSim Long",
     "IsaacSim Stairs",
     "MuJoCo Long",
     "MuJoCo Stairs"
    ],
    "rows": [
     [
      "不倒带",
      "75.4",
      "76.3",
      "58.9",
      "68.5"
     ],
     [
      "去掉未来/滞后特征",
      "68.4",
      "39.9",
      "60.0",
      "39.4"
     ],
     [
      "去掉分支 rollout",
      "75.5",
      "77.4",
      "59.6",
      "71.6"
     ],
     [
      "MATCHA",
      "84.1",
      "84.5",
      "68.5",
      "76.5"
     ]
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.22832",
     "href": "https://arxiv.org/abs/2612.22832",
     "site": "arXiv"
    },
    {
     "title": "项目页",
     "href": "https://matcha-humanoid.github.io/",
     "site": "项目页"
    }
   ]
  },
  {
   "id": "paper-opensauce",
   "roundup": true,
   "short": "OpenSauce：把 coding agent 的调试经验蒸馏成可分享的技能，换环境不用示教",
   "title": "From My Robot to Yours: Turning Local Experience into Transferable Robot Skills",
   "orgs": "中科院自动化所牵头（Tieniu Tan、Liang Wang 等），清华、北大、UC Berkeley、剑桥、NUS 等及 AGIBOT、Meituan 等公司",
   "body": "OpenSauce 让源实验室的 coding agent 把开发时踩过的坑（策略、前提条件、失败与修法、参考代码）蒸馏成与平台无关的「任务技能」，连同环境 MCP 一起分享；接收方的 coding agent 把技能绑定到本地环境 MCP 生成可执行程序，不用示教、不用训练。迁移后平均测试成功率：仿真到仿真 41.1% 到 93.3%，仿真到真机 30.0% 到 89.4%，真机到真机 30.0% 到 94.4%。",
   "tags": [
    "robot-use agent",
    "技能蒸馏",
    "coding agent",
    "MCP"
   ],
   "image": {
    "src": "asset:paper-3",
    "ratio": "1200/685",
    "alt": "OpenSauce 技能迁移示意（arXiv:2612.17072 Fig. 2）：上方是 RoboDojo、RoboSuite、RLBench、RoboCasa、LIBERO、LIBERO Pro、RoboLab、RoboTwin 2.0 等仿真环境，下方是 NERO 双臂真机和 ARX LIFT3；黄色箭头表示仿真到仿真、青色表示仿真到真机、粉色表示真机到真机的技能迁移",
    "credit": "arXiv:2612.17072 Fig. 2（HTML 原图）",
    "file": "paper-3.png"
   },
   "images": [
    {
     "src": "asset:paper-3",
     "ratio": "1200/685",
     "alt": "OpenSauce 技能迁移示意（arXiv:2612.17072 Fig. 2）：上方是 RoboDojo、RoboSuite、RLBench、RoboCasa、LIBERO、LIBERO Pro、RoboLab、RoboTwin 2.0 等仿真环境，下方是 NERO 双臂真机和 ARX LIFT3；黄色箭头表示仿真到仿真、青色表示仿真到真机、粉色表示真机到真机的技能迁移",
     "credit": "arXiv:2612.17072 Fig. 2（HTML 原图）",
     "file": "paper-3.png"
    }
   ],
   "skim": {
    "problem": "VLA 和 WAM 每换一个机器人或环境都要重新采示教、微调；RUA 的 coding agent 在本地调通后，经验散落在对话里，换实验室要从头再调。",
    "change": "把开发经验蒸馏成平台无关的技能文档和参考代码，和环境 MCP 一起放上共享平台；接收方的 agent 读技能后适配本地接口。",
    "result": "有技能对无技能：仿真到仿真 41.1% 到 93.3%，适配时间少 33.5%、token 少 47.7%；仿真到真机 89.4%，真机到真机 94.4%（Table 2）。",
    "value": "「把 agent 的经验蒸馏成文本技能」是蒸馏的另一种形态，和你做 RUA 工具库时怎样沉淀可复用技能直接相关。",
    "qualifiers": [
     "每个任务只测 5 次（LIBERO 10 次）",
     "比较对象是同一 agent 无技能时，不是更强的 RUA 基线",
     "RoboSuite 上对比的 π0.5 是 3,000 条示教微调"
    ],
    "verdict": "收藏作参考",
    "signals": [
     "社区反响：Hugging Face Daily Papers 74 赞",
     "Insight：技能可以跨实验室当知识迁移",
     "可复用：开放技能平台和 MCP"
    ],
    "more": [
     {
      "k": "为什么火",
      "v": "12 月 11 日上线后在 Hugging Face Daily Papers 拿到 74 赞，是这一个月 RUA 方向赞数最高的之一；作者队伍横跨十几所高校和多家机器人公司，还上线了技能分享平台 robot-opensauce.com。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】Table 3a RoboSuite：π0.5 用 3,000 条示教、336.2 GPU 小时、191.61 美元，成功率 61.3%；OpenSauce 100%，成本 0.88 美元。Table 3b LIBERO-Plus 三组 70.7 / 60.5 / 83.3。开源 DeepSeek 适配技能 83.6%，GPT-6.1-sol 90.9%，成本低 73.9%。"
     },
     {
      "k": "局限与判据",
      "v": "【我的解读】试验次数很少，而且成本对比把「训练一个策略」和「agent 写程序」放在一起，两者能做的任务类型不同；接触多、需要闭环细调的任务能否靠文本技能迁移，还要看更难的测试。"
     }
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.17072",
     "href": "https://arxiv.org/abs/2612.17072",
     "site": "arXiv"
    },
    {
     "title": "项目页",
     "href": "https://robot-opensauce.github.io/",
     "site": "项目页"
    },
    {
     "title": "Hugging Face 论文页（74 赞）",
     "href": "https://huggingface.co/papers/2612.17072",
     "site": "Hugging Face"
    }
   ]
  },
  {
   "id": "paper-uni-robot-agent",
   "roundup": true,
   "short": "uni-robot-agent：统一 harness 让开源模型当 RUA，真机 19 任务 53.50 超过微调 π0.5",
   "title": "Democratizing Robot-Use Agents: A Unified Harness with Open Models",
   "orgs": "清华大学、UC Berkeley（含 Pieter Abbeel）等",
   "body": "uni-robot-agent 是一个开源的统一 RUA harness：感知、运动、技能、终止四类工具，同一套执行逻辑接仿真和真机，不给特权信息。在它上面，开源 Qwen3.8-Flash-Next 零样本在 RoboDojo 拿到 31.39，单回合成本 1.09 美元对 21.29 美元；真机 19 个任务 53.50，高于微调的 π0.5（47.75）和零样本 Dream-1（43.50）。",
   "tags": [
    "robot-use agent",
    "harness",
    "开源模型",
    "真机评测"
   ],
   "image": {
    "src": "asset:paper-4",
    "ratio": "2400/1668",
    "alt": "uni-robot-agent 总览（arXiv:2611.01560 Fig. 1）：上半部分是统一 harness——模型（Qwen / GPT / Claude）和 agent 后端（Codex / Claude Code）通过感知、运动、技能、终止四类工具接入仿真（RoboDojo / Libero / RoboLab）和真机（ARX X5 / Franka / Sharpa）；下半部分左边是 RoboDojo 上 Qwen3.8-Flash-Next 零样本从 1.90 升到 31.39（加深度 35.89），GPT-6 Astra 官方 RoboProbe 28.97；右边真机 19 个任务 Qwen3.8-Flash-Next 53.50、π0.5 微调 47.75、Dream-1 零样本 43.50",
    "credit": "arXiv:2611.01560 Fig. 1（HTML 原图）",
    "file": "paper-4.png"
   },
   "images": [
    {
     "src": "asset:paper-4",
     "ratio": "2400/1668",
     "alt": "uni-robot-agent 总览（arXiv:2611.01560 Fig. 1）：上半部分是统一 harness——模型（Qwen / GPT / Claude）和 agent 后端（Codex / Claude Code）通过感知、运动、技能、终止四类工具接入仿真（RoboDojo / Libero / RoboLab）和真机（ARX X5 / Franka / Sharpa）；下半部分左边是 RoboDojo 上 Qwen3.8-Flash-Next 零样本从 1.90 升到 31.39（加深度 35.89），GPT-6 Astra 官方 RoboProbe 28.97；右边真机 19 个任务 Qwen3.8-Flash-Next 53.50、π0.5 微调 47.75、Dream-1 零样本 43.50",
     "credit": "arXiv:2611.01560 Fig. 1（HTML 原图）",
     "file": "paper-4.png"
    }
   ],
   "skim": {
    "problem": "RUA 的结果高度依赖 harness，各家工具、观测和执行逻辑不同，开源模型和闭源模型的差距说不清是模型还是框架造成的。",
    "change": "做一个统一、模块化、不用特权信息的 harness，同一套工具接 Qwen / GPT / Claude 和 Codex / Claude Code，再逐项分析哪些设计决定成败。",
    "result": "RoboDojo 上 Qwen3.8-Flash-Next 31.39；同一 harness 下 Astra 51.90；真机 19 任务 53.50 对 π0.5 47.75（Fig. 1）。",
    "value": "如果你要搭自己的 RUA 实验，这是现成的开源底座；也提醒读 RUA 论文时先问 harness 是否相同。",
    "qualifiers": [
     "「超过 Astra」是跨 harness 比较：Astra 官方 RoboProbe 28.97，在本 harness 下是 51.90",
     "真机是团队自建的 19 个任务",
     "成本按 API 价格估算"
    ],
    "verdict": "收藏作参考",
    "signals": [
     "社区反响：GitHub 715 星、HF 51 赞、机器之心报道",
     "可复用：开源 harness",
     "来源可信：清华 + Berkeley"
    ],
    "more": [
     {
      "k": "为什么火",
      "v": "GitHub 仓库 Open-RUA/uni-robot-agent 约 715 星（12 月 16 日查看），Hugging Face 51 赞；机器之心 11 月 11 日专文报道，X 上 @jiqizhixin 转发介绍。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】Fig. 1：Qwen3.8-Flash-Next 在 RoboProbe 设置下零样本 1.90，用 uni-robot-agent 后 31.39（加深度 35.89）；Astra 与 Qwen 成本比约 19.52 倍。作者归纳出四项决定 RUA 成败的能力，并逐条给出设计选择（观测与状态一致、通信失败后防重复动作、运动与夹爪协调、判断何时停）。"
     },
     {
      "k": "局限与判据",
      "v": "【我的解读】头条对比是「开源模型 + 新 harness」对「Astra + 官方 harness」，同框架下 Astra 51.90 仍明显领先；它真正说明的是 harness 的贡献有多大。"
     }
    ]
   },
   "links": [
    {
     "title": "arXiv:2611.01560",
     "href": "https://arxiv.org/abs/2611.01560",
     "site": "arXiv"
    },
    {
     "title": "代码 Open-RUA/uni-robot-agent",
     "href": "https://github.com/Open-RUA/uni-robot-agent",
     "site": "GitHub"
    },
    {
     "title": "机器之心报道",
     "href": "https://www.jiqizhixin.com/articles/2026-11-11-16",
     "site": "机器之心",
     "date": "2026-11-11"
    },
    {
     "title": "@jiqizhixin 的 X 帖",
     "href": "https://x.com/jiqizhixin/status/2127399247507304782",
     "site": "X"
    },
    {
     "title": "Hugging Face 论文页（51 赞）",
     "href": "https://huggingface.co/papers/2611.01560",
     "site": "Hugging Face"
    }
   ]
  },
  {
   "id": "paper-neso",
   "roundup": true,
   "short": "Neso：RL 训出 27B RUA 再蒸馏到 4B，分布内追平，换个模拟器 4B 塌到 2.9",
   "title": "Neso: Unlocking Robot-Use Capability in LLMs Efficiently via Reinforcement Learning",
   "orgs": "MolinX 团队",
   "body": "Neso 用进度监督、树形课程和分阶段退火的 RL，把 Qwen3.8-27B 在 LIBERO-Spatial 上从 0.2 训到 70.6；再把 27B 的成功轨迹 SFT 蒸馏给 4B 并继续 on-policy RL，4B 在分布内拿到 71.6。但换到 RoboDojo，4B 平均成功率只有 2.9，27B 是 25.1。",
   "tags": [
    "robot-use agent",
    "强化学习",
    "蒸馏",
    "小模型"
   ],
   "image": {
    "src": "asset:paper-5",
    "ratio": "1916/1031",
    "alt": "Neso 总览（arXiv:2612.02557 Fig. 1）：左上是 Neso-RL 三阶段（进度监督自举、短上下文退火、轨迹奖励策略精修），右上是经验蒸馏（27B 成功轨迹 → SFT 蒸馏到 4B → 继续 on-policy RL）；中间是 27B 成功率随 GPU 小时的三段上升曲线；底部五个小图：LIBERO-Spatial 上 GPT-6 Astra 82.6、Neso-4B 71.6、Neso-27B 70.6、DeepSeek-Flash 6.0、Qwen3.8-27B 0.2，以及鲁棒性、泛化、token 用量和训练效率对比",
    "credit": "arXiv:2612.02557 Fig. 1（HTML 原图）",
    "file": "paper-5.png"
   },
   "images": [
    {
     "src": "asset:paper-5",
     "ratio": "1916/1031",
     "alt": "Neso 总览（arXiv:2612.02557 Fig. 1）：左上是 Neso-RL 三阶段（进度监督自举、短上下文退火、轨迹奖励策略精修），右上是经验蒸馏（27B 成功轨迹 → SFT 蒸馏到 4B → 继续 on-policy RL）；中间是 27B 成功率随 GPU 小时的三段上升曲线；底部五个小图：LIBERO-Spatial 上 GPT-6 Astra 82.6、Neso-4B 71.6、Neso-27B 70.6、DeepSeek-Flash 6.0、Qwen3.8-27B 0.2，以及鲁棒性、泛化、token 用量和训练效率对比",
     "credit": "arXiv:2612.02557 Fig. 1（HTML 原图）",
     "file": "paper-5.png"
    }
   ],
   "skim": {
    "problem": "开源 LLM 几乎不会用机器人工具（Qwen3.8-27B 在 LIBERO-Spatial 0.2），直接 RL 奖励稀疏、轨迹长，训练很贵。",
    "change": "三阶段 RL（进度监督自举、短上下文退火、轨迹奖励精修）训 27B，再用 27B 成功轨迹 SFT 蒸馏到 4B 并继续 RL。",
    "result": "LIBERO-Spatial 27B 70.6、4B 71.6（Astra 82.6）；跨模拟器 RoboDojo 4B 平均 2.9、27B 25.1；OpenArm 真机 12/40。",
    "value": "蒸馏线最有用的一条反例：小模型在分布内追平老师，换环境就塌，说明蒸馏到的可能是任务模式而不是通用的工具使用能力。",
    "qualifiers": [
     "分布内与跨场景差距极大",
     "真机只有 40 次、成功 12 次",
     "LIBERO-Spatial 上仍低于 Astra 的 82.6"
    ],
    "verdict": "收藏作参考",
    "signals": [
     "Insight：蒸馏后分布内追平、分布外崩塌",
     "社区反响：HF 49 赞、GitHub 158 星",
     "可复用：开源代码"
    ],
    "more": [
     {
      "k": "为什么火",
      "v": "12 月 1 日上线，Hugging Face 49 赞，GitHub molinx-ai/Neso 约 158 星（12 月 16 日查看），开源了训练代码。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】LIBERO-Enhance 三级泛化 27B 为 64 / 64 / 36；RoboDojo 跨模拟器 4B 平均 2.9 对 27B 25.1；推理 token 每步 4B 约 200、27B 约 450，Astra 266（Fig. 1）。"
     },
     {
      "k": "局限与判据",
      "v": "【我的解读】把 Neso 和今天精读的 Lento 放在一起看：Lento 27B 在没见过的划分上掉约 5 个点，Neso 4B 换模拟器几乎归零，模型规模可能是 RUA 蒸馏能否泛化的关键变量，值得找同设置的对照。"
     }
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.02557",
     "href": "https://arxiv.org/abs/2612.02557",
     "site": "arXiv"
    },
    {
     "title": "代码 molinx-ai/Neso",
     "href": "https://github.com/molinx-ai/Neso",
     "site": "GitHub"
    },
    {
     "title": "Hugging Face 论文页（49 赞）",
     "href": "https://huggingface.co/papers/2612.02557",
     "site": "Hugging Face"
    }
   ]
  },
  {
   "id": "paper-ruibench",
   "roundup": true,
   "short": "RUIBench：只换接口，Claude Code 从 45.3% 到 80.7%；仿真里的优势上真机会翻转",
   "title": "RUIBench: What Makes a Good Robot-Use Interface?",
   "orgs": "新加坡国立大学 Show Lab",
   "body": "RUIBench 把机器人接口拆成六种动作抽象和两种交互形式，共 13 种配置，在同一任务上让 Claude Code、Codex 和 4B 小模型逐一测试，并做了 650 个真机 Franka episode。只换接口，Claude Code 成功率从 45.3% 到 80.7%；仿真里「一次写程序」的优势到真机消失（36.0 对 42.0）；失败 episode 里 82.1% / 70.9% 以 agent 宣称完成收尾。",
   "tags": [
    "robot-use agent",
    "benchmark",
    "接口设计",
    "Franka"
   ],
   "image": {
    "src": "asset:paper-6",
    "ratio": "1970/1079",
    "alt": "RUIBench 总览（arXiv:2611.31115 Fig. 1）：A 是机器人接口设计空间——六种动作抽象（Joint、Delta、Step、Pose、Point、Skill）乘两种交互形式（每步一回复 Per-Action / 一次写程序 Program），加上无约束 RUI-Free 共 13 种；B.1 用六种写法到达同一个红环；B.2 对比控制何时交还；下方四个小图：(a) 接口带来的差异大于 agent 差异（Claude Code 跨接口范围 35.4，Codex 16.7），(b) Claude Code 从 Per-Action 57.8 到 Program 75.6，(c) 仿真到真机的优劣翻转，(d) Qwen3.5-4B 微调后 Pose 46.7、Skill 41.3",
    "credit": "arXiv:2611.31115 Fig. 1（HTML 原图）",
    "file": "paper-6.png"
   },
   "images": [
    {
     "src": "asset:paper-6",
     "ratio": "1970/1079",
     "alt": "RUIBench 总览（arXiv:2611.31115 Fig. 1）：A 是机器人接口设计空间——六种动作抽象（Joint、Delta、Step、Pose、Point、Skill）乘两种交互形式（每步一回复 Per-Action / 一次写程序 Program），加上无约束 RUI-Free 共 13 种；B.1 用六种写法到达同一个红环；B.2 对比控制何时交还；下方四个小图：(a) 接口带来的差异大于 agent 差异（Claude Code 跨接口范围 35.4，Codex 16.7），(b) Claude Code 从 Per-Action 57.8 到 Program 75.6，(c) 仿真到真机的优劣翻转，(d) Qwen3.5-4B 微调后 Pose 46.7、Skill 41.3",
     "credit": "arXiv:2611.31115 Fig. 1（HTML 原图）",
     "file": "paper-6.png"
    }
   ],
   "skim": {
    "problem": "RUA 论文各用各的接口，很少有人问：同一个模型，接口换成关节、位移、位姿、像素点还是技能，结果会差多少？",
    "change": "固定任务和评测，系统扫 13 种接口配置，用非特权观测、连续物理时间和独立结果判定，仿真加 650 个真机 episode。",
    "result": "接口差异大于 agent 差异：Claude Code 45.3% 到 80.7%；4B 模型零样本 1.9%，微调后 27.3%，Pose 接口 46.7%；真机上 Program 优势消失（36.0 对 42.0）。",
    "value": "和 Lento 的倒 U 结论互相印证，又补上真机维度；「宣称完成其实失败」的比例对你设计 RUA 的终止判据很有参考价值。",
    "qualifiers": [
     "热度一般：HF 22 赞、GitHub 23 星",
     "真机只有 Franka 单臂",
     "无约束 RUI-Free 在真机上从 100 掉到 44，样本量需看原表"
    ],
    "verdict": "收藏作参考",
    "signals": [
     "Insight：接口比 agent 更决定成败，且仿真结论上真机会翻转",
     "证据扎实：650 个真机 episode",
     "来源可信：NUS Show Lab"
    ],
    "more": [
     {
      "k": "为什么入选",
      "v": "热度在本次盘点里最低（Hugging Face 22 赞），但它是少数在真机上系统比较接口的 RUA 评测，而且出自新加坡 NUS Show Lab；结论和今天精读的 Lento 直接对得上，所以保留。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】Fig. 1(b)：Claude Code 在 Delta / Step / Point 上，Per-Action 57.8%（29 轮）、Sequence 65.6%（16.5 轮）、Program 75.6%（14 轮）。失败 episode 中 82.1% / 70.9% 以宣称完成结束（「虚假完成」）。"
     },
     {
      "k": "局限与判据",
      "v": "【我的解读】Program 在仿真里占优、在真机上不占优，很可能因为真机的连续物理时间里「一次写完再执行」看不到中途变化；这对 Lento 这类闭环逐步执行的设计是支持证据。"
     }
    ]
   },
   "links": [
    {
     "title": "arXiv:2611.31115",
     "href": "https://arxiv.org/abs/2611.31115",
     "site": "arXiv"
    },
    {
     "title": "代码 showlab/RUIBench",
     "href": "https://github.com/showlab/RUIBench",
     "site": "GitHub"
    },
    {
     "title": "Hugging Face 论文页（22 赞）",
     "href": "https://huggingface.co/papers/2611.31115",
     "site": "Hugging Face"
    }
   ]
  },
  {
   "id": "paper-vopd",
   "roundup": true,
   "short": "VOPD：把验证器反馈投到老师的隐式奖励上，同尺寸学生 66.38 超过老师 64.16",
   "title": "Verifiable On-Policy Distillation",
   "orgs": "Stanford（Juntong Shi 等，Stefano Ermon、Jure Leskovec、Minkai Xu）",
   "body": "On-policy 蒸馏（OPD）让学生在自己的采样上对齐老师的逐 token 分布，但老师错了学生也跟着错。VOPD 把可验证的结果反馈投影到老师的隐式奖励上，变成全词表的监督信号，而不是和 GRPO 简单相加。4B 同尺寸设置下平均 66.38，OPD 64.71、OPD+GRPO 64.75、ExOPD 65.25，老师本身 64.16。",
   "tags": [
    "蒸馏",
    "on-policy distillation",
    "RLVR",
    "数学推理"
   ],
   "skim": {
    "problem": "On-policy 蒸馏只模仿老师，老师错的地方学生也学错；把蒸馏损失和 RL 奖励直接相加，两者常互相打架。",
    "change": "把验证器给的对错信号投影到老师隐式定义的奖励上，再转成全词表监督，用系数 λ 和蒸馏目标合并。",
    "result": "4B：VOPD 66.38，OPD 64.71、ExOPD 65.25、老师 64.16；1.7B：53.32 对 OPD 50.88；最佳 λ = 0.25；约 65% 的采样组方差为零（Table 1、Table 2）。",
    "value": "机器人策略蒸馏也常有「老师不完美 + 有成功判据」的情形，这个投影思路可以借来做特权老师到学生的蒸馏。",
    "qualifiers": [
     "只在数学推理上测",
     "需要老师 logits",
     "提升约 1–2.5 个点"
    ],
    "verdict": "了解结论即可",
    "signals": [
     "社区反响：alphaXiv 帖 210 赞、Papers with Code 帖 102 赞",
     "来源可信：Stanford Ermon / Leskovec 组",
     "Insight：学生可以超过老师"
    ],
    "more": [
     {
      "k": "为什么火",
      "v": "X 上 @askalphaxiv 的介绍帖 210 赞、18 转发，@paperswithcodee 的帖 102 赞（12 月 16 日查看）；GitHub 仓库目前只有约 5 星，热度主要来自讨论而非代码。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】Table 1（4B 同尺寸）：OPD 64.71、OPD+GRPO 64.75、ExOPD 65.25、VOPD 66.38、老师 64.16。Table 2（1.7B）：50.88 / 50.97 / 52.34 / 53.32。约 65% 的采样组奖励方差为零。【我的解读】这些组上 GRPO 拿不到梯度信号，VOPD 投影后的全词表监督仍然有信号，这是它比 OPD+GRPO 好的一个可能原因。"
     },
     {
      "k": "局限与判据",
      "v": "【我的解读】提升幅度不大、只在数学上验证；换到机器人轨迹，需要老师能给每一步的动作分布（例如特权状态策略），才谈得上全词表监督的对应物。"
     }
    ]
   },
   "links": [
    {
     "title": "arXiv:2611.30325",
     "href": "https://arxiv.org/abs/2611.30325",
     "site": "arXiv"
    },
    {
     "title": "代码 juntongshi48/VOPD",
     "href": "https://github.com/juntongshi48/VOPD",
     "site": "GitHub"
    },
    {
     "title": "@askalphaxiv 的 X 帖",
     "href": "https://x.com/askalphaxiv/status/2126149012806132182",
     "site": "X"
    },
    {
     "title": "@paperswithcodee 的 X 帖",
     "href": "https://x.com/paperswithcodee/status/2127508277399302320",
     "site": "X"
    }
   ]
  },
  {
   "id": "paper-ecos",
   "roundup": true,
   "short": "ECOS：自蒸馏的方差比均值更该看，5 个种子里最差的从 25.0 提到 45.0",
   "title": "ECOS: Exploration-Calibrated On-Policy Self-Distillation",
   "orgs": "高德 Amap（阿里巴巴）、UNSW、CSIRO",
   "body": "On-policy 自蒸馏（模型给自己当老师）训练时容易熵塌缩，结果极不稳定。ECOS 预测熵通量，只在探索可能塌缩的位置校准外推目标。三组平均 62.5 / 69.1 / 70.3，对比 ExOPSD 60.2 / 67.5 / 67.1；更关键的是 Physics-1.7B 五个种子从 40.5±13.3 变成 52.2±4.7，最差种子从 25.0 到 45.0。",
   "tags": [
    "蒸馏",
    "self-distillation",
    "熵塌缩",
    "训练稳定性"
   ],
   "skim": {
    "problem": "On-policy 自蒸馏省掉了外部老师，但训练中熵快速塌缩，同一配置不同种子结果差很多，单次跑分说明不了问题。",
    "change": "用熵通量预测每个外推目标会带来多少熵下降，只对超限的少数目标做指数倾斜校准，而不是全程加熵正则。",
    "result": "三组平均 62.5 / 69.1 / 70.3，ExOPSD 60.2 / 67.5 / 67.1；Physics-1.7B 五种子从 ExOPSD 的 40.5±13.3 到 52.2±4.7，最差种子 25.0 到 45.0（Table 1–2）。",
    "value": "提醒你读任何蒸馏或 RL 结果时先看种子数和方差：均值只差两三个点，最差种子能差 20 个点。",
    "qualifiers": [
     "语言模型推理任务，没有机器人实验",
     "均值提升 1.6–3.2 个点",
     "收益主要体现在稳定性"
    ],
    "verdict": "了解结论即可",
    "signals": [
     "社区反响：HF 86 赞（本次盘点最高）、GitHub 83 星",
     "Insight：熵塌缩是自蒸馏不稳的主因",
     "证据扎实：五种子报告方差"
    ],
    "more": [
     {
      "k": "为什么火",
      "v": "12 月 6 日上线，Hugging Face 86 赞，在这 6 周蒸馏方向里最高；GitHub AMAP-ML/ECOS 约 83 星（12 月 16 日查看）。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】Table 2：Physics-1.7B 五个种子，ExOPSD 40.5±13.3（最差 25.0），ECOS 52.2±4.7（最差 45.0）。Table 3（三种子）：校准算子换成「截回老师」少 5.0 分、线性混合少 8.8 分，标准差从 3.1 升到 5.1 和 10.6；去掉基线项 Physics-1.7B 少 9.2 分、Chemistry-4B 只差 0.3。Fig. 4：Physics-1.7B 平均调整 8.9% 的目标，Chemistry-4B 只有 1.7%。"
     },
     {
      "k": "局限与判据",
      "v": "【我的解读】机器人策略的自蒸馏或 DAgger 式迭代同样会遇到探索塌缩，但能否用同一个熵通量信号预警，需要在连续动作空间重新定义。"
     }
    ]
   },
   "links": [
    {
     "title": "arXiv:2612.09310",
     "href": "https://arxiv.org/abs/2612.09310",
     "site": "arXiv"
    },
    {
     "title": "代码 AMAP-ML/ECOS",
     "href": "https://github.com/AMAP-ML/ECOS",
     "site": "GitHub"
    },
    {
     "title": "Hugging Face 论文页（86 赞）",
     "href": "https://huggingface.co/papers/2612.09310",
     "site": "Hugging Face"
    }
   ]
  },
  {
   "id": "paper-p2-mopd",
   "roundup": true,
   "short": "P²-MOPD：多老师蒸馏时把专家权重当可学习先验，1.7B 恢复率 94.7% 对 80.9%",
   "title": "P²-MOPD: Accelerating Multi-Teacher On-Policy Distillation via Parameter Priors",
   "orgs": "阶跃星辰 StepFun、阿德莱德大学 AIML、上海交通大学、SUTD、MBZUAI",
   "body": "把多个领域专家合成一个通才时，多老师 on-policy 蒸馏（MOPD）常常顾此失彼。P²-MOPD 让学生每层权重等于自身参数加上各专家权重的可学习线性组合，专家权重冻结。四个领域（医疗、法律、金融、指令跟随）上，1.7B 平均恢复率 94.74%，从同一模型合并起步的 MOPD 80.93%；最弱领域恢复率 88.0% 对 32.0%；训练一半步数就超过对照的最终水平。",
   "tags": [
    "蒸馏",
    "多老师",
    "模型合并",
    "专家到通才"
   ],
   "image": {
    "src": "asset:paper-7",
    "ratio": "1820/609",
    "alt": "P²-MOPD 结构（arXiv:2611.03953 Fig. 2）：学生每一层权重 = 自己的可训练全参数 + 各领域冻结专家权重乘以可学习系数 α 的线性组合；学生采样后由同一组冻结老师做 teacher-forcing 打分，MOPD 损失回传同时更新学生权重和 α，专家权重本身不更新",
    "credit": "arXiv:2611.03953 Fig. 2（HTML 原图）",
    "file": "paper-7.png"
   },
   "images": [
    {
     "src": "asset:paper-7",
     "ratio": "1820/609",
     "alt": "P²-MOPD 结构（arXiv:2611.03953 Fig. 2）：学生每一层权重 = 自己的可训练全参数 + 各领域冻结专家权重乘以可学习系数 α 的线性组合；学生采样后由同一组冻结老师做 teacher-forcing 打分，MOPD 损失回传同时更新学生权重和 α，专家权重本身不更新",
     "credit": "arXiv:2611.03953 Fig. 2（HTML 原图）",
     "file": "paper-7.png"
    }
   ],
   "skim": {
    "problem": "多个专家蒸馏成一个通才时，学生会把容易的领域学好、难的领域落下，甚至丢掉合并初始化时已有的能力。",
    "change": "把专家的任务向量当作可微的参数先验：学生权重 = 自身参数 + Σ α_k·专家权重，α 和学生参数一起由蒸馏损失更新。",
    "result": "1.7B 平均恢复率 94.74±0.91 对 80.93±3.02，最弱领域 88.0 对 32.0；4B 94.85 对 83.13；24 组配对比较全部领先（Table 1）。",
    "value": "人形上「多个专项策略合成通用策略」是同类问题；这篇说明最弱技能会被悄悄遗忘，组合时要单独盯最差那一项。",
    "qualifiers": [
     "语言模型四个领域，没有机器人实验",
     "要求所有专家从同一基座微调",
     "三个训练种子"
    ],
    "verdict": "了解结论即可",
    "signals": [
     "社区反响：HF 75 赞",
     "Insight：继续蒸馏会侵蚀合并已有的能力",
     "证据扎实：三种子配对比较"
    ],
    "more": [
     {
      "k": "为什么火",
      "v": "11 月 2 日上线，Hugging Face 75 赞；GitHub SinuoWang/P2-MOPD 约 19 星（12 月 16 日查看），讨论多集中在「模型合并 + 蒸馏」这条线。"
     },
     {
      "k": "关键证据",
      "v": "【原文结果】Table 1：1.7B 上 MOPD（从基座起步）平均恢复率 −15.74，MedQA 只有 5.21；从合并起步的 MOPD 80.93，最弱领域 32.03，低于合并起点在 MedQA 上的 44%；P²-MOPD 94.74、最弱 88.01。训练一半步数时 4B / 1.7B 已到 92.3 / 90.5。"
     },
     {
      "k": "局限与判据",
      "v": "【我的解读】机器人的专项策略往往不共享同一基座、结构也不同，参数线性组合未必可行；可借的是评测方式：报告最弱技能的恢复率，而不只是平均。"
     }
    ]
   },
   "links": [
    {
     "title": "arXiv:2611.03953",
     "href": "https://arxiv.org/abs/2611.03953",
     "site": "arXiv"
    },
    {
     "title": "代码 SinuoWang/P2-MOPD",
     "href": "https://github.com/SinuoWang/P2-MOPD",
     "site": "GitHub"
    },
    {
     "title": "Hugging Face 论文页（75 赞）",
     "href": "https://huggingface.co/papers/2611.03953",
     "site": "Hugging Face"
    }
   ]
  }
 ],
 "labs": [
  {
   "id": "labs-openai-skydive",
   "title": "OpenAI 发布 Skydive：用语音实时操作 Mac，最快档每分钟点击 300 次",
   "body": "OpenAI 12 月 14 日在 ChatGPT Mac 桌面版推出 Skydive：说话即可让模型操作电脑，背后是 GPT-6.1 Terra，看的是近实时画面而不是逐张截图。MacStories 写明分两档：Normal 比现有 Computer Use 快至多 17 倍，Fastest 快 26 倍；TechCrunch 援引 OpenAI 研究员 Hanson Wang，Fastest 档每分钟可点击 300 次。它很耗算力：100 美元档每周约 5 小时，500 美元档约 25 小时；Normal 面向美国 Pro 用户和全球 Business Premium，Fastest 暂时只给 Pro 500。实时交互让原来逐条审查的安全机制跟不上，OpenAI 改成两段式：先用读模型内部激活的探针实时标记可疑行为，再交给第二个推理系统复核。对你的意义：这是 computer-use agent 从「截图-思考-点击」走向连续闭环的一步，延迟和安全监控的做法都可以对照 RUA。",
   "image": {
    "src": "asset:news-1",
    "ratio": "1024/576",
    "alt": "OpenAI Skydive 发布视频封面：一个人坐在明亮工作室的桌前用电脑，画面中央是发光的 SKYDIVE 字样",
    "credit": "TechCrunch 文章配图（OpenAI 发布视频截图）",
    "file": "news-1.jpg"
   },
   "links": [
    {
     "title": "OpenAI's Skydive offers high-speed, voice-controlled computer use",
     "href": "https://techcrunch.com/2026/12/14/openais-skydive-offers-high-speed-voice-controlled-computer-use/",
     "site": "TechCrunch",
     "date": "2026-12-14"
    },
    {
     "title": "OpenAI's Skydive Redefines Computer Use (Again)",
     "href": "https://www.macstories.net/stories/openais-skydive-redefines-computer-use-again/",
     "site": "MacStories",
     "date": "2026-12-14"
    }
   ]
  },
  {
   "id": "labs-genmo-mochi2",
   "title": "Genmo 发布 45B 机器人世界模型 Mochi 2：同一骨干既「想象」又出动作，MolmoSpaces 59.6%",
   "body": "Genmo 推出 Mochi 2，45B 参数稀疏 MoE 视频扩散模型，用 70 多种人类和机器人本体的视频训练，并保留、标注失败交互。骨干冻结后接轻量头：Act 头从相机画面和指令预测后续视频再解码动作，Simulate 头输入动作轨迹预测视频和机器人状态。MarkTechPost 整理的数字：MolmoSpaces 9 个套件平均 59.59%（Genmo 自己跑的对比，ZoeInside-VLA 49.5%、Cosmos3-Nano-Policy 39.0%），但原始指令下只有 45.84%，要用 Gemini 3.7 Flash 改写成结构化提示才到 59.59%，且主表漏了把 Cosmos3-Nano-Policy 提到 57.6% 的 ARC。真机完成 56 个双臂 YAM 任务和 21 个 G1 任务（各 2 次以内、操作员给分阶段提示，没报首次成功率）。实时控制要 1 块 B200（p50 1,194 ms），4 块 B200 为 443 ms。对你的意义：数字基本是厂商自评，提示改写贡献了约 14 个点，读这类结果先拆开模型和提示的功劳。",
   "image": {
    "src": "asset:news-2",
    "ratio": "1600/1200",
    "alt": "Mochi 2 宣传图：深绿底上写着「Mochi 2」「A world model that simulates robots, then controls them」「45B parameters」，下方一排逐步展开的机械臂示意图",
    "credit": "MarkTechPost 文章头图",
    "file": "news-2.jpg"
   },
   "links": [
    {
     "title": "Genmo Introduces Mochi 2: A 45B World Model for Robot Control",
     "href": "https://www.marktechpost.com/2026/12/15/genmo-mochi-2-world-model-robot-control/",
     "site": "MarkTechPost",
     "date": "2026-12-15"
    }
   ]
  },
  {
   "id": "labs-gemini-decision-2",
   "title": "Google 发布 Gemini Decision 2：不生成文本、直接给每个选项打概率，延迟 120–170 ms",
   "body": "Google DeepMind 12 月 15 日发布「决策模型」Gemini Decision 2：输入文本、图像、音频、视频或 PDF 加一组固定问题，一步直接返回每个选项的概率分数，可以对同一输入同时问几百个是非、选择或打分题，不按输出 token 收费。官方称它在 Artificial Analysis Decision Index 上以 79 分并列第一，端到端 API 延迟降到 120–170 ms，价格不变，每百万输入 token 0.10 美元、输出 0 美元；应用场景包括让 agent 点击前先核验屏幕状态、长文档合规检查和检索重排。Hacker News 上相关帖 215 分。对你的意义：这类「快速判别器」适合做 RUA 的完成判定或安全闸门，正好对应今天 RUIBench 里「宣称完成其实失败」的问题。",
   "image": {
    "src": "asset:news-3",
    "ratio": "1300/730",
    "alt": "Gemini Decision 2 发布主视觉：浅色背景上的 Gemini Decision 2 字样",
    "credit": "Google DeepMind 博客头图",
    "file": "news-3.jpg"
   },
   "links": [
    {
     "title": "Gemini Decision 2: A frontier decision model",
     "href": "https://deepmind.google/blog/gemini-decision-2-a-frontier-decision-model/",
     "site": "Google DeepMind",
     "date": "2026-12-15"
    },
    {
     "title": "Hacker News 讨论",
     "href": "https://news.ycombinator.com/item?id=50911482",
     "site": "Hacker News"
    }
   ]
  }
 ],
 "industry": [
  {
   "id": "industry-agility-digit5",
   "title": "Agility 定档 CES 2027 首发 Digit 5，称手握超过 3 亿美元多年订单",
   "body": "Agility Robotics（纳斯达克 AGLT）12 月 15 日宣布，下一代人形 Digit 5 将于 1 月 6 日在 CES 2027 首次公开亮相并现场演示原型。公司称有超过 3 亿美元此前公布的 Digit 5 多年订单，但要「满足特定合同里程碑」才能兑现；客户包括 GXO、Schaeffler、丰田加拿大工厂、AGCO，以及与美国空军合作的 Asylon Robotics，另有三家企业客户参与付费制造项目。Digit 5 计划 2027 年上半年开放早期使用、年底全面上市。这次公告没有给新的硬件参数。对你的意义：订单是有条件的合同金额，不是确认收入；真正能看的是 CES 现场演示的任务和节拍。",
   "image": {
    "src": "asset:news-4",
    "ratio": "1600/1067",
    "alt": "Agility Robotics CES 2027 展位效果图：大型 Agility 标识下是两层展台，两侧灯箱里站着青绿色的 Digit 人形机器人",
    "credit": "Agility Robotics 新闻稿配图",
    "file": "news-4.jpg"
   },
   "links": [
    {
     "title": "Agility Robotics to Showcase Next-Generation Humanoid Robot Digit 5 at CES 2027",
     "href": "https://www.agilityrobotics.com/content/agility-robotics-to-showcase-next-generation-humanoid-robot-digit-5-at-ces-2027",
     "site": "Agility Robotics",
     "date": "2026-12-15"
    }
   ]
  },
  {
   "id": "industry-lingyi-meta",
   "title": "财经：领益智造与 Meta 达成初步协议，为其设计制造人形机器人，最早 2027 年量产",
   "body": "The AI Insider 援引《财经》报道：领益智造今年与 Meta 达成初步协议，以 ODM 方式为 Meta 计划中的人形机器人系列设计和制造整机，生产尚未开始，最早 2027 年。领益此前已为 Meta 加工组装机器人数据采集设备；12 月 14 日领益披露，Meta 高管参观了其东莞天心机器人产线和东莞超级工厂，考察核心部件、整机 ODM 和自动化制造能力。Meta 2025 年在 Reality Labs 内成立人形机器人团队。对你的意义：消费电子代工厂正在变成人形整机的制造方，Meta 走的是「自己做 AI 和软件、硬件交给中国供应链」的路线；目前只有媒体援引知情人士，双方没有正式公告。",
   "links": [
    {
     "title": "Lingyi iTech Reportedly Preparing to Manufacture Humanoid Robots for Meta",
     "href": "https://theaiinsider.tech/2026/12/15/lingyi-itech-reportedly-preparing-to-manufacture-humanoid-robots-for-meta/",
     "site": "The AI Insider",
     "date": "2026-12-15"
    }
   ]
  },
  {
   "id": "industry-anthropic-economic-index",
   "title": "Anthropic 经济指数：AI 高暴露行业生产率增速快 6 个百分点，失业和工资还看不出变化",
   "body": "Anthropic 新加坡时间 12 月 15 日发布 Economic Index 报告（题为 Undercurrents），并宣布今后按月发布数据。主要结论：AI 暴露度最高的四分之一美国行业，年劳动生产率增速比其他行业快 6 个百分点（作者提示 AI 可能不是唯一原因），自 2022 年底累计上升 20% 以上，低暴露行业约 3%；高低暴露职业之间的失业率和工资差距自疫情结束以来保持稳定。但更细的数据有信号：AI 暴露职业里初级岗位就业下降更多；美国四年制大学计算机类专业入学自 2024 年以来下降近 20%；受访 Claude 用户认为 AI 能独立完成其 44% 的工作任务（4 月为 36%）。对你的意义：「AI 抢工作」目前在总量数据上还看不到，压力先落在新人岗位和专业选择上，这正是今天短视频选题 3 的事实底座。",
   "image": {
    "src": "asset:news-5",
    "ratio": "1200/630",
    "alt": "Anthropic Economic Index 报告配图：深蓝底网格上散落着七个绿色圆点",
    "credit": "Anthropic 报告分享图",
    "file": "news-5.jpg"
   },
   "links": [
    {
     "title": "Anthropic Economic Index report: Undercurrents",
     "href": "https://www.anthropic.com/research/economic-index-december-2026-report",
     "site": "Anthropic",
     "date": "2026-12-15"
    }
   ]
  },
  {
   "id": "industry-openpilot-1",
   "title": "comma 发布 openpilot 1.0：转向、油门、刹车都由一个端到端模型输出，学自 1,000 万分钟人类驾驶",
   "body": "comma.ai 12 月 15 日发布 openpilot 1.0，距 0.1 alpha 正好十年。新版里转向、加速和制动全部来自同一个端到端驾驶模型，训练只问一个问题「给定这段视频，人类会怎么转向和加速」，数据是 1,000 万分钟人类驾驶，没有为红灯、车道线、弯道写规则。它支持 26 个品牌的 335 款车，接上 comma four 约 5 分钟；新增常开的睡意检测。代码、数据和研究全部公开。Hacker News 上这条 619 分、233 条评论，是当天第二高。对你的意义：这是端到端模仿学习在消费级产品上的一个长期样本，「从视频学人怎么做」的路线和机器人从人类视频学操作是同一套思路，数据规模和安全监控的取舍值得对照。",
   "image": {
    "src": "asset:news-6",
    "ratio": "1600/838",
    "alt": "openpilot 1.0 发布封面图",
    "credit": "comma.ai 博客封面图",
    "file": "news-6.jpg"
   },
   "links": [
    {
     "title": "Introducing openpilot 1.0",
     "href": "https://blog.comma.ai/openpilot1.0/",
     "site": "comma.ai",
     "date": "2026-12-15"
    },
    {
     "title": "Hacker News 讨论",
     "href": "https://news.ycombinator.com/item?id=50909348",
     "site": "Hacker News"
    }
   ]
  }
 ],
 "platforms": [
  {
   "id": "platforms-douyin",
   "title": "抖音热榜：习特会居第 2，「GPT6.3 到底进化在哪」893.6 万排第 26",
   "body": "抖音热榜约 10:31–10:45（新加坡时间）未登录读取：第 2「习近平同特朗普举行会晤」1,210.2 万，第 3「国防部批日本推进新型军国主义」，第 4「国防部：美国民众不会为台湾而战」；第 12「泰国将向外国游客收取旅游入境费」，第 13「天准科技创始人徐一华病逝」915.2 万，第 23「甘肃会宁 5.8 级地震为何伤亡较重」。AI 相关是第 26「GPT6.3 到底进化在哪」893.6 万，对应视频 3.8 万赞、6,630 条评论，评论里有「AI 按照这个发展速度，不出 15 天，人类将进入 2027 年」，也有「冷知识，中国人不给用」。",
   "links": [
    {
     "title": "「GPT6.3 到底进化在哪」热榜视频",
     "href": "https://www.douyin.com/video/7719108123595672868",
     "site": "抖音"
    }
   ]
  },
  {
   "id": "platforms-xiaohongshu",
   "title": "小红书：「skydive 发布后 robotics 应届生的生态位在哪」261 赞、181 收藏",
   "body": "小红书热榜聚合页已过期，改用 rebang.today 的阅读列表。和 AI、职场相关的是一篇「skydive 发布后 robotics 应届生的生态位在哪」：261 赞、181 收藏、32 条评论，评论里有「对人类来说这是最好的时代，对个人来说这是最坏的时代」；收藏数接近点赞数，说明读者把它当成需要留着再看的职业判断。另一篇 JEPA 代码解读笔记 464 赞、121 条评论。",
   "links": [
    {
     "title": "skydive发布后robotics应届生的生态位在哪",
     "href": "https://www.xiaohongshu.com/explore/6b2194b2000000000f028c48",
     "site": "小红书"
    }
   ]
  },
  {
   "id": "platforms-x-walz",
   "title": "X 上刷屏：开发者 Riley Walz 让 AI agent 替他上完 22 门课、拿到真文凭",
   "body": "Riley Walz 在《纽约时报》客座文章里披露：2025 年 5 月他注册犹他州有认证的在线大学 Newlane University 的副学士项目，作业、论文全交给 AI agent，并让它故意写得像「中等偏下的学生」，带俚语和错别字；每门课结束的 30 分钟视频口试由他本人出镜，agent 实时把完整答案显示在屏幕上，他照着念。2026 年 9 月拿到文凭，22 门课无人察觉，他自己说「一样都没学到」；校长表示他明显违规，学术委员会将审查（The Decoder 转述）。X 上西班牙语科技博主 @maxifirtman 的帖子 988 赞、144 转发。普林斯顿已在 130 多年后重新给笔试配监考。",
   "links": [
    {
     "title": "This developer got a real college diploma while an AI agent handled his coursework and exams",
     "href": "https://the-decoder.com/this-developer-got-a-real-college-diploma-while-an-ai-agent-handled-his-coursework-and-exams/",
     "site": "The Decoder",
     "date": "2026-12-15"
    },
    {
     "title": "@maxifirtman 的 X 帖",
     "href": "https://x.com/maxifirtman/status/2132846575097463130",
     "site": "X"
    }
   ]
  },
  {
   "id": "platforms-hn",
   "title": "Hacker News：iOS 零日漏洞 1,820 分居首，openpilot 1.0、「AI 便宜到离不开它为止」上榜",
   "body": "12 月 16 日上午的 HN 首页：「研究者在苹果未回应后公开 iOS 零日漏洞」1,820 分、939 条评论；openpilot 1.0 619 分；「Principles of Loop Engineering」535 分、352 条评论；Go 官方博客「LLM 时代的 Go 贡献」341 分；「Ask HN：你会用同事 vibecode 出来的工具吗」241 分、220 条评论；Gemini Decision 2 215 分；「Anthropic 和 OpenAI 的 SDK 让我的 Go 二进制大了 75 MB」170 分；「AI was cheap until we couldn't work without it」87 分、143 条评论，评论比分数多，是典型的争议帖。",
   "links": [
    {
     "title": "Hacker News 首页",
     "href": "https://news.ycombinator.com/",
     "site": "Hacker News"
    },
    {
     "title": "AI was cheap until we couldn't work without it",
     "href": "https://www.thepricer.org/ai-was-cheap-until-we-couldnt-work-without-it/",
     "site": "The Pricer"
    }
   ]
  }
 ],
 "business": [
  {
   "id": "business-nvidia-china-pause",
   "title": "路透：Nvidia 暂停向中国出货部分合规 AI 芯片，取消 RTX Pro 5500 的 12 月小批量发货",
   "body": "TechCrunch 援引路透匿名消息：Nvidia 将暂停销售 L20、RTX Pro 5000、RTX Pro 6000D 等四款芯片，尽管按现行美国出口管制它们仍可卖给中国；还告诉客户取消 12 月小批量交付新款 RTX Pro 5500 的计划，部分原因是其算力会超过管制上限。字节、阿里、腾讯合计为 RTX Pro 5500 准备了超过 350 亿美元。报道认为这和黄仁勋近期因涉嫌把更强芯片转往中国而受到调查有关；两周前他还在为中国策略辩护。上个月 Nvidia 据报已暂停向马来西亚、泰国、新加坡、印尼部分出货。",
   "image": {
    "src": "asset:news-7",
    "ratio": "1024/683",
    "alt": "Nvidia CEO 黄仁勋在活动现场的照片",
    "credit": "TechCrunch 文章配图（Getty Images）",
    "file": "news-7.jpg"
   },
   "links": [
    {
     "title": "Nvidia reportedly pauses AI chip shipments to China",
     "href": "https://techcrunch.com/2026/12/15/nvidia-reportedly-pauses-ai-chip-shipments-to-china/",
     "site": "TechCrunch",
     "date": "2026-12-15"
    }
   ]
  },
  {
   "id": "business-oracle-q2",
   "title": "Oracle 称 2027–2030 财年 AI 投资「资金已全部落实」，得州阿比林 GW 级园区提前竣工",
   "body": "Oracle 公布 2027 财年第二季度财报：营收增长 38% 至 221 亿美元，高于预期的 213 亿；净利润略低于 50 亿美元，同比降 19%（去年同期有出售 Ampere 股份的 27 亿美元一次性收益）。剩余履约义务（RPO）6,380 亿美元，同比增 1,150 亿，但低于分析师预期的 6,890 亿。公司称 2027 至 2030 财年的投资周期资金已全部落实（不含现有债务再融资），并宣布为 OpenAI 建设的得州阿比林 GW 级数据中心园区提前完工。但当季自由现金流为负 244 亿美元，公司归因于加速建设数据中心；全年资本开支指引 900–950 亿美元不变。",
   "links": [
    {
     "title": "Oracle thumbs its nose at AI bears, says it's 'fully funded' through 2030 for its AI build-out",
     "href": "https://techcrunch.com/2026/12/14/oracle-thumbs-its-nose-at-ai-bears-says-its-fully-funded-through-2030-for-its-ai-build-out/",
     "site": "TechCrunch",
     "date": "2026-12-14"
    }
   ]
  }
 ],
 "politics": [
  {
   "id": "politics-xi-trump-miami",
   "title": "习近平与特朗普在迈阿密晚宴会晤，今年第四次见面；特朗普称 AI 护栏可能是「最重要」议题",
   "body": "G20 迈阿密峰会结束后，特朗普 12 月 15 日晚（美东时间）在其多拉尔度假村设私人晚宴招待习近平，这是两人今年第四次会晤，SCMP 报道晚宴持续近 3 小时。特朗普会前表示要和习近平讨论 AI 护栏，并希望任何新措施是双方共同的，这对长期反对严格限制 AI 的他是明显转变（Bloomberg 经 Yahoo Finance）。另一议题是 1 月 10 日到期的中美贸易休战是否延长：延长后中方继续暂停稀土出口管制并增加农产品采购。峰会上特朗普称赞关税，习近平当场回应「保护主义保护不了也培育不了新产业和新就业」。北京也警告，若美国国会通过针对 Nvidia 等公司的新出口管制将予以反制。",
   "image": {
    "src": "asset:news-8",
    "ratio": "1200/800",
    "alt": "特朗普与习近平在多拉尔双边晚宴前的合影",
    "credit": "Bloomberg 经 Yahoo Finance 文章配图（AFP / Getty Images）",
    "file": "news-8.jpg"
   },
   "links": [
    {
     "title": "Trump, Xi Meet For Private Dinner as Leaders Wrap Up G20 Summit",
     "href": "https://finance.yahoo.com/economy/policy/articles/trump-xi-meet-private-dinner-002840741.html",
     "site": "Bloomberg / Yahoo Finance",
     "date": "2026-12-15"
    },
    {
     "title": "Xi and Trump's private dinner ends after nearly 3 hours",
     "href": "https://www.scmp.com/news/us/diplomacy/article/3378215/xi-and-trump-take-centre-stage-final-day-g20-miami-summit",
     "site": "South China Morning Post",
     "date": "2026-12-16"
    }
   ]
  },
  {
   "id": "politics-g20-doral",
   "title": "G20 通过《多拉尔宣言》，巴西未签署；中国在与美贸易争执后签字",
   "body": "SCMP 报道，G20 领导人 12 月 15 日在迈阿密通过《多拉尔宣言》，巴西不在支持名单上：此前巴西和中国一起反对美方起草的贸易和能源措辞，最终中国签字、巴西没有；南非此次被排除在外。这打破了 G20 只在全体成员同意时才发联合文件的惯例，也让东道主美国免于改发主席声明。巴西《圣保罗页报》称，草案里提到巴西任主席国期间达成的气候共识的段落被删除；西班牙《国家报》称宣言没有提到乌克兰。",
   "image": {
    "src": "asset:news-9",
    "ratio": "1200/630",
    "alt": "G20 迈阿密峰会现场照片",
    "credit": "South China Morning Post 文章配图",
    "file": "news-9.jpg"
   },
   "links": [
    {
     "title": "G20 adopts Doral Declaration without Brazil as China signs on after US trade fight",
     "href": "https://www.scmp.com/news/china/diplomacy/article/3378226/g20-adopts-doral-declaration-without-brazil-china-signs-after-us-trade-fight",
     "site": "South China Morning Post",
     "date": "2026-12-16"
    },
    {
     "title": "Brasil não assina texto final sobre G20 divulgado pela Casa Branca",
     "href": "https://www1.folha.uol.com.br/mundo/2026/12/sem-assinatura-do-brasil-casa-branca-divulga-texto-final-sobre-g20.shtml",
     "site": "Folha de S.Paulo",
     "date": "2026-12-15"
    }
   ]
  },
  {
   "id": "politics-uk-cma-whatsapp",
   "title": "英国竞争监管机构 CMA 要求 Meta 允许第三方 AI agent 接入 WhatsApp",
   "body": "Meta 去年起禁止企业用 WhatsApp Business API 向用户提供通用聊天机器人，12 月 14 日起限制个人助理 Instinct 等在 WhatsApp 上服务用户。英国 CMA 随即发布临时措施，要求 Meta 在其反垄断调查期间允许其他公司的 AI agent 留在 WhatsApp 上。CMA 首席执行官 Sarah Cardell 表示，担心 Meta 在这类服务刚进入市场的关键时刻阻止消费者使用竞争对手的 agent，而 Meta 自己的 Muse 正在英国推出。Meta 回应称用户仍可从应用商店下载其他助理，且 Muse 不使用 Business API。",
   "links": [
    {
     "title": "UK's CMA orders WhatsApp to allow other AI agents after it blocked Instinct",
     "href": "https://techcrunch.com/2026/12/15/uks-cma-orders-whatsapp-to-allow-other-ai-agents-after-it-blocked-instinct/",
     "site": "TechCrunch",
     "date": "2026-12-15"
    }
   ]
  }
 ],
 "world": [
  {
   "id": "world-thailand-entry-fee",
   "title": "泰国内阁批准对外国游客统一收 450 泰铢入境费，30 天内可多次出入并含保险",
   "body": "泰国内阁 12 月 15 日批准规章草案：外国游客经空、陆、海入境统一收取 450 泰铢旅游费，取代原先空路 300、陆海路 150 泰铢的方案；首次入境后 30 天内可多次出入不再收费，并由旅游基金提供旅行保险，预计每年收入约 149 亿泰铢。可通过机票价格、网站、App、自助机等方式缴纳；民航局、移民局、内政部和外交部需准备收费系统（Khaosod English）。Bloomberg 和《海峡时报》都注意到，这是在入境游客减少的情况下推出的。",
   "image": {
    "src": "asset:news-10",
    "ratio": "1200/675",
    "alt": "泰国内阁批准 450 泰铢旅游入境费的新闻配图",
    "credit": "Khaosod English 文章配图",
    "file": "news-10.jpg"
   },
   "links": [
    {
     "title": "Thai Cabinet approves 450-baht tourist entry fee with insurance and multiple entries",
     "href": "https://www.khaosodenglish.com/politics/2026/12/15/thai-cabinet-approves-450-baht-tourist-entry-fee-with-insurance-and-multiple-entries/",
     "site": "Khaosod English",
     "date": "2026-12-15"
    }
   ]
  },
  {
   "id": "world-tianzhun-xu",
   "title": "天准科技创始人徐一华因病去世，年仅 48 岁，曾任微软亚洲研究院研究员",
   "body": "天准科技（688003.SH）12 月 15 日公告，创始人、实际控制人徐一华当天因病去世，年仅 48 岁。徐一华 1978 年生，博士，曾任微软亚洲研究院助理研究员，2005 年创立北京天准科技。天准做半导体与算力设备的视觉量检测、视觉制程装备，也有具身智能方案；2026 年前三季度营收 14.86 亿元，同比增长 52.07%，新签订单 35.01 亿元。公司称董事会人数不会低于法定下限，生产经营正常（澎湃新闻）。抖音热榜第 13，915.2 万。",
   "links": [
    {
     "title": "天准科技创始人徐一华因病去世，年仅48岁",
     "href": "https://www.thepaper.cn/newsDetail_forward_34705891",
     "site": "澎湃新闻",
     "date": "2026-12-15"
    }
   ]
  },
  {
   "id": "world-wikimedia-costs",
   "title": "维基媒体基金会：内存涨价让硬件成本一年涨到三倍，AI 爬虫流量雪上加霜",
   "body": "维基媒体基金会在博客中表示，内存等元器件短缺带来的涨价让它的年度硬件采购成本从往年的 400–500 万美元涨到 1,300 万美元；同时机器人和爬虫流量持续加压，技术投入已占基金会总预算约一半。自动化流量激增「可能占用不成比例的资源」，偶尔造成变慢或宕机；上个月它曾表示 OpenAI 的爬虫可能是今年一次宕机的诱因之一（The Verge）。",
   "links": [
    {
     "title": "Wikimedia says its hardware costs have ‘tripled,’ and AI bot traffic isn’t helping",
     "href": "https://www.theverge.com/ai-artificial-intelligence/1056516/wikimedia-wikipedia-hardware-costs-ai-bots",
     "site": "The Verge",
     "date": "2026-12-15"
    }
   ]
  }
 ],
 "videos": [
  {
   "title": "OpenAI Skydive 让 AI 用语音直接操作电脑：当 AI 点鼠标比你快 26 倍，应届生的位置在哪？",
   "detail": "切入点：OpenAI 12 月 14 日的 Skydive 发布帖在 X 上 11.99 万赞、1.18 万转发、5,219 条回复；MacStories 称这是作者「见过最震撼的 computer use 演示」。国内：抖音热榜第 26「GPT6.3 到底进化在哪」893.6 万，对应视频 3.8 万赞、6,630 条评论，评论里有「AI 按照这个发展速度，不出 15 天，人类将进入 2027 年」和「冷知识，中国人不给用」；小红书「skydive 发布后 robotics 应届生的生态位在哪」261 赞、181 收藏、32 评，高赞评论「对人类来说这是最好的时代，对个人来说这是最坏的时代」。国内讨论数据来自热榜和公开页面，小红书评论未登录只看到少量。事实底座：Normal 档比现有 Computer Use 快至多 17 倍，Fastest 26 倍、每分钟点击 300 次；500 美元档每周约 25 小时，100 美元档约 5 小时；安全上改成「读内部激活的探针 + 第二个推理系统复核」（TechCrunch、MacStories）。戳中的痛点：「会用电脑办公」本身被自动化，新人最先感到压力；国内用户又用不上。和 AI 交叉：从截图-思考-点击到连续闭环，和机器人 RUA 是同一条技术线。你的视角：你做的正是让 AI 操作机器人的 robot-use agent，可以讲清楚「操作电脑」和「操作机器人」差在哪（物理时间不等人、点错了不能撤销），以及今天 RUIBench 发现 agent 失败时七八成会宣称已完成。关键数字：11.99 万赞；17 倍 / 26 倍；300 次/分钟；893.6 万热度；181 收藏。结构：1）开场：演示里 AI 一边听你说话一边已经开始点 2）它到底快在哪、贵在哪（每周 5 小时的额度账）3）为什么安全要换一套做法 4）同一技术搬到机器人上，难点在哪 5）结尾：应届生该补的不是「会用工具」，而是判断 AI 有没有做对的能力，问观众最想让 AI 替你点掉哪件事。"
  },
  {
   "title": "AI 替他读完大学、拿到真文凭，教授还夸他「有人味」：文凭以后还值钱吗？",
   "detail": "切入点：开发者 Riley Walz 在《纽约时报》客座文章里披露，AI agent 替他完成犹他州在线大学 Newlane University 的 22 门课和 22 次视频口试，2026 年 9 月拿到副学士文凭，无人察觉；他让 agent 故意写成「中等偏下的学生」，带俚语和错别字，人类学教授还夸论文的「人味」很难得（The Decoder 转述）。海外：X 上 @maxifirtman 的帖子 988 赞、144 转发、30 条回复，另一条英文帖称「15 小时 100 万浏览」（未核实）。国内：今天抖音、小红书热榜没有同题条目，国内共鸣未核实；可以借的相邻讨论是抖音「GPT6.3 到底进化在哪」评论区对发展速度的焦虑，以及 Anthropic 报告里美国计算机专业入学两年降了近 20%。戳中的痛点：花几年读书拿文凭，AI 一年多就能「代读」出来，学历的信号作用还剩多少。和 AI 交叉：学校最后一道防线是视频口试，agent 一两秒就把答案打在屏幕上；普林斯顿 130 多年后重新给笔试配监考，芝大法学院要求当面讨论论文。你的视角：你读过剑桥 CS 硕士，又在 NTU 带学生做研究，可以讲「文凭证明的是什么」和「研究里 AI 替不了的部分」（定问题、判断实验对不对）。关键数字：22 门课；22 次口试；16 个月；988 赞；入学降近 20%。结构：1）开场：一个从没学过的人拿到了真文凭 2）他怎么做到的：故意写差、口试念屏幕 3）学校的反应：监考回归、当面答辩 4）我在剑桥和 NTU 看到的：真正被考的是什么能力 5）结尾：问观众如果文凭不再证明能力，你会用什么证明自己。"
  },
  {
   "title": "Anthropic 最新数据：AI 还没让失业率变高，但新人岗位先少了、计算机专业入学降近 20%",
   "detail": "切入点：Anthropic 新加坡时间 12 月 15 日发布 Economic Index 报告，X 上首发帖 1,281 赞、139 转发、206 条回复；结论是 AI 高暴露行业劳动生产率增速快 6 个百分点，但失业和工资差距还看不出变化；同时初级岗位在 AI 暴露职业里降得更多，美国四年制大学计算机类专业入学自 2024 年下降近 20%，受访用户认为 AI 能独立完成 44% 的工作任务（4 月 36%）。国内：小红书「skydive 发布后 robotics 应届生的生态位在哪」261 赞、181 收藏，评论「对个人来说这是最坏的时代」；抖音「GPT6.3 到底进化在哪」893.6 万热度。国内讨论里「AI 抢工作」的焦虑是现成的，但这份数据本身国内还没传开，属于可以抢先解读的事实。戳中的痛点：现在学 CS、学机器人还来得及吗？AI 是先替掉老员工，还是先不招新人？和 AI 交叉：总量数据和个人感受为什么对不上（生产率先涨、就业滞后、先卡新人）。你的视角：你是 CS 出身、正在申请 PhD 的研究者，身边就是应届生和实习生，可以讲「哪些新人工作最先被 AI 吃掉、哪些反而更值钱」。关键数字：6 个百分点；20% 以上 vs 3%；44%；近 20%；1,281 赞。结构：1）开场：AI 抢工作了吗？数据说没有，但有一个例外 2）三条主线数据：生产率、失业、工资 3）例外：新人岗位和专业选择 4）我的判断：对学生意味着什么 5）结尾：问观众你所在的行业，新人岗位是变多还是变少。"
  }
 ],
 "sources": [
  "https://arxiv.org/abs/2612.18627",
  "https://lento-1.github.io",
  "https://github.com/RLinf/RPent",
  "https://github.com/RLinf/RUAInfer",
  "https://huggingface.co/papers/2612.18627",
  "https://arxiv.org/abs/2612.22832",
  "https://matcha-humanoid.github.io/",
  "https://arxiv.org/abs/2612.17072",
  "https://robot-opensauce.github.io/",
  "https://huggingface.co/papers/2612.17072",
  "https://arxiv.org/abs/2611.01560",
  "https://github.com/Open-RUA/uni-robot-agent",
  "https://www.jiqizhixin.com/articles/2026-11-11-16",
  "https://x.com/jiqizhixin/status/2127399247507304782",
  "https://huggingface.co/papers/2611.01560",
  "https://arxiv.org/abs/2612.02557",
  "https://github.com/molinx-ai/Neso",
  "https://huggingface.co/papers/2612.02557",
  "https://arxiv.org/abs/2611.31115",
  "https://github.com/showlab/RUIBench",
  "https://huggingface.co/papers/2611.31115",
  "https://arxiv.org/abs/2611.30325",
  "https://github.com/juntongshi48/VOPD",
  "https://x.com/askalphaxiv/status/2126149012806132182",
  "https://x.com/paperswithcodee/status/2127508277399302320",
  "https://arxiv.org/abs/2612.09310",
  "https://github.com/AMAP-ML/ECOS",
  "https://huggingface.co/papers/2612.09310",
  "https://arxiv.org/abs/2611.03953",
  "https://github.com/SinuoWang/P2-MOPD",
  "https://huggingface.co/papers/2611.03953",
  "https://techcrunch.com/2026/12/14/openais-skydive-offers-high-speed-voice-controlled-computer-use/",
  "https://www.macstories.net/stories/openais-skydive-redefines-computer-use-again/",
  "https://www.marktechpost.com/2026/12/15/genmo-mochi-2-world-model-robot-control/",
  "https://deepmind.google/blog/gemini-decision-2-a-frontier-decision-model/",
  "https://news.ycombinator.com/item?id=50911482",
  "https://www.agilityrobotics.com/content/agility-robotics-to-showcase-next-generation-humanoid-robot-digit-5-at-ces-2027",
  "https://theaiinsider.tech/2026/12/15/lingyi-itech-reportedly-preparing-to-manufacture-humanoid-robots-for-meta/",
  "https://www.anthropic.com/research/economic-index-december-2026-report",
  "https://blog.comma.ai/openpilot1.0/",
  "https://news.ycombinator.com/item?id=50909348",
  "https://www.douyin.com/video/7719108123595672868",
  "https://www.xiaohongshu.com/explore/6b2194b2000000000f028c48",
  "https://the-decoder.com/this-developer-got-a-real-college-diploma-while-an-ai-agent-handled-his-coursework-and-exams/",
  "https://x.com/maxifirtman/status/2132846575097463130",
  "https://news.ycombinator.com/",
  "https://www.thepricer.org/ai-was-cheap-until-we-couldnt-work-without-it/",
  "https://techcrunch.com/2026/12/15/nvidia-reportedly-pauses-ai-chip-shipments-to-china/",
  "https://techcrunch.com/2026/12/14/oracle-thumbs-its-nose-at-ai-bears-says-its-fully-funded-through-2030-for-its-ai-build-out/",
  "https://finance.yahoo.com/economy/policy/articles/trump-xi-meet-private-dinner-002840741.html",
  "https://www.scmp.com/news/us/diplomacy/article/3378215/xi-and-trump-take-centre-stage-final-day-g20-miami-summit",
  "https://www.scmp.com/news/china/diplomacy/article/3378226/g20-adopts-doral-declaration-without-brazil-china-signs-after-us-trade-fight",
  "https://www1.folha.uol.com.br/mundo/2026/12/sem-assinatura-do-brasil-casa-branca-divulga-texto-final-sobre-g20.shtml",
  "https://techcrunch.com/2026/12/15/uks-cma-orders-whatsapp-to-allow-other-ai-agents-after-it-blocked-instinct/",
  "https://www.khaosodenglish.com/politics/2026/12/15/thai-cabinet-approves-450-baht-tourist-entry-fee-with-insurance-and-multiple-entries/",
  "https://www.thepaper.cn/newsDetail_forward_34705891",
  "https://www.theverge.com/ai-artificial-intelligence/1056516/wikimedia-wikipedia-hardware-costs-ai-bots",
  "https://aihot.news/",
  "https://x.com/OpenAI/status/2132557293476823050",
  "https://x.com/AnthropicAI/status/2132984863087059173"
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
