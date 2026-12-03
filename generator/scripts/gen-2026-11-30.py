import json
A='https://arxiv.org/'
def img(slot,ratio,alt,credit): return {"src":"asset:"+slot,"ratio":ratio,"alt":alt,"credit":credit}

pi0={
"id":"paper-pi0","deepRead":True,"short":"π0",
"title":"π0: A Vision-Language-Action Flow Model for General Robot Control",
"orgs":"Physical Intelligence（Kevin Black、Chelsea Finn、Sergey Levine 等 24 位作者）· 2024-10-31",
"claim":"他们证明了：把 3B 的 PaliGemma VLM 接上一个 300M、用 flow matching 训练的 action expert（合计 3.3B），在约 10,000 小时自采灵巧操作数据（7 种机器人配置、68 个任务）加 OXE 上预训练，同一个模型既能被直接 prompt 做收桌、叠衣等任务，也能经后训练学会叠衣、组装纸箱这类长达数十分钟的多阶段灵巧任务。",
"delta":"最强前作是 OpenVLA（2024，7B，把动作离散成 token 自回归输出，不支持 action chunk）和 Octo（2024，93M，用 diffusion 出动作但容量小）。π0 的新意有两层：方法上首次把 flow matching 的 action expert 接到 VLM 上，输出 H=50 的高频 action chunk，最高 50 Hz 控制；规模上用了作者称「迄今最大」的机器人预训练混合数据。我的判断：是「新方法 + 更大规模」叠加，而 Fig. 7 里只训练 160k 步的 compute-parity 版本也赢过所有基线，说明不只是堆算力。",
"mechanism":"关键 insight 是「语义和连续控制分开权重」：VLM 负责看图读指令，单独一套小权重的 action expert 用 flow matching 去建模连续、多峰的整段动作块，而不是把动作压成离散 token。这样既保住 VLM 的语义先验，又能表达叠衣这类高频精细动作的分布；论文给出的解释是 OpenVLA 在这些任务上失败正因为自回归离散化不支持 action chunk（Sec. VI-A），而去掉 VLM 初始化的 π0-small 在语言跟随上明显更差（Fig. 9）。",
"evidence":{
 "mainResult":"Fig. 7（开箱评测 5 个任务：叠衬衫、简单/困难收桌、装购物袋、取吐司）：完整 π0 和 160k 步 parity 版本在所有任务上都高于 OpenVLA、Octo；Fig. 13（后训练复杂任务，每任务 10 次平均）：预训练版 π0 在所有任务上都超过最高分的 50%，在最难任务上明显好于不预训练的消融。Table I：RTX 4090 上 on-board 推理 73 ms，其中 10 步 flow 积分 27 ms。",
 "baselines":"OpenVLA 和 Octo 在同一数据混合上重训，但步数少于 π0 完整版（OpenVLA 160k、Octo 320k vs 700k），作者为此补了 compute-parity 版本，并另训一个只用 UR5e 数据的 OpenVLA 作更强对照。微调实验里 ACT、Diffusion Policy 从零训练，作者自己也承认它们是最强的先前方法（Sec. VI-C）。缺的是同期的 diffusion-based VLA 大模型对照。",
 "metrics":"指标是作者自定义的任务进度分（按完成子步骤计分），在自家机器人和自家任务上评，每个任务 10 次左右；能反映「做完多少」，但不是公开 benchmark，外部无法复现同一评测，数字也只以柱状图给出。"
},
"gap":"claim 讲的是「通用机器人基础模型」，但证据全部来自自家 7 种机械臂/移动操作平台、自家任务和自定义打分，没有人形、足式或公开 benchmark；每个任务约 10 次试验，置信区间没有给。论文没有做「去掉跨本体数据」的受控消融，所以 cross-embodiment 正迁移有多大，作者自己在 Discussion 里也说仍不清楚，哪类数据该加多少权重也没回答。",
"relevance":"π0 把「VLM + flow matching action expert + action chunk」定成了 VLA 的默认骨架，你做人形 loco-manipulation 时，上层 VLA 基本都会从这个家族起步（今天三篇新论文里的基线都是 π0.5 或同类 flow-matching VLA）；但它不含全身平衡与 WBC，人形上仍需要下层控制器配合。",
"whyConsensus":"一是第一个在真机上把 VLM 语义先验和高频连续控制同时做好的 VLA，叠衣、组纸箱这类以前端到端学不会的任务给出了公开视频；二是 2025 年 openpi 开源了 π0、π0-FAST、π0.5 的代码和在 10k+ 小时数据上预训练的 base checkpoint（GitHub 14.8k stars、2.7k forks），社区可以直接微调；三是「预训练 + 高质量后训练」的配方被后续工作广泛照搬。",
"followups":"同一团队的 π0-FAST（换成 FAST action tokenizer 的自回归版）和 π0.5（arXiv 2504.16054，开放世界泛化，openpi 注明用 knowledge insulation 训练）；NVIDIA GR00T N1.x 系列同样走 VLM + flow matching action head 路线。今天的新论文也全站在它上面：GYS 优化 π0.5 / GR00T N1.7 的 flow 采样步，FailPoint-X 用 π0.5 checkpoint 做人类接管后训练，PyRUA-Dex 拿 π0.5 当 trained-policy 基线。",
"inHindsight":"回头看，默认的「10 步均匀 Euler 积分」并不是最优：今天的 GYS 论文在 50 个 RoboTwin 任务上发现 π0.5 成功率随步数增加反而下降，换采样日程能白拿约 2.8 个点。后训练会遗忘：FailPoint-X 里在 π0.5 上克隆恢复数据，恢复成功率涨 29.4 个点但原任务成功率掉 30.0 个点。另外 π0 只覆盖臂和移动操作，「universality 能否扩展到足式运动」是论文自己留下的开放问题，人形全身控制至今仍要分层解决。",
"body":"π0 是 Physical Intelligence 2024 年 10 月的第一代通用机器人策略：3B 的 PaliGemma 看图读指令，再加一个 300M 的 flow matching「动作专家」一次吐出 50 步动作，能做到 50 Hz 控制。它在 10,000 小时、7 种机器人、68 个任务的数据上预训练，开箱就能收桌、叠衣，后训练能学会组装纸箱、从烘干机取衣叠好。它定下了今天 VLA 的主流骨架，也开启了「预训练 + 后训练」的机器人配方。局限是评测全在自家平台、自定义打分，不含人形和足式。",
"tags":["VLA","cross-embodiment","dexterous"],
"image":img("paper-1","2033/568","π0 框架示意：预训练 VLM（PaliGemma）加 action expert，输入多视角图像、语言和本体状态，输出 action chunk","arXiv:2410.24164 Figure 3"),
"images":[
 img("paper-1","2033/568","π0 框架示意：预训练 VLM 加 action expert","arXiv:2410.24164 Figure 3"),
 img("paper-1b","2027/1140","π0 总览：跨本体数据集与互联网预训练 VLM 组成 VLA，支持零样本、专门后训练和高效微调三种用法","arXiv:2410.24164 Figure 1"),
 img("paper-1c","3950/540","移动机械臂用 π0 从烘干机取衣并叠衣的连续帧","arXiv:2410.24164 Figure 2"),
 img("paper-1d","1784/1257","实验用的 7 类机器人：双臂 UR5e、Trossen、ARX，单臂 UR5e、Franka，移动 Trossen 与 Fibocom","arXiv:2410.24164 Figure 5")],
"table":{"caption":"Table I：π0 在 NVIDIA GeForce RTX 4090 上的推理时间","source":"数字从论文原文抄录（arXiv:2410.24164 Table I）","columns":["模块","推理时间"],
 "rows":[["image encoders","14 ms"],["observation forward pass","32 ms"],["x10 action forward pass (flow)","27 ms"],["network latency (if off-board)","13 ms"],["total on-board inference","73 ms"],["total off-board inference","86 ms"]],"align":["start","end"]},
"video":{"title":"π0 官方博客：叠衣、收桌、组纸箱的无剪辑演示视频","href":"https://www.physicalintelligence.company/blog/pi0","site":"physicalintelligence.company","caption":"博客内含开箱与微调评测的成功和失败片段"},
"links":[{"title":"arXiv abs","href":A+"abs/2410.24164","site":"arXiv"},{"title":"HTML 全文","href":A+"html/2410.24164","site":"arXiv"},{"title":"官方博客 Our First Generalist Policy","href":"https://www.physicalintelligence.company/blog/pi0","site":"Physical Intelligence"},{"title":"openpi 开源代码","href":"https://github.com/Physical-Intelligence/openpi","site":"GitHub"}]
}

