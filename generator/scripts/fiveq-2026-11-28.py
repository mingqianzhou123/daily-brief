# 把 2026-11-28 的 6 篇论文按「五问」写入 data/2026-11-28.json（来源：逐篇重读 arXiv HTML 全文）
import json, shutil
P = "data/2026-11-28.json"
import os
if not os.path.exists("data/2026-11-28.before-5q.json"): shutil.copy(P, "data/2026-11-28.before-5q.json")
d = json.load(open(P))
Q = {}

Q["paper-aglr"] = dict(
 claim="他们做到了：在 Unitree G1 专用的动作 latent 上，用一次前向的 Attribute Residual Adapter，按「肢体伸展、躯干朝向、root 轨迹」这类几何目标改动作，同时保留没被指定的部分；缓存 latent 后编辑一段 500 帧动作只要 9.1 ms。",
 delta="对比的最强前作：可控生成是 ProjFlow（CVPR'26）和 MaskControl（ICCV'25），编辑是 TRACE（reference projection，保护的关节直接投影不动）、OmniME（扩散编辑）以及 DNO / RG-DNO（测试时优化）。新在哪：不是新问题，而是新设定加新方法的组合。设定上，直接在 G1 自己的 VAE latent 里编辑，用 part-level 的数值几何接口（limb extent、torso orientation、root）代替语言或关节级目标；方法上，把测试时优化或迭代采样摊销成一次 residual 预测。我的判断：工程价值明确，但本质是把已有的「源动作约束下编辑」范式搬到 G1 并提速，没有新的能力边界。",
 mechanism="关键 insight：编辑 = 在已经合理的动作 latent 上加一个小残差，而不是重新生成。Adapter 以 base latent 为条件、只预测加性修正，并用保护掩码明确告诉它哪些属性和关节坐标不许动，所以「满足目标」和「保留源动作」是两项分开的监督。消融支撑这一点：去掉 base latent 条件，生成 ASR 从 80.34% 掉到 21.81%；去掉两项 preservation 监督，NAD 从 0.0584 涨到 0.6637，编辑成功率 ASR_c^a 掉到 7.79%（Table 4）。",
 evidence=dict(
  mainResult="Table 2（可控生成，HumanML3D-G1 测试集 3,766 条）：AGLR 的 TAE 0.0740、ASR 80.34%，次优的 ProjFlow 是 0.1192 / 73.66%；延迟 90.09 ms，ProjFlow 要 13,638.80 ms。Table 3（编辑）：保留约束下的成功率 ASR_c^a 76.81%、ASR_c^j 77.28%，次优 TRACE 是 63.80% / 65.64%；端到端 13.15 ms。注意 Table 3 里目标误差 TAE 不是最优：RG-DNO 0.1008，AGLR 0.1431。",
  baselines="可控生成 6 个（OmniControl、TLControl、MotionLCM、MaskControl、SFControl、ProjFlow）和编辑 5 个（TRACE、OmniME、DNO、RG-DNO、ScaleMoGen）都是作者在 HumanML3D-G1 上重训，并改成同一个 RPR39 表示加 WGAR 目标接口，不是官方权重。名单新、够强，TRACE 对保留这一项尤其强；但这些方法原本不是为这个接口设计的，改造和调参都由作者完成，公平程度只能看补充材料 H，正文看不出。",
  metrics="TAE / ASR 测的是动作里的几何属性有没有到目标（容差：limb extent 0.05、位置 0.05 m、角度 5°）；编辑用 NAD / NJD 测未被指定的部分漂了多少，并规定漂移不超阈值（NAD ≤ 0.30、NJD ≤ 3°）的请求才算成功。这对「改对且别处没动」是对口的，但全是动作序列层面的几何量，不是机器人执行后的结果：没有 tracking 误差，也没检查编辑后动作是否物理可行。"),
 gap="claim 是「能在 G1 上精确又保留地编辑动作」，证据只到仿真里的动作序列。第一，编辑目标由源动作的 WGAR 随机改动生成，从论文给出的信息看，没有测过不可达或与源动作冲突的目标。第二，编辑后能否被 tracking policy 执行，只有 Fig. 5 的 3 组定性对比和补充材料的 G1 截图，没有任何 tracking 成功率或误差。第三，目标精度上 RG-DNO 比 AGLR 更准（Table 3 为 0.1008 对 0.1431，BONES-SEED-G1 零样本上也是），AGLR 的优势是「够准、保留、还快」的综合，不是单项精度。第四，训练和测试都只到约 10 秒（500 帧，50 Hz），长动作和流式编辑没验证，这条作者在 Limitations 里自己写了。",
 relevance="如果你的 loco-manipulation pipeline 有「参考动作 → tracking policy」这一层，它可以当作上游的轻量参考编辑器（例如走路时把一只手抬高）；用之前要自己补 tracking 误差和可行性检验。")

