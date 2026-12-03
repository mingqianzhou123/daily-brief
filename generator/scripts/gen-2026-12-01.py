import json
def img(slot,ratio,alt,credit): return {"src":"asset:"+slot,"ratio":ratio,"alt":alt,"credit":credit}
AX='https://arxiv.org/'

dp={
"id":"paper-dp","deepRead":True,"short":"Diffusion Policy",
"title":"Diffusion Policy: Visuomotor Policy Learning via Action Diffusion",
"orgs":"Columbia University、Toyota Research Institute、MIT（Cheng Chi、Siyuan Feng、Yilun Du、Zhenjia Xu、Eric Cousineau、Benjamin Burchfiel、Shuran Song）· RSS 2023，IJRR 扩展版（arXiv v5）",
"claim":"他们证明了：把视觉运动策略写成「以观测为条件、对整段未来动作做去噪扩散」的生成模型，在 4 个基准的 15 个任务上全面超过当时最强的行为克隆方法（平均提升 46.9%），并在真机 Push-T、倒酱、双臂打蛋器等任务上稳定工作。",
"delta":"当时最强的前作是 LSTM-GMM（robomimic 里的 BC-RNN，用高斯混合表达多峰）、IBC（Implicit BC，2021，用能量模型）和 BET（Behavior Transformer，2022，把动作聚类成离散 token 再回归残差）。Diffusion Policy 的新意是方法层面的：用 DDPM 直接建模连续动作序列的分布，并配上三件工程关键——预测一段动作块、receding horizon 执行、FiLM 视觉条件（另有 time-series diffusion transformer）。我的判断：属于「新方法」，不是靠规模；同一套超参在多数任务上开箱即用（Sec. 3.3），这点比单项分数更有分量。",
"mechanism":"关键 insight 是「学分数函数而不是学动作值」：扩散模型学的是动作分布的梯度场，天然能表达多峰（Push-T 里从左或从右绕过去都可以），又不用像 IBC 那样在训练时估计难算的归一化常数，所以训练稳定。再把一次输出扩成一整段动作并只执行前几步，动作在时间上自洽，还能吞掉示教里的停顿；论文的消融显示 action horizon 大于 1 有帮助、过长又会变慢（Fig. 5 附近讨论），且位置控制明显好于速度控制（Sec. 4.5）。",
"evidence":{
 "mainResult":"Table 6（真机 Push-T，每个方法 20 个 episode、相同初始条件）：端到端训练的 Diffusion Policy IoU 0.80、成功率 0.95，接近人类示教的 0.84 / 1.00；LSTM-GMM（位置控制）0.24 / 0.20，IBC 0.14 / 0.00。Table 1、Table 2（robomimic + Push-T 仿真，3 个 seed × 50 个初始条件）：在 Square、Transport、ToolHang 这类高精度任务上领先最明显。双臂任务：打蛋器 55%、铺垫子 75%、叠衬衫 75%（各 20 次，Sec. 6.4–6.6）。",
 "baselines":"仿真基线 LSTM-GMM、IBC、BET 都用各自最好的动作空间（基线用速度控制、Diffusion Policy 用位置控制，Sec. 5.1 明说），并报告 max 与最后 10 个 checkpoint 平均两种口径，比较诚实。真机只和 LSTM-GMM、IBC 比，没有和同期的 ACT（2023）正面对比，这是当时最强的对手之一。",
 "metrics":"仿真用成功率（Push-T 用目标覆盖率）；真机 Push-T 用 IoU、成功率和完成时长三项，能同时测到「推得准」和「不磨蹭」。但真机每个设置只 20 次，单任务置信区间较宽；也都是单任务、单本体，测不到语言条件或跨本体泛化。"
},
"gap":"论文的 claim 是「更好的 visuomotor policy 表示」，证据集中在单任务、几十到几百条示教的设定里：没有语言条件、没有多任务共享、没有跨本体，所以它证明的是「小数据单任务 BC 的上限被抬高」，而不是「能 scale」。推理代价也被轻描淡写：真机靠 DDIM 把 100 步训练压到 10 步推理才有约 0.1 s 延迟（Sec. 4.4），高频全身控制下这仍然偏慢。另外，CNN 版本在动作快速变化时会过度平滑（Sec. 3.3），作者自己也承认需要换 transformer 版本。",
"relevance":"你做人形 loco-manipulation 时，上层 VLA 的 action head（π0 的 flow matching expert、GR00T 的 DiT）都是 Diffusion Policy 这条线的后代；今天 IMPEL 和 RL 单层那两篇，改的恰好就是这个 action head 的条件信号和可训练容量，先吃透这篇再看它们会顺很多。",
"whyConsensus":"一是问题抓得准：它把行为克隆里最棘手的「动作多峰」用一个训练稳定的生成模型解决了，而且一套超参跨 15 个任务开箱即用；二是证据跨度大，仿真、真机、刚体和流体（倒酱、抹酱）、单臂和双臂都有，失败模式写得清楚；三是代码、数据和真机细节全部开源（real-stanford/diffusion_policy），后来的人可以直接复现和改。动作块 + receding horizon 这个组合几乎成了操作策略的默认写法。",
"followups":"直接继承的有：UMI（Chi 等，2024，手持夹爪采数据 + Diffusion Policy）、3D Diffusion Policy（DP3，2024，换成点云条件）、ALOHA Unleashed（Google DeepMind，2024，扩散策略做双臂灵巧任务）；在大模型这边，Octo（2024）用扩散头输出动作，π0（2024）把它换成 flow matching action expert 接在 VLM 上，GR00T N1 系列用 DiT 做 action head，今天 IMPEL（GR00T N1.7 之上）和单层 RL（π0.5 的 action expert）都在这个骨架上改。[以上谱系为本简报整理，非 Diffusion Policy 论文所列]",
"inHindsight":"现在回头看有三处过时：一是迭代去噪太慢，后来 flow matching、consistency 类方法把步数压到个位数甚至一步；二是它本身不带语义，靠单任务示教，泛化要靠后来接上的 VLM 预训练才解决；三是「位置控制优于速度控制」的结论是在机械臂末端位姿控制下得出的，到人形全身控制时，动作空间往往是关节目标或 motion token（比如 SONIC），这个结论不能直接搬。评测规模（每设置 20 次）按今天的标准也偏小。",
"body":"把机器人策略当成「给整段未来动作去噪」的扩散模型来学：能表达同一场景下多种合理做法，训练又稳定。15 个任务平均比最强前作高 46.9%，真机 Push-T 成功率 95%，接近人类示教。它定下了「预测动作块 + 只执行前几步」的写法，π0、GR00T 的 action head 都是它的后代；缺点是推理慢、不带语言、只证明了小数据单任务。",
"tags":["VLA","benchmark","dexterous"],
"image":img("paper-1","2035/555","Diffusion Policy 总览：输入最近 To 步观测，输出 Ta 步动作；CNN 版用 FiLM 条件，Transformer 版用交叉注意力","arXiv:2303.04137 Figure 2"),
"images":[img("paper-1","2035/555","Diffusion Policy 总览（CNN 与 Transformer 两种去噪网络）","arXiv:2303.04137 Figure 2"),
          img("paper-1b","1445/344","三种策略表示对比：显式回归、隐式能量模型、扩散策略","arXiv:2303.04137 Figure 1"),
          img("paper-5","755/394","真机倒酱与抹酱任务：舀酱、移到披萨饼中心、倒出、螺旋抹开","arXiv:2303.04137 Figure 10")],
"table":{"caption":"Table 6 节选：真机 Push-T（每个方法 20 个 episode）","source":"数字从论文原文抄录（arXiv:2303.04137 Table 6）","columns":["方法","IoU","成功率","时长 (s)"],
 "rows":[["人类示教","0.84","1.00","20.3"],["IBC（pos）","0.14","0.00","56.3"],["LSTM-GMM（pos）","0.24","0.20","47.3"],["Diffusion Policy（T-E2E）","0.53","0.65","57.5"],["Diffusion Policy（R3M 预训练）","0.66","0.80","31.7"],["Diffusion Policy（CNN E2E）","0.80","0.95","22.9"]],"align":["start","end","end","end"]},
"chart":{"caption":"真机 Push-T 成功率（Table 6）","bars":[{"label":"IBC","value":0.0,"display":"0.00"},{"label":"LSTM-GMM","value":0.20,"display":"0.20"},{"label":"DP R3M","value":0.80,"display":"0.80"},{"label":"DP E2E","value":0.95,"display":"0.95"},{"label":"人类","value":1.0,"display":"1.00"}],"emphasis":3},
"video":{"title":"Diffusion Policy 项目页：Push-T、翻杯、倒酱等真机演示视频","href":"https://diffusion-policy.cs.columbia.edu/","site":"diffusion-policy.cs.columbia.edu","caption":"含无剪辑的真机演示与扰动恢复片段"},
"links":[{"title":"arXiv:2303.04137 摘要","href":AX+"abs/2303.04137","site":"arXiv"},{"title":"HTML 全文（v5）","href":AX+"html/2303.04137","site":"arXiv"},{"title":"项目页","href":"https://diffusion-policy.cs.columbia.edu/","site":"Columbia"},{"title":"代码 real-stanford/diffusion_policy","href":"https://github.com/real-stanford/diffusion_policy","site":"GitHub"}]
}