pyrua={
"id":"paper-pyrua","short":"PyRUA-Dex","pick":True,
"title":"PyRUA-Dex: Learning Programmatic Policies for Dexterous Bimanual Manipulation with Coding Agents",
"orgs":"北京大学、新加坡国立大学、NVIDIA、同济大学、芝加哥大学 · arXiv 2611.33144（11 月 24 日投稿，26 日批次）",
"whyPicked":"命中 Insight（「把推理从测试时挪到开发时」：冻结程序比同一模型在线操控成功率高 2.4 倍）、证据扎实（两个公开 benchmark 都超过所有 trained policy，含逐任务表）、可复用（代码开源）、社区反响（HF Daily Papers 44 赞，本批具身论文最高）。",
"claim":"他们做到了：不用任何示教数据，让多个 coding agent 在仿真里写出、再逐阶段打磨一段 Python 程序当灵巧双手策略，冻结后在 Bench2Dex 上拿到 72.9 分新 SOTA、在 DexJoCo 全随机化下 81.0% 成功率，超过所有用示教训练的策略。",
"delta":"最强前作是 Bench2Dex 排行榜上的 ME-Dex 1.5（visuo-tactile action model，四通道平均 SR 58.6%、Score 70.5）和 GigaWorld-Policy-0.6（WAM，Score 64.6），以及让 GPT-6 Astra 在每个测试回合里在线操控的 agent。PyRUA-Dex 是新设定：agent 只在开发阶段出力，测试时跑的是不调用 LLM 的冻结程序。我的判断：新在「agent 做策略开发者而不是执行者」，加上按阶段成功率找瓶颈的 refinement。",
"mechanism":"核心 insight：多阶段任务的总成功率是各阶段成功率的乘积，5 个阶段各 80% 只剩 33%，而失败的回合大多在步数预算内卡在某一阶段。所以 refinement 每轮只量各阶段成功率、改最不可靠的那一段，并且只在没见过的验证布局上不变差时才接受修改。Table 4 显示这一步把测试成功率从 44.6% 提到 60.6%，高于最佳 trained policy 的任务从 8/26 增到 15/26。",
"evidence":{
 "mainResult":"Table 1（Bench2Dex，26 个双手任务、12 种臂-手本体，四个扰动通道各 50 回合）：PyRUA-Dex 四通道平均 SR 60.6%、Score 72.9，最强 trained policy ME-Dex 1.5 为 58.6% / 70.5；Full 通道 61.5%，同一模型在线 agent 在 1× 步数预算下为 26.2%。Table 2（DexJoCo）：rand-full 81.0% vs π0.5 的 40.3%。",
 "baselines":"trained policy 直接取排行榜上报告了四个通道的条目和 DexJoCo 自带的 5 个基线，不是作者自己重训，公平性较好；但在线 agent 只有 Full 通道数字，且 10× 预算的在线 agent 在 DexJoCo 上（87.3%）其实高于 PyRUA-Dex。开发阶段不限时间和 token，每任务中位数 427M + 214M token，这一成本基线方法没有对应项。",
 "metrics":"SR、阶段完成率 LSCR 和排行榜 Score 都在测「冻结程序能否在扰动布局下完成任务」，与 claim 对口。真机部分只给了仿真校准环境里 32 个验证布局的完成数（Table 3），没有真机重复试验的成功率。"
},
"gap":"「不需要示教」的代价是每个任务要先有一个可建模的仿真和 codebox，真机任务也是先做 real-to-sim 再回写；论文自己承认真机可靠性是在校准仿真里量的，真机只展示能跑，没有统计。需要持续力控的任务（煎锅、双手倒液、拼图）仍是 trained policy 更强，DexJoCo 的装配只有 34.0%。另外依赖一个闭源前沿模型（GPT-6 Astra）且 token 开销大，换模型能否复现未知。",
"relevance":"对你做人形 loco-manipulation 的启发是「coding agent 当数据/策略生成器」：可以用它在仿真里批量写出可执行的灵巧手程序，再蒸馏成网络策略或当示教来源；但它不处理全身平衡和接触力，这部分仍要靠 RL 或 WBC。",
"body":"不收集示教，让 8 个 coding agent 并行在仿真里试、写代码，再由一个 agent 把成功经验蒸馏成一段 Python 程序，最后逐阶段找最不稳的那步反复打磨。冻结后的程序不调 LLM，在 Bench2Dex 上 72.9 分超过所有 VLA、WAM 和触觉策略，在真机 22 自由度双手上能弹琴、写毛笔字，新曲子约 30 分钟学会。弱点是力控类任务和真机统计缺失。",
"tags":["dexterous","benchmark","sim2real"],
"image":img("paper-2","784/293","PyRUA-Dex 方法总览：输入、Stage 1 并行探索与蒸馏、Stage 2 按阶段瓶颈修补，输出冻结程序并做 sim-to-real","arXiv:2611.33144 Figure 2"),
"images":[img("paper-2","784/293","PyRUA-Dex 方法总览","arXiv:2611.33144 Figure 2"),
 img("paper-2b","784/481","冻结程序在真机上执行：放方块入篮、叠三块方块、双手弹 Night Cruise、开盒、写 Dex","arXiv:2611.33144 Figure 6"),
 img("paper-2c","784/578","PyRUA-Dex 一览：真机弹琴平台、两阶段流程、DexJoCo 成绩、Bench2Dex 排行榜和所驱动的灵巧手","arXiv:2611.33144 Figure 1")],
"table":{"caption":"Table 1 节选：Bench2Dex（26 任务，Full 为同时扰动通道，SR 与 Score 为四通道平均）","source":"数字从论文原文抄录（arXiv:2611.33144 Table 1）；在线 agent 只报告 Full 通道",
 "columns":["方法","类型","Full SR (%)","平均 SR (%)","Score"],
 "rows":[["ACT","IL","12.8","18.1","33.5"],["π0.5","VLA","26.2","27.4","42.0"],["GR00T N1.7 + tactile","VLA","29.2","29.7","44.6"],["GigaWorld-Policy-0.6","WAM","50.5","51.4","64.6"],["ME-Dex 1.5","VTA","56.1","58.6","70.5"],["GPT-6 Astra agent, 1×","Agent","26.2","–","–"],["GPT-6 Astra agent, 10×","Agent","61.5","–","–"],["PyRUA-Dex, exploration only","Agent","43.4","44.6","59.1"],["PyRUA-Dex","Agent","61.5","60.6","72.9"]],
 "align":["start","start","end","end","end"]},
"video":{"title":"PyRUA-Dex 项目页：真机弹琴、写字演示","href":"https://vme0522.github.io/PyRUA-Dex/","site":"vme0522.github.io"},
"links":[{"title":"arXiv abs","href":A+"abs/2611.33144","site":"arXiv"},{"title":"HTML 全文","href":A+"html/2611.33144","site":"arXiv"},{"title":"项目页","href":"https://vme0522.github.io/PyRUA-Dex/","site":"GitHub Pages"},{"title":"代码","href":"https://github.com/DAGroup-PKU/PyRUA-Lean/tree/dex","site":"GitHub"},{"title":"HF Daily Papers 11 月 26 日","href":"https://huggingface.co/papers/2611.33144","site":"Hugging Face"}]
}