Q["paper-epsilon"] = dict(
 claim="他们做到了：指出 flow-matching VLA 的动作偏差方向，和初始噪声在动作步上的时间均值（temporal mean）高度对齐（cosine 在 π0 为 0.98、π0.5 为 0.96、GR00T N1.7 为 0.87），并用一个训练 loss 加一行推理修正，把 π0.5 在 xArm6 真机 10 个任务上的成功率从 40% 提到 68%。",
 delta="对比的两类前作：推理时的 noise 搜索与候选筛选（Golden Ticket、DSRL、Hume、RoboMonkey、TokenPB，都要额外计算），以及训练时改 source 或架构（ResVLA、WarmPrior、GeCO、BehaviorVLA）。新在哪：不是更大的 recipe，而是「新诊断加极简修正」。把「VLA 对噪声敏感」具体化成一个可量化的方向，然后只加一个 antithetic noise consistency（AC）loss 和一次减均值（TR），不改架构、推理零额外开销。论文的 Table 2 里没有和思路最近的 WarmPrior 对比，这一点从论文给出的信息看不出结果。",
 mechanism="噪声 ε 的分布是零均值的，但 action chunk 只有有限步，所以每个 ε 在每个动作维度上的时间均值并不为零。这个与任务无关的常数分量，会被模型近似原样搬到动作上，造成同一方向的偏移（同一个 ε 在不同观测下偏向相同方向，−ε 偏向相反方向）。TR 先去掉这个分量，AC 再训练模型对 (ε, −ε) 给一致的预测，模型就不再依赖它。等能量对照支撑「不只是少了噪声」：去掉等量能量的随机方向或最低频 DCT 模式，都不如 TR 的 96.7%（Fig. 10）。",
 evidence=dict(
  mainResult="Table 2（LIBERO 2,000 episodes，LIBERO-Plus 10,030 个实例）：π0.5 在 LIBERO 平均 93.8% → 98.6%，LIBERO-Plus 71.8% → 77.3%；GR00T N1.7 为 95.5% → 97.3%、75.8% → 77.0%。Table 1（SimplerEnv，GR00T N1.7）：Google Robot 绝对提升 2.7（VM）和 5.7（VA）个点，WidowX 提升 7.3 个点。Fig. 7（真机，xArm6）：10 个任务、每任务 5 次，π0.5 平均 40% → 68%。",
  baselines="对比的是作者自己在同一数据上用 LoRA 微调出的原模型（Table 2 里带 † 的数字是作者自测），公平；但同表的 Hume、RoboMonkey、TokenPB、ResVLA 等数字引自各自论文，并非同设置重跑。一个旁证：作者自测的 π0.5 LIBERO 平均是 93.8%，X-World 论文 Table 1 引用的已发表 π0.5 是 96.9%，若对比后者，增益约 +1.7 个点而不是 +4.8，两个数字来自不同论文，只作量级参考。另外 Table 3 显示不训练、只加 TR，π0.5 就从 93.8% 到 96.7%。",
  metrics="仿真是任务成功率；作者另外定义了 M（动作偏差幅度）和 C（跨条件方向一致性）来量化噪声敏感性，M / C 与「减小 directional bias」直接对口。Table 1 里 M、C 下降的同时成功率上升，但这只是同向变化，不是因果隔离；Fig. 10 的等能量对照是最接近因果的一次。真机成功率是每任务 5 次的计数，粒度很粗。"),
 gap="claim 是「修正方向偏差带来更稳的 VLA」，证据的落差在四处。第一，真机只有一台 xArm6、10 个任务、每个变体 50 次试验，40% → 68% 大约是 20 次对 34 次成功，置信区间很宽，Hang 类任务还没有提升（论文自己承认）。第二，理论只在高斯条件分布加理想 flow matching 下成立，实测 cosine 在 GR00T N1.7 只有 0.87。第三，LIBERO-Plus 上 GR00T N1.7 的 Robot（−2.8）和 Layout（−3.1）反而下降，「对扰动更鲁棒」并非处处成立。第四，AC 强制 ε 和 −ε 预测一致，可能压掉多解任务里的动作多样性，作者只在 Limitations 里提了，从论文给出的信息看没有专门测多模态动作的任务。另外全部是单臂 manipulator，没有高维 whole-body 动作空间的验证。",
 relevance="如果你的 VLA 用 flow-matching action head（π0.5 或 GR00T 系），TR 只是推理时的一行减均值，可以零训练成本先在自己的模型上试（Table 3 里它单独就把 π0.5 的 LIBERO 平均从 93.8% 提到 96.7%）。对人形全身动作的更长 action chunk，这个偏差可能更明显，但论文没测，是值得验证的假设 [猜测]。")