impel={
"id":"paper-impel","pick":True,"short":"IMPEL",
"title":"Predicting Body-Part Engagement for Humanoid Loco-Manipulation",
"orgs":"西安交通大学 人机混合增强智能全国重点实验室 / 人工智能与机器人研究所（Xinzhe Chen 等，通讯作者 Xingyu Chen、Xuguang Lan）· arXiv 2026-11-27",
"whyPicked":"Insight（「哪个身体部位此刻该动」作为显式中间监督）+ 证据扎实（对比 GR00T N1.7、Ψ0、π0.5、DreamZero，同数据同预算对照，G1 真机 8 任务各 20 次盲评）+ 正中人形 loco-manipulation VLA。",
"claim":"他们做到了：在 GR00T N1.7 上加一个预测「身体部位参与度」（躯干、手臂、手腕、手、底盘五通道）的 forecaster，并把它的隐表示作为 action head 的先验，SIMPLE 8 个仿真任务平均成功率 74.3%（最强基线 Ψ0 为 69.3%），Unitree G1 上 8 个真机任务 69.4%（GR00T N1.7 为 55.0%、Ψ0 为 53.8%）。",
"delta":"最强前作是 Ψ0 和 GR00T N1.7（2026，人形基础模型，用 latent motion action 和更大规模预训练），以及 WAM 代表 DreamZero；它们都让 action head 直接从视觉语言特征生成全身动作，「什么时候哪个部位该参与」只是隐含的。IMPEL 新在监督信号：从普通遥操作数据里，把各部位指令锚定到之后的事件（下一次手接触、底盘停下）来反推参与度，不需要人工标注或外部模型。我的判断：属于「新方法」（新的中间监督），不是靠更大模型。",
"mechanism":"关键 insight 是：全身动作维度高，但「此刻谁在动、动多大劲」是一个低维、有结构的变量，先把它预测出来，action head 就不必自己从高维动作里猜协调关系。消融支持这一点（Fig. 4、Sec. 5.3）：同架构但不做参与度监督的变体在 4 个消融任务上 71.4%、8 个任务 69.4%，IMPEL 分别为 80.3%、74.3%；推理时去掉这条通路 IMPEL 掉到 33.6%，说明 action head 真的依赖它；换成指令速度、任务进度、未来状态等 6 种替代监督只有 68.1%–70.7%。",
"evidence":{
 "mainResult":"Table 1（8 个 SIMPLE 任务 × 3 个随机化等级，3 个 seed、每等级 80 episode）：IMPEL 平均 74.3%，Ψ0 69.3%，GR00T N1.7 68.5%，DreamZero 60.7%，π0.5 52.9%，且每个随机化等级都最高。Table 4（真机，每模型每任务 20 次）：IMPEL 69.4%，GR00T N1.7 55.0%，Ψ0 53.8%；8 个任务里 7 个最高，物体随机摆放时 L2/L3/L4 为 45.0%/50.0%/85.0%，其他模型最高 35.0%/30.0%/60.0%。",
 "baselines":"基线够强也较公平：GR00T N1.7 用同样数据和训练预算、同样冻结 VLM 微调；Ψ0 按官方配方；另含 π0.5 和 DreamZero。IMPEL 多了 306M 参数（3.45B vs 3.14B），但作者用「同架构无参与度监督」的变体做了容量对照（69.4% vs 74.3%），真机上该变体 53.1%，与基线持平。真机没有带上 DreamZero。",
 "metrics":"任务成功率直接对应 claim；另用 Table 2 检查 forecaster 读出与执行动作反推的参与度相关性（中位数 0.92，手腕最低 0.75），说明中间表示确实在跟踪参与度。真机试验由不知道是哪个模型的人复位和判定，减少偏差。"
},
"gap":"仿真上比最强基线只高 5.0 个点，而各模型标准差在 ±2 左右、单任务波动更大，增益是真实的但不算巨大；真机每任务 20 次，单任务数字的置信区间很宽，8 个任务合计才更可信。参与度恢复依赖 SONIC 遥操作的指令结构（躯干姿态、手腕速度、底盘速度这类可锚定目标的命令），换成关节级遥操作或人类视频数据时能否照搬，论文没有验证。任务以取放、搬运、开炉门为主，没有强接触或动态任务。",
"relevance":"和你的方向几乎重合：G1 + SONIC 全身控制器 + GR00T 类 VLA，是现在人形 loco-manipulation 的主流栈；参与度监督可以从你已有的遥操作数据里零标注算出来，加在任何 action head 前面，是成本很低、值得在自己数据上复现的改动。",
"body":"人形做取放、搬运时，躯干、手臂、手腕、手和底盘各有各的节奏，但现有 VLA 让 action head 自己去猜。IMPEL 先预测「每个部位此刻参与多少」，再用它指导出动作；参与度从遥操作数据里自动反推，不用标注。仿真 74.3% 超过 Ψ0、GR00T N1.7、DreamZero，G1 真机 69.4% 比最好的基线高 14.4 个点。",
"tags":["humanoid","loco-manipulation","VLA","WBC"],
"image":img("paper-2","1937/709","IMPEL 方法总览：(a) 从遥操作数据中把各部位目标锚定到之后的事件，恢复参与度；(b) forecaster 预测参与度，其隐表示经交叉注意力引导 action head","arXiv:2611.37025 Figure 2"),
"images":[img("paper-2","1937/709","IMPEL 方法总览","arXiv:2611.37025 Figure 2"),
          img("paper-2b","1938/776","Unitree G1 真机任务：5 个 loco-manipulation（L1–L5）和 3 个站立操作（S1–S3），每个任务 4 个关键帧","arXiv:2611.37025 Figure 7"),
          img("paper-6","1937/648","左：VLA 与 WAM 直接出全身动作；中：IMPEL 先预测身体部位参与度；右：仿真与真机总体成功率","arXiv:2611.37025 Figure 1")],
"table":{"caption":"Table 1 节选：SIMPLE 8 个任务平均成功率（%），3 个 seed 的均值","source":"数字从论文原文抄录（arXiv:2611.37025 Table 1），± 为 seed 间标准差","columns":["模型","Avg","DR0","DR1","DR2"],
 "rows":[["π0.5","52.9 ±2.1","58.3","57.5","42.9"],["DreamZero","60.7 ±0.9","63.3","66.7","52.1"],["GR00T N1.7","68.5 ±3.4","75.8","71.3","58.3"],["Ψ0","69.3 ±2.3","80.4","73.8","53.8"],["IMPEL","74.3 ±2.1","82.9","75.8","64.2"]],"align":["start","end","end","end","end"]},
"chart":{"caption":"G1 真机 8 任务总体成功率（%，正文 Sec. 5.5 / Table 4）","bars":[{"label":"Ψ0","value":53.8,"display":"53.8"},{"label":"GR00T N1.7","value":55.0,"display":"55.0"},{"label":"IMPEL","value":69.4,"display":"69.4"}],"emphasis":2},
"video":{"title":"IMPEL 项目页：G1 真机与仿真任务视频","href":"https://impel-humanoid.github.io/","site":"impel-humanoid.github.io","caption":"含总览视频和逐任务演示"},
"links":[{"title":"arXiv:2611.37025 摘要","href":AX+"abs/2611.37025","site":"arXiv"},{"title":"HTML 全文","href":AX+"html/2611.37025","site":"arXiv"},{"title":"项目页","href":"https://impel-humanoid.github.io/","site":"GitHub Pages"}]
}