fpx={
"id":"paper-failpointx","short":"FailPoint-X",
"title":"FailPoint-X: A Policy-Matched, Failure-Anchored Benchmark for Offline VLA Post-Training from Human Takeovers",
"orgs":"南洋理工大学（Chen Lv 组）· arXiv 2611.33769（25 日投稿）",
"whyPicked":"命中 Insight（人类接管数据确实教会 VLA 恢复，但代价是原任务成功率大幅下降，恢复和保持必须一起评）、证据扎实（预先登记的比较、family-paired BCa 置信区间、同等 actor 更新数）、可复用（benchmark、代码和可复原失败状态全开源）。同在 NTU。",
"claim":"他们证明了：从同一个 π0.5 checkpoint 出发，用 2,320 条人类接管恢复轨迹做行为克隆，能把 L1–L3 失败点上的恢复成功率比「继续在原示教上训练」提高 29.4 个百分点，而更复杂的 value-based 离线 RL（IQL-R2）没有带来可确认的额外收益。",
"delta":"以往的人类干预学习工作（例如 HG-DAgger 一类在线纠正、以及用失败数据做离线 RL 的方法）通常把「新数据的贡献」和「继续训练本身的贡献」混在一起。FailPoint-X 是新设定：固定失败策略、可复原的失败状态、按区间随机起点的接管，以及同等更新数的「demo-continue」对照，专门把两者拆开。我的判断：方法不新，贡献在评测设计和由此得到的结论。",
"mechanism":"关键 insight 是「让所有方法从同一个失败瞬间重新开始」：失败起点用标注区间表示不确定性，训练接管从区间内的随机帧开始，评测则统一从 384 个留出失败区间的中点复原状态。这样恢复能力的差异只来自数据和目标函数，而 Demo-continue 与 Base-restart 仅差 +0.3 个点（Table 3），证明单纯多训几步不会带来恢复能力。",
"evidence":{
 "mainResult":"Table 3：L1–L3 恢复成功率 Takeover-BC 51.9% [38.2, 64.9]，Demo-continue 22.5%，Base-restart 22.2%，差值 +29.4 pp（95% BCa [+16.9, +44.7]）；IQL-R2 为 53.5%，相对 Takeover-BC +1.5 pp [−2.2, +5.1]，未过预设标准。同表探索性结果：Takeover-BC 的原任务成功率 14.0%，Base-restart 43.9%，下降 30.0 pp。",
 "baselines":"所有方法从同一 π0.5 checkpoint 出发、actor 更新数对齐，并附 Mix-BC、AWAC、IDQL 等探索性变体，比较公平；但只有一个训练 run、一个 checkpoint，没和「花同样人力时间录新示教」做对照（作者在结论里承认）。",
 "metrics":"恢复成功率从真实失败状态起算，正好在测 claim 的「接管数据能否教会恢复」；原任务保持用 L1–L5 正常起点评，而且作者指出损失部分来自 SpaceMouse 速度更慢导致的超时，不全是技能遗忘。"
},
"gap":"全部在 LIBERO-X 仿真里，一个操作员、一个 checkpoint、每臂一个训练 run，结论能否推广到真机和别的 VLA 不清楚。恢复收益伴随 30 个点的原任务退化，这一点只是探索性分析，没有给出能同时保住两者的方法。L4–L5 只做了描述性统计。",
"relevance":"你做人形 VLA 后训练时会碰到同样的问题：遥操作接管数据好收，但直接克隆会把原技能冲掉；这篇给了一套可以照搬的评测协议（复原失败状态 + 同更新数对照 + 恢复与保持一起报），而且作者就在 NTU，交流成本很低。",
"body":"VLA 失败时让人接管、录下纠正动作，再拿去后训练，这条路到底有没有用？NTU 团队从同一个 π0.5 收集了 629 个自然失败和 2,400 条成功接管，严格对照后发现：直接克隆接管数据，恢复成功率从 22.5% 涨到 51.9%；更花哨的 IQL 没再多涨。但原任务成功率从 43.9% 掉到 14.0%，恢复和遗忘必须一起看。",
"tags":["VLA","benchmark","RL"],
"image":img("paper-3","823/360","FailPoint-X 的构建与接口：失败区间标注、数据集漏斗（11,198 次 rollout 到 2,320 条训练接管）和模块化评测接口","arXiv:2611.33769 Figure 2"),
"images":[img("paper-3","823/360","FailPoint-X 构建流程与接口","arXiv:2611.33769 Figure 2"),
 img("paper-3b","823/579","同一留出失败点上三种策略的恢复 rollout：Base-restart 1,200 步内失败，Takeover-BC 与 IQL-R2 成功","arXiv:2611.33769 Figure B2")],
"table":{"caption":"Table 3 节选：L1–L3 恢复成功率与原任务成功率（π0.5 起点，1,200 步）","source":"数字从论文原文抄录（arXiv:2611.33769 Table 3）；Δ 以 Takeover-BC 为参照，ΔSR_norm 以 Base-restart 为参照；† 为探索性",
 "columns":["方法","L1–L3 恢复 [95% CI]","Δ (pp) [BCa]","原任务 SR (%)","ΔSR_norm (pp) [95% CI]"],
 "rows":[["Base-restart","22.2 [16.1, 28.6]","−29.7 [−44.4, −18.5]","43.9","ref."],["Demo-continue","22.5 [17.6, 27.9]","−29.4 [−44.7, −16.9]","46.2","+2.3 [−2.0, +7.0]"],["Takeover-BC","51.9 [38.2, 64.9]","ref.","14.0","−30.0 [−37.9, −22.6]"],["Mix-BC †","45.3 [33.3, 57.2]","−6.7 [−11.4, −3.3]","27.5","−16.5 [−22.4, −10.0]"],["IQL-R2","53.5 [39.2, 67.5]","+1.5 [−2.2, +5.1]","19.7","−24.3 [−31.6, −16.3]"]],
 "align":["start","end","end","end","end"]},
"video":{"title":"FailPoint-X 项目页：失败与恢复 rollout","href":"https://lzrbit.github.io/FailPoint_X/","site":"lzrbit.github.io"},
"links":[{"title":"arXiv abs","href":A+"abs/2611.33769","site":"arXiv"},{"title":"HTML 全文","href":A+"html/2611.33769","site":"arXiv"},{"title":"项目页","href":"https://lzrbit.github.io/FailPoint_X/","site":"GitHub Pages"},{"title":"代码","href":"https://github.com/yujieyan81/failpoint-x","site":"GitHub"}]
}

