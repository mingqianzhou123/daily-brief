# 每日资讯简报：设计规范（杂志版，2026-11-27 起）

读者：周鸣谦，做人形机器人 / embodied AI（whole-body control、loco-manipulation、VLA、sim2real）。
场景：每天 10:30（新加坡时间）在手机或电脑上打开同一个 Page，先扫要点，再挑几张卡片点开细读。
感觉：像研究所内刊加科技杂志的晨读版，图像先行、层次清楚、可以点和筛，而不是一页长文字。

- Page：「每日资讯简报」，canvas_id `344fe5f8-7eee-4bf4-a104-ea68f8bdb96f`
- 链接：https://cursor.com/canvas/store-cc6c0b89-1dd0-438e-a2c6-8ee06a9e134d/344fe5f8-7eee-4bf4-a104-ea68f8bdb96f
- 每天整页重写同一个 Page，**不要新建**。

## 1. 每天的流程（定时任务照做）

1. 照旧做调研（规则不变：24 小时窗口、真实打开过的链接、无证据标 [猜测]、不和往期重复、中文写作保留英文术语、每条 3–5 句；论文从 2026-12-03 起按第 10 节写：精读用 `deep` 结构、泛读用 `skim` 四问首屏）。AI 资讯和热点线索从 [AI Hot](https://aihot.news/) 找，入选条目必须再点开原文核实，页面上引用原始报道的链接，不要用 aihot.news 聚合页当出处。每天还要写 3–5 条「时事政治」（见第 3、5、9 节）。
2. 按第 5 节的结构写 `data/YYYY-MM-DD.json`（可以复制前一天的文件改）。每天 **3 篇新论文 + 1 篇精读**，按第 8 节筛选，按**第 10 节**写（新论文写 `skim`，精读写 `deep`；第 7 节五问只用于 2026-12-02 及以前的旧数据），并逐篇重读全文和与核心主张有关的附录、图表、项目页。精读写完记入 `deep-read-list.md`。不够 3 篇过线的新论文时不要凑数，用 `papersNote` 写明。
3. 找图并下载到 `assets/YYYY-MM-DD/`（第 4 节，尽量用最高分辨率原图），用 `WriteCanvasAsset` 按固定槽位名上传，在 JSON 里填 `image` / `images`。论文有表格就按原文抄录 `table`，有可公开的演示视频就填 `video`（外链卡片）。
4. 生成页面源码：`node scripts/build.mjs data/YYYY-MM-DD.json`，输出 `page.canvas.tsx`。脚本会检查必填字段、id 前缀；2026-12-03 起检查 `skim` 四问与字数、`verdict`、`chase`、`deep` 的两件事 / 1–2 段开头 / 方法小标题 / 2–3 组实验（含图表位置和「怎么读这张表」）/ 失败案例 / 1–2 条结论、四种标签是否用到，并对「首次、证明了、只改变了一个变量、可以直接迁移、已被普遍取代、所有…默认起点」等说法给出核查提醒；更早的数据仍检查五问、`whyPicked` 和精读三个加写字段；论文数量（2026-11-30 起为 1–4 篇且恰好 1 篇精读）、`table` 列数一致、`video` 链接、highlight 的 target 是否存在、图片引用是否在槽位里（总数 ≤ 20）。
5. 写入：通过 CallDynamicTool 调 `cursor.studio` / `WriteCanvas`，`canvas_id` 用上面的 id，`contents` 写成 `"$file:/workspace/daily-brief-design/page.canvas.tsx"`（2026-12-03 实测可用，160 KB 源码一次通过）。新图先用 `WriteCanvasAsset` 上传到固定槽位。
6. 有类型错误时，按错误信息改 `template.tsx` 或数据后重新 build、重新写；不要手改 Page 上的源码而不同步回模板。
7. 用 `ReadCanvas` 回读确认已保存，然后在聊天里只发一两句话加链接。

**不要改模板的版式**，除非用户要求改版。改了模板要同步更新本文件。

## 2. 视觉

- 页面宽度：`width="wide"`，`lang="zh-Hans"`，只从 `grok/canvas` 引入。
- 颜色全部来自 `useGrokTheme()`，这样浅色和深色模式都能读，不写死任何颜色：
  - 纸面 `bg.base`；图片底、占位和筛选栏用 `bg.subtle`
  - 正文三级灰：`text.primary`（标题）、`text.secondary`（正文）、`text.tertiary`（元信息、图注）
  - 版块色只用在小圆点、进度条和占位渐变上，不用来给文字上色：
    - 论文和选题：`dataviz.categorical[0]`（蓝）
    - 实验室和商业：`categorical[1]`（黄）
    - 产业和平台：`categorical[2]`（青）
    - 时事政治、要闻：`dataviz.other`（灰）
  - 「今日重点」标签用 `fill.accentSubtle` 底，字色 `text.accentDeep`
- 层次只靠描边：卡片是 1px `border.default`、圆角 16（`radius.xl`），展开时描边换成 `border.strong`。不用阴影，不用玻璃效果。
- 字号层级：
  - Hero 日期 76px semibold，数字 tabular-nums，斜杠用 tertiary 色
  - 版块标题用 kit `Section`（heading2）
  - 卡片标题用 `font.heading3`；头条新闻卡用 `heading2`
  - 正文用 `body1`；英文论文原题、机构和来源用 `subtext` 或 `label`；图注用 `caption`
- 动效：只做过渡，时长和缓动取 `motion.hover` / `motion.easing`，只动描边、颜色、透明度和箭头旋转。不做淡入动画，也不做 hover 上浮。
- 图标是内联 SVG 线条图标，描边 1.6：paper、robot、chip、play、bars、globe、civic（时政），另有 spark、star、check、chev。不用 emoji。

## 3. 组件结构（从上到下）

1. **Page 头**：标题「每日资讯简报」，summary 写日期、关注重点和操作提示。
2. **Hero**：左右两栏（自动换行）。
   - 左栏：星期和时区、大号日期 `M/D`、「今天 X 篇论文、Y 条动态、Z 个视频选题」、阅读进度条（已读数 / 总数，以及收藏数）。
   - 右栏：封面图 `cover`，高 300，cover 裁切，下方是图注和图源。点击可查看大图。
3. **今天先看这几件**：3–4 张要点卡片（`highlights`），每张显示序号、版块圆点和标签、标题、细节和来源简称。点一下会跳到对应卡片，并把它展开、标为已读。下面接一个 `Callout`（lead 是「和你最相关」）。
4. **筛选栏**：搜索框（匹配标题、正文、标签）、「只看收藏」开关、「隐藏已读」开关。筛选后没有结果时，显示一行说明和「清除筛选」按钮。
5. **科研论文与学术动态**：
   - 顶部是 `papersIntro`。
   - 下面是主题标签筛选：「全部」加上所有标签，按出现次数排序，并显示数量。
   - 论文卡片网格，每张最小宽 330px。精读卡片始终排在最前、占满整行（左图右文），带「今日精读」标签（`fill.primary` 底、`text.onPrimary` 字色）；新论文收起时仍是普通网格卡。
   - 收起状态：teaser 图（高 190，cover 裁切；精读卡为 240）、精读或「今日重点」标签和主题标签、短名、英文原题、新论文的一行「为什么入选」、`body` 截断 4 行，以及操作按钮。
   - **2026-12-03 起的新结构见第 10 节**（泛读卡首屏是限定词 + 四问 + 阅读建议；精读卡展开后是整行长文）。下面两条描述的是旧期（五问）卡片，模板仍兼容。
   - 展开状态：卡片占满整行，左边是完整的 pipeline / teaser 图（可点开看大图；多图时下面有缩略图切换），右边是机构信息、按「五问」分块的讲解（1 · Claim、2 · Delta、3 · Mechanism、4 · Evidence 含「主结果 / Baseline / 指标」三行、5 · Gap；精读在五问之后加三块：为什么成了共识、后来建立在它之上的重要工作、现在回头看的局限或过时之处；最后是「与你的研究」；若有 `table` / `chart` / `video` 接在后面）、来源链接和操作按钮。每块之间只用 1px `border.subtle` 分隔线，不用 tab，也不用色块。收起状态仍显示 `body`。
   - 若有 `papersNote`（例如「今天没有更多值得看的新论文」），显示在论文网格下方。
6. **新闻六个版块**：实验室与公司动态、AI 产业与科技前沿、平台趋势、创业与商业、**时事政治**、国内外要闻。
   - 「时事政治」是独立版块，每天 3–5 条当天重大的国内外政治 / 时事新闻（选举、外交、战争与和谈、重大政策、国内时政等），必须有真实打开过的原文链接和尽量有原文配图。
   - 「国内外要闻」留给非政治的重大新闻（航天、灾害、社会经济、科技时事等）。同一件事不要两边各写一遍；政治属性明显的放时事政治。
   - 卡片网格，每张最小宽 300px。
   - 每个版块第一条如果有图，并且这个版块不止一条，就做成整行的头条卡（左图右文）。
   - 卡片上显示版块圆点、版块名、来源站点、标题、正文截断，以及操作按钮。展开后显示全文、可选的表 / 图 / 视频卡片、所有来源链接和图源。
7. **短视频选题**：每张卡片收起时只显示「切入点」。展开后按「切入点、关键数字、结构」三段显示，「结构」里的 `1）2）…` 会自动拆成有序列表。`detail` 必须保留这三个标签和中文冒号。
8. **抓取范围与全部来源**：可折叠，默认收起，内容是 `window` 说明和全部 `sources` 链接。
9. 页面底部浮动一个 `Segmented` 版块切换（全部、论文、实验室、产业、平台、商业、时政、要闻、选题，带数量），外加「回到顶部」。点开任意图片会在屏幕上方打开「查看原图」（点击画面、点关闭或按 Esc 退出）。用 `Floating edge="top"` 固定在可见区域，因为在手机上手写 `position: fixed` 无法钉在屏幕上。

### 交互要求

- 所有配图（论文 pipeline / teaser、新闻图、封面、附图）都可以点击放大查看。大图用 contain 完整显示，便于读 pipeline 上的小字。
- 按版块切换、按论文标签筛选、全文搜索，以及只看收藏、隐藏已读。
- 点开一张卡片会自动标为已读。「已读」和「收藏」按钮都可以来回切换。
- 已读状态和收藏状态先存在页面的 React state 里，再尝试写入 `localStorage`，key 是 `daily-brief-read-<issueDate>` 和 `daily-brief-star-<issueDate>`。沙箱不允许写时会静默失败，这时状态只在本次打开期间有效。不能向用户承诺跨设备同步。
- 所有可点元素都是 `<button type="button">` 或带 onClick 的块。不用 `<form>`。
- 行内的按钮和标签一律 `flex-wrap: wrap`；网格用 `minmax(min(Npx,100%),1fr)`，手机上自动变成单列。

## 4. 图片：获取和上传

**原则**：只用真实图片，包括论文 teaser 图、项目页主图、新闻原文主图（og:image）和公司官方 logo。**绝不用 AI 生成图冒充新闻配图。** 找不到图就不填 `image`，模板会自动显示版块图标加渐变色块的占位，并写上来源站点名。

- 论文图的找法，按以下顺序，**始终下载最高分辨率原图**（放大后要能看清 pipeline 上的字）：
  1. `https://arxiv.org/html/<id>`，取 pipeline / method overview 或 teaser 图（`grep -oE '<img[^>]+src="[^"]+"'`），相对路径前面加 `https://arxiv.org/html/`。优先下 HTML 里的全尺寸 PNG/JPG，不要用页面上被缩小的预览图，也不要自己先缩小再上传。
  2. 如果 Figure 1 是纯文字表格或公式，就换项目页原图或 GitHub README 的首图，同样取原尺寸。
  3. 核对 figcaption，确认图的内容，图注要写明是哪张图（例如 `arXiv:2611.32260 Figure 1`）。
  4. 同一篇可另收 teaser、真机照片作为 `images` 附图，但仍受每页 20 张的总限额约束。
- 新闻图的找法：在原文里找 `og:image` 或 `twitter:image`。curl 时要带浏览器 UA 和 Referer，并把 URL 里的 `&amp;` 换成 `&`。如果只拿到聚合站（例如 SEN-X）当天的通用题图，不要用，按占位处理。
- 下载到 `/workspace/daily-brief-design/assets/YYYY-MM-DD/`（按期分目录，不要覆盖上一期，也不要再写到 `assets/` 根目录）。用 PIL 检查能否打开以及尺寸。单张不超过 5 MB；超过时再压缩，否则不要自己缩图。网站发布时，超过 1 MB 的图会再压一版写进仓库，原图仍留在这个目录。
- 上传：`WriteCanvasAsset(canvas_id, name, path)`。**每个 Page 最多 20 张图，同名上传会覆盖**。视频缩略图也占这 20 个名额。槽位命名：
  - 论文主图：`paper-1` … `paper-8`
  - 同一篇的附图：`paper-1b`、`paper-1c`（校验允许 `paper-N` + 可选小写字母后缀）
  - 新闻、封面、时事政治、视频缩略图：`news-1` … `news-12`（封面可以复用某条新闻的槽位）
  - 每天按顺序重新上传覆盖。引用总数必须 ≤ 20。**没用到的槽位里还留着旧图，JSON 里绝不能引用。**
- 上传结果会返回 `dimensions`，把它写成 `ratio`，例如 `"840/607"`。
- `alt` 写图里实际是什么；`credit` 写图源，例如「小鹏官网新闻稿配图」「CNBC 原文配图（Getty Images）」。

## 5. 数据结构（`data/YYYY-MM-DD.json`）

```ts
type BriefLink = { title: string; href: string; site?: string; date?: string };
type BriefImage = { src: "asset:paper-N" | "asset:news-N"; ratio: string; alt: string; credit?: string };
type Highlight = {
  lead: string;      // 序号 "1"
  title: string;
  detail: string;
  meta?: string;     // 来源简称
  target?: string;   // 对应卡片 id
};
type Paper = {
  id: string;        // 必须以 "paper-" 开头
  short: string;     // 短名，例如 EgoLoAF
  title: string;     // 英文原题
  orgs: string;
  // ---- 2026-12-03 起：新论文写 skim，精读写 deep（完整类型见 template.tsx 的 Skim / DeepRead，规则见第 10 节） ----
  skim?: { problem: string; change: string; result: string; value: string;
           qualifiers: string[]; verdict: "升级精读" | "收藏作参考" | "了解结论即可";
           chase?: string; signals: string[]; more?: { title: string; text: string }[] };
  deep?: { scope: string; twoThings: [string, string]; opening: string[];
           method: { q: string; blocks: DeepBlock[] }[];
           experiments: { q: string; question: string; setup: string; observed: string;
                          verdict: string; lookAgain?: string; notes?: string[];
                          table?: Table; read?: string; figure?: DeepFigure }[];
           failure: { q: string; task: string; right: string; wrong: string; cause: string;
                      lesson: string; figure?: DeepFigure; video?: Video };
           takeaways: string[]; lookHere: string; research?: string; history?: string;
           followups?: { title: string; href: string; kept: string; changed: string }[];
           corrections?: string[] };
  // ---- 五问（2026-11-28 至 2026-12-02 的旧数据，见第 7 节；有 skim/deep 时不填） ----
  claim: string;     // 一句话，必须写成「他们证明了 / 做到了：X」
  delta: string;     // 点名对比的最强前作，说明新在哪（新问题 / 新方法 / 新设定 / 只是规模更大）
  mechanism: string; // 核心 idea 为什么能 work，只讲一个 insight，不写实现细节
  evidence: {
    mainResult: string; // 主结果的表或图：写 Table/Figure 编号和关键数字
    baselines: string;  // baseline 是否公平且够强
    metrics: string;    // 指标是否真的在测 claim 说的东西
  };
  gap: string;       // claim 和 evidence 之间的落差，自己判断，不照抄作者 limitation
  relevance: string; // 最后一句：和他研究（人形 loco-manipulation、VLA）的关系或可借鉴点
  body: string;      // 收起卡片上的速读，3–5 句大白话
  tags: string[];    // 见下方「论文主题标签」
  pick?: boolean;    // 今日重点，可选；精读不要再用这个标签
  deepRead?: boolean; // 今日精读，每天至多 1 篇，应排在 papers 数组首位（模板也会再排一次）
  whyPicked?: string; // 新论文必填：一行「为什么入选」，写明命中的质量信号（Insight / 证据扎实 / 可复用 / 来源可信 / 社区反响）
  whyConsensus?: string; // 精读必填：为什么成了共识
  followups?: string;    // 精读必填：后来建立在它之上的重要工作
  inHindsight?: string;  // 精读必填：现在回头看的局限或过时之处
  image?: BriefImage; // 主图，收起时显示
  images?: BriefImage[]; // 可选附图（pipeline + teaser + 真机等）；若与 image 重复，模板会去重
  table?: BriefTable;    // 可选，主结果表，数字必须从论文原文原样抄录，不得估算或编造
  chart?: BriefChart;    // 可选，把表里的关键数字画成条形图
  video?: BriefClip;     // 可选，项目页 / YouTube 演示；页面上是带播放图标的外链卡片
  links: BriefLink[]; // abs、HTML 全文、项目页、代码
};
type BriefTable = { caption?: string; source?: string; columns: string[]; rows: string[][]; align?: ("start" | "end")[] };
type BriefChart = { caption?: string; bars: { label: string; value: number; display: string }[]; emphasis?: number };
type BriefClip = { title: string; href: string; site?: string; poster?: BriefImage; caption?: string };
type Story = {
  id: string;        // 必须以版块名加 "-" 开头，例如 "labs-xxx"、"politics-xxx"、"world-xxx"
  title: string;
  body: string;
  links: BriefLink[];
  image?: BriefImage;
  images?: BriefImage[];
  table?: BriefTable;
  chart?: BriefChart;
  video?: BriefClip;
};
type Video = {
  title: string;
  detail: string;    // 必须包含「切入点：」「关键数字：」「结构：1）…2）…」
};
type Brief = {
  issueDate: "YYYY-MM-DD";
  dateLabel: string;  // 例如 "2026年11月26日（星期四）"
  weekday: string;
  timezone: string;
  window: string;     // 抓取范围说明
  focus: string;
  cover?: BriefImage; // 最有画面感的一张，通常是头条新闻图或重点论文图
  highlights: Highlight[]; // 3–4 条
  callout: string;
  papersIntro: string;
  papersNote?: string; // 可选；新论文不足 3 篇时写「今天没有更多值得看的新论文」一类说明
  papers: Paper[];     // 2026-11-30 起：1 篇精读 + 最多 3 篇新论文，共 1–4 篇

  labs: Story[];
  industry: Story[];
  platforms: Story[];
  business: Story[];
  politics: Story[];  // 时事政治，每天 3–5 条；没有可核实条目时给空数组，版块隐藏
  world: Story[];     // 非政治的重大要闻；没有则给空数组
  videos: Video[];    // 2–3 条
  sources: string[];  // 全部真实打开过的 URL
};
```

**论文主题标签**：标签词表尽量固定，方便筛选：
- `humanoid`、`WBC`、`loco-manipulation`、`VLA`、`sim2real`、`RL`
- `world model`、`motion tracking`、`cross-embodiment`、`dexterous`、`human video`、`benchmark`

每篇 2–4 个标签。词表外的新标签可以加，但要克制。

某个版块当天没有条目时，给空数组，模板会自动隐藏这个版块。不要写「暂无」之类的占位条目。

## 6. 文件

- `template.tsx`：页面模板，数据位置写的是 `/*__BRIEF__*/ null as unknown as Brief`。
- `scripts/build.mjs`：把数据并入模板，并做校验。
- `data/2026-11-28.json`、`data/2026-11-29.json`：五问结构的样例，但还没有 `whyPicked` / 精读字段（2026-11-30 起才要求）。`data/2026-11-26.json`、`2026-11-27.json` 是更早的旧字段，仅作版式参考。
- `deep-read-list.md`：已读精读清单，避免重复。
- `assets/YYYY-MM-DD/`：该期下载的原图。从 2026-12-02 起按日期分目录存放；11-26 至 12-01 已迁入对应子目录。旧的 `assets-old-MMDD/` 只作历史备份，不要再往里面写。
- `scripts/migrate-1126.mjs`、`brief-1126.json`、`old-1126.*`：旧版迁移时留下的记录，可以忽略。
- 持久备份：`/cursor/stores/store-085fbd04-609a-4cc1-a3ec-2988f56fa4d4/daily-brief-design/`（box 被替换时从这里恢复）。


## 网站发布（2026-12-02 起）

公开静态站仓库：https://github.com/mingqianzhou123/daily-brief （Cloudflare Pages 托管，先用 `*.pages.dev`）。生成器读仓库里的 `data/YYYY-MM-DD.json` 和已压缩的 `assets/YYYY-MM-DD/`，输出到 `public/`。每天写完 Canvas 之后，可用 `scripts/publish.sh YYYY-MM-DD` 同步并推送；例行任务何时接上这一步另定，先不要自动改 10:30 流程。

## 论文配图优先级（2026-11-27 用户要求）
论文图片优先选 pipeline / method overview 图（方法框架图）和 teaser 图；按 pipeline 图 > teaser 图 > 其他 Figure 的顺序选，不要用结果表格或曲线图。

## 写入注意（2026-11-27 实测）
在 TS cell 里用 bot/pages 的 writeCanvas 时，contents 不支持 "$file:" 写法（会被当成源码报错）。先用 bot/box 的 read({path, limit:100000}) 读出 page.canvas.tsx 的 content，再把字符串传给 writeCanvas。


## 7. 论文讲解：五个问题（2026-11-28 用户 t14u 要求；**只适用于 2026-12-02 及以前的旧期**，2026-12-03 起改按第 10 节）

以下是用户的原话定义，原样保留：

> 我会怎么讲：五个问题
> Claim：这篇论文声称了什么？ 用一句话说出"他们证明或做到了 X"。说不出来，就等于没读懂。[经验]
> Delta：和最强的前作比，到底新在哪？ 是新问题、新方法、新设定，还是只是规模更大。这一项决定论文的实际分量，动机和研究问题只是它的铺垫。[经验]
> Mechanism：核心 idea 为什么能 work？ 只抓一个关键 insight，不看实现细节。[经验]
> Evidence：哪一个实验或图表在支撑 claim？ 快读时不需要完整的实验设计，只需要三样：主结果的表或图，baseline 是否公平且够强，以及指标是否真的在测 claim 里说的东西。[经验]
> Gap：claim 和 evidence 之间的落差在哪？ 这才是真正的 limitation。作者自己写的 limitation 一节通常是挑过的、不致命的那些。[经验]

落实到字段（`claim`、`delta`、`mechanism`、`evidence`、`gap`、`relevance`，见第 5 节）：

- **claim**：一句话，以「他们证明了：」或「他们做到了：」开头。说不出来就是没读懂，回去重读。
- **delta**：必须点名最强前作（写名字和年份，最好带它的数字），再判断属于新问题、新方法、新设定还是只是规模更大。可以写「我的判断：……」，但要说清依据。
- **mechanism**：只写一个关键 insight，用一句「为什么能 work」说清；有消融数字支撑就带上（写 Table / Figure 编号）。不写网络结构、超参数等实现细节。
- **evidence** 分三个子字段，缺一不可：
  - `mainResult`：支撑 claim 的主结果表或图，写 Table / Figure 编号和关键数字；
  - `baselines`：baseline 是否公平且够强（是否同设置重跑还是引用已发表数字、有没有漏掉最强的、是否作者自己重训或调参、是否 best-of-N seed）；
  - `metrics`：指标是否真的在测 claim 说的东西（例如 claim 讲 cross-embodiment，指标却只在单一本体上）。
- **gap**：claim 与 evidence 之间的落差，由我们自己判断：样本量与 seed 数、只在仿真、分布内评测、baseline 偏弱、指标不对口、没有真机或没有量化等。**不要照抄作者的 limitation 一节**；作者写的可以顺带提，但不能当作 gap 的全部。
- **relevance**：最后一句，写和他研究（人形 loco-manipulation、VLA，以及更广的具身智能）的关系或可借鉴点；没有关系就直说，不硬凑。

写作要求：
1. 每篇必须重读 arXiv HTML 全文或 PDF（至少读 Method、Experiments 的表、Limitations），**不能只读摘要**。判断性内容必须基于论文里实际的表格和设定；拿不准就写「从论文给出的信息看不出」，不编造数字。
2. 数字必须能在论文的表或正文里找到，引用时带 Table / Figure 编号。跨论文的对比（例如另一篇论文里引用的同一基线数字）要明说来源和「仅作量级参考」。
3. 中文写，技术术语保留英文；每个字段 2–5 句，不写成长文。
4. `scripts/build.mjs` 会校验：六个字段齐全且不太短、`claim` 以「他们证明了 / 做到了」的句式写成、`evidence` 三个子字段齐全、`mainResult` 带 Table / Figure 编号；2026-11-30 起还校验论文数量、恰好一篇精读、新论文的 `whyPicked`、精读的三个加写字段。通不过不要硬绕。早于 2026-11-30 的数据缺 `whyPicked` 或篇数不是 1–4 时只警告，仍可构建。
5. 旧字段 `problem`、`method`、`results`、`limit` 已废弃，模板不再显示。2026-11-26 和 2026-11-27 两份旧数据仍是旧字段，不能用新模板直接重建；需要重建时按本节改写。
6. 示例：`data/2026-11-28.json` 里的 6 篇（生成脚本 `scripts/fiveq-2026-11-28.py`，旧版备份 `data/2026-11-28.before-5q.json`）。

## 8. 论文筛选与精读（2026-11-29 用户 t16u / t17u，2026-11-30 起执行）

范围是整个具身领域，不限于人形。每天推 **3 篇新论文 + 1 篇精读**。宁可少推，也不用凑数的论文顶上。

### 第一层：硬门槛，不过就直接不看

- 只是 A+B 的拼接，比如把现成模块换个组合，没有说清为什么这样组合会带来新能力。
- 只在单一仿真 benchmark 上涨零点几个点，没有真机实验，也没有消融。
- 基线明显偏弱或过时，或者自己复现的基线比公开数字低很多。
- 写作空洞，讲不出一个能被证伪的核心论断。

### 第二层：质量信号，至少占两条才入选

- **Insight：** 有一个能一句话讲清、读完会改变看问题方式的发现，比如一个诊断、一条 scaling 规律、一个反直觉的结论。这一条权重最高。
- **证据扎实：** 有真机实验，试验次数足够，基线是当前最强的方法，消融能隔离出关键因素。
- **可复用：** 开源代码、数据或模型，或者方法简单到别人能直接拿去用。
- **来源可信：** 出自重点关注的实验室或学者（见下），只是加分，不能单独让一篇论文入选。
- **社区反响：** X 上被领域研究者认真讨论，或 HN、alphaXiv 热度高、上了 Papers with Code 趋势。用来发现论文，不能替代自己的判断。

每篇新论文必须写一行 `whyPicked`，说明命中了上面哪些信号（不要空泛夸奖）。

### 第三层：相关度用来排序，不用来筛选

人形 loco-manipulation、whole-body control、VLA、机器人数据和 scaling 相关的排在前面。和读者方向不同、但 insight 很强的具身 / AI 论文也收，例如 RL、推理、表征学习。

### 每日精读一篇

从共识级论文里按顺序轮流选：领域公认、引用高、被大量复用的，例如 Transformer、π0 / π0.5、Diffusion Policy、RT-2、ACT/ALOHA、DreamZero。精读**不受 24 小时窗口限制**。用同样的五问，再多写三样：

- `whyConsensus`：它为什么成了共识
- `followups`：后来哪些重要工作建立在它上面
- `inHindsight`：现在回头看它错在哪或过时在哪

写完把日期、论文名、arXiv 链接追加到 `deep-read-list.md`，避免重复。JSON 里设 `deepRead: true`，排在 `papers` 数组首位。

### 数量和留空

平时 3 篇新论文加 1 篇精读，共 4 篇。哪天过线的新论文不足 3 篇，就少写，不要拿凑数的论文顶上，并设 `papersNote`（例如「今天没有值得看的新论文」或「今天没有更多值得看的新论文」）。没有过线的新论文时，可以只放精读。

### 重点关注名单

他们发了新论文会优先读，但照样要过前两层：

- **机构：** Physical Intelligence、Stanford（Chelsea Finn 等）、Berkeley（Sergey Levine、Pieter Abbeel）、CMU、NVIDIA GEAR、Google DeepMind Robotics、TRI、清华、上海 AI Lab、OpenWAM。
- **学者：** 名单可随时增删。

## 9. 图、表、视频与资讯来源（2026-11-29 用户 t18u）

- **点开看大图：** 所有 `Image` 都可以点开。查看器钉在屏幕上方（`Floating edge="top"`），点击画面、点「关闭」或按 Esc 退出。手机 Canvas 里手写 `position: fixed` 钉不住可见区域，所以不用全屏 CSS modal。上传时必须是高分辨率原图，否则放大也看不清。
- **表格：** 论文主结果、新闻对照数字用 `table`。列数必须一致。**数字从原文表或正文原样抄录**，写明 Table / Figure 编号和「数字从论文原文抄录」；不得估算、四舍五入成「约」、或凭记忆填写。抄不下来就不要做这张表。
- **条形图：** 可选 `chart`，只画表里已经抄录的关键数字，用来一眼比较，不替代表。
- **视频：** Canvas 的 `<Video>` 只播放已上传的 `asset:` MP4/WebM，不能拉 YouTube 或项目页地址，也没有 iframe。当前 `WriteCanvasAsset` 只上传图片，所以演示视频一律做成带播放图标的外链卡片（`video.href` 指向已打开过的项目页或 YouTube）。有稳定缩略图时再占一个 `news-` / `paper-` 槽位做 `poster`，并计入 20 张限额。
- **多图：** 一篇论文可用 `images` 收 pipeline、teaser、真机照片；收起时仍只显示主图，展开后可用缩略图切换，每张都能放大。
- **AI 资讯来源：** 使用 [https://aihot.news/](https://aihot.news/)，不要再用 aihotrank.com。热点只作线索，引用必须是核实过的原文。

## 槽位实况（2026-11-30 实测）
Page 上已经存满 20 个资产名：paper-1…paper-7、paper-1b、paper-2b、news-1…news-12（没有 paper-8 和其他后缀名）。上传新名字会报 too_many，所以附图不要再起 paper-1c、paper-3b 这类新名字，要复用当天没用到的已有名字（例如把附图放到 paper-5…7 或 news-7…12），JSON 里照实际名字引用。


## 10. 论文板块 2026-12-03 起的写法（用户 t24u，每天生效）

**目的**：泛读用来筛选，帮读者判断哪篇值得打开、哪项结果可能影响他的实验；精读要让读者真正学会一篇论文，能在组会上画出方法流程、解释设计理由、带人读懂关键表、回答「这个实验究竟证明了什么」。读者懂具身智能、ML 和评测（VLA、行为克隆、闭环控制、消融都可以直接用），但没读过这篇论文。篇幅留给这篇论文特有的设计、难点和证据。

### 10.1 通用规则（精读和泛读都适用）

- 精读必须基于全文，并查看与核心主张有关的附录、图表和项目页；只拿到摘要的论文只能按泛读写，并写明材料范围。
- 重要数字、技术细节、失败案例和比较结论都标出原文位置，尽量到章节、图、表或附录。不同表报告的数字不一致时，各自注明出处；原文没解释差异，就不自行推断原因。
- 在容易混淆的地方用四个标签，写成 `【原文结果】` `【作者解释】` `【我的解读】` `【待验证】`（模板会渲染成小标签）；自己构造的例子用 `【说明性示例】`，不得配虚构结果。特别分清「作者认为为什么有效」和「实验证明为什么有效」。
- 专门核查一遍这些说法：首次、证明、只改变了一个变量、可以直接迁移、已被普遍取代、成为所有…的默认起点。证据不足就换成原文能支持的具体说法（build.mjs 会提醒）。
- 优先用原论文图。方法图要说明沿哪些箭头读，结果图要说明比较哪几组，失败图要指出失败发生在哪一帧或哪一步。图注（`read`）和图一起承担讲解。
- 已经在开头讲过的贡献，后面不要换个说法再讲一遍。
- 继续沿用原文图、折叠区、收藏、已读、来源链接和放大查看器。

### 10.2 泛读卡（新论文，字段 `skim`）

首屏约 120–200 个汉字（build.mjs 按汉字数检查，100–220 以外会提醒），回答四问：

| 字段 | 回答什么 |
| --- | --- |
| `problem` | 研究了什么具体问题 |
| `change` | 相对最接近的方法或评测习惯，改变了什么 |
| `result` | 最值得知道的一个核心比较，**同一句里写清关键条件**：真机还是仿真、平台和控制器、训练与测试、是否用了额外监督或外部引导、判据 |
| `value` | 对读者的阅读价值，落到一个动作：「值得升级精读，重点看…」「收藏作…参考」「了解结论即可」 |

另有：
- `qualifiers`：会改变结论含义的限定词，首屏显示为「限定」标签，例如「仿真 G1」「两个特定 tracker」「失败 = 躯干高度偏差 >0.25 m」「需要外部 3D waypoint」。这类限定不能只放在折叠区最后。
- `verdict`：只能是「升级精读」「收藏作参考」「了解结论即可」之一。
- `chase`：当天最贴近读者研究（reliable embodied AI、能力测度、人形全身控制、VLA）的那一篇必须写：如果升级精读，应该追的那一个问题，以及去看哪些章节和图表。`verdict` 为「升级精读」时必填。
- `signals`：入选信号（Insight / 证据扎实 / 可复用 / 来源可信 / 社区反响），取代旧的 `whyPicked`；与摘要重复的内容合并进四问，不再单列「为什么入选」。机构、期刊、实验室名称只作元数据（`orgs`），证据强弱看实验设计、基线和验证范围。
- `more`：展开区的 2–3 个块（例如「方法要点」「关键证据」「局限与判据」），按需保留方法图、关键表（`table`）和局限。
- `body`：收起时不显示，用于搜索；写 2–3 句速读，含关键限定词。

### 10.3 精读（字段 `deep`）

动笔前先判断：如果读者只能真正学会这篇论文里的两件事，是哪两件？写进 `twoThings`（两条，写成具体问题），全文围绕它们组织。小标题按论文本身写成具体问题，例如「网页上的图文知识，怎样变成机械臂的下一步动作？」。

1. `opening`（1–2 段）：具体场景、输入和目标；作者动手前最自然或最强的做法；用一个读者能想象的场景说明已有方法卡在哪；作者押注的核心想法，以及如果成立实验中应该看到什么。「泛化」「鸿沟」这类概括后面必须接具体含义（新物体、新任务、新环境、新动作还是新本体）。
2. `method`（问题式小节）：从原文选一个有代表性的样本、任务或 rollout，贯穿讲解。模型 / 策略论文沿这个实例讲清：这一刻看到什么、哪些信息训练时有部署时没有；原始输入经过哪些关键变换、每步产物给谁用；预测什么、训练时「正确答案」从哪来、损失在鼓励什么；部署时怎样变成动作、什么时候拿到新观测、哪些交给控制器 / 规划器 / 外部模块；选 1–2 个真正影响理解的设计讲为什么这样做（原文比较过就给结果，否则标为作者解释）。benchmark / 评测论文改为跟一个样本走完「任务如何生成或采集 → 怎样进入评测 → 谁来执行 → 测量哪个量 → 怎样判成功或失败 → 如何汇总」，重点讲一次「成功」在物理上意味着什么，以及哪些不同失败会被记成同一个分数。会改变结论的参数（控制频率、预测时域、失败阈值、外部定位精度）要写清它影响哪一步。块类型：`p` 段落、`steps` 编号步骤、`figure`（`img` + `read`）、`table` + `read`。
3. `experiments`（2–3 组，通常一个主结果加一个消融或关键对照），每组按顺序：`question`（要区分哪两种解释）、`setup`（图表位置，比较哪两行哪两列，哪些条件不变、哪些同时变了）、`observed`（指标、双方、关键数字和设置，真机还是仿真、单任务还是均值，试验次数或不确定性影响判断时写上）、`verdict`（一句有边界的判断；整套系统赢时要继续找能归因到具体设计的消融）、`lookAgain`（平均值掩盖的子任务退步、意外强的简单基线、只在特定条件下赢的地方，没有就省略）、可选 `notes`。有表就必须配 `read`：先看哪里、再看哪里、第二眼怎样修正第一眼。
4. `failure`：至少深入一个失败或边界，优先用原文失败图、附录、定性案例或负结果。字段：`task`、`right`（做对了哪一步）、`wrong`（在哪一步出错）、`cause`（作者怎么解释、是否被实验验证）、`lesson`（这个案例帮读者区分什么），可配 `figure` 和 `video`。原文没有可定位的失败时，改写最重要的未验证条件：在什么新场景下结论可能失效、什么实验最能查清（标 `【待验证】`）。
5. 结尾：`takeaways`（1–2 条组会上可以准确复述的判断，带适用条件）、`lookHere`（最值得亲自打开的一张图 / 表 / 附录，以及带着哪个问题去看）、`research`（与读者研究最具体的一处联系，写出迁移所需的传感器、标注、控制器或实验条件；关联弱就省略）。
6. 折叠区：`history`（经典论文的历史定位，一小段）、`followups`（1–2 篇真正相关的后续工作，各写 `kept` 沿用了什么、`changed` 改掉了什么；历史判断需要单独依据）、`corrections`（相对旧版或常见误读的更正，可选）。
7. `scope`：材料范围（读了哪些章节、附录、项目页、核对用的其他论文）。
8. 精读允许长，新增篇幅用在方法、对照和失败分析上。`body` 写收起状态的 2–3 句导读。示例：`data/2026-12-03.json` 的 RT-2（生成脚本 `scripts/t24u-2026-12-03.py`）。

### 10.4 页面呈现

- Canvas 模板（`template.tsx`）：泛读卡收起时就显示限定标签、四问、阅读建议和入选信号；展开后加「如果升级精读，追这个问题」、`more`、表、视频和来源。精读卡收起时显示两件事和导读，展开后在图文头部下方展开整行长文（最大宽度 880px），结构为：切入 → 方法问题 → 实验（带「怎么读这张表」）→ 失败与边界 → 结尾；历史定位、后续工作和更正放在折叠按钮里。`【…】` 标签渲染成小标签。旧期（无 `skim` / `deep`）照旧显示五问。
- 网站生成器（`/workspace/daily-brief-site/scripts/build-site.py` + `src/styles.css`）同样渲染这两种结构，折叠区用 `<details>`；精读内的每张图都能点开查看器放大、复制、打开原图。
- 图片仍受每页 20 个槽位限制。精读的附图（方法图、消融图、失败图）复用当天没用到的槽位名。

### 10.4 精读论文库与知识图谱（用户 t25u / t26u，2026-12-03 起）

每天的精读（以及用户按「一键精读」触发的精读）写完后，**必须同时给该论文的数据加一个 `library` 对象**，网站会自动收进 `/papers/`、知识图谱和开放问题页。数据在 `library/`（`taxonomy.json` 固定分类、`papers.json`、`graph.json`、`questions.json`）。

步骤：
1. 在当天 `data/YYYY-MM-DD.json` 的精读论文（`deepRead: true`）上加 `library`：`id`（小写 slug，不能是 `graph` 或 `open-questions`）、`short`、`title`、`year`、`venue`、`orgs`、`links`、`areas`（只能用 `library/taxonomy.json` 里已有的 area 和 sub id，不够用就先改 taxonomy）、`whatItDoes`、`mechanism`、`keyResults[{text,loc}]`、`limitations[{label,text,source}]`（label 只能是 原文结果 / 作者解释 / 我的解读 / 待验证）、`openQuestions[{qid,note,label}]`、`borrow`、`uncertain[]`。
2. 开放问题：优先复用 `questions.json` 里已有的 `qid`；确实是新问题，放进 `library.newQuestions {qid:{area,text}}`。
3. 图谱：`library.nodes` 放这篇通过边连到的、尚未精读的论文（`id,label,year,area,url`）；`library.edges` 每条 `{source,target,type,reason,loc,label}`。type 只能是：沿用、改掉、作为基线、反驳/修正、解决了某篇的 limitation、同一问题的不同路线。`reason` 一句话，说清沿用或改掉了什么；`loc` 写在**引用方**论文里的章节/图/表位置；`label` 标原文结果或作者解释或我的解读。**只加有原文证据的边**：两边的论文都要实际打开核对过，不凭印象。
4. 旧精读缺字段时，回到论文本身核对，不要编；不确定的写进 `uncertain`。
5. 运行 `scripts/publish.sh YYYY-MM-DD`：它会调用 `scripts/library_upsert.py` 把 `library` 合并进 papers/graph/questions（同 id 覆盖，保留已有的阅读状态），再构建。构建时 `library_pages.validate` 会校验 area/sub、label、出处、边字段、节点是否存在、`anchor` 是否对应当天页面上的论文卡，任何一项不对就构建失败，不会发布坏数据。
6. 泛读卡的「一键精读」按钮由网站自动生成（需要论文有 arXiv 链接）；按钮触发的精读按本节同样流程写入。

## 11. 网站大改版后的接入规则（2026-12-04 起；完整说明见 `/workspace/daily-brief-site/docs/grokbot-interface.md`，以那份为准）

- **谁是权威**：`library/` 的权威副本是网站仓库 `/workspace/daily-brief-site/library/`（含 `map.json`、`reading-queue.json`，写作目录里没有）。写作目录的 `library/` 只是 `library_upsert.py` 每次发布时镜像出来的副本，不要在那里改。每期 `data/YYYY-MM-DD.json` 仍写在写作目录，`publish.sh` 会拷过去。
- **出刊前先排精读**：在 `/workspace/daily-brief-site` 运行 `python3 scripts/reading_plan.py next`，当天精读照它给的 `id`/`url`，不要自己换；`library.id` 必须等于计划表的 `id`；读完把这篇用到的基础论文记进 `reading-queue.json` 的 `read`，`needs` 不准就改（interface 7.1–7.3）。精读论文 `links` 第一项必须是它自己的 arXiv 页。
- **栏目位置**：`highlights` 和 `focus` 只从论文、`aiWeekly`、`labs`、`industry` 里挑（`target` 指向别处网站不显示，build.mjs 会提醒）；`labs`/`industry` 优先具身和机器人的发布。`platforms`、`business`、`politics`、`world`、`videos` 照常写，在 `/YYYY-MM-DD/more/`（资讯与选题）里，两周内不要减少（interface 9）。
- **周日 `aiWeekly`**：3–5 篇，`id` 以 `aiw-` 开头，形状同 `skim`，`skim.value` 必须写对具身意味着什么；不占精读名额（interface 7.5）。build.mjs 已校验。
- **领域地图**：每天的具身新论文逐篇判断「直接上图 / 进候选 / 不进」，改 `library/map.json`；精读地图上的论文时，把相关虚线逐条核对原文，转成 `graph.json` 的边或删除（interface 8）。A 档超过 150 篇先不加，在简报里告诉用户。
- **一键精读临时加的精读**：写进它的 `issueDate` 那期 JSON，作为 `papers` 里额外的一项，同时设 `deepRead: true` 和 `onDemand: true`（不占每天 1 篇精读的名额，build.mjs 与 CI 才不会因为"精读不止 1 篇"失败），带 `library` 对象；不占精读计划表的位置。`library_upsert.py` 现在会把一期里所有带 `library` 的精读都合并。
- **计划精读被规则跳过 / 专题盘点（2026-12-16 起）**：精读计划给的论文按用户规则跳过（例如只为读懂 VLA 而排的前置）时，在顶层写 `planSkip: {skipped, reason, replacement}`，改读的论文设 `deepRead: true`、`onDemand: true`，build.mjs 允许当天 0 篇计划内精读；不改 `reading-queue.json` 顺序。用户点名的专题盘点泛读卡设 `roundup: true`，不计入每天 1–4 篇（每期最多 10 篇），其余结构校验照常。
- **用户粘贴给 bot 的 JSON**（`finish-reading`、`reading-order`、`map-candidates`）：由聊天里的 bot 处理，不是每日例行任务；写 `card` 时以用户笔记和读完三问为准，写完 `card` 不会被重跑覆盖（interface 3、7.6、8.4）。
- **发布和部署**：`scripts/publish.sh` 推到 main 后，GitHub Actions（`deploy.yml`）会校验最新一期数据、重建并自动发布到 Cloudflare Pages，不再需要取上传令牌和手动 Direct Upload。校验失败时不会发布，要去 Actions 页看原因。