rl1={
"id":"paper-rl1layer","short":"单层 RL",
"title":"Reinforcement Learning for VLAs Requires Updating Only a Single Layer",
"orgs":"北京大学（Yueru Jia、Shanghang Zhang）、Stanford（Perry Dong、Dorsa Sadigh、Chelsea Finn）· arXiv 2026-11-27",
"whyPicked":"Insight（一个反直觉的诊断：在线 RL 只需动 π0.5 action expert 的一层）+ 证据扎实（逐层扫 36 层 × 3 seed、跨 MolmoAct2 和 GR00T-N1.6、Franka 真机 3 任务各 30 次）+ 来源可信（Chelsea Finn、Dorsa Sadigh）+ 方法极简可复用。",
"claim":"他们证明了：在 EXPO-FT 在线 RL 框架里，只训练 π0.5 action expert 中靠后的一个 transformer block（约 23.60M 参数，占全量可训练参数的 0.98%），在 5 个 LIBERO-90 任务上的最终成功率与全量微调相当，在 3 个 Franka 真机精密任务上都做到 30/30。",
"delta":"最相关的前作是「Finetuning VLAs requires fewer layers than you think」（2026，只研究行为克隆）和 Low-Rank VLA RL（2026，分析 PPO 更新的低秩结构）；常用对照是 Knowledge Insulation（冻结 VLM、训整个 action expert）和全量 LoRA。新在设定：在线 off-policy RL 里训练分布随策略不断变化，作者从训练一开始就只放开一层，系统地逐层扫描。我的判断：这是新设定下的诊断型发现，不是新方法。",
"mechanism":"关键 insight 是：在线 RL 微调要的是对动作生成的一个小幅「方向修正」，而不是重学表征；改一个靠后的 action expert 层，就能通过注意力把下游冻结层的计算一起带偏。Fig. 6 显示单层更新后，下游冻结层对动作 token 的注意力上升、对语言 token 的注意力下降，模式与全量微调相似；Fig. 7 显示只训注意力、只训 FFN 或只训 AdaRMS，在 Task 28 上最终成功率都在 99.11%–99.78%。",
"evidence":{
 "mainResult":"Fig. 3（5 个 LIBERO-90 任务，初始成功率 40%–60%，3 seed × 每 checkpoint 50 episode）：AE L14 与 Full FT 最终成功率相当，在 Task 2、28、29 上更高；L13–L16 都有竞争力；Task 79 上 action expert 各层为 88.00%–95.33%，Gemma 各层为 48.67%–92.89%。Tab. 1（真机，每任务 30 次）：SFT 平均 53.33%，DSRL 77.78%，RL Token 82.22%，Full FT 和单层 AE L14 都是 100.00%。",
 "baselines":"仿真里 Full FT、KI、All LoRA 都在同一 EXPO-FT 框架、同一初始 checkpoint 下跑，公平；真机加了两个冻结 VLA 的强基线 DSRL 和 RL Token。缺的是 PPO/GRPO 类在线 RL 框架下的对照，结论目前只在 EXPO-FT（有 edit policy 和 critic 帮忙）里成立；真机所用的 L14 是根据仿真结果挑的。",
 "metrics":"LIBERO 用最后 3 个 checkpoint 的平均成功率，避免挑峰值；真机为无人干预的独立评测。指标测的是「能否达到全量微调的效果」，正好对应 claim；但论文说测了更新时间和显存，正文里我没找到具体省了多少，算力收益只能从参数占比（0.98%）推断。"
},
"gap":"所有任务都是「把已有能力打磨好」：仿真选的是初始成功率 40%–60% 的任务，真机先用 10–20 条示教 SFT 再 RL，并允许人类接管纠正。单层是否足够学会全新技能、适应新本体或大的分布偏移，论文没有测。层位置也要扫：Gemma 层对选哪层很敏感，换模型时仍要先搜一遍。改进中有多少来自 edit policy 和 critic，Fig. 5 的 VLA-alone 曲线给了部分回答，但在 Task 29、60 上仍低于完整系统。",
"relevance":"对人形 VLA 的真机后训练很实用：GR00T-N1.6 已在论文里验证，只放开 action expert 一层意味着显存、通信和优化器状态都小一个量级，在机器人旁边的工作站上做在线 RL 变得可行；你可以先在自己的 loco-manipulation 任务上扫 action head 后几层。",
"body":"大家默认 VLA 做在线强化学习得全量微调，这篇逐层扫了 π0.5 的 36 层：只放开 action expert 靠后的一层（不到 1% 参数），效果就和全量微调差不多。真机三个精密任务（夹剪刀、拧螺丝、用美工刀开箱）都 30/30，冻结 VLA 的方法只有 78%–82%。原因之一是改一层就能让下游冻结层的注意力跟着重新分配。",
"tags":["VLA","RL"],
"image":img("paper-4","2950/790","单层 VLA 适配总览：(a) EXPO-FT 在线 RL 中 VLA、edit policy、critic 的关系；(b) 只训练 Gemma 或 action expert 中的一个 block；(c) block 内部模块","arXiv:2611.37735 Figure 2（PDF 原图裁切）"),
"table":{"caption":"Tab. 1：Franka 真机三任务成功次数（每任务 30 次）","source":"数字从论文原文抄录（arXiv:2611.37735 Tab. 1）","columns":["方法","剪刀","螺丝","开箱","平均 (%)"],
 "rows":[["SFT","14/30","21/30","13/30","53.33"],["DSRL","23/30","25/30","22/30","77.78"],["RL Token","21/30","29/30","24/30","82.22"],["Full FT（EXPO-FT）","30/30","30/30","30/30","100.00"],["单层 AE L14","30/30","30/30","30/30","100.00"]],"align":["start","end","end","end","end"]},
"links":[{"title":"arXiv:2611.37735 摘要","href":AX+"abs/2611.37735","site":"arXiv"},{"title":"PDF 全文（无 HTML 版）","href":AX+"pdf/2611.37735","site":"arXiv"}]
}