gys={
"id":"paper-gys","short":"GYS",
"title":"Ground Your Steps: Optimizing Sampling Schedules in Flow Matching Robot Policies",
"orgs":"中国科学院自动化研究所、D-Robotics · arXiv 2611.34148（25 日投稿）",
"whyPicked":"命中 Insight（flow-matching VLA 的成功率随积分步数并非单调上升，均匀步长白白浪费性能）、可复用（training-free，只改采样日程，代码开源，可直接套到 π0.5 / GR00T）、证据扎实（50 个任务 × 6 个预算 × 4 轮评测加真机 3 任务和消融）。",
"claim":"他们做到了：不改权重、不加推理成本，只用示教数据离线优化 flow matching 的采样时间点，就让 π0.5 在 50 个 RoboTwin 2.0 任务上的平均成功率从 67.5% 提到 70.3%，GR00T N1.7 从 49.2% 提到 52.0%。",
"delta":"对照的最强前作是现成的推理期调度器 SharpEuler 和 Dense-Jump，以及默认的均匀网格；它们在本文实验里都没有超过均匀网格（Table 1）。新在目标函数：用分数阶差分后的成对差分布和能量距离，直接让生成的动作块分布贴近示教分布。我的判断：是新方法，但属于小而实用的推理技巧，增益是 2–3 个点量级。",
"mechanism":"关键 insight：有限步积分时，flow 轨迹的弯曲和终点附近的高敏感区都会把误差放大，而它们在 flow 时间上分布不均，所以「在哪些时间点算」比「算几次」更重要。GYS 在每个观测上比较「生成 vs 示教」和「生成 vs 生成」两种成对差分布，二者一致当且仅当分布匹配；消融里去掉 self 项后 π0.5 在 3 步下从 70.9% 掉到 63.0%（Table 3）。",
"evidence":{
 "mainResult":"Table 1（50 个 RoboTwin 2.0 任务，每格 100 回合，均匀和 GYS 各跑 4 轮）：π0.5 平均 67.5 ± 0.6 → 70.3 ± 1.0，GR00T N1.7 平均 49.2 ± 1.8 → 52.0 ± 0.7，两者均 +2.8；Table 2（ROKAE AR5 双臂真机 3 任务）：π0.5 在 B=4 时 68.3 → 70.3，GR00T N1.7 在 B=3 时 62.0 → 65.3。",
 "baselines":"两种替代调度器在同一 checkpoint、同一噪声种子下重跑，比较公平；但只比了推理期调度，没有和蒸馏、consistency 一类需要训练的加速方法比，也没在 π0 原版上测。",
 "metrics":"成功率直接对应 claim；能量距离下降（Table 4）与成功率的关系作者在 Figure 2 里单独展示。真机 Table 2 标题注明是共享的 100 回合评测，三任务均值只提升 1.7–3.3 个点，没有报告统计显著性。"
},
"gap":"增益不大且逐任务波动明显（附录 Table 9 的逐任务结果里不少任务 GYS 低于均匀网格），平均 +2.8 是否稳健依赖 4 轮评测的方差。每个任务、每个步数预算都要单独优化日程，换任务就要重跑；真机只有 3 个桌面任务，提升在 2 个点左右，没有显著性检验。也没解释为什么 π0.5 用更多步反而更差，只给了「弯曲 + 终点敏感」的定性解释。",
"relevance":"如果你在人形上部署 π0.5 或 GR00T 这类 flow-matching VLA，这是一个零训练成本、几乎零风险的调参项：先扫一遍步数和日程，可能顺手拿到几个点，同时还能降推理延迟。",
"body":"flow matching 的 VLA 出动作要做几步数值积分，大家默认均匀切 10 步。这篇发现步数多了成功率反而可能下降，而只要把这几步的时间点挪一挪（用示教数据离线算出来），π0.5 和 GR00T N1.7 在 50 个仿真任务上都平均多 2.8 个点，真机也有小幅提升。不用重训，代码已开源。",
"tags":["VLA","sim2real"],
"image":img("paper-4","1708/792","真机三个任务的连续帧：拉开抽屉放方块（PaP）、按颜色分拣（SbC）、叠方块再扣杯（SaC）","arXiv:2611.34148 Figure 1（附录）"),
"images":[img("paper-4","1708/792","真机三个任务的连续帧","arXiv:2611.34148 Figure 1（附录）"),
 img("paper-4b","818/806","ROKAE AR5 双臂真机平台，头部 D435 与腕部 D405 相机","arXiv:2611.34148 Figure 3")],
"table":{"caption":"Table 1 节选：RoboTwin 2.0 50 任务平均成功率（%）","source":"数字从论文原文抄录（arXiv:2611.34148 Table 1）；B 为积分步数（NFE）",
 "columns":["策略","采样日程","B=3","B=10","平均"],
 "rows":[["π0.5","Uniform","67.7 ± 0.6","66.6 ± 0.2","67.5 ± 0.6"],["π0.5","SharpEuler","67.5","64.4","66.3 ± 1.3"],["π0.5","Dense-Jump","59.1","59.7","59.6 ± 0.4"],["π0.5","GYS","70.9 ± 0.3","69.3 ± 0.3","70.3 ± 1.0"],["GR00T N1.7","Uniform","47.8 ± 0.7","47.7 ± 0.5","49.2 ± 1.8"],["GR00T N1.7","SharpEuler","47.7","42.0","45.1 ± 2.4"],["GR00T N1.7","Dense-Jump","44.6","45.0","44.6 ± 0.3"],["GR00T N1.7","GYS","51.0 ± 0.5","51.8 ± 0.5","52.0 ± 0.7"]],
 "align":["start","start","end","end","end"]},
"links":[{"title":"arXiv abs","href":A+"abs/2611.34148","site":"arXiv"},{"title":"HTML 全文","href":A+"html/2611.34148","site":"arXiv"},{"title":"代码","href":"https://github.com/D-Robotics-AI-Lab/GroundYourSteps","site":"GitHub"}]
}

labs=[
{"id":"labs-ubtech-walker-s3","title":"优必选发布 Walker S3：59.3 kg、51 自由度、端侧 2070 TOPS 跑 VLA，双电池 30 秒热插拔",
"body":"优必选 11 月 29 日发布新一代工业人形 Walker S3，身高 1.74 m、重 59.3 kg（较上一代减重 14.29%），全身 51 自由度，最高步行 2 m/s，单次作业最长 8 小时，双电池 30 秒热插拔。端侧算力 2070 TOPS（称提升 500%），用 VLA 模型执行任务，并以 Thinker-RSI 机制积累现场数据迭代技能；公司称新任务适配效率提升 50% 以上、识别精度提升 46%、腕部运动精度提升 22%。工程上线束减少约三分之二、螺丝减半、关键零部件国产化率超 93%。这些都是公司口径，没有价格、客户和交付时间，也没有公开任务成功率，对你来说值得看的是它把 VLA 放到端侧、把「现场数据回流」写进产品叙事。",
"links":[{"title":"优必选发布新一代人形机器人：可自主拆解和分配任务，支持作业技能自进化","href":"https://news.qq.com/rain/a/20261129A0BXZ400","site":"澎湃新闻（腾讯新闻转载）","date":"2026-11-29"},{"title":"优必选发布全新一代工业人形机器人 Walker S3","href":"https://finance.sina.com.cn/tech/digi/2026-11-29/doc-inkakuah4170944.shtml","site":"IT之家（新浪转载）","date":"2026-11-29"}],
"image":img("news-1","1440/810","Walker S3 白色人形机器人从包装箱旁迈步，配文「优必选全新一代工业人形机器人 Walker S3」","IT之家原文配图（优必选发布会画面）"),
"table":{"caption":"Walker S3 公司公布参数","source":"数字从澎湃新闻、IT之家原文抄录，均为公司口径","columns":["项目","Walker S3"],"rows":[["身高 / 重量","1.74 m / 59.3 kg（减重 14.29%）"],["自由度","51"],["最高步行速度","2 m/s"],["端侧算力","2070 TOPS"],["单次作业","最长 8 小时，双电池 30 s 热插拔"],["故障修复时间","缩短 76%"]],"align":["start","start"]}},
{"id":"labs-engineai-awaken","title":"众擎首届开发者大会：发布人形 loco-manipulation VLA「Awaken-HI」，称用 5 万小时人体全身动作数据预训练",
"body":"深圳人形机器人公司众擎（EngineAI）11 月 29 日办了首届全球开发者大会，发布两个基础模型：Awaken-HI 是面向人形 loco-manipulation 的 VLA，用同一个 action expert 同时预测人体动作和重定向后的机器人动作，公司称预训练用了 50,000 小时人体全身动作数据，在没见过的指令组合上成功率 90%；EngineAI-BFM 是通用行为基础模型，称可在负重超过 35 kg 时保持稳定行走，并支持跨本体适配和复杂地形。众擎还说将开源人体动作智能体 RSI 和 BFM 权重，并联合河南投资集团等产业基金提供 1.5 亿美元生态支持。90% 的测试集、任务数和试验次数新闻稿都没给，属于待验证数字；但「人体视频 / 动作做 VLA 预训练 + 一个 action expert 同时出人和机器人动作」正是你方向里最热的路线，开源后值得第一时间拿来测。",
"links":[{"title":"\"One Person Goes Fast, a Group Goes Far\": EngineAI Wishes to Build a Global Ecosystem on Its Worldwide Developer Conference","href":"https://www.prnewswire.com/news-releases/one-person-goes-fast-a-group-goes-far-engineai-wishes-to-build-a-global-ecosystem-on-its-worldwide-developer-conference-302952092.html","site":"PR Newswire（公司新闻稿）","date":"2026-11-29"}]},
{"id":"labs-zj-spire2","title":"浙江人形发布 SPIRE 2.0：称积累 22 万条精标真机灵巧作业数据，服装贴袋单机节拍 35 秒/件",
"body":"浙江人形机器人创新中心 11 月 29 日发布 SPIRE 2.0「全链路任务对齐」体系，由 NaviDataset、NaviRepresentation、NaviPolicy（含 NaviVLA、NaviVLN）、NaviAssistant 多模型调度和 NaviSkillLib 技能库组成。按其披露，数据体系覆盖汽车制造、服装生产、仓储物流、实验室四类场景，累计 220,000+ 条精细标注的真机灵巧作业数据和 810,000+ 帧空间感知数据；服装贴袋单机节拍低至 35 秒/件，布料对准精度小于 1 mm。文中多处只写「成功率较高」「较基线提升」而不给数字，导航「只用 1/5 训练数据达到同等性能」也没说对照谁。可参考的是国内创新中心正在把真机数据规模当核心卖点。",
"links":[{"title":"浙江人形发布SPIRE 2.0——探索人形机器人协同进化新路径","href":"https://www.bjnews.com.cn/detail/1795928726129129.html","site":"新京报","date":"2026-11-29"}]}
]