Q["paper-mjtag"] = dict(
 claim="他们做到了：在 mjlab（MuJoCo Warp）里让两台 Unitree G1 玩追逃游戏（tag），只用胜负为主、加弱稠密 shaping 的奖励和 league self-play，训出同一个按角色条件化的低层 locomotion 策略，并观察到 lunge、dodge、dive 等策略。注意这是定性观察，论文没有量化这些行为。",
 delta="对比的最近前作：四足 tag（Reference [13]，evader 只是 2D 点，更像 goal following，且该文报告 RL 学不动、改用进化算法）、Han et al. 的四足 tag（冻结 locomotion，只训练高层目标提议，所以不学 locomotor 策略）、drone pursuit self-play，以及用 PFSP 训练拳击角色。新在哪：主要是新设定，即两个同构人形、直接输出关节层控制的竞争 self-play。方法上基本是 PFSP 加 PPO，再加一个 role sampling 的小技巧。这是一篇「任务套件加概念验证」，不是新算法。",
 mechanism="对手就是自己过去的 checkpoint，难度由胜率驱动的 PFSP 权重 (1−p)² 自动调节：打得过的对手少抽，打不过的多抽，不用手工设计课程或精细奖励。追逃角色不对称（pursuer 容易得多），所以 role sampling 在 evader 胜率低于 50% 时增加 evader 的训练比例，避免训练崩掉；Fig. 6 和 Fig. 7 的胜率曲线对比显示没有它时 pursuer 很快一边倒。",
 evidence=dict(
  mainResult="Fig. 4：online learner 的 Elo 在 40,000 轮（约 39 亿 env steps）中，前约 5,000 轮快速上升，之后停在约 1200 附近。Fig. 3 的 league 胜率矩阵显示，在 pursuer 约 19k 轮、evader 约 12–16k 和 39–43k 轮处，新策略能压过旧对手。Fig. 5：用速度向量的概率密度对比，普通稠密 goal-following 奖励没有明显的方向偏好，而 pursuer 和 evader 各自形成了不同的分布。",
  baselines="没有外部 baseline。只有内部对照：不参加 league 的稠密 goal-following 模型（仅用 Fig. 5 的速度分布比较，不是性能指标），以及 role sampling 开和关（Fig. 6 对 Fig. 7）。作者在 Limitations 里承认，没有在同一指标上和模仿学习或稠密奖励 RL 比较，所以谈不上 baseline 是否够强。",
  metrics="Elo 只相对 league 自己的 checkpoint，作者也写明曲线持平不代表行为停止变化，而且没有定义 agility 的度量。所以 Elo 测的是「比自己以前强」，并不测 claim 里的 locomotor agility。tag 的判定是 0.5 m 平面距离，不是真实接触。"),
 gap="claim 是「self-play 产生新的 agile 策略」，证据只有一条会持平的 Elo 曲线加定性描述。第一，单个 training seed，且没有任何 agility 量化（速度、转向、恢复），也没和稠密奖励 RL 比。第二，摘要说的 tackling 要打折扣：判定是 0.5 m 的平面距离，任务里没有奖励接触技能的位置（作者在 Limitations 里自己承认）。第三，策略常出现怪异动作，作者说有些可能是对仿真接触模型的 exploit，而不是真技巧，并且还没有区分，这直接影响能否 sim2real。第四，全部是平地仿真，没有硬件。",
 relevance="对你的 WBC：它提供了一条不依赖 mocap reference 的 locomotion 预训练思路，环境（mjlab + G1）和代码都开源，可以直接复现。但目前只证明了「能玩出花样」，没证明这些策略能迁移到 reference tracking 或真机，更适合当作多样性或探索来源的想法 [猜测]。")