psonic={
"id":"paper-psonic","short":"Perceptive SONIC",
"title":"Perceptive SONIC: Terrain-Aware Residual Adaptation of a Frozen Behavior Foundation Model",
"orgs":"南方科技大学（Zhiyun Lin）、OPPO 研究院（Zikun Zhuang、Ming Lei 为实习期间完成）、山东大学 · arXiv 2026-11-27",
"whyPicked":"证据扎实（G1 真机 120 次试验、30 分钟户外连续运行、逐项消融）+ 可复用（冻结现成 SONIC，只加残差，不需要配对数据）+ Insight（把接触意图和落脚实现分开）；另外它自己的消融暴露出一个值得讨论的反常点。",
"claim":"他们做到了：不改动、不重训 NVIDIA 的人形行为基础模型 SONIC，只学一个随地形变化的关节动作残差，仿真全片段成功率从 58.1% 提到 91.6%（分布外地形 43.2% → 85.8%），Unitree G1 上 120 次试验成功 117 次。",
"delta":"最强前作是 Perceptive BFM（2026）：它要合成「原始动作 / 适配地形动作」的配对参考，再训一个 blind teacher 后蒸馏；另一个自然对照是直接微调 BFM。Perceptive SONIC 新在：冻结 BFM，只学残差，不需要配对数据，也不额外训跟踪先验。我的判断：属于「新方法 / 新用法」（BFM 的适配器），工程价值大于理论新意。",
"mechanism":"关键 insight 是把「接触意图」和「接触实现」分开：参考动作规定哪只脚何时该着地（意图要保留），但落在哪、抬多高要按地形改（实现可以变）。于是用参考接触标注监督支撑期、惩罚错时或多余的触地，用沿未来脚路径的 swept clearance 奖励抬脚。消融支持（Table I、II）：去掉 swept clearance，合规触地率从 70.88% 降到 60.97%；去掉 cross-attention，多余触地明显增加。",
"evidence":{
 "mainResult":"Table 1（原文编号 Table I）：SONIC 成功率 58.055%，深度学生 91.623%，特权教师 91.526%。Table III：平地成功率和关节误差基本不变（SONIC 95.31% / 26.86 mm，学生 95.26% / 26.96 mm）；直接微调 SONIC 解码器成功率 92.85% 但平地误差升到 30.01 mm。Table IV：真机 120 次成功 117 次（Planner 驱动 60/60，VR 遥操作 57/60），另有 30 分钟户外连续运行、14 次上下台阶无摔倒。",
 "baselines":"仿真里唯一的外部基线是原版 SONIC，没有和 Perceptive BFM 等感知型跟踪方法正面比较，其余都是自己的消融；真机只报了自己的学生策略，没有给 SONIC 在同样台阶上的对照次数。基线偏少是这篇最大的短板。",
 "metrics":"成功率定义为全片段不发生严重失败，另有触地支撑率、合规触地率、打滑速度和局部关节误差，能同时测「过得去」和「动作没变形」，对口 claim。"
},
"gap":"它自己的消融里有个反常点：把深度输入全置零的「盲学生」成功率 90.216%，只比深度学生低 1.41 个点（Table I）；无碰撞成功的代理指标是 28.06% 对 22.54%。也就是说，仿真里大部分提升来自特权教师和残差训练本身，深度感知带来的增益有限，标题里的 perceptive 在成功率上支撑偏弱。真机的台阶和障碍都是预先布置的已知场景，没有和原版 SONIC 做同场对照。",
"relevance":"如果你的人形栈用 SONIC 或类似 BFM 做下层控制，这是一个「不重训底座、外挂残差加地形能力」的现成模板；同样思路也可以用在 loco-manipulation 上，比如给冻结 BFM 加接触物体时的残差，而不是重训整个跟踪器。",
"body":"SONIC 这类人形行为基础模型平地上动作很好，但参考动作不知道前面有台阶。这篇冻结 SONIC，只外挂一个看地形的动作残差，仿真成功率从 58.1% 提到 91.6%，G1 真机 120 次成功 117 次，平地动作质量基本不变。值得留意的是：去掉深度输入的盲学生也有 90.2%，感知本身贡献不大。",
"tags":["humanoid","WBC","motion tracking","sim2real"],
"image":img("paper-3","1884/734","Perceptive SONIC 框架：(a) 共享冻结的 SONIC；(b) 特权教师与深度学生，在线蒸馏残差动作和空间 token；(c) 学生残差叠加到 SONIC 动作上","arXiv:2611.35752 Figure 2"),
"images":[img("paper-3","1884/734","Perceptive SONIC 框架","arXiv:2611.35752 Figure 2"),
          img("paper-7","2642/1327","G1 真机：SONIC Planner 驱动上下石阶、木台阶，VR 遥操作走草地、室内楼梯和石阶","arXiv:2611.35752 Figure 1")],
"table":{"caption":"Table I 节选：全片段仿真表现","source":"数字从论文原文抄录（arXiv:2611.35752 Table I）","columns":["策略","成功率 (%)","严重失败 (%)","合规触地 (%)","打滑 (m/s)"],
 "rows":[["SONIC","58.055","40.298","63.93","0.09887"],["特权教师","91.526","4.601","70.88","0.05007"],["深度学生","91.623","4.548","70.40","0.04984"],["盲学生（深度置零）","90.216","5.449","67.74","0.05013"],["教师 w/o swept clearance","90.982","4.663","60.97","0.05097"]],"align":["start","end","end","end","end"]},
"video":{"title":"Perceptive SONIC 项目页：G1 石阶、室内楼梯、草地演示","href":"https://perceptive-sonic.github.io/","site":"perceptive-sonic.github.io","caption":"含 Planner 驱动与 VR 遥操作两种输入"},
"links":[{"title":"arXiv:2611.35752 摘要","href":AX+"abs/2611.35752","site":"arXiv"},{"title":"HTML 全文","href":AX+"html/2611.35752","site":"arXiv"},{"title":"项目页","href":"https://perceptive-sonic.github.io/","site":"GitHub Pages"}]
}

labs=[
{"id":"labs-embo-cortex","title":"Embo 发布 35B 人形「大脑」Cortex：单模型 40 多项家务、成功率随训练算力呈幂律，跨 400 倍算力成立",
 "body":"Embo 由 Dreamer 系列作者 Danijar Hafner 创办，11 月 23 日刚宣布 a16z 领投的 1.1 亿美元种子轮；11 月 30 日发布第一个模型 Cortex。官方称 Cortex 是 35B dense 的统一多模态 transformer，从零用互联网视频预训练、再用自家人形机队数据后训练，云端 30 Hz 推理，输出位姿交给一个始终负责平衡的 System 0 控制器。单模型覆盖 40 多项任务（开柜子、装洗碗机、拿冰箱里的瓶子等），多数任务每小时完成 100 次以上（含失败耗时），部分任务最高每小时 700 次且全部成功；40 多个任务的平均成功率随训练 FLOPs 呈幂律，跨 400 倍算力区间成立。官方只给了演示视频和曲线，没有逐任务成功率表，测试也都在自家实验场景 [评测细节未披露]。对你：这是「视频预训练 + 人形长程操作」第一次公开宣称任务成功率的 scaling law，上层大模型 + 下层平衡控制器的分工和 VLA + WBC 很像，值得对照看。",
 "links":[{"title":"Introducing Cortex","href":"https://embo.com/cortex","site":"Embo 官网","date":"2026-11-30"},{"title":"Introducing Embo","href":"https://embo.com/introducing-embo","site":"Embo 官网","date":"2026-11-23"},{"title":"Investing in Embo","href":"https://a16z.com/announcement/investing-in-embo/","site":"a16z","date":"2026-11-23"}],
 "image":img("news-1","1200/600","Embo 编号 03 的人形机器人用双臂从冰箱里取出一瓶水","Embo 官网 Cortex 发布页配图"),
 "images":[img("news-1","1200/600","Embo 人形从冰箱取瓶子","Embo 官网 Cortex 发布页配图"),img("news-2","1920/1080","Embo 人形在白色测试厨房中走向冰箱和柜子（长程洗碗任务视频封面）","Embo 官网视频封面")],
 "video":{"title":"Cortex 官方演示：洗碗、掸灰、取冰箱物品与扰动恢复（官方称无剪辑、全自主）","href":"https://embo.com/cortex","site":"embo.com"}},
{"id":"labs-stepfun-step5","title":"阶跃星辰发布旗舰模型 Step 5：1M 上下文、原生图文视频输入，称输出 token 比 Preview 少约 38%",
 "body":"阶跃星辰 12 月 1 日上线 Step 5 正式版，开放平台文档写明它面向 Agentic Work，上下文窗口 1M tokens、最大输出 64K，原生支持文本、图片和视频输入，推理强度从 low 到 max 五档，并兼容 Anthropic Messages 与 OpenAI Responses 两种调用格式。科创板日报（经同花顺 7×24 转载）称，Step 5 在 Artificial Analysis 综合智能指数上得 40 分，在已知参数规模低于万亿的参评模型中排第一；完成整套评测的输出 token 总量比 Preview 少约 38%，单任务加权平均 API 成本降 36%。这些排名和成本数字来自厂商与媒体转述，我没有在 Artificial Analysis 页面上逐项核对 [待核实]。对你：国产 agent 模型在「省 token」上卷，是做 AI 资讯口播时可以讲的一个具体角度。",
 "links":[{"title":"Step 5 - StepFun 开放平台文档中心","href":"https://platform.stepfun.com/docs/zh/guides/models/step-5","site":"阶跃星辰开放平台","date":"2026-12-01"},{"title":"阶跃星辰发布新一代旗舰基座模型Step 5","href":"https://stock.10jqka.com.cn/20261201/c682391865.shtml","site":"同花顺（转科创板日报）","date":"2026-12-01"}]},
{"id":"labs-metr-uplift","title":"METR 小样本随机对照：Fable 5 让开发者在固定研究任务上提速约 1.8 倍，但置信区间跨过 1",
 "body":"METR 一直在做「AI 让研究员快了多少」的测量，11 月 30 日发布一则试点研究笔记。17 名开发者被随机分配使用 Fable 5 或 Opus 4.6，在 8 小时有效工作时间内优化 RE-Bench 里一个微调脚本的运行时间。结果：用 Fable 5 的人机协作组大约 4.4 小时就达到 Opus 4.6 组 8 小时的水平，即约 1.8 倍提速（95% 置信区间 0.98–3.7 倍）；纯自动 agent 在低预算时更划算，计入人工工资后，人机协作要花到约 1,100 美元（Opus 4.6）和 2,100 美元（Fable 5）才追上纯 agent 的最终表现。METR 自己承认任务更像软件工程而非前沿研究、参与者不是 ML 专家、样本很小。对你：这是少见的「随机分组测 AI 科研提速」方法，用来讲「AI 帮科研到底帮了多少」比厂商宣传可靠。",
 "links":[{"title":"Measuring AI Uplift on a Fixed Research Task","href":"https://metr.org/notes/2026-11-30-measuring-ai-uplift-on-a-fixed-research-task/","site":"METR","date":"2026-11-30"}]}
]