industry=[
{"id":"industry-spacex-tesla","title":"WSJ：SpaceX 与 Tesla 接近达成全股票合并，估值约 1.8 万亿与 1.6 万亿美元，理由之一是共享 AI 模型、芯片和数据中心",
"body":"《华尔街日报》11 月 29 日（美东时间）援引知情人士报道，马斯克旗下的 SpaceX 与 Tesla 正在谈全股票合并，可能年底前或稍后达成，若成交将是史上最大企业合并。报道称 SpaceX 市值约 1.8 万亿美元、Tesla 约 1.6 万亿美元，马斯克认为两家在 AI 模型、芯片设计、数据中心和消费级 AI 产品上的重叠越来越多。双方由独立董事委员会谈换股比例，投资者和顾问认为 Tesla 股东可能需要约 20% 或更高的溢价，交易需过半数 Tesla 股份同意，还要过欧盟、中国等监管。对机器人行业的意义在于：若合并，Optimus 人形、xAI 模型（SpaceX 今年 2 月已收购 xAI）和算力会被装进同一家公司 [猜测：具体业务整合方式报道未提]。",
"links":[{"title":"スペースXとテスラ、合併合意に近づく 「マスク帝国」統合へ（WSJ 日文版）","href":"https://diamond.jp/articles/-/404535","site":"WSJ 发 · Diamond Online","date":"2026-11-30"},{"title":"SpaceX and Tesla Discuss All-Stock Merger, WSJ Reports","href":"https://dealsheetnews.com/news/spacex-and-tesla-discuss-all-stock-merger-wsj-reports/","site":"DealSheet News","date":"2026-11-29"},{"title":"Musk moves to close SpaceX-Tesla merger","href":"https://www.ajupress.com/view/20261130072613459","site":"Aju Press","date":"2026-11-30"}],
"image":img("news-2","1280/853","竖立的 SpaceX 火箭箭体，背景是蓝天和航迹云","WSJ 日文版（Diamond Online）原文配图")}
]

platforms=[
{"id":"platforms-douyin","title":"抖音热榜：前 50 没有 AI 词条；科技类全是航天——巴基斯坦航天员出舱 1211.3 万、长征六号丙 1167.9 万",
"body":"11 月 30 日约 10:35–10:50（新加坡时间）读取的抖音热榜前 50 里，没有一条直接和 AI、职场或学习相关。科技类集中在航天：第 2「巴基斯坦航天员顺利出舱」1211.3 万、第 3「长征六号丙遥三运载火箭发射成功」1167.9 万、第 6「神舟二十三号返回全记录」1079.0 万、第 7「神舟二十三号返回任务圆满成功」960.9 万、第 15「摄影师拍到神舟返回绝美画面」817.7 万；第 19「广东连无人机表演都是烧鹅」778.1 万。第 1 是「金正恩将访华」1211.3 万，第 4、5 是中国男篮加时负黎巴嫩。对选题来说，今天抖音大盘没有现成的 AI 热词可蹭，航天和「首位外籍航天员」是可借的大众情绪。",
"links":[{"title":"抖音热榜","href":"https://www.douyin.com/hot","site":"抖音","date":"2026-11-30"}]},
{"id":"platforms-xhs","title":"小红书：网页版读不到带热度的热搜；公开聚合页前 20 全是旅行、美食、拼豆，推荐流里「最后的纯人类菲尔兹奖得主」534 赞",
"body":"小红书网页版只有个性化「猜你想搜」，没有全站热搜和热度，所以今天没有一手热榜数据。改用公开聚合页「今日热榜」的小红书热榜（抓取时间约 11:20，新加坡时间）补充：前 20 条全是生活方式内容，最高「用万能旅行拍照姿势美美出片」918.6w，第 7「拼豆上也可以作画了」833.1w，没有 AI、科技、职场条目。首页推荐流（个性化，非热榜）里的 AI 相关笔记：张小珺《你是最后“纯人类”菲尔兹得主吗？恐怕是的》534 赞、《果然冯骥对AI终局的理解远在常人之上！》1,607 赞、《26fall CS PhD Review (Timeline)》31 赞；搜索「应届生 找工作 焦虑」时，《985应届博士生27秋招真实现状》有 5,342 赞。聚合页的热度口径未公开，只作参考。",
"links":[{"title":"小红书热榜（今日热榜聚合页）","href":"https://tophub.today/n/L4MdA5ldxD","site":"tophub.today","date":"2026-11-30"},{"title":"小红书探索页","href":"https://www.xiaohongshu.com/explore","site":"小红书"}]},
{"id":"platforms-x-rsa","title":"X：「AI 实验室已破解 RSA」传闻发酵，Signal 创始人 Moxie 发帖泼冷水，2,728 赞、44.1 万浏览",
"body":"过去两周数学圈接连出现「AI 证明了重大猜想」的消息，Anthropic 工程师 Steve Weis 又转出一个由 21 位密码学家组成的「密码学事件审查小组」CIRG，官网挂着一份「即将发布」的声明，引发「是否有实验室用 AI 破解了 RSA」的猜测。Signal 创始人 Moxie Marlinspike 11 月 29 日（UTC）发帖说，即便如此他也会「惊讶于 LLM 能破解 RSA」，该帖截至读取时 2,728 赞、286 转发、1,565 收藏、44.1 万浏览。目前没有任何实验室或密码学家公开确认破解，传闻本身仍是 [猜测]；同一天 Armin Ronacher 写一位小公司老板用 Claude 和 Codex 后裁掉大半工程师的文章，推文 244 赞、2.2 万浏览，也在开发者圈被转。",
"links":[{"title":"Moxie：I'd be surprised if LLMs broke RSA","href":"https://x.com/moxie/status/2127124315019903338","site":"X","date":"2026-11-29"},{"title":"BitcoinNews：CIRG 引发的质疑","href":"https://x.com/BitcoinNewsCom/status/2127080611592684011","site":"X","date":"2026-11-29"},{"title":"Armin Ronacher：I wrote about Bob","href":"https://x.com/mitsuhiko/status/2127108156601913700","site":"X","date":"2026-11-29"}]}
]