Q["paper-xworld"] = dict(
 claim="他们做到了：把预训练视频扩散模型（LTX-Video）改造成能接 1 到 3 个相机视角的 world prior，在其上训练一个跨本体共享的 flow-matching action expert；LIBERO 平均 98.5%，LIBERO-Plus 零样本 76.5%，在 side-mounted dual-arm UR5e 的 6 个双臂任务上平均 81.7%。",
 delta="对比的最强前作：X-VLA（LIBERO 98.1%、LIBERO-Plus 71.4%；本文直接借用它的 dataset-specific projection 设计）、Genie-Envisioner（视频-动作模型）和 π0.5（真机基线）。Related Work 也承认，「把视频扩散 hidden states 压成 token 给 action expert」已有前作。所以新在哪：不是新问题，而是把几块已有部件组装好并补齐工程，包括给视频 backbone 加 view embedding 和 zero-init cross-view attention 以支持可变视角，三阶段训练中阶段 2 冻结 backbone，以及 asynchronous real-time chunking。我的判断：组合加系统工程，LIBERO 上相对 X-VLA 只多 0.4 个点。",
 mechanism="关键 insight：视频生成模型已经学到「接下来画面会怎么变」的时空先验，让 action expert 通过 Q-Former 读取视频 backbone 中间层的 hidden states，动作监督就不用从零学场景动态；阶段 2 冻结 backbone，是为了不让动作梯度冲掉这个先验。消融支撑：去掉阶段 1（在机器人和人类视频上适配 backbone），LIBERO 平均从 98.5% 掉到 89.5%，Long suite 从 95.8% 掉到 72.4%（Table 3）。",
 evidence=dict(
  mainResult="Table 1（LIBERO 四个 suite，每 suite 500 rollouts）：平均 98.5%，高于 X-VLA 98.1%、GR00T-N1.6 97.0%、π0.5 96.9%。Table 2（LIBERO-Plus 零样本）：Total 76.5%，X-VLA 71.4%。Fig. 6（真机，side-mounted UR5e，6 任务，每任务每策略 20 次）：平均 81.7%，X-VLA 58.3%、Genie-Envisioner 51.7%、π0.5 45.0%。",
  baselines="LIBERO 和 LIBERO-Plus 的基线数字引自已发表结果，覆盖面广、包含强的 X-VLA 与 OpenVLA-OFT，但不是同设置重跑；Table 2 里没有 π0.5。真机基线（X-VLA、Genie-Envisioner、π0.5）按同一评测协议、相同初始摆放测试，X-World 用每任务 30 分钟 VR 遥操作数据后训练；基线是否用了同样的 30 分钟数据，正文没写明。",
  metrics="都是任务成功率。但标题的 claim 是 cross-embodiment，这些指标并不直接测它：LIBERO 和 LIBERO-Plus 都是单一的 Franka 仿真，真机主结果只在一种 UR5e 构型上。G1 和另一台 UR5e 只有定性的任务序列图（Fig. S1、S2），没有数字。"),
 gap="第一，主证据全在单一本体上，「跨本体」在论文给出的信息里没有被量化验证；作者在 Limitations 里也说，对未见过的本体需要重新预训练 action expert。第二，LIBERO 上只比 X-VLA 高 0.4 个点，且 Long suite 上 X-VLA 97.6% 高于 X-World 的 95.8%；LIBERO-Plus 的 Total 优势来自 Lang、Light、Layout，Cam（52.6，π0-Fast 65.1）、Robot（72.5，X-VLA 89.7）、Noise（59.7，OpenVLA-OFT 75.8）都没赢。第三，真机每任务只有 20 次、30 分钟数据。第四，对你最关心的 G1 全身操作，只有演示序列，实际水平从论文给出的信息看不出。第五，91 ms 的端到端刷新含 32 ms 网络传输，依赖 H100 推理，部署成本不在对比里。",
 relevance="对你的 VLA 工作，值得看的是 A.3 的一组数字：同一个 checkpoint，视角从 1 个到 3 个，成功率从 40% 升到 80%，视角顺序打乱仍是 80%。人形头部相机往往只有一个视角，视角缺失可能比想象中更伤；这套 view embedding 加 cross-view attention 的做法可以参考。")