industry=[
{"id":"industry-mofcom-legged","title":"商务部、海关总署对部分腿式机器人实施出口管制，12 月 29 日起施行：整机看重量、速度、跳跃等阈值，软件与技术覆盖所有腿式机器人",
 "body":"商务部、海关总署 11 月 30 日发布 2026 年第 63 号公告，把部分腿式机器人及相关一体化关节、软件、技术列入两用物项出口管制，出口须向商务部申请许可。整机部分只管足式和轮足机器人，满足重量、极端温度、电台或卫星通讯、速度、续航、跳跃、攀越任一阈值即受管（见下表）；公告明确「不能拼接成受管物项的单足或双足机器人」不在整机管制范围。但软件（机器人操作系统、虚拟仿真系统、云-边-端协同平台、数据采集与模型训练系统）和技术（灵巧手、运动与作业控制、任务决策、多机协同等 10 项）写的是「专门设计用于所有类型的腿式机器人」，其中运动与作业控制技术对基础研究豁免。商务部发言人称相关物项可用于侦察、排爆等军事领域，符合规定的申请会批准。对你：人形本体大多不在整机清单里，但仿真、数据采集和训练系统、灵巧手技术的跨境合作和交付可能要走许可 [猜测：实际影响取决于许可审批尺度]，在新加坡采购国产四足或和国内公司合作时值得留意。",
 "links":[{"title":"商务部 海关总署公告2026年第63号 公布对部分腿式机器人相关物项实施出口管制的决定","href":"https://www.mofcom.gov.cn/zwgk/zcfb/art/2026/art_15dd5d4a7e144c8ebbe2ce80f446d05f.html","site":"商务部","date":"2026-11-30"},{"title":"商务部新闻发言人就对部分腿式机器人相关物项实施出口管制答记者问","href":"https://www.mofcom.gov.cn/syxwfb/art/2026/art_08f0172b6a7d492eb6fd8c6bdaaf8581.html","site":"商务部","date":"2026-11-30"},{"title":"我国对部分腿式机器人相关物项实施出口管制","href":"https://www.news.cn/20261130/9c259456485e4ff2abd54755ebc220fc/c.html","site":"新华网","date":"2026-11-30"}],
 "table":{"caption":"整机管制阈值（满足任一项即受管）","source":"原文抄录自商务部 海关总署公告 2026 年第 63 号","columns":["指标","足式机器人 2B905.a.1","轮足机器人 2B905.a.2"],
  "rows":[["设备总重","含电池 ≥80 kg 或不含电池 ≥65 kg","含电池 ≥80 kg 或不含电池 ≥65 kg"],["工作温度","≥55℃ 或 ≤-30℃ 稳定工作","≥55℃ 或 ≤-30℃ 稳定工作"],["通讯","具备电台或卫星通讯","具备电台或卫星通讯"],["最大运动速度","≥20 km/h","≥25 km/h"],["最大续航距离","≥15 km","≥25 km"],["最大跳跃长度","≥60 cm","≥100 cm"],["最大攀越高度","≥30 cm","≥80 cm"]],"align":["start","start","start"]}},
{"id":"industry-pace-frontier","title":"Amodei 提五条 AI 立法原则、Anthropic 把下一代模型预训练推迟至少六周；几小时后 OpenAI 提「随安全进展放宽的智能上限」",
 "body":"Anthropic CEO Dario Amodei 11 月 30 日发表《We Must Pace the Frontier, Part 2》，提出前沿 AI 立法五原则：风险评估、政府或持牌第三方测试审计、拥有类员工权限的嵌入式评估员、防止完全递归自我改进的「限速」、按能力阈值限速前沿。他同时披露 Anthropic 已把下一代模型预训练从 11 月推迟到 1 月（至少六周），新前沿模型训练完成后头 14 天不用于提升未来模型能力的研究，内部已修复 18,000 多个安全问题，并称此举不是因为发生了安全事件。几小时后，Sam Altman 和 Greg Brockman 发文提出两条原则：对超级智能相对人类的能力设「随安全进展而放宽」的上限，跨过每个能力阈值前须证明有足够防护，并主张用 perplexity 配合其他评测作为阈值依据、第一道门槛看可监控性。TechCrunch 指出，OpenAI 的版本没有提政府角色，也没有执行机制。对你：两家头部实验室同一天公开谈「放慢」，是做 AI 资讯口播的大题目；对研究者来说，「RSI 等待期」和「可监控性门槛」可能会变成行业通用说法。",
 "links":[{"title":"We Must Pace the Frontier, Part 2","href":"https://darioamodei.com/post/we-must-pace-the-frontier-part-2","site":"darioamodei.com","date":"2026-11-30"},{"title":"People must remain in control of the future","href":"https://openai.com/index/people-must-remain-in-control-of-the-future","site":"OpenAI","date":"2026-11-30"},{"title":"OpenAI echoes Anthropic's call to pace AI, minus the details","href":"https://techcrunch.com/2026/11/30/openai-echoes-anthropics-call-to-pace-ai-minus-the-details/","site":"TechCrunch","date":"2026-11-30"}],
 "image":img("news-3","2000/1000","文章题图：Dario Amodei，We Must Pace the Frontier, Part 2","darioamodei.com 文章分享图"),
 "images":[img("news-3","2000/1000","Amodei 文章题图","darioamodei.com 文章分享图"),img("news-4","1600/900","OpenAI 文章题图：People must remain in control of the future","OpenAI 官网文章分享图")],
 "table":{"caption":"两份提案对照","source":"据两篇原文整理","columns":["","Anthropic（Amodei）","OpenAI（Altman、Brockman）"],
  "rows":[["核心主张","五条立法原则，要求写进法律","两条行业共同标准原则"],["政府角色","政府或持牌第三方测试，可阻止发布与内部训练","原文未提"],["能力尺度","按能力阈值阻断；欢迎 OpenAI 的 perplexity 指标","perplexity 配合其他评测；第一道门槛看可监控性"],["自愿行动","预训练推迟至少六周（11 月 → 1 月）；新模型头 14 天不用于能力研究","9 月曾暂停最强模型的训练与评测；将公布 perplexity 进展"]],"align":["start","start","start"]}}
]