business=[
{"id":"business-stripe-agents","title":"Stripe 数据：黑色星期五成 AI 购物 agent 最忙的一天，交易额比前一个周五多 95%，三分之一用户是第一次让 agent 下单",
"body":"Stripe 经济学家 Ernie Tedeschi 根据 Stripe 旗下 Link 钱包的数据发文：11 月 27 日黑色星期五是 agentic commerce 迄今最忙的一天，交易额比此前单日纪录（11 月 25 日）高 36%、笔数高 32%。和前一个周五相比，agent 花的钱几乎翻倍（+95%）、购买次数 +71%、使用 agent 的人数 +49%，当天三分之一的 agent 购物者是第一次用。零售占比是 10 月平均的两倍，单笔从不到 1 美元到 1 万美元以上；过去 7 天的 agent 支出是 9 月 1 日水平的 99 倍。Stripe 只公布相对增幅、不公布绝对金额，这只是 Link 一个渠道，所以没法判断 agent 在整体网购里占多少。",
"links":[{"title":"Some shoppers let AI agents spend more than $10,000 on Black Friday, Stripe data shows","href":"https://the-decoder.com/some-shoppers-let-ai-agents-spend-more-than-10000-on-black-friday-stripe-data-shows/","site":"The Decoder","date":"2026-11-29"},{"title":"Ernie Tedeschi：Agentic data update（X 长文）","href":"https://x.com/ernietedeschi/status/2126761033972727947","site":"X","date":"2026-11-28"}],
"table":{"caption":"Link 钱包 agent 交易：黑色星期五 vs 对照日","source":"数字从 Ernie Tedeschi 原帖抄录（Stripe / Link 数据，仅相对值）","columns":["指标","变化","对照"],"rows":[["交易额","+36%","此前单日纪录（11 月 25 日）"],["交易笔数","+32%","此前单日纪录（11 月 25 日）"],["agent 支出","+95%","前一个周五（11 月 20 日）"],["购买次数","+71%","前一个周五"],["使用人数","+49%","前一周"],["过去 7 天支出","9 月 1 日水平的 99 倍","9 月 1 日"]],"align":["start","end","start"]}},
{"id":"business-rocket-shutdown","title":"印度 vibe-coding 创业公司 Rocket 宣布 12 月 31 日关停：去年 1,500 万美元种子轮，新一轮融资尽调被曝收入数字对不上",
"body":"TechCrunch 11 月 29 日报道，对标 Lovable、Replit 的印度 AI 创业公司 Rocket（前身 DhiWise）已邮件通知用户 12 月 31 日关停，并停止接受新购买。公司发言人称，联合创始人兼 CEO 在 9 月下旬突发严重疾病后，投资人取消了原定融资，当时只剩「几个月的跑道」。Rocket 去年由 Salesforce Ventures 领投 1,500 万美元种子轮，当时称用户超 40 万、ARR 450 万美元；Moneycontrol 上周报道，它以约 5 亿美元估值寻求 4,000–5,000 万美元融资时向投资人报的 ARR 约 6,000 万美元，尽调却显示只有个位数百万，Rocket 否认存在差异。vibe-coding 赛道头部集中，二线玩家的增长数字开始被尽调挤水分。",
"links":[{"title":"Rocket, an Indian rival to Lovable and Replit, is shutting down","href":"https://techcrunch.com/2026/11/29/rocket-an-indian-rival-to-lovable-and-replit-is-shutting-down/","site":"TechCrunch","date":"2026-11-29"}]}
]

politics=[
{"id":"politics-kim-china","title":"中联部宣布金正恩将对中国进行国事访问，日期未公布；若成行将是一年多来第三次习金会",
"body":"新华社 11 月 30 日电，中共中央对外联络部发言人宣布，应习近平邀请，朝鲜劳动党总书记、国务委员长金正恩将对中国进行国事访问，未公布具体日期；朝中社也称金正恩将「很快访问」中国。彭博社指出，金正恩与习近平今年 6 月在平壤举行过峰会，上个月金正恩到过丹东但未与习近平会面；两国近几个月恢复了首都之间的铁路和航空服务。本月早些时候金正恩派高级助手赴莫斯科见普京，此后普京在深圳与特朗普、习近平举行了三方峰会。这次访问是今天抖音热榜第 1（1211.3 万），后续看点是半岛议题是否进入中美俄互动。",
"links":[{"title":"朝鲜劳动党总书记、国务委员长金正恩将访华","href":"https://www.chinanews.com.cn/gn/2026/11-30/10739827.shtml","site":"中新网（新华社电）","date":"2026-11-30"},{"title":"北韓領導人金正恩將訪問中國 或與習近平舉行會晤","href":"https://hk.finance.yahoo.com/news/%E5%8C%97%E9%9F%93%E9%A0%98%E5%B0%8E%E4%BA%BA%E9%87%91%E6%AD%A3%E6%81%A9%E5%B0%87%E8%A8%AA%E5%95%8F%E4%B8%AD%E5%9C%8B-%E6%88%96%E8%88%87%E7%BF%92%E8%BF%91%E5%B9%B3%E8%88%89%E8%A1%8C%E6%9C%83%E6%99%A4-014147949.html","site":"彭博（Yahoo 财经转载）","date":"2026-11-30"}]},
{"id":"politics-spain-election","title":"西班牙大选：桑切斯认输，人民党 132 席 + Vox 52 席超过 176 席过半线，极右翼可能自佛朗哥以来首次进入中央政府",
"body":"西班牙 11 月 29 日提前大选，计票超过 99% 时人民党（PP）132 席、极右翼 Vox 52 席、执政的社会党 116 席，在 350 席众议院里右翼合计超过 176 席的过半线；投票率超过 78%，为数十年来最高。社会党首相佩德罗·桑切斯认输并称这是「悲伤的夜晚」，PP 领袖费霍感谢支持者并向 Vox 领袖阿巴斯卡尔致意。BBC 指出 PP 得票多了 100 多万却少了 5 席，关键变化是 Vox 增加 19 席、追平历史最好成绩。若 PP 与 Vox 组阁，欧元区大国中最后一位中左翼领导人下台，移民和住房政策会明显转向。",
"links":[{"title":"Spain election: PM Pedro Sánchez concedes election defeat with right-wing parties holding majority","href":"https://www.bbc.com/news/live/ck1ew0l2dj6dt","site":"BBC News","date":"2026-11-30"}],
"image":img("news-3","1200/675","大选之夜，披着西班牙国旗的人民党支持者在马德里街头欢呼","BBC 原文配图")},
{"id":"politics-pakistan-saudi","title":"巴基斯坦向沙特派兵协防胡塞武装袭击，是巴沙土《麦加联合宣言》后首次已知部署",
"body":"巴基斯坦军方 11 月 29 日声明，已派部队赴沙特，在现有防务合作安排下执行任务，「加强王国在新安全关切下的防御能力」；半岛电视台伊斯兰堡分社称兵力约 100 人，来自拉合尔军区，送行仪式由巴防长和沙特大使出席。今年夏天以来也门胡塞武装控制了大段红海沿岸，并直接袭击沙特、造成数十人死亡，分析人士视之为美以对伊朗战争的外溢。几天前巴、沙、土三国官员在伊斯兰堡开会，重申《麦加联合宣言》中「攻击一国即攻击全体」的条款。沙特联军随后宣布对也门 Ras Isa 港采取军事行动，红海航运风险继续上升。",
"links":[{"title":"Pakistan sends troops to Saudi Arabia to boost defences against Houthis","href":"https://www.aljazeera.com/news/2026/11/29/pakistan-sends-troops-to-saudi-arabia-to-boost-defences-against-houthis","site":"Al Jazeera","date":"2026-11-29"}],
"image":img("news-5","1280/852","巴基斯坦陆军赴沙特部队的送行仪式，官兵举拳欢呼","Al Jazeera 原文配图（ISPR）")},
{"id":"politics-swiss-arms","title":"瑞士公投以 54.3% 通过放宽军火出口：可向 36 个西方国家出口即使其处于冲突中，乌克兰仍被排除",
"body":"瑞士 11 月 29 日全民公投，以 54.3% 赞成通过修改《战争物资法》，放宽武器出口和再出口限制。按新规，瑞士可以向 36 个西方伙伴国出口武器，即使这些国家正处于武装冲突中；购买国再出口瑞士军火也不再需要事先获得伯尔尼批准，但政府保留在国家利益受损时阻止出口的权利，乌克兰仍不能直接或间接获得瑞士装备。支持方认为现行规定比同类国家更严、拖累本国军工；反对方收集了 5 万个签名发起公投，认为这会削弱中立和人道传统。同日公投还否决了用增值税为第 13 个月养老金筹资（55.2% 反对），并通过限制私人燃放高噪音烟花（59.8%）。",
"links":[{"title":"Swiss voters agree to loosen arms export rules","href":"https://www.swissinfo.ch/eng/swiss-democracy/swiss-voters-agree-to-loosen-arms-export-rules/92443538","site":"SWI swissinfo.ch","date":"2026-11-29"}],
"image":img("news-4","4096/2798","瑞士军工厂内，工人把弹药壳体放进纸箱","swissinfo 原文配图（Keystone / Urs Flueeler）")}
]