Q["paper-nav4manip"] = dict(
 claim="他们做到了：用「下游抓取成不成」反过来训练导航策略，让导航终点精确到 manipulation 需要的程度（SR@0.6 达到 71.7%）；在自建的 Nav-N-Manip 仿真基准上，到达加抓取的端到端成功率 SR@E2E 为 52.13%，高于交替训练的 34.30%；真机在 Galbot G3 加 Sharpa 灵巧手上有定性演示。",
 delta="对比的最强前作：VLN 的 R2R / RxR 基准（3 m 成功半径）上的 NavFoM、Qwen-RobotNav，以及 NaVid、Uni-NaVid、InternVLA-N1、OmniVLA，还有导航与操作分开训练的模块化方案。新在哪：第一是新设定，导航成功按 manipulation 需要的终点精度判定（0.6 m 加 SR@Manip），而不是 3 m；第二是新训练流程，用 manipulation 验证过的轨迹做 RFT，再做 counterfactual RLAIF；第三是自建基准和 233 小时的 Nav4Manip-Pairs 数据。公开 VLN 基准上，单视角 SR@3 在 R2R 为 60.03、RxR 为 62.06，是单视角里最好的。最有分量的是「新设定」。",
 mechanism="关键 insight：把冻结的 manipulation policy（Nav4Manip-M）当作导航终点的裁判，站得好不好，由抓得成不成来判，据此筛选轨迹（RFT）并构造反事实偏好（RLAIF），把 manipulation 反馈蒸馏回导航模型。因为 manipulator 保持固定，不用像交替优化那样反复训练 manipulation。Table 3 支撑这一点：同样的训练样本量下，两轮交替优化 SR@E2E 是 34.30%，两轮 RLAIF 是 52.13%。",
 evidence=dict(
  mainResult="Table 3（Nav-N-Manip 的逐阶段消融）：SR@E2E 从 Baseline 的 4.07%，到 +MTC 31.01%、+RFT 31.79%、+ACR 47.10%、+RLAIF 52.13%；Alternating Optimization 为 34.30%。Table 2：指令导航下 Nav4Manip 的 SR@0.6 为 71.3%、SR@E2E 为 56.31%；ObjectNav 下 SR@E2E 为 48.15%。",
  baselines="Table 2 的外部基线偏弱，也不完全对等：OmniVLA 和 InternVLA-N1 的 SR@3.0 只有 0.8% 和 3.5%，说明它们在该基准上基本没有跑通（只在 Nav-N-Manip 训练集上微调 1 个 epoch，并共用同一抓取接口）；像样一点的是 NaVid（SR@3.0 为 35.7%）。真正有说服力的对照是 Table 3 里的 Alternating Optimization 和 MTC + RLAIF，它们使用同样的样本量。",
  metrics="SR@0.6 和 SR@E2E 比 VLN 的 3 m 更贴近操作的需求，对口。但 SR@Manip 是单次抓取的成功率（每个终点 16 次重置试验的平均），任务本质是抓取，所以标题里的 dexterous 在指标里没有被检验。"),
 gap="claim 是「导航与灵巧操作协同进化」，证据的落差在四处。第一，所有量化结果都在作者自建的仿真基准上，训练数据 Nav4Manip-Pairs 来自同一条生成流水线，是 in-distribution。第二，真机只有 Fig. 5 的定性演示，论文给出的信息里看不到真机成功率。第三，与 GPT-6 Astra 的对比只有 10 个 episode（操作成功 7/10 对 5/10），不构成统计证据。第四，导航和 manipulation 仍是两个独立模型（作者自己说的），评估的是「走到一个好站位」，没有全身协调；平台是单台 Galbot G3，没有在人形或双足上验证。",
 relevance="对你的 humanoid loco-manipulation：它把「base 站在哪里、朝哪个方向决定能不能操作」做成了可优化的目标（SR@0.6，而不是 3 m），这和人形走到物体前该停在哪是同一类问题。可以借鉴的是：用 manipulation policy 的成败当作 navigation / locomotion 终点的监督信号。")