business=[
{"id":"business-grokbuild","title":"SpaceX 把 Cursor 并入 Grok Build：从零重写，Agents Window 称响应快 3 倍，第三方模型照常可用",
 "body":"SpaceX 今年 8 月 14 日完成对 Cursor 的收购，按隐含股权估值 600 亿美元；11 月 30 日宣布把 Cursor 和自家 AI 编程产品统一为 Grok Build 品牌。Business Insider 援引官方视频，前 Cursor 工程负责人 Andrew Milich 说团队「不只是改名」，而是以性能为重点从零重写；重新设计的 Agents Window 称响应快 3 倍，11 月 30 日起开放 beta。Cursor 标志保留，进行中的会话、云端 agents 和 Anthropic、Google 等第三方模型都照常可用，Projects 改为多人协作。对你：你日常用的 AI 编程工具在改名重写，短期留意兼容性；「模型厂商吞下 IDE」也是做 AI 产业口播的一个线索。",
 "links":[{"title":"SpaceX rebrands Cursor as Grok Build in its push to own AI coding","href":"https://www.businessinsider.com/spacex-rebrands-cursor-as-grokbuild-push-to-own-ai-coding-2026-11","site":"Business Insider","date":"2026-11-30"}],
 "image":img("news-5","1200/600","Cursor 联合创始人 Michael Truell 在 HumanX 大会台上发言","Business Insider 原文配图（Big Event Media/Getty Images）")},
{"id":"business-apple-siri-news","title":"Apple 与 AP、BBC、CNN、卫报、华盛顿邮报等签约，把新闻内容接进 Siri AI 回答并附来源链接",
 "body":"在多家 AI 公司被新闻机构起诉之际，Apple 11 月 30 日宣布与一批新闻机构达成商业合作，把它们的历史和实时报道接进 Siri AI 的通用知识回答。首批包括 Associated Press、BBC、CNN、The Guardian、The Washington Post、The Atlantic、Axios、Condé Nast 等，以及 USA TODAY 旗下地方报纸，回答会附上引用来源链接，用户可以点回出版方平台。TechCrunch 称条款未披露，The Information 报道出版方从一个收入池中分成。对你：这是「AI 引用付费给内容方」的又一个样本，作为自媒体作者，可以关注这类分成模式会不会延伸到个人创作者。",
 "links":[{"title":"Apple partnerships expand access to news content in Siri AI responses","href":"https://www.apple.com/newsroom/2026/11/apple-partnerships-expand-access-to-news-content-in-siri-ai-responses/","site":"Apple Newsroom","date":"2026-11-30"},{"title":"Apple strikes deals with news publishers to make Siri AI more useful","href":"https://techcrunch.com/2026/11/30/apple-strikes-deals-with-news-publishers-to-make-siri-ai-more-useful/","site":"TechCrunch","date":"2026-11-30"}],
 "image":img("news-9","1200/648","iOS 上的 Siri 界面配图","TechCrunch 原文配图")}
]

platforms=[
{"id":"platforms-douyin","title":"抖音热榜：前 50 只有一条 AI 词条——第 35「全网爆火AI短剧工作流全公开」771.2 万；第 4「2026年最后一个月来了」1109.7 万",
 "body":"12 月 1 日约 10:31（新加坡时间）由浏览器代理读取的抖音热榜前 50 里，和 AI 直接相关的只有第 35 名「全网爆火AI短剧工作流全公开」，热度 771.2 万，对应视频 4.2 万赞、1,842 收藏、1,463 转发，最高赞评论是「感觉难的已经不是制作了，而是有没有好的故事」（632 赞）。科技类仍是航天：第 2「摄影师拍到神舟返回绝美画面」1123.4 万、第 19「3名航天员平安抵达北京」793.3 万；时政有第 17「孙志洋任武汉市委书记」821.4 万、第 18「金正恩将访华」821.3 万。年末情绪很明显：第 4「2026年最后一个月来了」1109.7 万、第 12「晒晒我的年度宝藏好物」918.3 万、第 44「拆我的年度视频观看排行盲盒」769.4 万。第 1–3 名是奖牌图标，名次按页面顺序推断。",
 "links":[{"title":"抖音热榜","href":"https://www.douyin.com/hot","site":"抖音","date":"2026-12-01"},{"title":"全网爆火AI短剧工作流全公开（@像素妹坨View）","href":"https://www.douyin.com/hot?modal_id=7713225536576055635","site":"抖音","date":"2026-12-01"}],
 "table":{"caption":"与 AI、科技、年末情绪相关的热榜条目（约 10:31 SGT）","source":"浏览器代理读取抖音热榜原始数据","columns":["排名","词条","热度"],
  "rows":[["2","摄影师拍到神舟返回绝美画面","1123.4万"],["4","2026年最后一个月来了","1109.7万"],["12","晒晒我的年度宝藏好物","918.3万"],["13","北京海淀守护一老一小网上冲浪","900.9万"],["18","金正恩将访华","821.3万"],["19","3名航天员平安抵达北京","793.3万"],["35","全网爆火AI短剧工作流全公开","771.2万"],["44","拆我的年度视频观看排行盲盒","769.4万"]],"align":["end","start","end"]}},
{"id":"platforms-xhs","title":"小红书：网页版仍读不到带热度的热搜；「猜你想搜」出现「智元机器人公司现状」，最高赞相关笔记吐槽加班 320 赞、119 评论",
 "body":"浏览器代理在已登录的小红书网页版点开搜索框，只有「历史记录」和「猜你想搜」，没有带排名和热度的热搜榜；tophub 聚合页的小红书榜最新快照停在 2026-06-07，已不可用。「猜你想搜」6 条里有两条和 AI、学习相关：「智元机器人公司现状」和「mbzuai是什么学校」。前者搜索结果里点赞最高的笔记是《在智元机器人，我连当“赛博牛马”都不配》，320 赞、112 收藏、119 评论；高赞评论有「劳动法呢？」，作者回复称「周末是默认调休的……才一年会结算一下加班费」。这说明具身公司的工作强度已经是求职圈话题，但热度有限，也没有海外对应讨论。",
 "links":[{"title":"在智元机器人，我连当“赛博牛马”都不配","href":"https://www.xiaohongshu.com/explore/6b083b38000000002c00e474","site":"小红书","date":"2026-12-01"},{"title":"小红书网页版","href":"https://www.xiaohongshu.com/explore","site":"小红书","date":"2026-12-01"}]},
{"id":"platforms-x","title":"X：Altman「ChatGPT 四周岁」帖 1.6 万赞、76.9 万浏览；「AI 微短剧」教程帖在英文圈刷屏",
 "body":"11 月 30 日是 ChatGPT 上线四周年，Sam Altman 引用 2022 年的发布帖写道「AI 从这个笨拙的预览版走了惊人的远……但接下来四年我会更有保留，必须设一些限制」，读取时 16,118 赞、1,286 转发、1,264 回复、769,146 浏览。英文圈的 AI 创作者在刷「AI microdrama」：字节 Dreamina 推出 Drama Studio（自称首个 AI 短剧 agent）后，一条「用 AI 短剧印钞」的教程帖 165 赞、33,367 浏览，另一条作品帖 358 赞、11,920 浏览；也有人吐槽角色脸逐集变样是最大难题。B 站今天没有读取，热度未核实。",
 "links":[{"title":"Sam Altman：ChatGPT launched 4 years ago today","href":"https://x.com/sama/status/2127481816756216165","site":"X","date":"2026-11-30"},{"title":"How to print money with AI short drama（@nrqa__）","href":"https://x.com/nrqa__/status/2126683202479866093","site":"X","date":"2026-11-28"},{"title":"AI microdrama 作品帖（@Rosey_watson）","href":"https://x.com/Rosey_watson/status/2127371981448229063","site":"X","date":"2026-11-30"}]}
]