world=[
{"id":"world-shenzhou23","title":"神舟二十三号返回舱着陆，首位到访中国空间站的外籍航天员、巴基斯坦的齐尚·阿里随乘组返回",
"body":"神舟二十三号载人飞船返回舱 11 月 30 日 5 时 21 分（北京时间）在东风着陆场着陆，三名航天员身体状态良好。其中巴基斯坦籍载荷专家穆罕默德·齐尚·阿里 11 月 25 日乘神舟二十四号上站，是首位到访中国空间站的外籍航天员，在轨驻留五天；同机返回的张志远和香港首位载荷专家黎家盈在轨驻留 189 天。这条连同「巴基斯坦航天员顺利出舱」在今天抖音热榜分列多个前 10 位置。",
"links":[{"title":"神舟二十三号载人飞船返回舱成功着陆","href":"https://www.cmse.gov.cn/xwzx/202611/t20261130_57959.html","site":"中国载人航天官方网站","date":"2026-11-30"},{"title":"巴基斯坦航天员等三人乘神二十三号顺利返回地球","href":"https://www.zaobao.com.sg/news/china/story20261130-10077977","site":"联合早报","date":"2026-11-30"}],
"image":img("news-6","1023/682","身穿航天服的巴基斯坦航天员齐尚·阿里出舱后挥手致意","联合早报原文配图")}
]

videos=[
{"title":"「老板用 AI 裁掉 13 个程序员，然后呢？」——一个真实小公司的故事，和 vibe-coding 公司自己先倒下",
"detail":"切入点：Flask 作者 Armin Ronacher 11 月 28 日写了「Bob 的公司」：一个做汽车软件的小老板迷上 Claude 和 Codex 九个月后，把 16 名工程师裁到只剩 3 个，让他们审 AI 提交的 PR；Armin 的结论是，同一套工具也让外人更容易做出替代 Bob 的产品。同一天 TechCrunch 报道对标 Lovable 的 Rocket 关停。海外讨论依据：Armin 推文 244 赞、2.2 万浏览（X）；HN 等社区热度未核实。国内共鸣依据：小红书《AI裁员潮好像开始反噬了》4,023 赞 / 312 评论，高赞评论「如果你每天都用AI工作的话你就知道图里讲的百分之九十都是真的」3,442 赞、「用ai跑图，结果还需要我们原画过来“去ai味儿”」1,428 赞。戳中的痛点：打工人怕被 AI 替代，又发现 AI 产出要人兜底。和 AI 交叉：讲清 coding agent 真正替代的是哪类工作、留下的是哪类判断。你的视角：作为天天用 Claude Code / Codex 做科研的剑桥 CS 背景研究者，拿自己实验室的真实用法说明「review 比 write 更贵」。关键数字：16 人裁到 3 人；Rocket 种子轮 1,500 万美元、自报 ARR 约 6,000 万美元而尽调显示个位数百万；小红书笔记 4,023 赞。结构：1）用 Bob 的故事开场，念一句原文「engineers wake up to an avalanche of slop on Monday」2）反转：同一套工具也在让 Bob 的护城河消失 3）Rocket 关停：卖 AI 写代码的公司自己也没撑住 4）我在实验室怎么用 coding agent，哪些活它做得好、哪些还得人看 5）给打工人的三条建议：练审查、练定义问题、练领域知识。"},
{"title":"「AI 已经能破解你的银行密码了？」——RSA 传闻背后，真正该担心和不用担心的",
"detail":"切入点：最近 AI 在数学上接连传出大新闻，21 位密码学家组成的 CIRG 小组官网挂出「即将发布」的声明，X 上开始流传「某 AI 实验室破解了 RSA」；Signal 创始人 Moxie 发帖说他会对此感到惊讶。海外讨论依据：Moxie 帖 2,728 赞、286 转发、44.1 万浏览（X）；BitcoinNews 关于 CIRG 的质疑帖 39 赞、9,896 浏览。国内共鸣依据：AI Hot 热点榜「数学家警告AI或威胁RSA加密」+652 热度；抖音、小红书上的相关讨论国内讨论未核实。戳中的痛点：普通人对网银、支付和聊天记录安全的焦虑，以及「AI 什么都能做」的失控感。和 AI 交叉：解释 RSA 靠的是什么数学难题，「AI 证明猜想」和「找到大数分解快速算法」差多远，后量子密码已经在部署。你的视角：剑桥 CS 背景，能用 3 分钟讲清公钥加密，又能分辨「传闻」「论文」「已验证」三种信息等级。关键数字：21 位密码学家；Moxie 帖 44.1 万浏览；目前公开确认的破解为 0。结构：1）开场念传闻原话，再说目前没有任何实验室确认 2）一张图讲 RSA 为什么安全 3）AI 做数学到底做到了哪一步 4）真被攻破会发生什么、谁先动（CIRG 这类小组的作用）5）普通人现在该做的事：开双重验证、别信「AI 破解」诈骗话术。"},
{"title":"「我会是最后一个纯人类菲尔兹奖得主吗？」——AI 能证明定理之后，读博士还值不值",
"detail":"切入点：张小珺 11 月 30 日发布对 2026 年菲尔兹奖得主邓煜的 3 小时访谈，他说自己积极拥抱 AI 做数学，但「AI 可以帮人证明问题，却无法替人决定好奇什么」，对「与 Claude 合作找到黎曼猜想证明」的说法在出现人类可读版本前不评论。海外讨论依据：X 上「AI 让菲尔兹奖还有意义吗」类帖子互动很低（例如一条 4 赞、207 浏览），海外没有形成对应的大讨论，如实说明。国内共鸣依据：小红书推荐流里张小珺相关笔记《你是最后“纯人类”菲尔兹得主吗？恐怕是的》534 赞；搜索「应届生 找工作 焦虑」时《985应届博士生27秋招真实现状》5,342 赞，《很多大学生对现在找工作难度根本没概念》3.7 万赞，高赞评论「有时候我真的感觉整个环境都在逼着学生把腰弯的再低一点」4,170 赞。戳中的痛点：读研读博的人担心「花五年学的东西 AI 一年就会了」，就业又卷。和 AI 交叉：AI 在研究里替代的是执行，提问和品味仍稀缺。你的视角：你正在申请具身智能方向 PhD、在 NTU MMLab 做研究，可以讲自己为什么仍然选择读博、选题时如何避开「AI 很快能做完」的方向。关键数字：访谈 3 小时；博士秋招笔记 5,342 赞；求职焦虑笔记 3.7 万赞。结构：1）用邓煜那句「AI 无法替人决定好奇什么」开场 2）AI 现在在科研里真能做什么（我自己的实验室日常）3）哪些博士方向会被 AI 加速、哪些会被替代 4）我为什么还在申请 PhD、怎么挑题 5）给正在犹豫读研读博的人一个判断清单。"}
]

