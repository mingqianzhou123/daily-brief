const BRIEF = {
  dateLabel: "2026年11月26日（星期四）",
  timezone: "新加坡时间（Asia/Singapore，UTC+8）",
  window:
    "新闻覆盖新加坡时间 11 月 25 日上午 10:30 至 11 月 26 日上午 10:30。论文部分：新加坡时间 11 月 26 日 10:31 抓取时，arxiv.org/list/cs.RO（以及 cs.AI、cs.LG、cs.CV）/new 显示「Wednesday, 25 November 2026」，也就是昨天没覆盖的周三批次（11 月 23–24 日投稿），cs.RO 共 91 篇新投稿，另看了 cs.AI、cs.LG、cs.CV 的新投稿和交叉列表。周四批次的列表页抓取时还没出现（[猜测] 可能和美国感恩节假期的发布安排有关），所以 11 月 25 日白天的投稿这次没有覆盖。Ada-BFM 昨天已写，今天不重复。",
  focus: "embodied AI、VLA、人形机器人 loco-manipulation、AI 产业",
  highlights: [
    {
      lead: "1",
      title: "论文：周三批次人形工作扎堆——EgoLoAF 只用第一视角人类视频训练 G1 的 loco-manipulation VLA，DiffGR00T 让执行误差的梯度回传进 GR00T N1.7",
      detail:
        "EgoLoAF 在 4 个真机任务上的平均 Task Progress Score 为 73.1，遥操作数据训练的基线为 74.4，数据采集效率平均提高 4.03 倍，并开源 1,000 小时、128,400 条第一视角示范。DiffGR00T 用学到的 world model 替代不可微的仿真器，把 GR00T N1.7 和 SONIC 全身控制器端到端连起来，4 个 HumanoidArena 任务的成功率从 59.2% 提到 71.7%。",
      meta: "arXiv:2611.32260、arXiv:2611.32665",
    },
    {
      lead: "2",
      title: "小鹏 AI Day：量产版 IRON 人形首次公开亮相，2027 年 1 月硬件量产，Q2 正式发布",
      detail:
        "IRON 身高 170 cm、76 个自由度、1,500 多个触觉点，搭载 3 颗自研图灵芯片，同时发布「图灵 Physical AI 架构（VLA 3.0）」。Q1 先在小鹏门店做导购实习，Q2 对外交付；产线设计节拍为每 2.5 分钟下线一台。",
      meta: "小鹏官网、CnEVPost、Humanoids Daily",
    },
    {
      lead: "3",
      title: "新进展：美国提出对 14 个贸易伙伴加征「产能过剩」关税（新加坡上限 10%），Megaspeed 等 7 家东南亚实体正式列入 Entity List",
      detail:
        "USTR 提出 20%–40% 的最高税率，中国上限 20%，休战破裂则升到 40%，1 月 25 日听证会后才会生效。Federal Register 11 月 25 日公布的规则把新加坡的 Megaspeed International 等 7 家实体列入 Entity List。当天 Nasdaq 盘中一度大跌，收盘跌 0.6%，Nvidia 跌约 4%。",
      meta: "Reuters、Federal Register、CNBC",
    },
    {
      lead: "4",
      title: "Lute 拿到 2,000 万美元：触觉加视觉的 video-action 模型 Lute-0，官方称用约 1/20 的数据追平 π0.5",
      detail:
        "Lute 今年 1 月成立，10 个月后已在欧洲最大的汽车零部件分销商部署。投资方披露 Lute-0 的预训练数据约为 π0.5 的 1/20、训练步数约为 1/4，在零售 pick-and-place 任务上表现持平或更好，延迟低一半（以上都是公司内部评测）。",
      meta: "Lute 官网、OTB Ventures",
    },
  ],
  callout:
    "和你最相关的是 EgoLoAF（人形 loco-manipulation，Unitree G1，π0.5 后训练，不用动捕也不用遥操作数据）和 DiffGR00T（「VLA 高层 + 冻结的全身控制器」结构里，让执行误差直接训练高层）。BARE 和 DynaMimic 分别是人形全身反射避障和带显式接触动力学的 motion tracking，都有真机验证。产业侧，小鹏 IRON 的量产时间表和 Lute 的触觉模型，可以作为口播里「人形从 demo 走向产线」的素材。",
  papersIntro:
    "今天的论文来自 arXiv 周三批次（Wednesday, 25 November 2026，11 月 23–24 日投稿），昨天只覆盖了其中的 Ada-BFM。cs.RO 共 91 篇新投稿，加上 cs.AI、cs.LG、cs.CV 中与机器人相关的投稿和交叉列表，选出 7 篇，每篇都打开 abs 页和 HTML 全文读过。单位按 HTML 全文的作者信息填写，代码和项目页只放论文里真的出现过的链接。",
  papers: [
    {
      id: "paper-egoloaf",
      short: "EgoLoAF",
      title: "EgoLoAF: Learning Humanoid Loco-Manipulation from Egocentric Demonstrations with Hand-Object Affordances",
      orgs: "HTML 全文列出的单位有西安交通大学、香港科技大学（广州）和 Xbotics Research Team；作者包括 Yiming Zeng、Haoang Li 等。",
      problem:
        "人形 VLA 的训练很依赖昂贵的真机遥操作数据。已有工作把第一视角人类示范转换成人形训练数据，但大多仍需要穿戴式动捕设备，手和物体的交互信息也只是隐式的，而且后训练时通常还要混入真机遥操作数据。",
      method:
        "只用第一视角录像，不用穿戴式动捕：从相机位姿估计躯干运动，从视频重建双手轨迹，得到人形动作目标；从同一段录像中提取每只手相对物体的当前位姿，作为 hand-object affordance。再把机器人手臂和手渲染进画面，得到 robot-view 观测。后训练 π0.5 时冻结 VLM backbone，只更新 action expert，affordance 通过 cross-attention 注入 action expert。",
      results:
        "真机平台为 Unitree G1 加 LinkerHand O6 灵巧手，头部装 RealSense D435。每个任务只用 150 条第一视角人类示范训练，在 4 个真机任务上平均 Task Progress Score 为 73.1，用相同 G1 遥操作数据训练的基线为 74.4，数据采集效率平均提高 4.03 倍（第一视角采集只需 1 人，遥操作需要 2 人）。同时开源 128,400 条、1,000 小时、1,284 个任务的第一视角示范，以及转换好的人形动作轨迹和渲染观测。",
      limit:
        "真机评测只有 4 个任务，每个任务单独后训练一个 π0.5 策略；只在 G1 加 O6 手这一种平台上验证。论文的结论部分没有单独写局限，跨平台、长时序任务上的效果还要看后续工作。",
      relevance:
        "这是今天和你方向最贴的一篇：人形 loco-manipulation 加 VLA 后训练，在 G1 上真机验证，数据完全来自人类第一视角视频。如果你在考虑人形数据怎么扩规模，这篇的「相机位姿 → 躯干运动、视频 → 手部轨迹、手物相对位姿 → affordance」这条转换管线，以及开源的 1,000 小时数据，都可以直接参考或拿来用。",
      body: "人形机器人学干活，最贵的是真机遥操作数据。EgoLoAF 的做法是让人戴着头戴相机自己干活，再从录像里同时还原躯干和双手的动作，并把「手离物体还有多远、什么朝向」显式地交给策略。在 Unitree G1 的 4 个真机任务上，只用人类视频训练的 π0.5 得到 73.1 分，遥操作数据训练的基线为 74.4 分，而采集效率是遥操作的 4 倍多。团队还开源了 1,000 小时、1,284 个任务的数据。",
      links: [
        { title: "arXiv:2611.32260", href: "https://arxiv.org/abs/2611.32260", site: "arXiv", date: "2026-11-24" },
        { title: "HTML 全文", href: "https://arxiv.org/html/2611.32260", site: "arXiv" },
        { title: "项目页", href: "https://egoloaf.github.io/", site: "GitHub Pages" },
      ],
    },
    {
      id: "paper-diffgr00t",
      short: "DiffGR00T",
      title: "DiffGR00T: Execution-Aware Differentiable Training for Humanoid Whole-Body Vision-Language-Action Models",
      orgs: "上海交通大学自动化系；通讯作者为王贺升（Hesheng Wang）。",
      problem:
        "VLA 在以机械臂为主的操作上效果很好，但人形全身控制需要动态平衡和全身协调。现有的分层人形 VLA 把运动生成和物理执行分开，底层跟踪不准或失衡造成的误差，无法反过来优化高层的 VLA 生成器。",
      method:
        "把 GR00T N1.7 和预训练的全身行为基础模型 SONIC 端到端连起来。用一个学到的、以动作为条件的 world model 替代不可微的仿真器，让多步执行损失穿过冻结的全身控制器和 flow-matching 采样器（4 步），直接回传到 VLA 的 action head。另外加了一个带门控的根节点运动防停滞项。",
      results:
        "在 Isaac Lab 的 HumanoidArena 上用 Unitree G1（29 个身体自由度、14 个手指关节，50 Hz）评测。4 个仿真任务的平均成功率从监督训练基座的 59.2% 提到 71.7%（+12.5 个百分点），每个成功 episode 的步数代价从 3,102 降到 2,490，SitSofa 任务提升最大。真机 G1 上在采集真机数据并适配后完成了闭环推理，但只是定性展示。",
      limit:
        "作者写明：定量证据只有 4 个仿真任务，真机只有定性演示，没有成功率；world model 很粗糙，H=10 时根节点位置误差约 3–4 cm、朝向误差约 7–8°，只能做粗粒度的 credit assignment；world model 用固定的数据混合训练，不是 on-policy；梯度只来自身体，不涉及物体。",
      relevance:
        "如果你的人形系统是「VLA 高层 + 冻结的全身控制器（例如 SONIC 这类 BFM）」，这篇提供了一种不用 RL、直接用可微代理模型让高层「意识到」底层执行能力的办法，和昨天的 ζ0（让高层预测关节轨迹）可以对比着看。它的局限（代理模型精度、off-policy）也正是可以接着做的方向。",
      body: "分层人形 VLA 的老问题是：高层只管生成动作，底层跟不上或摔倒，高层并不知道。DiffGR00T 训练了一个可微的 world model 当「替身仿真器」，让执行误差的梯度穿过冻结的 SONIC 全身控制器，直接训练 GR00T N1.7 的 action head。在 4 个 HumanoidArena 仿真任务上，成功率从 59.2% 提到 71.7%。不过真机部分只有定性演示，world model 也比较粗糙。",
      links: [
        { title: "arXiv:2611.32665", href: "https://arxiv.org/abs/2611.32665", site: "arXiv", date: "2026-11-24" },
        { title: "HTML 全文", href: "https://arxiv.org/html/2611.32665", site: "arXiv" },
      ],
    },
    {
      id: "paper-bare",
      short: "BARE",
      title: "BARE: Body-Aware Reflexive Evasion for Humanoid Robots",
      orgs: "上海科技大学信息科学与技术学院（通讯作者白伟邦 Weibang Bai），合作者来自新加坡国立大学、中关村学院、上海交通大学和上海开普勒机器人（Kepler Robotics）。",
      problem:
        "快速飞来的物体需要机器人立刻躲避。已有的反射式避障主要做在四足上，靠整机大幅移动。人形可以只动受威胁的身体部位（低头、侧身），更快、占用空间更少，但局部动作会改变质量分布和支撑条件，难以同时保持全身稳定。",
      method:
        "先把人类躲避动作重定向成参考动作库。risk-guided motion adapter 根据受威胁的身体部位选参考动作，并按碰撞紧迫程度调整动作的时间相位，让机器人在接触前到达躲避姿态。再以调整后的参考动作和 link 级碰撞风险为条件，用 RL 训练反射避障策略，协调局部躲避和全身稳定。",
      results:
        "仿真中按到达时间分短、中、长三组，BARE 的避障成功率（ASR）为 0.12、0.53、0.83，FootstepNet 为 0.08、0.31、0.61，REBot 为 0.10、0.39、0.64；成功时的平均移动距离和峰值功率也更低（例如中等组 AMD 0.15 m，对比 0.29 m 和 0.75 m）。在 Unitree G1 真机上演示了对多种来袭物的躲避和恢复。",
      limit:
        "作者写明：障碍物状态依赖外部动捕；在最紧的响应时间内仍难以可靠躲避（短时间组 ASR 只有 0.12）；还没在不平地面和受限支撑条件下评估。",
      relevance:
        "属于人形全身控制里「安全反射」这一类技能，方法上是常见的「人类动作先验 + RL 跟踪」，加了按风险选参考动作和调相位。如果你做人形 loco-manipulation 的安全层或人机共处场景，这种 link 级风险条件化的设计可以借鉴。",
      body: "飞来一个球，人会本能地低头或侧身，而不是整个人跑开。BARE 让人形机器人学会这种「局部躲避」：根据哪个部位受威胁、还剩多少时间，从人类躲避动作库里挑参考动作并调整节奏，再用 RL 训练策略在躲避的同时保持平衡。仿真中各时间段的成功率都高于两种基线，并在 G1 真机上做了演示；不过障碍物位置目前还要靠外部动捕提供。",
      links: [
        { title: "arXiv:2611.32642", href: "https://arxiv.org/abs/2611.32642", site: "arXiv", date: "2026-11-24" },
        { title: "HTML 全文", href: "https://arxiv.org/html/2611.32642", site: "arXiv" },
        { title: "项目页（视频）", href: "https://mayberobolab.github.io/BARE-DOA/", site: "GitHub Pages" },
      ],
    },
    {
      id: "paper-dynamimic",
      short: "DynaMimic",
      title: "DynaMimic: A Physics-Informed World Model for Humanoid Motion Tracking",
      orgs: "澳大利亚国立大学（ANU）、智元机器人（AgiBot）、香港科技大学（广州）和北京理工大学；作者包括 Chaoyue Xing、Miaomiao Liu、Daqi Liu 等。",
      problem:
        "人形全身 motion tracking 的 model-free RL 方法，要么把多个专家蒸馏成一个策略（性能有损），要么直接用集群级算力训练通才策略。SuperMimic 用可微 world model 降低了算力，但它隐式地学物理，在支撑切换附近误差会在想象 rollout 中累积。",
      method:
        "可微 world model 中显式加入共享的物理结构：网络预测每个候选支撑 link 上的接触力旋量（contact wrench）和一个残差广义力，再通过闭式的 Lagrangian 正向动力学算出下一状态，用这个模型的想象 rollout 训练跟踪策略。每种方法、每个数据集都只在单张 H800 上训练一个策略。",
      results:
        "在 60 段完整 LAFAN1 动作上，MPJPE 比 SuperMimic 降低 18.6%。给两种方法相同的局部高度图做地形跟踪时，A3 Parkour 上从 66.15 mm 降到 56.28 mm（-14.9%），GRAIL 地形片段上从 141.88 mm 降到 126.57 mm（-10.8%）。策略可以直接部署到真机 A3 人形上，完成倒地起身、侧手翻和跳箱。",
      limit:
        "论文没有单独的局限章节。实验只在 A3 这一种人形上真机部署，评测集中在动作跟踪，没有涉及操作物体；接触模型依赖预先指定的候选支撑 link。",
      relevance:
        "如果你需要一个可靠的人形全身跟踪底座（loco-manipulation 的底层），这篇说明「在 world model 里显式放入刚体动力学和接触」比纯黑盒预测更准，而且单卡就能训。对比 DiffGR00T 用 world model 给高层传梯度，这里是用 world model 训练底层，两条线可以结合。",
      body: "训练人形模仿人类动作，通常要么很费算力，要么牺牲效果。DynaMimic 用一个「懂物理」的可微模型来想象机器人接下来怎么动：网络只负责预测接触力和残差力，剩下交给刚体动力学公式计算。这样在支撑切换时误差不容易累积，LAFAN1 上的跟踪误差比 SuperMimic 低 18.6%，并在 A3 真机上做出了侧手翻和跳箱。",
      links: [
        { title: "arXiv:2611.32944", href: "https://arxiv.org/abs/2611.32944", site: "arXiv", date: "2026-11-24" },
        { title: "HTML 全文", href: "https://arxiv.org/html/2611.32944", site: "arXiv" },
      ],
    },
    {
      id: "paper-omniact",
      short: "OmniAct",
      title: "OmniAct: One Policy, One Million Embodiments",
      orgs: "华盛顿大学（Ranjay Krishna 组）、Allen Institute for AI（AI2）、北卡罗来纳大学教堂山分校和新加坡国立大学（Jiafei Duan）。",
      problem:
        "一个控制多种机器人的策略，不仅要跨本体迁移任务知识，还要按每种机器人的能力调整行为。现有方法靠共享的动作表示做迁移，但这些表示不一定反映形态差异应该如何改变操作策略。",
      method:
        "把机器人在当前场景中的运动学表示成 kinematic graph（关节位置、运动轴、连接关系，并和视觉观测对齐），作为策略的条件；400M 参数的 flow-matching 策略为每个节点预测相对关节运动，因此能控制不同自由度和构型的机器人。程序化生成并筛选出 100 万个物理可行的机器人本体，在仿真中为所有本体生成轨迹后训练。",
      results:
        "在 2,000 个本体和场景都未见过的评测 episode 上，成功率 63.0%，π0.5 为 17.8%，最强基线为 57.9%；在 GPT-6 Astra 评测过的任务族上为 64.7%，GPT-6 Astra 在相同步数预算下为 41.1%（预算翻倍后为 54.8%）。在训练中没见过的真机 OpenYAM 机械臂（带未见过的细尖夹爪）上，20 次 pick-and-place 成功 13 次，唯一有成功的基线 MolmoAct2-BimanualYAM 为 7 次。",
      limit:
        "目前只覆盖单臂类本体，作者把扩展到双臂、人形和工具类本体列为开放问题；训练全部在仿真中进行，真机评测规模小（20 次试验）。",
      relevance:
        "跨本体策略是 VLA 规模化的关键问题之一。这篇的「把运动学图直接作为条件」思路，未来扩展到人形（作者明确提到）时，和你的 whole-body 工作会有交集。另外，「用 GPT-6 Astra 这类通用模型当基线」本身也说明机器人评测的比较对象在变化。",
      body: "让一个策略控制各种形状的机器人，关键在于让它知道「自己长什么样」。OmniAct 把机器人的关节结构画成一张图交给策略，并在仿真里生成了 100 万种机器人来训练。在没见过的本体上，成功率 63.0%，π0.5 只有 17.8%；在一台没见过的真机上，20 次成功 13 次，次好的方法是 7 次。下一步是扩展到双臂和人形。",
      links: [
        { title: "arXiv:2611.33158", href: "https://arxiv.org/abs/2611.33158", site: "arXiv", date: "2026-11-24" },
        { title: "HTML 全文", href: "https://arxiv.org/html/2611.33158", site: "arXiv" },
        { title: "项目页", href: "https://omniact.github.io/", site: "GitHub Pages" },
      ],
    },
    {
      id: "paper-drift",
      short: "DRIFT",
      title: "One Phase Is Enough: Sim-to-Real Transfer with Direct Visual Reinforcement Learning",
      orgs: "MIT Improbable AI Lab（Pulkit Agrawal 组）；第一作者 John Marangola。",
      problem:
        "sim-to-real 视觉策略的常见做法是两阶段：先用特权状态训练 teacher，再把行为蒸馏给视觉 student，但 student 往往明显不如 teacher。直接用图像做 RL 又因为要从头学视觉表示而样本效率太低。",
      method:
        "DRIFT：一阶段的视觉 RL，用冻结的预训练基础视觉编码器加可学习的 attention pooling，让 RL 只学控制；冻结编码器省掉视觉骨干的反向传播，把 GPU 预算留给采样；仿真用快速的光栅化渲染，靠预训练表示实现 real 迁移。",
      results:
        "在相同架构、观测和算力预算下，3 个真机操作任务（Franka Research 3，腕部 RGB 相机加本体感觉，20 Hz）的平均成功率比两阶段蒸馏相对提升 58.8%。受控仿真中，分布内相对优势约 9%，分布外偏移下超过 61%，说明泛化更强是真机迁移更好的主要原因。",
      limit:
        "只在单臂桌面操作上验证，没有涉及腿足或人形；任务数量少（3 个真机任务）。[猜测] 冻结编码器在接触密集、需要精细几何的任务上可能遇到表示瓶颈。",
      relevance:
        "你做人形 RL 时大概率也在用 teacher-student 蒸馏。这篇给出一个可控对比：在同等算力下，「冻结视觉基础模型 + 直接视觉 RL」比蒸馏更好迁移，尤其在分布外场景。如果你要给人形加视觉输入（比如视觉 loco-manipulation），值得考虑这个配方。",
      body: "sim2real 视觉策略的主流做法是先用「上帝视角」训练老师，再把老师教给只看图像的学生，但学生常常学不好。MIT 这篇换了思路：直接用图像做 RL，但视觉编码器用冻结的预训练模型，RL 只学控制。在算力相同的条件下，3 个真机任务的平均成功率比蒸馏方法相对高 58.8%，在分布外场景优势更明显。",
      links: [
        { title: "arXiv:2611.31588", href: "https://arxiv.org/abs/2611.31588", site: "arXiv", date: "2026-11-23" },
        { title: "HTML 全文", href: "https://arxiv.org/html/2611.31588", site: "arXiv" },
        { title: "项目页", href: "https://jmarangola.github.io/one-phase-visual-rl/", site: "GitHub Pages" },
      ],
    },
    {
      id: "paper-mirror",
      short: "Mirror Test",
      title: "Embodied AI Fails the Mirror Test: How a Simple Mirror Breaks Robot Policies",
      orgs: "北京大学；通讯作者 Weihao Yu，作者包括 Wen Gao、Yonghong Tian 等。",
      problem:
        "受动物认知中「镜子自我识别测试」启发，作者问：今天的机器人操作策略，在场景里有自己和物体的倒影时，还能可靠操作吗？",
      method:
        "在 RoboDojo 上构建 RoboDojo-Mirror 基准，保持任务目标、成功标准和策略 checkpoint 不变，对比无镜子、单镜子、双镜子和镜面桌面四种条件；用几何形状相同但不反光的挡板做对照，排除「镜子只是障碍物」的解释；再做轨迹和接触分析。",
      results:
        "5 个策略（涵盖 VLA、World Action Model 和 agentic 策略）在每种镜子条件下的总体成功率都下降，三种条件平均下降 10.8 到 56.7 个百分点，镜面桌面上最多下降 62.5 个百分点。50%–88% 的镜子特有失败发生时，机器人并没有碰到挡板，所以不是碰撞造成的；分析发现策略会去抓倒影里的「幻影目标」，或者把真实物体定位错。真机上 π0.5 和 FastWAM 在竖镜和镜面桌面条件下成功率也更低。",
      limit:
        "主要是仿真基准，真机只测了 2 个策略、4 个任务；论文只诊断问题，没有提出解决方法。",
      relevance:
        "这是一个很适合口播的结果，也提醒你在真实环境（玻璃、金属、反光地面）部署人形时，视觉策略有一类容易被忽视的失败模式。代码已开源，可以直接拿来测自己的策略。",
      body: "放一面镜子，就能让今天的机器人策略犯迷糊。北大团队在 5 种主流策略上测试，加镜子后成功率平均下降 10.8 到 56.7 个百分点，镜面桌面上最多下降 62.5 个百分点。大部分失败不是因为撞到镜子，而是机器人去抓镜子里的倒影，或者把真实物体的位置判断错。真机上的 π0.5 也出现了同样的问题。",
      links: [
        { title: "arXiv:2611.33010", href: "https://arxiv.org/abs/2611.33010", site: "arXiv", date: "2026-11-24" },
        { title: "HTML 全文", href: "https://arxiv.org/html/2611.33010", site: "arXiv" },
        { title: "代码 iPPLab/robodojo-mirror", href: "https://github.com/iPPLab/robodojo-mirror", site: "GitHub" },
      ],
    },
  ],
  labs: [
    {
      id: "labs-xpeng-iron",
      title: "小鹏第八届 AI Day：量产版 IRON 首次公开亮相，发布图灵 Physical AI 架构（VLA 3.0），2027 年 1 月开始硬件量产",
      body: "小鹏 11 月 25 日在广州（华南理工大学）举办第八届 AI Day，主题「ORIGIN」，发布把车和人形机器人连在一起的「图灵 Physical AI 架构（VLA 3.0）」。量产版 IRON 自己走上台、拿着话筒和何小鹏一起演讲，并回答观众提问，之后自己走回充电位。官方参数：身高 170 cm、体重 62 kg（CnEVPost），76 个自由度、1,500 多个触觉点（覆盖 80% 以上的关键部位），3 颗自研图灵芯片支撑板载模型和全身控制；固态电池能量密度超过 300 Wh/kg，充电 20 分钟可工作 1.5 小时。时间表是 2027 年 1 月硬件量产、Q1 在小鹏门店做导购培训、Q2 正式发布并对外交付；小鹏还建了覆盖 250 多个场景、15 类岗位的 Robot Data Factory。据 Humanoids Daily 的现场报道，小鹏确认放弃去年展示的性别化外形，产线设计节拍为每 2.5 分钟一台，但电池的具体化学体系仍未披露。对你来说，这是国内车企把 VLA 和全身控制做到量产时间表上的最新样本，「先在自家门店实习」也说明首批应用场景仍以导购、接待为主，而不是操作密集的工作。",
      links: [
        { title: "XPENG Unveils Turing Physical AI Architecture and IRON Robot", href: "https://www.xpeng.com/news/01a212b0d830a1e838d68a02a2110174", site: "小鹏官网", date: "2026-11-25" },
        { title: "Xpeng ramps up physical AI push with Q2 2027 Iron robot launch", href: "https://cnevpost.com/2026/11/25/xpeng-ramps-up-physical-ai-push-2026-ai-day/", site: "CnEVPost", date: "2026-11-25" },
        { title: "XPENG Details Mass-Production IRON Humanoid at AI Day 2026", href: "https://www.humanoidsdaily.com/news/xpeng-details-mass-production-iron-humanoid-at-ai-day-2026-confirms-unisex-form-factor-and-vla-3-0", site: "Humanoids Daily", date: "2026-11-25" },
        { title: "XPENG's IRON Robot Wows Crowd at 2026 AI Day", href: "https://x.com/i/trending/2125519378259353678", site: "X", date: "2026-11-25" },
      ],
    },
    {
      id: "labs-black-ai",
      title: "东京人形初创 Black AI 获 Incubate Fund 种子轮，ASIMO 开发元老田上胜俊站台",
      body: "MEKAWIRE 11 月 25 日报道，今年 2 月成立的东京人形机器人公司 Black AI 通过 PR Times 宣布完成种子轮，由 Incubate Fund 认购，金额和估值都没有披露。公司称从骨架、执行器到 AI 模型和全身控制都是自研，已造出样机，目前在仿真中训练运动与控制模型，正在找日本工厂做实测的合作伙伴。新闻稿附有本田 ASIMO 开发元老、前本田技术研究所常务董事田上胜俊的推荐评论。日本人形赛道仍处在样机阶段（另一家东京公司 O-ID 9 月拿了 120 万美元种子前融资），对你来说，这是日本具身方向少数做全栈自研的新团队，可以留意它的招聘和合作动态。",
      links: [
        { title: "东京人形机器人初创Black AI获种子轮投资", href: "https://mekawire.com/zh/news/black-ai-tokyo-humanoid-startup-seed-round-incubate-fund-in-house-prototype-20261125", site: "MEKAWIRE", date: "2026-11-25" },
      ],
    },
  ],
  industry: [
    {
      id: "industry-gpt6-protein",
      title: "OpenAI：GPT-6 系列只靠推理和代码就能设计蛋白质，322 个 minibinder 中 35 个在湿实验中结合靶点",
      body: "OpenAI 美国时间 11 月 24 日发布研究文章（新加坡时间 11 月 25 日已在各家简报中传开），称 GPT-6 系列在不调用专门生物模型的情况下，能设计新的蛋白质骨架和序列，一个内部研究模型在多项蛋白设计任务上追平或超过专门模型。和合作方 Onava 的湿实验中，预发布版 GPT-6.2 为 5 个靶点（PD-L1、IL-7Rα、TrkA、VEGF-A、IL-17A）设计了 minibinder，据 SEN-X 整理，测试的 322 个中有 35 个（10.9%）显示结合。OpenAI 自己也写明：序列由 SolubleMPNN 等专门模型提供，候选也由专门模型筛选，所以还不能说明能零样本端到端设计 minibinder；同时提示了 dual-use 风险。对你来说，这和昨天 Robot Intelligence Index 上通用 LLM 排前列是同一个趋势：通用模型正在吃掉越来越多原本需要专用模型的科学任务，很适合做口播素材，但要讲清楚「混合流程」这个前提。",
      links: [
        { title: "GPT-6 models demonstrate intrinsic protein-design capabilities", href: "https://openai.com/index/gpt-6-models-demonstrate-intrinsic-protein-design-capabilities/", site: "OpenAI", date: "2026-11-24" },
        { title: "SEN-X Daily Briefing, November 25, 2026", href: "https://senx.ai/news/2026-11-25-daily-ai-news", site: "SEN-X", date: "2026-11-25" },
      ],
    },
    {
      id: "industry-mcp",
      title: "MCP 两周年：Google 要求 agent 访问 Workspace 数据必须走 MCP（2027 年 2 月 1 日起强制），Anthropic 推出 Skills over MCP",
      body: "Google Workspace 官方博客（11 月 24 日）宣布 Workspace MCP servers 和官方 Workspace CLI 正式可用，覆盖 Gmail、Drive、Docs、Sheets、Slides、Calendar、Chat 和 Tasks；同时规定 AI agent 类工具必须通过 MCP 访问 Workspace 数据，不能直接调 REST API，技术上从 2027 年 2 月 1 日开始执行。用量分为免费的 Standard 和收费的 Scaled 两档，Scaled 档从 2027 年 4 月 1 日起对超出免费额度的部分收费，Google 称 99% 以上的活跃开发者在 Standard 档内。同一周 Anthropic 宣布 MCP server 可以随工具一起分发 Skills（Claude 和 Claude Code 中公开测试），Tasks（长任务）和 Elicitation（暂停并请用户确认）正式可用；据 SEN-X 整理，Anthropic 称 MCP SDK 月下载量超过 7 亿次。对你来说，如果你的 bot 和自动化流程在用 Gmail、Drive 的 REST API，2 月前需要检查是否要迁移到 MCP。",
      links: [
        { title: "MCP servers, CLI, standardized usage tiers, and admin policies", href: "https://workspaceupdates.googleblog.com/2026/11/mcp-servers-cli-standardized-usage-tiers-now-available.html?hl=en_EN", site: "Google Workspace Updates", date: "2026-11-24" },
        { title: "MCP servers can now ship skills, run tasks, and more with Claude", href: "https://claude.com/resources/articles/skills-over-mcp-tasks-and-more", site: "Claude by Anthropic" },
        { title: "SEN-X Daily Briefing, November 25, 2026", href: "https://senx.ai/news/2026-11-25-daily-ai-news", site: "SEN-X", date: "2026-11-25" },
      ],
    },
    {
      id: "industry-ai-selloff",
      title: "新进展：Nvidia 反弹继续回吐，周三再跌约 4%；Nasdaq 盘中大跌后收窄到 -0.6%，Anthropic 上市后股价反弹 4% 以上",
      body: "接昨天的 Nvidia 报道。CNBC 报道，美东时间 11 月 25 日（新加坡时间 11 月 26 日 05:00 收盘）科技股继续下跌：Nvidia 跌约 4%，Micron 跌 4%，Oracle 跌超过 5%，CoreWeave 和 Nebius 走低；Nasdaq 收跌约 0.6%，盘中一度跌得更深（Reuters 报道开盘跌超过 3%）。拖累因素包括对 AI 投入回报的担忧、偏高的通胀数据，以及当天公布的新关税提案。Barclays 策略师在 CNBC 上说「市场在告诉你 AI 增长叙事撞墙了」。逆势的是上周刚 IPO 的 Anthropic，跌破发行价后当天反弹超过 4%。对你来说，AI 资本开支情绪的波动会直接影响机器人和具身公司的融资环境。",
      links: [
        { title: "Tech stocks sink but close well off the lows", href: "https://www.cnbc.com/2026/11/25/nvidia-ai-stock-tech-selloff.html", site: "CNBC", date: "2026-11-25" },
      ],
    },
    {
      id: "industry-meta-muse",
      title: "Meta 个人 agent Muse 登陆英国，CMA 和 ICO 同日表态",
      body: "据 SEN-X 11 月 25 日整理 Meta 的公告：由 Meta Superintelligence Labs 的 Muse Spark 模型驱动的个人 agent Muse 在英国向 18 岁以上用户开放（iOS、Android、muse.ai 和 WhatsApp），每个 Muse 有自己的云端虚拟电脑，发邮件、购物等重要操作前会请求批准，可通过 Stripe 和 Shopify 结账，合作方包括 M&S、Ocado、Trainline、easyJet 等。英国竞争与市场管理局（CMA）称 Meta 在沟通后修改了用户条款，「如有担忧会毫不犹豫采取行动」；信息专员办公室（ICO）称 Meta 承诺参加自愿的监测报告机制。这条只看到二手整理，没有打开 Meta 原文，细节以官方公告为准。消费级 agent 的监管框架正在英国率先成形，是 AI 口播里「agent 替你花钱，出错谁负责」这类话题的好素材。",
      links: [
        { title: "SEN-X Daily Briefing, November 25, 2026", href: "https://senx.ai/news/2026-11-25-daily-ai-news", site: "SEN-X", date: "2026-11-25" },
      ],
    },
  ],
  platforms: [
    {
      id: "platforms-x",
      title: "X：「Anthropic 研究员称人类将不可就业」片段刷屏，Shane Legg 把 2028 年前实现 AGI 的概率上调到 65%，Optimus 钉钉子视频被质疑是 AI 生成",
      body: "X 新闻聚合里时间窗内 AI 相关的高热度话题有几条。一是 Anthropic AI 安全研究员 Tao Lin 11 月 15 日在 Palisade Research 访谈中的片段被大量转发：他预测「全面超人」的 AI 可能在 2027 年底前后出现，之后人类会逐步变得「不可就业」，并强调这是个人观点、不代表公司。二是 DeepMind 联合创始人 Shane Legg 在 X 回复中把「2028 年前实现最低限度 AGI」的概率上调到 65%。三是一段 Tesla Optimus 抡锤钉钉子的黑白视频引发热议，多条帖子指出它可能是 AI 生成或后期合成的，Tesla 没有认证。另外有用户称看到未发布的「Claude Opus 5.6」，属于 [猜测]，没有官方信息。以上都来自 X 的新闻聚合页，具体说法请点进原帖核对。",
      links: [
        { title: "AI Researcher Predicts Humans Will Soon Become Unemployable", href: "https://x.com/i/trending/2125537446683422982", site: "X", date: "2026-11-25" },
        { title: "Shane Legg Raises AGI Odds to Over 50% by 2028", href: "https://x.com/i/trending/2125693580673012124", site: "X", date: "2026-11-26" },
        { title: "Optimus Robot Hammer Video Sparks Excitement and Doubts", href: "https://x.com/i/trending/2125778363188949307", site: "X", date: "2026-11-26" },
        { title: "Users Spot Signs of Unannounced Claude Opus 5.6", href: "https://x.com/i/trending/2125427745606033643", site: "X", date: "2026-11-26" },
      ],
    },
    {
      id: "platforms-xhs",
      title: "小红书：微短剧治理公告处置 4 万余篇笔记、5,000 多个账号，「AI 盗脸偷声」被明确列入打击",
      body: "小红书「薯管家」11 月 24 日发布《关于持续加强微短剧内容治理的公告》（第三方整理文章 11 月 25 日发布，公告本身在时间窗开始前），依据广电总局和上海市广电局的部署，累计处置违规微短剧相关笔记 4 万余篇，对 5,000 余个账号限流、禁言或封禁。六类治理场景中，「利用 AI 冒用他人肖像、声音」和「剪辑、改名、换皮规避审核」是这次的重点；据同一篇整理，《人民日报》11 月 24 日也刊发评论《AI 创作绝不允许盗脸、偷声、魔改》。这一轮整治据称持续到 12 月底。对你来说，口播里如果用 AI 数字人、AI 配音或别人的视频片段，要确认授权并按要求勾选 AI 标识。",
      links: [
        { title: "小红书处置微短剧类笔记 4 万余篇、5000 多个账号", href: "https://www.xiaohongshuzc.com/news/xiaohongshu-weiduanju-zhili-4wan-biji-5000-zhanghao-20261125", site: "小红书运营每日简报（第三方）", date: "2026-11-25" },
      ],
    },
    {
      id: "platforms-douyin-bili",
      title: "抖音、B 站：时间窗内没有找到可核实的新动态",
      body: "抖音和 B 站在时间窗内都没有找到可靠的新报道或官方公告，所以不写具体话题和数字。作为背景提醒：第三方文章（11 月 23 日）称抖音 11 月扩大了 AI 内容强制标识的范围，图文、口播配图、混剪背景图和数字人直播都包括在内；B 站「大肥鱼」AI 账号的治理意见征询昨天已经写过，暂时没有看到后续治理结果。",
      links: [
        { title: "解读抖音11月AI新规：图文数字人等内容纳入强制标识范围", href: "https://geo.zhuaci.com/article/3088", site: "GEO研究中心", date: "2026-11-23" },
      ],
    },
  ],
  business: [
    {
      id: "business-lute",
      title: "Lute 完成 2,000 万美元种子前轮和种子轮：做触觉加视觉的机器人基础模型，成立 10 个月已在真实仓储场景部署",
      body: "Lute 官网 11 月 25 日宣布完成 2,000 万美元融资，种子轮由 OTB Ventures 和 FORWARD.one 共同领投，种子前轮由 Credo Ventures 和 Seedcamp 领投，Naval Ravikant 等参投；创始人包括前 PolyAI 机器学习负责人 Paweł Budzianowski（据 Sifted）。公司今年 1 月成立，和合作方共同设计了基于弹性体的紧凑触觉传感器和便携数据采集装置，第一个模型 Lute-0 是 video-action 模型。据 OTB，Lute-0 的预训练数据约为 π0.5 的 1/20、训练步数约为 1/4，在灵巧任务上追平 π0.5；Lute 官网称在一组零售 pick-and-place 任务上持平或更好、延迟低一半，这些都是内部评测。目前已部署在欧洲最大的汽车零部件分销商（年收入 60 亿美元），部署中的失败和人工接管都会回流成训练数据。对你来说，「触觉数据 + 部署回流」是具身创业里越来越常见的打法，它在华沙和圣马特奥招研究和工程岗位。",
      links: [
        { title: "Lute raised $20M to put intelligence to work", href: "https://www.lute.one/news/seed", site: "Lute", date: "2026-11-25" },
        { title: "Lute: Taking Physical AI from the Lab to Real Work Sites", href: "https://otb.vc/article/lute-taking-physical-ai-from-the-lab-to-real-work-sites/", site: "OTB Ventures", date: "2026-11-25" },
        { title: "PolyAI's ex-machine learning chief raises $20m for new robotics startup", href: "https://sifted.eu/articles/polyais-ex-machine-learning-chief-raises-20m-for-new-robotics-startup", site: "Sifted", date: "2026-11-25" },
        { title: "Lute Raises $20M to Give Robots a Sense of Touch", href: "https://x.com/i/trending/2125620504329621754", site: "X", date: "2026-11-26" },
      ],
    },
    {
      id: "business-physical-ai-funding",
      title: "11 月全球人形和 Physical AI 融资 26 亿美元、27 笔，比上月同期增长 208%；Agile Robots 软银领投 5 亿美元，估值 85 亿美元",
      body: "韩国 Invest News Global 11 月 25 日援引机器人数据平台 Humanoid Mega Hub 的统计：截至 11 月 25 日，本月全球人形机器人和 Physical AI 企业融资总额 26 亿美元（27 笔），比上月同期增长 208.2%，笔数减少 12.9%，前 7 笔占总额的 82.9%，风险投资轮次的金额中位数约 2,990 万美元。最大的两笔是 Genesis AI（11 月 17 日 A 轮 5 亿美元，估值 35 亿美元）和德国 Agile Robots（思灵机器人）。新浪财经 11 月 25 日（07:00，略早于时间窗）转载的文章称，Agile Robots 完成软银领投的 5 亿美元 F 轮，Nvidia、日立和 T.Capital 参投，投后估值 85 亿美元，累计融资约 20 亿美元，旗下包括 Franka Robotics，慕尼黑附近的新工厂年产能最多 1 万台人形机器人。对你来说，资金越来越集中到头部大额交易，同时 Franka 母公司拿到大额融资，对科研平台的供应和价格也会有影响。",
      links: [
        { title: "全球Physical AI融资规模激增3倍", href: "https://global.investnews.co.kr/zh/news/global-physical-ai-funding-surge-robotics", site: "INVEST NEWS GLOBAL", date: "2026-11-25" },
        { title: "软银5亿美元押注Agile Robots：估值85亿美元", href: "https://finance.sina.com.cn/wm/2026-11-25/doc-inizwwnr1921934.shtml", site: "新浪财经", date: "2026-11-25" },
      ],
    },
  ],
  world: [
    {
      id: "world-tariffs",
      title: "美国提出对 14 个贸易伙伴加征「产能过剩」关税：中国上限 20%、新加坡 10%，1 月 25 日听证后才生效",
      body: "Reuters 美东时间 11 月 25 日报道，USTR 公布为期 8 个月的「产能过剩」Section 301 调查结果，对包括中国、日本、欧盟在内的 14 个贸易伙伴提出 20%–40% 的最高潜在税率，但表示会按已达成或正在谈判的贸易协议设上限。中国的上限为 20%（叠加第一任期约 25% 的关税），如果 1 月 10 日到期的中美休战破裂则升到 40%；越南 20%（谈不拢 35%）；柬埔寨、印尼、马来西亚、泰国、孟加拉 18%；日、韩、台湾、欧盟、瑞士 15%；印度 17%（谈不拢 25%）；新加坡上限 10%。新关税要到 1 月 25 日公开听证之后才生效。中国驻美使馆称「产能过剩问题并不存在」，但没有威胁报复。对你来说，新加坡税率最低，但东南亚供应链和硬件价格仍会受到影响。",
      links: [
        { title: "Trump unveils new tariffs over excess industrial capacity", href: "https://www.reuters.com/3fec1b0a85a0/world/china/us-proposes-new-tariffs-14-trading-partners-fight-excess-factory-capacity-2026-11-25/", site: "Reuters", date: "2026-11-25" },
      ],
    },
    {
      id: "world-megaspeed",
      title: "新进展：美国商务部正式把新加坡 Megaspeed 等 7 家东南亚实体列入 Entity List",
      body: "接前两天的 Nvidia 与黄仁勋事件。Federal Register 11 月 25 日公布 BIS 的规则（11 月 23 日生效），把 Megaspeed International（新加坡）、Megaspeed（泰国）、PT Megaspeed International，马来西亚的 Speedmatrix 和 MSFusion，以及新加坡的 Swiftdata 和 Apex Enterprise Solutions 列入 Entity List，所有受 EAR 管辖的物项出口都需要许可证，审批时推定拒绝，理由是这些实体可能把先进计算芯片转给未授权的最终用户。据 SEN-X 转述 CNBC 和 Reuters，涉及调查的前 Megaspeed 高管 Alice Huang 是导致黄仁勋辞职风波的核心人物，Apex 是阿里巴巴子公司，阿里称其从未转移受限芯片。对你来说，新加坡的 GPU 租赁和转售渠道会更受审查，租算力时要留意供应商是否涉及这些名字。",
      links: [
        { title: "Additions to the Entity List", href: "https://www.federalregister.gov/documents/2026/11/25/2026-23999/additions-to-the-entity-list", site: "Federal Register", date: "2026-11-25" },
        { title: "U.S. adds Megaspeed to trade blacklist over export control concerns", href: "https://www.cnbc.com/2026/11/24/us-adds-megaspeed-to-trade-blacklist-over-export-control-concerns-.html", site: "CNBC", date: "2026-11-24" },
        { title: "SEN-X Daily Briefing, November 25, 2026", href: "https://senx.ai/news/2026-11-25-daily-ai-news", site: "SEN-X", date: "2026-11-25" },
      ],
    },
    {
      id: "world-shenzhou24",
      title: "神舟二十四号与空间站完成对接，中国空间站首次迎来外籍航天员",
      body: "神舟二十四号于北京时间 11 月 25 日 8:18 发射（略早于时间窗），乘组为汤洪波（指令长）、武毅和巴基斯坦航天员穆罕默德·齐尚·阿里。据新华网，飞船当天 11:56 对接于天和核心舱前向端口，整个对接过程约 3.5 小时；按任务计划，乘组随后进入核心舱，和神舟二十三号乘组「太空会师」（多家媒体报道已完成会师，这里没有逐一打开原文核对）。这是中国载人航天史上第一次中外航天员联合飞行，也是中国空间站第一次迎来外籍航天员。同日的新闻速递还提到，中国牵头推动全球首个生成式人工智能治理国际标准提案。",
      links: [
        { title: "神舟二十四号载人飞船与空间站组合体完成自主快速交会对接", href: "https://www.news.cn/20261125/1b798e77784340ebb180e06eb8c3de09/c.html", site: "新华网", date: "2026-11-25" },
        { title: "【源头新闻】每日新闻速递（2026年11月25日）", href: "https://www.qhbtv.com.cn/new_index/bwyc/2026-11-25/3849406.html", site: "青海网络广播电视台", date: "2026-11-25" },
      ],
    },
    {
      id: "world-sg-bonus",
      title: "新加坡公务员年终花红 1.55 个月，政府把 2026 年 GDP 增长预测上调到约 6%",
      body: "据《海峡时报》11 月 25 日报道，新加坡公共服务署（PSD）宣布全体公务员年终花红 1.55 个月（2025 年为 1.3 个月），加上 6 月的 0.45 个月年中花红，2026 年全年浮动花红为 2 个月；较低职级另有 300 或 600 新元的一次性补贴。PSD 说，这一决定考虑了贸工部最新把 2026 年 GDP 增长预测上调到约 6%（8 月时为 4.5%–5.5%），理由之一是全球 AI 相关投资热潮预计持续，带动制造业和批发贸易。人力部第三季度数据显示就业继续增长，但失业率和裁员略有上升。对你来说，这说明新加坡经济目前很受益于 AI 投资周期，也是年底薪资和就业市场的参考信号（NTU 不属于公务员体系，不直接适用）。",
      links: [
        { title: "Civil servants to receive 1.55-month year-end bonus", href: "https://www.straitstimes.com/singapore/civil-servants-to-receive-1-55-month-year-end-bonus", site: "The Straits Times", date: "2026-11-25" },
      ],
    },
  ],
  videos: [
    {
      title: "一面镜子，就能骗倒最先进的机器人",
      detail:
        "切入点：动物「照镜子测试」大家都听过，现在北大团队拿镜子测试机器人。关键数字：5 种主流策略（包括 π0.5）加了镜子后，成功率平均下降 10.8 到 56.7 个百分点，镜面桌面上最多下降 62.5 个百分点；50%–88% 的失败不是撞到镜子，而是去抓镜子里的倒影。结构：1）开头放「机器人去抓倒影」的画面（论文和代码仓库里的示意图）；2）讲实验设计：同一个任务、同一个模型，只多了一面镜子，还用不反光的挡板做对照；3）讲两类失败：幻影目标和定位错误；4）延伸到真实世界：玻璃门、不锈钢台面、反光地板；5）收尾：用你做人形机器人的身份讲「demo 里看不到的失败才是落地的难点」。",
    },
    {
      title: "人形机器人不用遥控教了？只看人类第一视角视频就能学会干活",
      detail:
        "切入点：大家看到的人形机器人 demo，背后很多是有人在遥控或遥操作采数据，这非常贵。关键数字：EgoLoAF 每个任务只用 150 条人类第一视角示范，在 Unitree G1 上得到 73.1 分，遥操作数据训练的是 74.4 分，采集效率高 4 倍；团队开源了 1,000 小时、1,284 个任务的数据。结构：1）先讲人形数据贵在哪里（遥操作需要 2 个人加一台真机）；2）讲做法：戴头戴相机干活，从视频还原身体和手的动作，再把机器人手「画」进画面；3）讲结果和局限：只有 4 个真机任务；4）延伸：同一天的 DiffGR00T、小鹏 IRON 量产，都说明人形正在从「能动」走向「能干活」；5）收尾讲你自己的判断：数据管线可能比模型结构更决定谁先落地。",
    },
    {
      title: "小鹏人形机器人明年量产：每 2.5 分钟下线一台，先去自家门店当导购",
      detail:
        "切入点：车企做人形，到底是噱头还是认真的？关键数字：IRON 170 cm、76 个自由度、1,500 多个触觉点、3 颗自研芯片；2027 年 1 月硬件量产，产线设计节拍为每 2.5 分钟一台，Q1 门店实习，Q2 对外交付。结构：1）开头放 IRON 自己走上台、拿话筒演讲的画面；2）拆解参数中真正重要的部分（全身控制、触觉、电池续航 20 分钟充电工作 1.5 小时）；3）讲「为什么先当导购」：首批场景以交互为主，操作密集的工作还早；4）对比海外：Lute 这类公司用触觉数据和真实部署切入；5）收尾：量产时间表和实际能干的活之间还有多大差距，用你的研究经验给出判断（判断部分要标明是个人观点）。",
    },
  ],
  sources: [
    "https://arxiv.org/list/cs.RO/new",
    "https://arxiv.org/list/cs.AI/new",
    "https://arxiv.org/list/cs.LG/new",
    "https://arxiv.org/list/cs.CV/new",
    "https://arxiv.org/abs/2611.32260",
    "https://arxiv.org/html/2611.32260",
    "https://egoloaf.github.io/",
    "https://arxiv.org/abs/2611.32665",
    "https://arxiv.org/html/2611.32665",
    "https://arxiv.org/abs/2611.32642",
    "https://arxiv.org/html/2611.32642",
    "https://mayberobolab.github.io/BARE-DOA/",
    "https://arxiv.org/abs/2611.32944",
    "https://arxiv.org/html/2611.32944",
    "https://arxiv.org/abs/2611.33158",
    "https://arxiv.org/html/2611.33158",
    "https://omniact.github.io/",
    "https://arxiv.org/abs/2611.31588",
    "https://arxiv.org/html/2611.31588",
    "https://jmarangola.github.io/one-phase-visual-rl/",
    "https://arxiv.org/abs/2611.33010",
    "https://arxiv.org/html/2611.33010",
    "https://github.com/iPPLab/robodojo-mirror",
    "https://www.xpeng.com/news/01a212b0d830a1e838d68a02a2110174",
    "https://cnevpost.com/2026/11/25/xpeng-ramps-up-physical-ai-push-2026-ai-day/",
    "https://www.humanoidsdaily.com/news/xpeng-details-mass-production-iron-humanoid-at-ai-day-2026-confirms-unisex-form-factor-and-vla-3-0",
    "https://mekawire.com/zh/news/black-ai-tokyo-humanoid-startup-seed-round-incubate-fund-in-house-prototype-20261125",
    "https://openai.com/index/gpt-6-models-demonstrate-intrinsic-protein-design-capabilities/",
    "https://senx.ai/news/2026-11-25-daily-ai-news",
    "https://workspaceupdates.googleblog.com/2026/11/mcp-servers-cli-standardized-usage-tiers-now-available.html?hl=en_EN",
    "https://claude.com/resources/articles/skills-over-mcp-tasks-and-more",
    "https://www.cnbc.com/2026/11/25/nvidia-ai-stock-tech-selloff.html",
    "https://www.xiaohongshuzc.com/news/xiaohongshu-weiduanju-zhili-4wan-biji-5000-zhanghao-20261125",
    "https://geo.zhuaci.com/article/3088",
    "https://www.lute.one/news/seed",
    "https://otb.vc/article/lute-taking-physical-ai-from-the-lab-to-real-work-sites/",
    "https://sifted.eu/articles/polyais-ex-machine-learning-chief-raises-20m-for-new-robotics-startup",
    "https://global.investnews.co.kr/zh/news/global-physical-ai-funding-surge-robotics",
    "https://finance.sina.com.cn/wm/2026-11-25/doc-inizwwnr1921934.shtml",
    "https://www.reuters.com/3fec1b0a85a0/world/china/us-proposes-new-tariffs-14-trading-partners-fight-excess-factory-capacity-2026-11-25/",
    "https://www.federalregister.gov/documents/2026/11/25/2026-23999/additions-to-the-entity-list",
    "https://www.cnbc.com/2026/11/24/us-adds-megaspeed-to-trade-blacklist-over-export-control-concerns-.html",
    "https://www.news.cn/20261125/1b798e77784340ebb180e06eb8c3de09/c.html",
    "https://www.qhbtv.com.cn/new_index/bwyc/2026-11-25/3849406.html",
    "https://www.straitstimes.com/singapore/civil-servants-to-receive-1-55-month-year-end-bonus",
    "https://x.com/i/trending/2125519378259353678",
    "https://x.com/i/trending/2125537446683422982",
    "https://x.com/i/trending/2125693580673012124",
    "https://x.com/i/trending/2125778363188949307",
    "https://x.com/i/trending/2125427745606033643",
    "https://x.com/i/trending/2125620504329621754",
  ],
};
console.log(JSON.stringify(BRIEF,null,1))