politics=[
{"id":"politics-us-china-advisory","title":"美国国务院、国土安全部和 USTR 联合发布对华商业风险警示，点名中国国务院六项新法令",
 "body":"美国国务院、国土安全部和美国贸易代表办公室 11 月 30 日联合发布「中国商业风险警示」，称中国国务院今年起发布的六项法令（第 834、835、837、839、841、842 号）扩大了北京处罚「遵守美国法律」的企业、干预供应链分散、限制技术和资本外流的权力，「不是常规监管变化」。警示列举的风险包括资产查封冻结、对高管及家属的出入境限制、半导体设计知识产权强制许可等，并称 5 月和 8 月中国已援引第 835 号令禁止配合欧盟对中国企业的调查。CNBC 指出这份警示罕见，而特朗普近期一直强调与习近平的良好关系；没有宣布新的政策措施，只建议企业重新评估在华敞口。影响：中美在出口管制和反制工具上正在对等加码，和同日中国对腿式机器人的出口管制放在一起看，跨境科研合作、设备采购的合规成本都在上升。",
 "links":[{"title":"United States Warns of Heightened Risks for American Businesses Operating in or Doing Business with China","href":"https://www.state.gov/releases/office-of-the-spokesman/2026/11/united-states-warns-of-heightened-risks-for-american-businesses-operating-in-china/","site":"美国国务院","date":"2026-11-30"},{"title":"U.S. warns new Chinese rules pose 'heightened risks' for businesses","href":"https://www.cnbc.com/2026/11/30/trump-china-business-risks-nvidia.html","site":"CNBC","date":"2026-11-30"}],
 "image":img("news-6","1920/1080","交错排列的美国国旗与中国国旗","CNBC 原文配图（Getty Images）")},
{"id":"politics-gaza-isf","title":"以色列安全内阁批准国际稳定部队试点进入加沙，唯一任务是解除哈马斯武装；外长称首批来自摩洛哥和乌干达",
 "body":"根据 2025 年 10 月生效的特朗普加沙和平计划和联合国安理会第 2803 号决议，加沙应部署一支多国「国际稳定部队」（ISF）。以色列安全内阁 11 月 29 日晚批准 ISF 试点进入加沙，总理办公室称其「只有一个明确任务：解除哈马斯武装」，并重申在哈马斯解除武装前不会开始重建；国家安全部长本-格维尔是唯一反对票。以色列外长萨尔 30 日称首批部队来自摩洛哥和乌干达，当地媒体报道部署预计不早于 2027 年初；哈马斯回应称解除武装应与以军撤出和停止攻击挂钩。影响：这是停火一年多后多国部队首次获准落地，但以色列此前在 7 月批准后又冻结过一次，能否真正执行仍不确定。",
 "links":[{"title":"Israel OKs pilot deployment of Gaza stabilization force","href":"https://www3.nhk.or.jp/nhkworld/news/20261201de84040/","site":"NHK WORLD-JAPAN","date":"2026-12-01"},{"title":"Israel approves pilot entry of foreign forces into Gaza to disarm Hamas","href":"https://www.aljazeera.com/news/2026/11/30/israel-approves-pilot-entry-of-foreign-force-in-gaza-for-disarming-hamas","site":"Al Jazeera","date":"2026-11-30"}],
 "image":img("news-7","1920/1080","加沙地带被摧毁的建筑废墟旁聚集的人群","NHK WORLD-JAPAN 原文配图")},
{"id":"politics-kim-china","title":"金正恩 11 月 30 日晚乘专列离开平壤，启程对中国进行国事访问，李雪主、崔善姬等随行",
 "body":"中联部 11 月 30 日宣布金正恩将应习近平邀请对中国进行国事访问，外交部发言人郭嘉昆随后介绍，访问期间两国领导人将举行会谈，习近平将举行欢迎仪式和欢迎宴会。据中新社 12 月 1 日援引朝中社消息，金正恩已于 11 月 30 日晚乘专列离开平壤；随行有夫人李雪主、劳动党中央政治局常委赵甬元、外务相崔善姬等。抖音热榜上「金正恩将访华」排第 18（821.3 万）。影响：外界关注此访与习近平随后预期在 G20 与特朗普会面的时间衔接，以及中朝在半岛问题上的协调 [猜测：会谈议题官方尚未公布]。",
 "links":[{"title":"金正恩乘专列启程访华，李雪主及多位官员随行","href":"https://www.thepaper.cn/newsDetail_forward_34597524","site":"澎湃新闻","date":"2026-12-01"},{"title":"现场｜金正恩乘专列离开平壤，启程访问中国","href":"https://www.thepaper.cn/newsDetail_forward_34597689","site":"澎湃新闻","date":"2026-12-01"}],
 "image":img("news-8","1035/582","金正恩与李雪主在平壤站专列旁与送行官员握手","澎湃新闻原文配图")}
]

videos=[
{"title":"「AI 短剧工作流全公开」上了抖音热榜：一个人做短剧真的能赚钱吗？难的到底是技术还是故事",
 "detail":"切入点：抖音热榜第 35「全网爆火AI短剧工作流全公开」热度 771.2 万，对应视频 4.2 万赞、1,463 转发；同一周英文圈在刷「AI microdrama」，字节 Dreamina 推出号称首个 AI 短剧 agent 的 Drama Studio。热点来源与海外依据：X 上「How to print money with AI short drama」教程帖 165 赞、33,367 浏览（x.com/nrqa__/status/2126683202479866093），作品帖 358 赞、11,920 浏览（x.com/Rosey_watson/status/2127371981448229063）；ThinkChina 帖子转述中国网络视听协会数据称 2026 年一季度约 12.8 万部微短剧中 95% 用 AI 制作 [二手转述，未核对原始报告]。评论区在吵什么：最高赞评论「感觉难的已经不是制作了，而是有没有好的故事」（632 赞），另一条「所以说不是人的技术好，而是即梦的功劳」；X 上有人抱怨角色的脸每集都在变。戳中的痛点：普通人想靠 AI 副业赚钱，又怕被割韭菜；做内容的人担心被替代。和 AI 交叉：拆开工作流，讲清哪些环节 AI 已经能做（分镜、配音、角色）、哪些还卡着（角色一致性、叙事）。你的视角：作为天天跑生成模型和训练流程的剑桥 CS 研究者，可以从「一致性为什么难」讲到模型原理，不只讲工具。关键数字：771.2 万热度；4.2 万赞；95%（二手）；教程帖 33,367 浏览。结构：1）开场放一段 AI 短剧，问观众猜不猜得出是 AI 2）热榜和海外同时火的证据 3）拆工作流：剧本、角色、分镜、配音、剪辑各用什么 4）卡点：角色一致性和故事，为什么模型做不好 5）结论：工具门槛在降，稀缺的是讲故事和判断，给想做副业的人三条实话。"},
{"title":"ChatGPT 四岁了，2026 只剩最后一个月：AI 这四年到底改变了你什么？连 Altman 都说「接下来要设限」",
 "detail":"切入点：11 月 30 日是 ChatGPT 上线四周年，正好撞上抖音热榜第 4「2026年最后一个月来了」（1109.7 万）和第 44「拆我的年度视频观看排行盲盒」（769.4 万）的年末复盘情绪。热点来源与海外依据：Altman 的四周年帖 16,118 赞、1,286 转发、1,264 回复、769,146 浏览（x.com/sama/status/2127481816756216165），原话「接下来四年我会更有保留，必须设一些限制，确保人类保持控制」；他 2022 年那条发布帖 131,259 赞。国内共鸣：热榜热度如上；相关评论区原话未核实（国内讨论未核实）。戳中的痛点：生活和工作被改变的切身感受、对未来的不确定、焦虑和好奇。和 AI 交叉：用「四年前 vs 现在」对比做一次面向大众的 AI 年度复盘。你的视角：四年前你还在读书，现在在 NTU 做具身智能、天天用 AI 写代码做实验，可以讲自己工作流的真实变化，以及为什么 AI 走进物理世界比走进聊天框慢得多。关键数字：四年；Altman 帖 76.9 万浏览；发布帖 13.1 万赞；热榜 1109.7 万。结构：1）开场：四年前那条只有一句话的发布帖 2）我自己四年里被改变的三件事（学习、写代码、做研究）3）观众的四年：搜索、写作、找工作 4）反转：连做 AI 的人都开始说要设限，为什么 5）邀请观众在评论区写下「AI 改变我的一件事」，做成年终合集。"}
]