sources=sorted(set([
"https://arxiv.org/list/cs.RO/new","https://arxiv.org/list/cs.AI/new","https://arxiv.org/list/cs.LG/new","https://arxiv.org/list/cs.CV/new","https://arxiv.org/list/cs.RO/recent",
"https://huggingface.co/api/daily_papers?date=2026-11-26","https://huggingface.co/api/daily_papers?date=2026-11-27","https://huggingface.co/api/daily_papers?date=2026-11-30",
"https://arxiv.org/html/2410.24164","https://arxiv.org/abs/2410.24164","https://www.physicalintelligence.company/blog/pi0","https://github.com/Physical-Intelligence/openpi",
"https://arxiv.org/html/2611.33144","https://arxiv.org/abs/2611.33144","https://arxiv.org/html/2611.33769","https://arxiv.org/abs/2611.33769","https://arxiv.org/html/2611.34148",
"https://arxiv.org/html/2611.33925","https://arxiv.org/html/2611.28732","https://arxiv.org/html/2611.34778","https://arxiv.org/abs/2611.35690",
"https://aihot.news/","https://aihot.news/all",
"https://news.qq.com/rain/a/20261129A0BXZ400","https://finance.sina.com.cn/tech/digi/2026-11-29/doc-inkakuah4170944.shtml",
"https://www.prnewswire.com/news-releases/one-person-goes-fast-a-group-goes-far-engineai-wishes-to-build-a-global-ecosystem-on-its-worldwide-developer-conference-302952092.html",
"https://www.bjnews.com.cn/detail/1795928726129129.html","https://diamond.jp/articles/-/404535","https://dealsheetnews.com/news/spacex-and-tesla-discuss-all-stock-merger-wsj-reports/","https://www.ajupress.com/view/20261130072613459",
"https://www.douyin.com/hot","https://tophub.today/n/L4MdA5ldxD","https://www.xiaohongshu.com/explore",
"https://www.xiaohongshu.com/explore/6af1f050000000003402c5f4","https://www.xiaohongshu.com/explore/6a9d2e8b00000000110330a1",
"https://x.com/moxie/status/2127124315019903338","https://x.com/BitcoinNewsCom/status/2127080611592684011","https://x.com/mitsuhiko/status/2127108156601913700","https://x.com/ernietedeschi/status/2126761033972727947",
"https://lucumr.pocoo.org/2026/11/28/bob/",
"https://the-decoder.com/some-shoppers-let-ai-agents-spend-more-than-10000-on-black-friday-stripe-data-shows/","https://techcrunch.com/2026/11/29/rocket-an-indian-rival-to-lovable-and-replit-is-shutting-down/",
"https://www.chinanews.com.cn/gn/2026/11-30/10739827.shtml","https://hk.finance.yahoo.com/news/%E5%8C%97%E9%9F%93%E9%A0%98%E5%B0%8E%E4%BA%BA%E9%87%91%E6%AD%A3%E6%81%A9%E5%B0%87%E8%A8%AA%E5%95%8F%E4%B8%AD%E5%9C%8B-%E6%88%96%E8%88%87%E7%BF%92%E8%BF%91%E5%B9%B3%E8%88%89%E8%A1%8C%E6%9C%83%E6%99%A4-014147949.html",
"https://www.bbc.com/news/live/ck1ew0l2dj6dt","https://www.aljazeera.com/news/2026/11/29/pakistan-sends-troops-to-saudi-arabia-to-boost-defences-against-houthis",
"https://www.swissinfo.ch/eng/swiss-democracy/swiss-voters-agree-to-loosen-arms-export-rules/92443538",
"https://www.cmse.gov.cn/xwzx/202611/t20261130_57959.html","https://www.zaobao.com.sg/news/china/story20261130-10077977",
"https://vme0522.github.io/PyRUA-Dex/","https://lzrbit.github.io/FailPoint_X/"]))

data={
"issueDate":"2026-11-30","dateLabel":"2026年11月30日（星期一）","weekday":"星期一","timezone":"新加坡时间（Asia/Singapore，UTC+8）",
"window":"新闻覆盖新加坡时间 11 月 29 日上午 10:30 至 11 月 30 日上午 10:30，入选条目都点开了原始报道或官方发布，aihot.news 只作线索。论文部分：11 月 30 日约 10:40 抓取时 arXiv cs.RO/new 仍是「Thursday, 26 November 2026」批次（感恩节后停发，周末无新列表；cs.RO 89 篇新投稿、20 篇交叉列表），这一批前几天已写过 18 篇，今天从剩余论文和 cs.AI/LG/CV 交叉列表、HF Daily Papers（11 月 26、27、30 日）里按三层筛选补 3 篇，均读了 arXiv HTML 全文。精读不受时间窗口限制。平台热榜：抖音热榜约 10:35–10:50 由浏览器读取；小红书网页版无热榜，用 tophub.today 聚合页补充（约 11:20）；X 互动数为读取时数值。",
"focus":"今日精读 π0：VLA 的默认骨架从哪里来；新论文三篇都站在 π0.5 / flow-matching VLA 上——coding agent 写的冻结程序超过所有 VLA、人类接管后训练的恢复与遗忘、免训练优化 flow 采样步。",
"cover":img("paper-1b","2027/1140","π0 总览图：跨本体机器人数据与互联网预训练 VLM 组成 VLA，可零样本执行、专门后训练或高效微调","arXiv:2410.24164 Figure 1"),
"highlights":[
 {"lead":"1","title":"精读 π0：3B VLM + 300M flow matching action expert，定下今天 VLA 的默认骨架","detail":"10,000 小时、7 种机器人、68 个任务预训练；50 Hz action chunk；on-board 推理 73 ms。回头看：10 步均匀积分不是最优，后训练会遗忘。","meta":"arXiv:2410.24164","target":"paper-pi0"},
 {"lead":"2","title":"PyRUA-Dex：coding agent 写出的冻结 Python 程序，Bench2Dex 72.9 分超过所有 VLA 和触觉策略","detail":"不用示教；Full 通道 61.5%，同一模型在线操控 1× 预算只有 26.2%；真机能弹琴写字，但没有真机统计。","meta":"arXiv:2611.33144","target":"paper-pyrua"},
 {"lead":"3","title":"NTU FailPoint-X：人类接管数据让 π0.5 恢复成功率 +29.4 pp，原任务成功率却 −30.0 pp","detail":"预先登记的严格对照；IQL 没有额外收益。做 VLA 后训练要把恢复和保持一起报。","meta":"arXiv:2611.33769","target":"paper-failpointx"},
 {"lead":"4","title":"众擎发布人形 loco-manipulation VLA Awaken-HI，称用 5 万小时人体全身动作预训练，并将开源 BFM 权重","detail":"90% 成功率未给测试细节；优必选 Walker S3 同日发布，端侧 2070 TOPS 跑 VLA。","meta":"PR Newswire / 澎湃","target":"labs-engineai-awaken"}],
"callout":"和你最相关：π0 精读 + FailPoint-X（同在 NTU）+ GYS 三篇连起来看，是一条完整的「flow-matching VLA 怎么训、怎么后训练、怎么推理」链路；众擎 Awaken-HI 若真开源，是少见的人形 loco-manipulation VLA 基线，值得第一时间测。",
"papersIntro":"今天 arXiv 没有新批次（仍是 11 月 26 日批），从该批剩余论文和 HF Daily Papers 里按三层筛选，只有 3 篇过线：都和 VLA 的训练、后训练或推理直接相关。精读选 π0，正好是这三篇的共同起点。被筛掉的包括只在单一仿真上小幅提升、没有真机的 world model 变体，以及标题吸引但缺少可证伪论断的 agent 框架。",
"papersNote":"今天的 3 篇都来自 11 月 26 日批次的剩余论文；人形 WBC / loco-manipulation 方向本批已在前几天写完，没有更多过线的新论文。",
"papers":[pi0,pyrua,fpx,gys],
"labs":labs,"industry":industry,"platforms":platforms,"business":business,"politics":politics,"world":world,"videos":videos,"sources":sources}
json.dump(data,open('/workspace/daily-brief-design/data/2026-11-30.json','w'),ensure_ascii=False,indent=1)
print('ok')