Q["paper-dexlink"] = dict(
 claim="他们做到了：只给几个物体位姿 waypoint 和几个「手怎么握」的模板（来自 OakInk 和 ARCTIC），用 object-aware retargeting 加 residual RL 在仿真里合成单手、双手、铰接、动态等灵巧策略；模板能跨物体尺度、实例、类别复用，纯仿真训练的 grasp-and-lift 策略零样本上了 Franka 加 XHand 真机的 4 个物体。",
 delta="对比的最强前作：DexMachina（Mandi et al. 2025，稠密参考跟踪）、依赖稠密人类示范的 Jiang et al. 2025 / Li et al. 2025 / Mu et al. 2026、只给 wrist 参考而手指从零学的 de Bakker et al. 2026，以及用通用奖励的 Kedia et al. 2026。新在哪：新的任务表示（稀疏的物体 waypoint 加可复用的局部 hand-object interaction template），和把它落到物理的两步法（对物体 mesh 做 retargeting 优化，串成参考轨迹，再用 residual RL 修正）。这是新方法加新接口；在稠密跟踪上只是持平，真正的价值是对 goal pose、grasp type、timing、strategy 的可控性。",
 mechanism="参考轨迹不必动力学可行，只需要把 RL 的探索限制在意图附近；RL 只学相对参考的有界残差（wrist pose 加手指关节），去补动力学、接触和时序的误差。消融支撑：去掉参考轨迹，任务都学不出来；改成相对当前状态的 delta actions，开笔记本和堆三块积木的成功率都是 0%，完整方法为 100% 和 86.7%（Table 2）。",
 evidence=dict(
  mainResult="Table 2（4 个代表任务，3 个 seed，每个 checkpoint 评估 50 episodes）：完整方法的 ordered grasp 为 92.0%，开笔记本 100%，堆 3 块积木 86.7%，香蕉换手 97.3%。Table 1：模板迁移的 lift 成功率，20 个尺度条件中有 13 个满分，但在 1.25 倍尺度下 bottle side 和 mug handle 为 0.0。Fig. 9（真机，Franka 加 XHand）：每个物体 10 次 grasp-and-lift，文中称 4 个物体都成功抓起并举起。",
  baselines="消融对照的是自己的变体（delta actions、initial-only resets、去掉 interaction reward 等），合理，但不是外部方法。唯一的外部对比是稠密跟踪（Fig. 8）：数字直接引用 Mandi et al. 的已发表结果，DexLink 用的是 no-template reward 变体和 250k rollout steps 预算，图里还有「Ours (Max Selection)」，即 3 个 seed 里最好的一次。所以「与稠密方法持平」的比较偏乐观。",
  metrics="成功标准按任务自己定义（看最终物体状态），DTW 只在成功 rollout 上算；这对「合成可控且物理可行的行为」是对口的。但论文的动机是造数据，指标里没有任何一项衡量「合成出的数据对下游 policy 有没有用」。真机成功的判定是物体被拿在空中约 1 分钟。"),
 gap="claim 是「可规模化合成灵巧行为」，落差在五处。第一，没有任何下游实验，没验证用这些合成数据训出的 policy 能否泛化。第二，只有 3 个 seed，方差很大（±57.7 表示三个 seed 里只有 1 个成功），move-block 想要的策略也只在 2/3 的 seed 里达成。第三，retargeting 的 force-closure 可行率只有约 60%（1 cm 阈值）和 80%（2 cm）。第四，真机只做 grasp-and-lift 刚体，每个物体 10 次，正文没有给逐物体的成功次数。第五，waypoint 和模板需要人工写和选，作者说 agentic 系统可以补，但没验证。",
 relevance="如果你需要手部子技能（grasp、handover）作为 loco-manipulation 的数据或初始化，这套「稀疏模板加 residual RL」比遥操作便宜；但它目前只在 XHand、仿真和单臂 Franka 上验证，和人形全身控制的接口（手腕位姿由谁给）论文没有涉及。")

order = [p["id"] for p in d["papers"]]
assert set(Q) == set(order), (set(Q) ^ set(order))
for p in d["papers"]:
    for k in ("problem", "method", "results", "limit"):
        p.pop(k, None)
    p.update(Q[p["id"]])
json.dump(d, open(P, "w"), ensure_ascii=False, indent=1)
print("ok")