sources=[
"https://aihot.news/","https://arxiv.org/list/cs.RO/new","https://arxiv.org/list/cs.AI/new","https://arxiv.org/list/cs.LG/new","https://arxiv.org/list/cs.CV/new",
"https://arxiv.org/abs/2303.04137","https://arxiv.org/html/2303.04137","https://diffusion-policy.cs.columbia.edu/","https://github.com/real-stanford/diffusion_policy",
"https://arxiv.org/abs/2611.37025","https://arxiv.org/html/2611.37025","https://impel-humanoid.github.io/",
"https://arxiv.org/abs/2611.37735","https://arxiv.org/pdf/2611.37735",
"https://arxiv.org/abs/2611.35752","https://arxiv.org/html/2611.35752","https://perceptive-sonic.github.io/",
"https://arxiv.org/html/2611.35328",
"https://embo.com/cortex","https://embo.com/introducing-embo","https://a16z.com/announcement/investing-in-embo/",
"https://platform.stepfun.com/docs/zh/guides/models/step-5","https://stock.10jqka.com.cn/20261201/c682391865.shtml",
"https://metr.org/notes/2026-11-30-measuring-ai-uplift-on-a-fixed-research-task/",
"https://www.mofcom.gov.cn/zwgk/zcfb/art/2026/art_15dd5d4a7e144c8ebbe2ce80f446d05f.html","https://www.mofcom.gov.cn/syxwfb/art/2026/art_08f0172b6a7d492eb6fd8c6bdaaf8581.html","https://www.news.cn/20261130/9c259456485e4ff2abd54755ebc220fc/c.html",
"https://darioamodei.com/post/we-must-pace-the-frontier-part-2","https://openai.com/index/people-must-remain-in-control-of-the-future","https://techcrunch.com/2026/11/30/openai-echoes-anthropics-call-to-pace-ai-minus-the-details/",
"https://www.businessinsider.com/spacex-rebrands-cursor-as-grokbuild-push-to-own-ai-coding-2026-11",
"https://www.apple.com/newsroom/2026/11/apple-partnerships-expand-access-to-news-content-in-siri-ai-responses/","https://techcrunch.com/2026/11/30/apple-strikes-deals-with-news-publishers-to-make-siri-ai-more-useful/",
"https://www.douyin.com/hot","https://www.douyin.com/hot?modal_id=7713225536576055635","https://www.xiaohongshu.com/explore","https://www.xiaohongshu.com/explore/6b083b38000000002c00e474",
"https://x.com/sama/status/2127481816756216165","https://x.com/nrqa__/status/2126683202479866093","https://x.com/Rosey_watson/status/2127371981448229063",
"https://www.state.gov/releases/office-of-the-spokesman/2026/11/united-states-warns-of-heightened-risks-for-american-businesses-operating-in-china/","https://www.cnbc.com/2026/11/30/trump-china-business-risks-nvidia.html",
"https://www3.nhk.or.jp/nhkworld/news/20261201de84040/","https://www.aljazeera.com/news/2026/11/30/israel-approves-pilot-entry-of-foreign-force-in-gaza-for-disarming-hamas",
"https://www.thepaper.cn/newsDetail_forward_34597524","https://www.thepaper.cn/newsDetail_forward_34597689"
]

brief={
"issueDate":"2026-12-01","dateLabel":"2026年12月1日（星期二）","weekday":"星期二","timezone":"新加坡时间（Asia/Singapore，UTC+8）",
"window":"新闻覆盖新加坡时间 11 月 30 日上午 10:30 至 12 月 1 日上午约 10:50，入选条目都点开了原始报道或官方发布，aihot.news 只作线索。论文部分：12 月 1 日约 10:32 抓取 arXiv cs.RO/AI/LG/CV 的 new 列表，最新为「Monday, 30 November 2026」批次（cs.RO 143 篇新投稿、34 篇交叉列表），此前几天均未写过这一批；按三层筛选出 3 篇，分别读了 arXiv HTML 全文或 PDF（单层 RL 一篇无 HTML 版，读 PDF）。精读不受时间窗口限制。平台热榜：抖音热榜与小红书由另一个浏览器代理约 10:31 读取（小红书网页版无热搜榜）；X 互动数为约 10:40 读取时数值；B 站今天未读取。短视频选题只出 2 个：抖音热榜里能和 AI 自然交叉的大众话题只有这两个，「智元机器人加班」一类具身话题没有海外对应，按规则不收。",
"focus":"今日精读 Diffusion Policy：今天 VLA action head 的源头；新论文三篇全是人形与 VLA——IMPEL 让 VLA 先预测「哪个身体部位该动」，单层 RL 证明在线 RL 只需改 action expert 一层，Perceptive SONIC 给冻结的 SONIC 外挂地形残差。",
"cover":img("news-2","1920/1080","Embo 人形机器人在白色测试厨房中走向冰箱和柜子","Embo 官网 Cortex 发布页视频封面"),
"highlights":[
 {"lead":"1","title":"精读 Diffusion Policy：把策略写成「给整段动作去噪」，15 个任务平均比最强前作高 46.9%","detail":"真机 Push-T 成功率 0.95，接近人类示教；动作块 + receding horizon 成了默认写法，π0、GR00T 的 action head 都是它的后代。","meta":"arXiv:2303.04137","target":"paper-dp"},
 {"lead":"2","title":"IMPEL：让人形 VLA 先预测「哪个身体部位此刻该动」，G1 真机 69.4%，比 GR00T N1.7 高 14.4 个点","detail":"参与度从遥操作数据零标注反推；仿真 74.3% 超过 Ψ0、DreamZero；去掉参与度通路掉到 33.6%。","meta":"arXiv:2611.37025","target":"paper-impel"},
 {"lead":"3","title":"Stanford + 北大：VLA 在线 RL 只改 π0.5 action expert 的一层（0.98% 参数），真机三任务 30/30","detail":"与全量微调持平，冻结 VLA 的 DSRL、RL Token 只有 77.78%、82.22%。","meta":"arXiv:2611.37735","target":"paper-rl1layer"},
 {"lead":"4","title":"中国对部分腿式机器人实施出口管制，12 月 29 日施行：软件、灵巧手、运动控制技术覆盖所有腿式机器人","detail":"整机只管足式和轮足，双足不在整机清单；运动与作业控制技术对基础研究豁免。","meta":"商务部公告 2026 年第 63 号","target":"industry-mofcom-legged"}
],
"callout":"和你最相关：IMPEL 和 Perceptive SONIC 用的都是 G1 + SONIC 这套栈，一个在上层 VLA 加「部位参与度」监督，一个在下层给冻结 BFM 加地形残差，正好拼成一套人形 loco-manipulation 的改进清单；单层 RL 告诉你真机后训练可以只动 action head 一层。另外，腿式机器人出口管制把仿真、数据采集与训练系统也列进去了，跨境合作要留意。",
"papersIntro":"今天 arXiv 有新批次（11 月 30 日，cs.RO 143 篇新投稿），人形和 VLA 方向论文很多，按三层筛选只留 3 篇：都有真机、强基线和能隔离关键因素的消融。精读选 Diffusion Policy，它正是今天三篇论文所改的 action head 的源头。被筛掉的包括只在单一仿真上小幅提升的 WAM 变体、没有真机的数据生成管线，以及 CMU 的 VIRGO（思路好，但真机只给了 80%、100% 这类成功率，没写试验次数）。",
"papers":[dp,impel,rl1,psonic],
"labs":labs,"industry":industry,"platforms":platforms,"business":business,"politics":politics,"world":[],"videos":videos,"sources":sources
}
json.dump(brief,open('/workspace/daily-brief-design/data/2026-12-01.json','w'),ensure_ascii=False,indent=1)
print('ok')
