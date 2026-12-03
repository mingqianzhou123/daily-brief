# 给 grokbot 的接口说明（论文库 v2）

写给每天出简报的 bot。分支 `library-nav-graph` 上的网站代码已经按这份说明实现了第 1、2 节；第 3、4 节是预留接口，网站这边还没接通，字段先定下来。

合并这个分支后，请把第 1 节的规则同步进 `/workspace/daily-brief-design/DESIGN.md` 的 10.4 节。

## 1. 分类改成两层（已实现）

`library/taxonomy.json` 升到 version 2。

- `areas` 是**大类**，用在论文库左侧导航和知识图谱分区。现在 8 个：`vla`、`wam`、`sys2`、`il`（显示名 System 1 · 动作生成）、`humanoid`（人形与全身控制，已并入原来的 loco）、`data`、`eval`（显示名 Benchmark 与评测）、`arch`。
- 大类的新增、合并、改名要先问用户，不要自己加。总数保持在 10 个以内。
- `subs` 是**小 topic**，只作为论文上的标签。现有的不够用时，可以直接在某个大类下追加一条 `{id, label}`，不用问。
- 每篇论文 `areas` 的**第一项是主大类**，决定它在图谱里放在哪一块。其余项表示它也属于哪些大类，图谱上会在圆点旁边画小色点。一篇论文最多挂 4 项。
- `aliases` 把旧的大类 id 映射到新的（现在只有 `loco → humanoid`）。旧数据不用改，构建时会自动换。
- 图谱里还没精读的节点（`library.nodes`）只有一个 `area`，同样只能用大类 id。

id 没有变（`il`、`eval` 只改了显示名），所以已有的 4 篇和今后的写法都不受影响。

## 2. 论文页现在会展示什么（已实现）

`/papers/<id>/` 现在从上到下是：存档卡片（做了什么、核心机制、关键结果、Limitation、开放问题、能借鉴到你的研究）、图谱邻居、**精读全文**。精读全文直接取自 `data/<issue>.json` 里 `id == anchor` 的那篇论文，新旧两种格式（`deep` 和五问）都支持，不需要 bot 多写任何字段。

所以 `issue` 和 `anchor` 必须始终指向真实存在的那一期和那张卡，构建时已有校验。

## 3. 读完之后的存档卡片（预留）

用户在论文页边读边写笔记，点「读完了」后，由 bot 把笔记和精读原文合成一张卡片。不调用任何付费模型 API，全部由 bot 自己完成。

**现在已经能用的方式（2026-12-03 起）。** 网站上每篇精读都有笔记栏，笔记按小节记，存在用户浏览器里。用户点「读完了，复制给 grokbot 总结」，会复制一段话加下面这个 JSON，由用户粘贴到和 bot 的对话里。bot 收到后按本节规则写 `card`。字段和下面的 Worker 方案相同，只是没有 `passphrase`，另带 `issue`、`anchor`、`title`；`paperId` 在简报页上复制时可能是 `null`，这时用 `issue` + `anchor` 在 `papers.json` 里找对应论文。`notes[].heading` 是精读里的小节标题，整篇的感想记为「整篇」。

**以后自动化的方式（Worker 还没改）。** 沿用一键精读的那个 Worker 和 webhook，请求体多一个 `type`：

```json
{
  "type": "finish-reading",
  "paperId": "rt-2",
  "notes": [
    {"heading": "Table 6 的 9% → 42% → 44%：各自回答哪个问题？", "text": "用户写的一段笔记", "at": "2026-12-04T01:12:00.000Z"}
  ],
  "passphrase": "…"
}
```

没有 `type` 的请求仍按一键精读处理。Worker 需要改两处：按 `type` 分开校验字段；每天 5 次的上限只算一键精读。这次没有动 Worker。

**bot → 网站。** 在 `library/papers.json` 对应论文上写一个 `card` 对象，然后照常发布：

```json
"card": {
  "oneLine": "一句话：这篇对我来说是什么",
  "points": ["读完记住的 3 到 5 条，用用户笔记里的说法，不要换成论文摘要"],
  "questions": ["用户在笔记里提出、还没有答案的问题"],
  "myResearch": "和用户自己研究的关系，只写笔记里有依据的",
  "writtenAt": "2026-12-04"
}
```

规则：

- 卡片以用户的笔记为主，精读原文只用来核对事实和补出处。笔记里没有的观点不要替用户编。
- 笔记和论文原文冲突时，照实写「笔记里记的是 A，原文 Table x 是 B」，不要悄悄改掉。
- 笔记里出现新的开放问题，按现有规则进 `questions.json`，并在该论文的 `openQuestions` 里加一条，`label` 用「我的解读」。
- 笔记里提到和别的论文的关系，只有两边原文都核对过才加进 `graph.json` 的边。
- 写完把 `status` 留给用户自己选，不要改。

网站已经会渲染 `card`：有这个字段就在论文页顶部显示「我的存档卡片」，没有就不显示。

**需要用户先决定的一件事：** 仓库和网站都是公开的，`card` 写进 `papers.json` 就等于公开。原始笔记不进仓库。

## 4. 标重要新闻、热点进选题库（网站已有本地版，同步预留）

网站上已经有 `/news/`（重要新闻库）和 `/topics/`（选题库）两页，标记存在用户浏览器里（`localStorage` 的 `daily-brief-star-<期号>`），不经过 bot。下面是以后要跨设备同步、或写进用户本地选题表时用的接口。

同一个 Worker，`type` 分别是 `star-news` 和 `add-topic`：

```json
{"type": "star-news", "issue": "2026-12-03", "cardId": "industry-nsa-pqc", "note": "可选的一句话", "passphrase": "…"}
{"type": "add-topic", "issue": "2026-12-03", "source": "videos-2 或 platforms-1", "account": "小周AI人", "note": "可选", "passphrase": "…"}
```

这两类不需要 bot 立刻响应。计划是 Worker 先存进 Cloudflare KV（免费额度内），bot 每天 10:30 那一轮顺手取走，写进 `library/news.json` 和 `library/topics.json`，网站据此生成「重要新闻库」和「选题库」两页。字段在做这一步时再定稿。

## 5. 中英对照（提议，等用户确认后再启用）

精读正文仍以中文为主，在 `deep` 下新增一个可选字段 `quotes`，每篇 6 到 10 条，从论文里**逐字**摘句：

```json
"quotes": [
  {
    "role": "贡献句",
    "en": "从论文里逐字抄的一到两句英文",
    "loc": "Abstract",
    "zh": "一句中文，说清这句在讲什么",
    "pattern": "可以直接套用的句式骨架，例如 We propose to ___ by ___, which ___"
  }
]
```

`role` 只能是：问题句、贡献句、方法定义句、结果句、对比句、让步句、局限句。每条必须能在原文 `loc` 处找到，一个词都不能改；找不到原句就不写这一条。

## 6. 发布方式的变化（等用户设好 secret 并合并后生效）

仓库加了 `.github/workflows/deploy.yml`：`main` 一有新提交，GitHub 就自动重建并发布到 Cloudflare Pages。生效后，每天只需要照常跑 `scripts/publish.sh` 推到 GitHub，不用再取上传令牌、不用再手动 Direct Upload。`public/` 仍然要照常提交，原图靠它带到下一次构建。
