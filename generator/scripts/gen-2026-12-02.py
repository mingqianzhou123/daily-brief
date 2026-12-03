import json
I=lambda s,r,a,c:{"src":"asset:"+s,"ratio":r,"alt":a,"credit":c}
L=lambda t,h,s,d=None:({"title":t,"href":h,"site":s,"date":d} if d else {"title":t,"href":h,"site":s})

act_algo=I("paper-1","2764/763","ACT 架构：左为训练时的 CVAE encoder（把关节和动作序列压成 style 变量 z），右为策略本体：4 路相机图像经 ResNet 与关节、z 一起进 transformer encoder，decoder 用固定位置编码一次输出整段动作序列","ALOHA 项目页 algo.png（对应 arXiv:2304.13705 Fig. 3）")
act_setup=I("paper-1b","3000/2250","ALOHA 硬件全景：两对 leader / follower 机械臂、4 个相机和 3D 打印部件，整套不到 2 万美元","arXiv:2304.13705 Fig. 1 原图")
act_tasks=I("paper-5","1247/2025","6 个真机任务的初始化与子任务分解：Slide Ziploc、Slot Battery、Open Cup、Thread Velcro、Prep Tape、Put On Shoe","arXiv:2304.13705 Fig. 5")
hs_over=I("paper-2","2400/1131","Holosoma-Local 与 Holosoma-Global 示意：Local 在机身航向坐标系里跟踪未来若干帧参考关节与骨盆朝向；Global 额外观测世界位姿，用 dense 或 5 点稀疏命令","arXiv:2611.40248 Figure 2（由论文源文件 PDF 原图导出）")
hs_teaser=I("paper-2b","2400/1407","Unitree G1 真机：遥操作完成取放后，Holosoma-Global 只用激光惯性里程计做位姿来源重放同一动作，把瓶子放到目标位置","arXiv:2611.40248 Figure 1（由论文源文件 PDF 原图导出）")
cds_m=I("paper-3","2000/650","CDS 无监督发现 steering 方向：在冻结 action expert 的每个去噪步加偏移，用对比目标让同一方向在不同场景效果一致、不同方向效果不同","arXiv:2611.39249 Figure 3")
cds_b=I("paper-6","2032/730","基础策略（上）与 grad steering（下）对比：仿真两例、真机三例，目标来自点击、VLM 或方向键，steering 后抓对物体、放对位置","arXiv:2611.39249 Figure 2")
sr_f1=I("paper-4","2917/1500","三种评测条件示意：(a) 初始状态覆盖——标准初始状态下微调后分数上升，平移摆放后反而下降；(b) 送入的指令——去掉附加文本后模型其实稳健；(c) 执行步数——更频繁重规划能提高成功率","arXiv:2611.38676 Figure 1（由论文源文件 PDF 原图导出）")

papers=[
{"id":"paper-act","deepRead":True,"short":"ACT / ALOHA","title":"Learning Fine-Grained Bimanual Manipulation with Low-Cost Hardware",
"orgs":"Stanford / UC Berkeley / Meta（Tony Z. Zhao、Vikash Kumar、Sergey Levine、Chelsea Finn），RSS 2023",
"claim":"他们证明了：一套不到 2 万美元的低成本双臂遥操作硬件 ALOHA，加上一次预测一整段动作的 Transformer CVAE 策略 ACT，只用约 10 分钟、50 条人类示教，就能在真机上学会开半透明调料杯、插电池等 6 个毫米级精细双臂任务，成功率 80–90%。",
"delta":"实际对比的前作是 BeT（2022）、RT-1（2022）、VINN（2021）和 BC-ConvMLP，都是单步预测动作。同样数据下，ACT 在两个仿真任务（scripted / human 两种数据）上比最好的前作分别高 59、49、29、20 个百分点（正文 Sec. V），真机 Slide Ziploc 和 Slot Battery 的最终步骤四个基线全是 0。属于新方法（action chunking + temporal ensemble + CVAE）加新设定（低成本硬件做精细双臂）。我的判断：真正改变领域的是 action chunking 这一个点，其余是让它在真人数据上跑通的配套。",
"mechanism":"关键 insight：一次预测 k 步动作，相当于把模仿学习里复合误差累积的有效决策步数缩短 k 倍，同时能吸收人类示教中停顿这类非马尔可夫行为。Fig. 7(a)：去掉 temporal ensemble 后，k=1 时 4 个仿真设定平均成功率 1%，k=100 升到 44%；给 BC-ConvMLP 和 VINN 加上 chunking 也同样变好。CVAE 是为人类数据准备的：在 human 数据上去掉 CVAE，成功率从 35.3% 掉到 2%（Fig. 7(c)）。",
"evidence":{"mainResult":"Table I：仿真 Cube Transfer 最终 Transfer 成功率 ACT 86%（scripted）/ 50%（human），最好基线 BeT 27 / 1；Bimanual Insertion 的 Insert 32 / 20 对 BeT 3 / 0；真机 Slide Ziploc 的 Open 88%、Slot Battery 的 Insert 96%，四个基线全部为 0。Table II：其余 4 个真机任务最终步骤 Open Cup 84%、Thread Velcro 20%、Prep Tape 64%、Put On Shoe 92%，BeT 全部为 0。用户研究：遥操作从 50 Hz 降到 5 Hz，耗时增加 62%（Fig. 7(d) 与 Sec. VI-C）。",
"baselines":"基线有代表性但不算公平地强：四个基线都是作者在 50 条示教的单任务设定下重训的，RT-1 原本是为大规模多任务数据设计的，放在这里吃亏；同期的 Diffusion Policy 没有出现在对比里（两篇几乎同时发表）。真机只有 Table I 两个任务对比了全部基线，Table II 的 4 个任务只和 BeT 比。",
"metrics":"按子任务分阶段报成功率，很适合精细操作，能看出卡在哪一步（例如 Thread Velcro 抓取 40%、插入 20%）。但真机每任务只有 1 个 seed、25 次评测，没有置信区间；「10 分钟示教」只算数据采集时间，不包括硬件搭建和每个任务的调参。"},
"gap":"每个任务单独训练一个策略，没有语言条件，也没有跨任务或跨场景泛化测试，物体初始摆放范围较窄，所以 80–90% 是分布内成功率。Thread Velcro 只有 20%，说明需要强视觉闭环的抓取仍是短板。CVAE 的多模态能力在推理时基本没用上（z 取先验均值），论文的成功更多来自 chunking，而不是生成式建模本身。",
"whyConsensus":"它第一次把「低成本硬件 + 少量真机示教 + 精细双臂」做成任何实验室都能复现的完整配方：硬件 BOM、代码、数据全部开源，结果在真机上肉眼可见。action chunking 简单到一句话讲清，而且 Fig. 7(a) 证明它对别的方法也有效，所以很快成了默认做法。",
"followups":"Mobile ALOHA（2024，加移动底座并与静态 ALOHA 数据共训练）、Google DeepMind 的 ALOHA 2 / ALOHA Unleashed（2024）；Diffusion Policy 同期采用动作块 + receding horizon；π0 / π0.5、GR00T 系列的 action head 都输出动作块；Hugging Face LeRobot 把 ACT 作为默认基线之一，SO-100/101 低成本机械臂 + ACT 成了入门标配。",
"inHindsight":"CVAE 的多模态表达后来被 diffusion / flow matching 取代；temporal ensemble 会带来平滑和延迟，现在更常见的是 real-time chunking 这类处理块间衔接的方法；单任务、无预训练、无语言的设定已被大规模预训练 VLA 取代；关节空间的 leader-follower 遥操作绑定具体机械臂，跨本体和人形全身遥操作都要另起炉灶。",
"relevance":"对你：人形 loco-manipulation 的数据管线本质上还是「遥操作 + 动作块策略」，今天的 Holosoma-Tracker 就是在给这类策略供数据；chunk 长度和执行步数仍是关键旋钮，今天 AIST 那篇显示仅改执行步数就能改变 VLA 排名，复现时要报清楚。",
"body":"2023 年 Stanford 的 Tony Zhao 等人用不到 2 万美元搭了一套双臂遥操作系统 ALOHA，再配一个叫 ACT 的 Transformer 策略：不是每步预测一个动作，而是一次预测接下来一整段动作。只用 50 条、约 10 分钟示教，机器人就学会了插电池、开调料杯、给假人脚穿鞋这类精细操作，成功率 80–90%，而当时其他方法基本是 0。今天 π0、GR00T 的「动作块」都可以追溯到这里。",
"tags":["dexterous","bimanual","imitation learning"],
"image":act_algo,"images":[act_algo,act_setup,act_tasks],
"table":{"caption":"Table I 节选：最终子任务成功率（%）。仿真列为 scripted / human 两种示教数据","source":"数字从论文原文抄录（arXiv:2304.13705 Table I）；仿真为 3 个 seed × 50 次评测，真机为 1 个 seed × 25 次评测",
 "columns":["方法","Cube Transfer · Transfer（sim）","Bimanual Insertion · Insert（sim）","Slide Ziploc · Open（real）","Slot Battery · Insert（real）"],
 "rows":[["BC-ConvMLP","1 / 0","1 / 0","0","0"],["BeT","27 / 1","3 / 0","0","0"],["RT-1","2 / 0","1 / 0","0","0"],["VINN","3 / 0","1 / 0","0","0"],["ACT","86 / 50","32 / 20","88","96"]],
 "align":["start","end","end","end","end"]},
"video":{"title":"ALOHA / ACT 项目页：遥操作与自主策略真机视频","href":"https://tonyzhaozh.github.io/aloha/","site":"tonyzhaozh.github.io","caption":"含遥操作合集和 6 个任务的自主执行视频"},
"links":[L("arXiv:2304.13705","https://arxiv.org/abs/2304.13705","arXiv"),L("HTML 全文","https://arxiv.org/html/2304.13705v1","arXiv"),L("项目页","https://tonyzhaozh.github.io/aloha/","GitHub Pages"),L("代码 tonyzhaozh/act","https://github.com/tonyzhaozh/act","GitHub")]},

{"id":"paper-holosoma","pick":True,"short":"Holosoma-Tracker","title":"Holosoma-Tracker: Open, Reproducible, and Deployable Humanoid Whole-body Tracking",
"orgs":"Amazon FAR（Frontier AI & Robotics）：Jinkun Cao、Shibo Zhao、Adam Setapen、Guanya Shi、Karen Liu、Pieter Abbeel、Rocky Duan、Carmelo Sferrazza",
"whyPicked":"证据扎实（同一 MuJoCo 协议重测 9 个已发布 G1 tracker，加真机动捕测试和 4 名操作员不知情的遥操作对比）+ 可复用（只用约 850 小时公开动作数据，代码、checkpoint 和评测协议全部开源）+ 来源可信（Abbeel、Guanya Shi、Karen Liu）。",
"claim":"他们做到了：只用公开动作数据训练出一个开源 G1 全身 tracker，在统一协议下 Locomotion 的身体和腕部误差低于全部 9 个已发布基线，真机遥操作成功率不低于 SONIC；加入世界位姿观测的 Global 版本把真机根部漂移降低约 10 倍（动捕）和 5 倍（激光惯性里程计）。",
"delta":"最强前作是 NVIDIA 的 SONIC（三个发布版本），另有 HEFT、Humanoid-GPT、TeleopIT、ScaleBFM、HoloMotion。训练配方建立在 BeyondMimic 的 PPO 之上，算法不新。新在设定和工程：只用公开数据、统一评测协议、开源全部组件，外加一个观测世界位姿、用 dense 或 5 点稀疏命令的全局 tracker。我的判断：分量在「可复现的开放基线」，不是能力跃迁。",
"mechanism":"一个关键设计：actor 拆成 encoder–decoder，decoder 只通过 latent code 看参考动作，所以别的命令（5 点稀疏命令、带世界位姿的命令）可以各接一个 encoder 驱动同一个 decoder；Global 版靠观测参考根部的世界位置来消除漂移。Table 1 中 Global 的 Locomotion 根部误差是 0.030 m，Local 是 0.749 m，代价是 HumanTracker 的 human-likeness 从 51.2 降到 30.3（Table 2）。",
"evidence":{"mainResult":"Table 1（MotionDecode 留出集）：Locomotion-80 身体误差 Holosoma-Local 26.81 mm，SONIC 29.73，HEFT 31.88；Ground-60 成功率 Local 78.3%、Global 86.7%，SONIC 66.7%，ScaleBFM-XL 85.0%。Table 2（HumanTracker 2,500 段）总成功率 Local 90.3%、SONIC 89.4%、Humanoid-GPT 90.7%。Table 3（真机四段动作）平均根部误差 SONIC v1.1 0.65 m、Local 0.59 m、Global（动捕）0.06 m、Global（Super Odometry）0.13 m。Table 4 遥操作：Kneel-down PnP 成功率 Local 72.6%，SONIC v1.1 SMPL 模式 71.3%、G1 模式 10.5%；4-in-a-row PnP 85.2% 对 82.5%。",
"baselines":"比较公平：9 个基线都用官方 checkpoint 在同一套 MuJoCo 流程里跑，并先复现它们在原基准上的公开数字。但每个基线的训练语料不同，数据和配方的贡献无法分开（作者在 Limitations 承认）；真机只对比了 SONIC v1.1 一个基线。",
"metrics":"仿真用局部坐标的身体、腕部误差加成功率，和「跟得准、不摔」对口；遥操作用成功率和单次耗时，直接测「能不能拿来采数据」，4 名操作员每人分两班、不知道运行的是哪个 tracker。真机 Table 3 只有四段 clip 的平均值，没有方差。"},
"gap":"Local 版多数指标只是小幅领先（Locomotion 身体误差 26.81 对 29.73 mm），HumanTracker 总成功率 90.3% 还略低于 Humanoid-GPT 的 90.7%，地面动作上 ScaleBFM-XL 仍更好；真机评测样本小，小差异不可靠。PPO 版训练要 6,000 L40S GPU-hours，便宜两个数量级的 SuperMimic 配方仍是实验性的；遥操作精度最终受在线 retarget 限制。",
"relevance":"对你几乎可以直接用：G1 + 公开数据 + 开源 checkpoint，可以替换 SONIC 作为下层 WBC，给 loco-manipulation 采集遥操作数据或作为 VLA 的 S1；它的统一评测协议也适合拿来测你自己的 tracker。",
"body":"人形机器人的全身 tracker 负责把人的动作变成机器人关节命令，是遥操作和采数据的底座，但现有方案各用各的数据、各测各的指标，很难比较。Amazon FAR 这篇只用约 850 小时公开动作数据训练 G1 tracker，把代码、模型和评测协议全部开源，并在同一套流程里重测了 9 个已发布 tracker。局部版在多数指标上小幅领先，全局版把真机漂移从 0.59 m 降到 0.06 m。",
"tags":["humanoid","WBC","motion tracking","sim2real"],
"image":hs_over,"images":[hs_over,hs_teaser],
"table":{"caption":"Table 1 节选：MotionDecode 留出集，误差为局部坐标（mm），Root 为 Locomotion 终点根部误差（m）","source":"数字从论文原文抄录（arXiv:2611.40248 Table 1）",
 "columns":["方法","Loco 身体误差","Loco Root","Manip 身体误差","Ground-60 成功率 %"],
 "rows":[["SONIC","29.73","0.527","45.62","66.7"],["HEFT","31.88","0.561","36.03","56.7"],["ScaleBFM-XL","38.66","0.766","37.76","85.0"],["HoloMotion","33.01","1.166","43.01","10.0"],["Holosoma-Local","26.81","0.749","33.85","78.3"],["Holosoma-Global","27.88","0.030","28.54","86.7"]],
 "align":["start","end","end","end","end"]},
"links":[L("arXiv:2611.40248","https://arxiv.org/abs/2611.40248","arXiv"),L("HTML 全文","https://arxiv.org/html/2611.40248","arXiv"),L("代码 amazon-far/holosoma","https://github.com/amazon-far/holosoma","GitHub")]},

{"id":"paper-cds","short":"CDS","title":"Unlocking Hidden Skills of Generalist Robot Policies by Steering Them in the Right Direction",
"orgs":"UC Berkeley（Ahmet Berke Gokmen、Atakan Topcu、Fiona Ryan、Yutong Bai、Sergey Levine、Trevor Darrell）",
"whyPicked":"Insight（正确但低概率的动作从初始噪声出发只能靠罕见样本碰到，而每个去噪步推一小下就能直接到达）+ 证据扎实（4 种策略含 2 个 WAM、对比 FRS/FC/AFI/COAST、随机方向消融、真机 Franka 共 133 次试验）+ 来源可信（Levine、Darrell）。",
"claim":"他们做到了：不改权重、不用标签，只在 flow matching 策略的每个去噪步给动作表示加上学到的「方向偏移」，就能把冻结的 VLA 或 WAM 引向指定的物体或位置。π0.5 在 LIBERO Hard-62 上从 5.3% 提到 20.6%，真机 Franka 得分从 32% 提到 79%。",
"delta":"最强前作是噪声空间 steering：FRS（反推参考动作对应的初始噪声）、Flow Control（用键盘等实时命令改噪声）、DSRL（用 RL 训练噪声策略），以及表征层面的 COAST 和 affordance 引导的 AFI。新在方法：作用点从初始噪声换成每个去噪步的内部表示，方向用对比学习从已有示教中无监督学出，思路和 LLM 里的 Activation Addition / CAA 同源。",
"mechanism":"关键 insight：策略分布里低概率但正确的那个模态，从初始噪声出发只有极少数样本能落进去；每步加一个小偏移，等价于对策略自身的动作分布重新加权（Appendix B 命题 1），所以能到达但不会推出分布外。Table 3：噪声搜索优化 100 步只到 15.6%、每次 9.82 s，CDS(grad) 2 步到 19.9%、0.52 s；Table 4 中随机方向只有 4.9%，和基线 5.3% 持平，说明起作用的是学到的方向。",
"evidence":{"mainResult":"Table 1（Hard-62）：π0.5 5.3→20.6、π0 2.2→8.2、FastWAM 1.3→10.1、Cosmos Policy 2.7→10.3（CDS grad），最好的对比方法不超过 8.1。Table 2（RoboLab-120，π0.5-DROID）任务完成率 26.4→33.1，FRS 27.2。Table 6（真机 Franka，部分成功算半分）：基础策略 32%（47 次）、FRS 45%（41 次）、CDS 79%（45 次）。",
"baselines":"基线比较全，FRS、FC、AFI、COAST 用同一观测管线和同一噪声种子流，AFI 与 COAST 是作者复现。但要注意 LIBERO-PRO 上 CDS 在物体和语言扰动上反而掉分：π0.5 的 Obj. 86.5→73.2、Lang. 96.4→84.1，π0 的 Obj. 79.0→64.2，四项平均只从 58.9 提到 63.8。",
"metrics":"成功率测的是「给对目标后策略能不能执行」，不是策略自己读懂指令：CDS 需要外部提供 3D 目标（点击、VLM 或方向键）。真机由知道是哪个方法的作者事后打分，部分成功算一半，有评分偏差空间。"},
"gap":"增益集中在「策略本来就选错物体」的任务上，Hard-62 本身就是挑基线成功率不超过 40% 的任务；在策略原本会做的扰动上 steering 会伤害性能，绝对成功率也仍低（20.6%）。真机评分未盲；全自动流程里 VLM 选错目标的误差只在 Table 8 粗略看了一次，没有和 steering 本身的误差完全拆开。",
"relevance":"对你：人形 VLA 和不少 WBC 也用 flow / diffusion 头，CDS 提供了一个不用重训的「方向旋钮」，可以把「抓哪个物体、用哪只手」做成测试时控制；前提是这个动作已在策略分布里，否则 steering 也解锁不出来。",
"body":"通用机器人策略常常会做那个动作，却抓错物体或放错位置。Berkeley 这篇不改权重，只在每个去噪步给 action expert 的内部表示加一个学到的偏移，就能把策略推向人或 VLM 指定的目标。π0.5 在难任务集上从 5.3% 到 20.6%，真机 Franka 从 32% 到 79%；代价是在策略本来会做的扰动任务上有时会掉分。",
"tags":["VLA","world model","steering"],
"image":cds_m,"images":[cds_m,cds_b],
"table":{"caption":"Table 1 节选：LIBERO Hard-62 任务成功率（%），四种冻结策略","source":"数字从论文原文抄录（arXiv:2611.39249 Table 1）",
 "columns":["方法","π0.5","π0","FastWAM","Cosmos Policy"],
 "rows":[["基础策略","5.3","2.2","1.3","2.7"],["+ FRS","7.2","3.5","1.6","2.5"],["+ FC","7.3","3.9","1.2","3.9"],["+ AFI","8.1","3.7","3.6","3.4"],["+ COAST","6.5","3.5","1.7","2.3"],["+ CDS (lookup)","17.4","5.8","8.1","6.1"],["+ CDS (grad)","20.6","8.2","10.1","10.3"]],
 "align":["start","end","end","end","end"]},
"video":{"title":"CDS 项目页：方法总览视频与真机 steering 演示","href":"https://berkegokmen1.github.io/contrastive-direction-steering/","site":"berkegokmen1.github.io","caption":"项目页内嵌 overview 视频"},
"links":[L("arXiv:2611.39249","https://arxiv.org/abs/2611.39249","arXiv"),L("HTML 全文","https://arxiv.org/html/2611.39249","arXiv"),L("项目页","https://berkegokmen1.github.io/contrastive-direction-steering/","GitHub Pages")]},

{"id":"paper-srnmp","short":"成功率不是模型属性","title":"Success Rates Are Not Model Properties: Controlled Diagnostics for VLA Evaluation",
"orgs":"日本产业技术综合研究所 AIST（Kohsuke Ide、Hiroki Nishizawa、Ryousuke Yamada、Yue Qiu、Yoshihiro Fukuhara、Hirokatsu Kataoka、Yutaka Satoh）",
"whyPicked":"Insight（同一个模型只改初始状态、指令文本或执行步数，成功率就能差几十个点，甚至颠倒模型排名）+ 证据扎实（10 个公开 VLA checkpoint、bootstrap 置信区间、换参考模型和阈值做敏感性分析）+ 可复用（方法简单，被测 checkpoint 全部公开；论文给的代码仓库目前打开是 404）。",
"claim":"他们证明了：VLA 在 LIBERO 等基准上的成功率取决于评测条件，包括测哪些初始状态、送入什么指令文本、两次观测之间执行多少步动作。固定模型只改条件，成功率可变动几十个百分点，而且不同模型反应不同，足以改变谁排第一。",
"delta":"前作 LIBERO-Plus、LIBERO-PRO 是「加扰动看掉多少」的鲁棒性基准；本文是新问题：把评测条件当作自变量做受控诊断，问「模型之间的差距在换条件后还成不成立」，而不是再造一个更难的 benchmark。思路上接 D'Amour 等人 2022 年的 underspecification。",
"mechanism":"关键观察：LIBERO-Object 每个任务的 50 个标准初始状态里，目标物几乎不动（Table 4：10 个任务中 6 个目标移动范围为 0.0 cm），所以 98% 的分数可能主要反映对固定位置的拟合。作者把物体平移，只保留另一个模型 VLA-JEPA 成功率至少 75% 的摆放（reference-selected conditions），保证任务可解，再看各模型掉多少。",
"evidence":{"mainResult":"Table 2：执行步数 h=10 时，X-VLA 标准初始状态成功率 97.8%，参考条件下只有 22.1%；π0.5 从 98.2% 到 89.5%。默认 h 下 π0 从 70.5% 掉到 8.6%。指令：去掉 LIBERO-Plus 附加在指令后的参数，两个 SmolVLA 模型成功率最多提高 51.7 个点，其他 8 个模型变化不超过 8.2 个点（Sec. 4.2）。执行步数：h=10 让 LIBERO 上 6 个模型中 5 个的标准分上升（Sec. 4.3）。",
"baselines":"这是评测方法论文，没有传统意义的基线。被测的 10 个模型（π0、π0.5、SmolVLA、X-VLA、OpenVLA-OFT、MolmoAct2、EVO-1、VLA-JEPA 等）都用公开 checkpoint 和随附配置，较公平。参考模型的选择会影响条件集合，作者在 Table 8、9 换了参考模型和阈值检查结论是否稳定。",
"metrics":"指标就是成功率本身，关键在「参考条件」是否算同等难度的同一任务：用另一个模型能做成来保证可解，但可能偏向和参考模型相似的策略。真机方面只做了间接检查（Appendix D.2）。"},
"gap":"全部证据来自仿真（LIBERO 家族加 SimplerEnv）。Appendix D.2 显示，参考条件下的排序和标准分对真机排名的 Kendall τ 都是 0.60，新条件并不比标准分更能预测真机表现；平移只动一个物体；指令效应主要来自两个 SmolVLA 模型。它证明了「旧分数不可靠」，但还没证明「新流程更接近真实能力」。",
"relevance":"对你：报 VLA 或人形策略成功率时，要固定并写清初始状态分布、指令文本、执行步数和控制频率；拿别人 checkpoint 对比时用同一个 h，否则排名可能是评测设置造成的。论文 Sec. 5 列出了六项该报告的评测条件，可以直接当 checklist。",
"body":"VLA 论文都靠 LIBERO 这类基准的成功率比高低，但 AIST 这篇发现成功率不是模型自己的属性。同一个模型，换一批物体摆放、删掉指令末尾几个参数、或改一下每次执行几步动作，成功率能差几十个点：X-VLA 标准分 97.8%，物体挪个位置只剩 22.1%。模型排名也可能因此反转。",
"tags":["VLA","benchmark","evaluation"],
"image":sr_f1,"images":[sr_f1],
"table":{"caption":"Table 2：LIBERO-Object 标准初始状态（B）与参考条件（F_ref）成功率（%），默认执行步数与 h=10","source":"数字从论文原文抄录（arXiv:2611.38676 Table 2）",
 "columns":["模型","默认 h","默认 h：B","默认 h：F_ref","h=10：B","h=10：F_ref"],
 "rows":[["π0","50","70.5","8.6","87.3","12.9"],["π0.5","50","85.7","40.2","98.2","89.5"],["SmolVLA","50","74.8","13.3","94.3","36.9"],["SmolVLA-LP","50","87.2","16.4","98.5","61.0"],["X-VLA","30","99.0","22.3","97.8","22.1"]],
 "align":["start","end","end","end","end","end"]},
"links":[L("arXiv:2611.38676","https://arxiv.org/abs/2611.38676","arXiv"),L("HTML 全文","https://arxiv.org/html/2611.38676","arXiv")]},
]

labs=[
{"id":"labs-amazon-ergo","title":"Amazon 发布首个开源权重大模型 Ergo：1.1T 参数 MoE、每 token 激活 55B，Bedrock 上每百万 token 输入 1 美元、输出 3 美元",
"body":"AWS re:Invent 上，Amazon Frontier Model Research 发布 Ergo，定位是做软件工程和 agent 工作流的开源权重模型，权重放在 Hugging Face，可自建部署或微调。官方给出的规格：1.1T 总参数、每 token 激活 55B、1M 上下文、最长输出 128K；Bedrock 上跑在 Trainium3，每秒 400 多个输出 token，价格为输入 1 美元、输出 3 美元每百万 token，Turbo 模式称可达每秒 2,200 token（限量预览）。官方称它在其报告的 7 个编程基准上是美国开源权重模型第一；在 Amazon 内部留出任务上比 Kimi K3.1 Pro 快 50%、成本低约 10%。这些都是厂商自测，HN 首页的发布帖已有 1,024 分、433 条评论。对你：同一天 Amazon FAR 开源了 Holosoma-Tracker，Amazon 正在从模型到机器人全线走开源路线，值得关注它的 FAR 团队动向。",
"links":[L("Introducing Amazon Ergo","https://www.aboutamazon.com/amazon-ergo","About Amazon","2026-12-01"),L("AWS builds for more ambitious agents","https://aws.amazon.com/blogs/aws/aws-builds-for-more-ambitious-agents/","AWS News Blog","2026-12-01"),L("Amazon Ergo-1.0 模型卡","https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html","AWS 文档"),L("HN 讨论：Amazon Ergo","https://news.ycombinator.com/item?id=50718402","Hacker News")],
"image":I("news-1","2000/1125","Amazon Ergo 发布页主视觉","About Amazon 官方发布页配图"),
"table":{"caption":"Ergo 官方规格与价格（Bedrock）","source":"数字从 Amazon 官方发布页与 Bedrock 模型卡抄录","columns":["项目","数值"],"rows":[["总参数 / 每 token 激活","1.1T / 55B"],["上下文 / 最长输出","1M / 128K tokens"],["输出速度（标准 / Turbo 预览）","400+ / 2,200 tokens/s"],["价格（输入 / 缓存输入 / 输出）","$1 / $0.03 / $3 每百万 token"]],"align":["start","end"]}},
{"id":"labs-lg-cloid","title":"LG 首次公开双足版人形 CLOiD 外观，将在 CES 2027 前一天（1 月 5 日）的发布会上正式亮相",
"body":"LG 电子 12 月 1 日发出 CES 2027「LG World Premiere」邀请函，画面里第一次出现用两条腿站立的 CLOiD。发布会定于 1 月 5 日上午 8 点在拉斯维加斯 Mandalay Bay 举行，主题是「Where Physical AI moves life forward」，由 CEO 柳在哲做主题演讲，方向是把 physical AI 融入家电和机器人。目前只有一张邀请函图片，规格、自由度、价格和上市时间都没有公布 [细节未披露]。加上此前三星确认 CES 首秀自研人形，韩国两大家电厂都把人形押在家庭场景。对你：家庭场景的双足人形对 loco-manipulation 的需求最直接，可以留意 CES 上它是演示还是真的能做家务。",
"links":[L("LG Electronics Unveils Bipedal Humanoid Robot CLOiD","https://www.chosun.com/english/industry-en/2026/12/01/7DV7VIBFCNEKRE67BL2CVSGG7A/","Chosun Biz","2026-12-01")],
"image":I("news-2","1200/630","LG CES 2027 发布会邀请函上的双足 CLOiD 人形机器人","朝鲜日报 ChosunBiz 原文配图（LG 电子邀请函）")},
]

industry=[
{"id":"industry-aisi","title":"英国 AISI：GPT-6 Astra 与 GPT-6.2 Astra 攻破其最难的网络靶场 Zero Energy，6.2 Astra 最快一次 5 小时 18 分、约 50 美元",
"body":"英国 AI Security Institute 和 NCSC 合作搭建了一系列更难的网络靶场，Zero Energy 模拟一家做敏感研究的公司内网，按安全最佳实践设计，而且第一次没有预埋攻击路径。12 月 1 日的博客称，GPT-6.2 Astra 12 次全部攻破，GPT-6 Astra 11 次完成的运行全部攻破（第 12 次因基础设施问题提前结束），GPT-5.6 Sol 全部失败；测试时关闭了模型的网络安全防护。6.2 Astra 中位每次成本 168 美元，GPT-6 Astra 为 429 美元；AISI 称两者都表现出「原创的实验性安全研究」行为，这是此前靶场中没见过的。NCSC 同日发文说这代表攻击能力的显著跃升，但不能据此认为 AI 能可靠攻破任何加固机构。对你：这是「agent 自主长程试错」能力的硬证据，做科普口播时比 benchmark 分数更直观。",
"links":[L("GPT-6 Astra and GPT-6.2 Astra solve Zero Energy","https://www.aisi.gov.uk/blog/gpt-6-astra-and-gpt-6-2-astra-solve-zero-energy-our-hardest-cyber-range-to-date","AISI","2026-12-01"),L("A major step change in AI's offensive cyber capability demands a response","https://www.ncsc.gov.uk/blogs/major-step-change-in-ais-offensive-cyber-capability-demands-response","NCSC")],
"image":I("news-3","800/418","AISI 博客题图：GPT-6 Astra 与 GPT-6.2 Astra 攻破 Zero Energy","AISI 官方博客题图"),
"table":{"caption":"Zero Energy 靶场结果","source":"数字从 AISI 官方博客抄录","columns":["模型","攻破次数","中位每次成本"],"rows":[["GPT-6.2 Astra","12 / 12","$168"],["GPT-6 Astra","11 / 11（第 12 次因基础设施问题中止）","$429"],["GPT-5.6 Sol","0","—"]],"align":["start","end","end"]}},
{"id":"industry-kyber-galaxy","title":"NVIDIA 与 SpaceX 发布太空 AI 计算平台 Kyber Galaxy：把 Vera Rubin NVL72 塞进三分之一体积，2027 年随星舰卫星入轨",
"body":"在 GTC Washington, D.C.，NVIDIA 发布 NVIDIA Space Computing 平台，核心是和 SpaceX 共同设计的 Kyber Galaxy，用于轨道数据中心。官方称它把 72 颗 Rubin GPU、36 颗 Vera CPU 的 Vera Rubin NVL72 做成抗辐射、无线缆的紧凑设计，质量和体积约为地面版的三分之一，每颗卫星最高 3.6 exaflops NVFP4 推理性能；供电全靠太阳能，散热用液冷回路加可展开辐射板。Musk 称首批 SpaceX 数据中心预计明年第三季度开始发射（TechCrunch 报道）。目前没有任何在轨实测数据，太空数据中心的经济性仍是厂商叙事 [待验证]。对你：算力瓶颈正在从芯片转向电力和散热，这条可以作为「AI 基础设施去哪」的口播素材。",
"links":[L("NVIDIA Launches Vera Rubin NVL72 Space Computing Platform in Partnership With SpaceX","https://nvidianews.nvidia.com/news/nvidia-launches-vera-rubin-nvl72-space-computing-platform-in-partnership-with-spacex","NVIDIA Newsroom","2026-12-01"),L("NVIDIA Space Computing Platform（技术博客）","https://developer.nvidia.com/blog/nvidia-space-computing-platform-expands-computing-in-orbit-and-accelerates-geospatial-agents","NVIDIA Developer"),L("SpaceX is planning to launch $19 billion of chips into space every year","https://techcrunch.com/2026/12/01/spacex-is-planning-to-launch-19-billion-of-chips-into-space-every-year/","TechCrunch","2026-12-01")],
"image":I("news-4","1600/900","NVIDIA Space Computing 发布图：太空中的 Kyber Galaxy 计算平台","NVIDIA Newsroom 新闻稿配图")},
{"id":"industry-lattice","title":"Anthropic 发布格密码量子算法论文后，Cloudflare、Nature 采访的密码学家一致表态：现有后量子加密仍然安全",
"body":"11 月 30 日 Anthropic 发布 4 篇格密码数学论文及其 Lean 形式化，主论文给出求解 Module-LWE 和 Module-SIS 的拟多项式时间量子算法，这两个问题正是后量子标准 ML-KEM 和 ML-DSA 的安全基础。12 月 1 日 Cloudflare 发文称这项研究「纯理论，不影响已部署密码系统的安全」，并表示会继续推进后量子迁移；Nature 报道援引 MIT 密码学家 Yael Kalai 的话说它还「活在理论世界」，因为需要远超现有规模的量子计算机，而且效率是 galactic 级别的低。这件事接在上周「AI 破解 RSA」传闻之后，HN 首页同期也在热议加密安全。对你：这是「AI 做数学研究」的一个真实但被过度解读的案例，适合讲清「理论突破」和「现实威胁」的区别。",
"links":[L("Post-quantum cryptography is still safe","https://blog.cloudflare.com/pq-is-still-safe/","Cloudflare Blog","2026-12-01"),L("Anthropic releases quantum code-breaking algorithm — but the Internet is safe for now","https://www.nature.com/articles/d41586-026-03913-3","Nature","2026-12-01")],
"image":I("news-5","1066/600","Nature 报道配图：与格密码标准 ML-KEM、ML-DSA 相关的示意图片","Nature 原文配图（Flavio Coelho / Getty）")},
]

platforms=[
{"id":"platforms-douyin","title":"抖音热榜：「发展智能经济新形态新趋势」第 3（914.5 万），「巴菲特去世」第 6（863.3 万）；AI 短剧仍在榜（第 44）",
"body":"约 10:35 读取的抖音热榜，置顶是「习近平举行仪式欢迎金正恩访华」（未显示热度），第 9「金正恩抵达北京」771.1 万。和 AI、科技、财经相关的有：第 3「发展智能经济新形态新趋势」914.5 万，第 6「“股神”巴菲特去世」863.3 万，第 44「七颗猩猩王妈正式进军AI短剧界」762.0 万；前 50 里没有直接的学习、职场词条。第 3 位词条下排第一的视频是 @天才留学生「硅谷天才新预言：超级智能会凭空创造500万亿美元新财富」，1,061 赞、51 评论，评论区在问「假设普通人都因AI而消失了，那财富还是财富吗？」「但财富不往下流动呀」。对你：「AI 创造的财富归谁」是今天国内评论区最直接的焦虑，见选题 1。",
"links":[L("抖音热榜","https://www.douyin.com/hot","抖音","2026-12-02"),L("@天才留学生：硅谷天才新预言","https://www.douyin.com/video/7713941636572646682","抖音"),L("@小鲅鱼：2030年AI全面接管99.9的失业危机下，人类该选什么工作","https://www.douyin.com/video/7713512135749404401","抖音","2026-11-29")],
"table":{"caption":"抖音热榜中与 AI / 科技 / 财经相关的条目（约 10:35 读取）","source":"浏览器代理用已登录账号读取 douyin.com/hot","columns":["排名","词条","热度"],"rows":[["3","发展智能经济新形态新趋势","914.5 万"],["6","“股神”巴菲特去世","863.3 万"],["44","七颗猩猩王妈正式进军AI短剧界","762.0 万"]],"align":["end","start","end"]}},
{"id":"platforms-xhs","title":"小红书：仍没有带热度的热搜，「猜你想搜」6 条里有「巴菲特去世」和「mbzuai是什么学校」",
"body":"小红书网页版今天依然读不到带排名和热度的热搜榜，搜索框「猜你想搜」只有 6 条：偏爱之恋 2 相关 3 条、巴菲特去世、英国私人二手车转让、mbzuai是什么学校。搜「mbzuai是什么学校」，排第一的是一条 MBZUAI ATLAS Lab 新博导招生笔记（462 赞）；代理点开的「NUS和MBZUAI选哪个比较好？」页面计数为 109、70、53（含义未标注，推测为赞、收藏、评论）。评论里有人说「MBZUAI给工资诶……新加坡已经很难留了」，也有人说「不读博来mbzuai纯遭罪 又上课又要发论文」。对你：AI 方向读博选校正是你在经历的事，见选题 3。",
"links":[L("小红书「NUS和MBZUAI选哪个比较好？」","https://www.xiaohongshu.com/explore/6798dda2000000002903dee0","小红书","2025-01-28")]},
{"id":"platforms-hn","title":"Hacker News 首页：「Warren Buffett has died」1,151 分、Amazon Ergo 1,024 分，Claude 缓存成本帖 337 分",
"body":"约 10:40 读取的 HN 首页，分数最高的两条是巴菲特去世（1,151 分、441 条评论）和 Amazon Ergo 发布（1,024 分、433 条评论）。AI 相关的还有一篇实测 Claude 5 分钟提示词缓存对比 GPT 30 分钟缓存的成本分析（337 分、149 条评论），以及 Google DeepMind 的 CellGemma（194 分、48 条评论）。今天没有专门查 X 和 B 站的热门，这两个平台没有可核实的新数据。对你：巴菲特在中英文两边同时是第一热点，是今天最容易做跨圈层内容的题。",
"links":[L("Warren Buffett has died（HN）","https://news.ycombinator.com/item?id=50722317","Hacker News"),L("Amazon Ergo（HN）","https://news.ycombinator.com/item?id=50718402","Hacker News"),L("Claude 5-minute prompt cache vs GPT 30-minute cache（HN）","https://news.ycombinator.com/item?id=50717029","Hacker News")]},
]

business=[
{"id":"business-characterai","title":"破产的 Character.AI 拟以 1,000 万美元把 2,100 万美国账户数据卖给匿名买家，42 位州总检察长反对",
"body":"Character.AI 10 月在特拉华州申请 Chapter 11，正在拍卖消费者平台，标的包括 2,100 万美国账户的聊天记录、IP 地址、位置元数据和内部风险评分，其中 210 万属于青少年用户。TechCrunch 12 月 1 日报道，目前唯一披露的买家是匿名的 Smirks and Pangs Acquisition LLC，出价 1,000 万美元，在 Character.AI 选定其报价的前一天才在特拉华注册；若被他人买走可拿 35 万美元分手费。北卡总检察长等 42 位州总检察长已提出反对，理由是买家不必遵守原隐私政策；按 Data Licensing News 报道，批准出售的听证会改到 12 月 7–8 日。对你：用户和 AI 的私密对话在公司倒闭后会去哪，是做 AI 时代个人数据话题的现成案例。",
"links":[L("Once worth over $1B, bankrupt Character.AI is poised to sell user data for $10M","https://techcrunch.com/2026/12/01/once-worth-over-1b-bankrupt-character-ai-is-poised-to-sell-user-data-for-10m-to-an-anonymous-bidder/","TechCrunch","2026-12-01"),L("Character.AI sale hearing moves to Dec. 7","https://datalicensingnews.com/news/character-ai-sale-hearing-moves-dec-7-judge-approves-10-million-bid-floor/","Data Licensing News")],
"image":I("news-6","1200/672","Character.AI 应用界面截图","TechCrunch 原文配图")},
{"id":"business-openai-burn","title":"The Information：OpenAI 预计 2026 年现金消耗 450 亿美元，比 2 月预测高约 80%；2027 年营收预期 1,050 亿美元",
"body":"据 The Information 报道、路透转述，OpenAI 现预计今年现金消耗 450 亿美元，比 2 月预测的 250 亿美元高出约 80%，主要来自到 2030 年约 7,500 亿美元的算力支出计划，以及定制芯片和消费设备。同一报道称 OpenAI 预计 2026 年营收 350 亿美元、2027 年约 1,050 亿美元（约三倍）。此前 FT 报道其 2,000 亿美元融资推进受阻、估值预期下调。OpenAI 未回应路透置评请求，数字均来自报道而非公司披露。对你：「烧钱速度 > 收入速度」是理解 AI 泡沫争论的核心数字，也和选题 1「财富流向谁」直接相关。",
"links":[L("OpenAI expects cash burn to surge to $45 billion in 2026, The Information reports","https://www.channelnewsasia.com/business/openai-expects-cash-burn-surge-45-billion-in-2026-information-reports-6597241","CNA / Reuters","2026-12-02"),L("OpenAI Expects Cash Burn to Surge to $45 Billion This Year","https://www.theinformation.com/articles/openai-expects-cash-burn-surge-45-billion-year-forecasts","The Information（付费）")],
"image":I("news-7","1200/676","OpenAI 标志","CNA 原文配图（Reuters 资料图）"),
"table":{"caption":"OpenAI 现金消耗与营收预期（报道数字）","source":"数字从 CNA 转载的路透报道抄录，原始来源为 The Information","columns":["项目","数值"],"rows":[["2026 现金消耗（2 月预测）","250 亿美元"],["2026 现金消耗（最新预计）","450 亿美元"],["2026 营收预期","350 亿美元"],["2027 营收预期","约 1,050 亿美元"]],"align":["start","end"]}},
]

politics=[
{"id":"politics-xi-kim","title":"习近平与金正恩在北京会谈：朝方称双方就「共同维护两国主权、安全和发展利益」达成共识，这是金正恩首次对华国事访问",
"body":"金正恩 11 月 30 日晚乘专列离开平壤，12 月 1 日抵京，习近平举行欢迎仪式和会谈；这是他首次以国事访问名义访华，也是短期内第二次来华。新华社称习近平表示，中方重视中朝传统友谊、支持金正恩领导朝鲜社会主义事业、维护双方共同利益的立场「不会改变」。据韩联社转述朝中社，双方同意通过高层互访保持密切战略沟通，共同维护两国主权、安全和发展利益，并扩大政治、经济、文化合作。背景是朝鲜因乌克兰战争与俄罗斯走近，外界关注中国能否在美朝对话中扮演中间人。影响：东北亚格局和半岛局势的关键变量，今天抖音热榜置顶也是这条。",
"links":[L("Update: Xi holds talks with Kim","https://english.news.cn/20261202/c086cc4aac0b416a85ac074900d2b6e6/c.html","新华社","2026-12-01"),L("N. Korea's Kim, Xi agree on jointly defending sovereignty, security in Beijing talks: KCNA","https://en.yna.co.kr/view/AEN20261202001452315","Yonhap","2026-12-02")],
"image":I("news-8","1200/800","金正恩与习近平步入人民大会堂出席欢迎宴会","韩联社原文配图（朝中社照片）")},
{"id":"politics-un-lebanon","title":"联合国人权办公室报告：有合理理由认为以色列在黎巴嫩犯下战争罪，强迫迁移等行为可能构成危害人类罪；也认定真主党袭击以平民属战争罪",
"body":"黎巴嫩 3 月 2 日被卷入以色列、美国与伊朗的战争，真主党向以色列发射火箭后，以色列对黎巴嫩全境轰炸并入侵南部，6 月停火后仍有 30 多万人流离失所。联合国人权高专办 12 月 1 日发布报告，覆盖 3 月 2 日至 6 月 15 日，称以军空袭蓄意击杀可明确识别的急救人员和记者、强迫转移南黎数十万平民，摧毁 60 个村庄、2.3 万处房屋，相关行为构成战争罪并可能构成危害人类罪；报告同样认定真主党对以色列北部平民的袭击构成战争罪。据 BBC 引黎巴嫩卫生部数据，冲突以来至少 4,390 人在以军袭击中死亡。以色列称报告「有偏见、结论错误」；报告不具法律约束力，但可供国际检方使用。",
"links":[L("UN says Israel and Hezbollah may have committed war crimes in Lebanon conflict","https://www.bbc.com/news/articles/cqj6l9z18rn5o","BBC","2026-12-01"),L("Lebanon: UN's Türk urges accountability for Israel 'crimes against humanity'","https://news.un.org/en/story/2026/12/1168906","UN News","2026-12-01")],
"image":I("news-9","771/420","黎巴嫩南部提尔在 4 月以军空袭后的大面积废墟","UN News 原文配图（© UNICEF）")},
{"id":"politics-india-delimitation","title":"印度人民院以 363 比 166 通过扩大议会和重划选区法案：下院席位从 543 席增至最多 850 席，并加速落实三分之一女性保留席位",
"body":"印度的选区边界多年未按人口重划，各邦议席分配一直冻结在 1971 年人口普查的基础上；南方各邦担心按新人口分配会削弱自己的影响力。12 月 1 日，人民院以 363 票赞成、166 票反对通过 3 项法案，达到修宪所需的三分之二多数：每个邦和中央直辖区议席统一增加 50%，下院从 543 席增至最多 850 席，分配格局约 25 年不变，并加速三分之一女性保留席位。这是莫迪政府第二次尝试，4 月版本曾被否决，这次靠「每邦统一加 50%」争取到 DMK 等原反对党。国大党指控政府借重划选区进行 gerrymandering，法案还需联邦院三分之二多数和半数邦议会批准。",
"links":[L("Modi government's bills to expand parliament clear first hurdle","https://www.bbc.com/news/articles/cmd91k1k1x98o","BBC","2026-12-01"),L("Delimitation Bill passes the Lok Sabha test with a 363-166 vote margin","https://www.thehindu.com/news/national/delimitation-bill-passes-the-lok-sabha-test-with-a-363-166-vote-margin/article71766537.ece","The Hindu")],
"image":I("news-10","1024/576","印度国大党成员在加尔各答抗议重划选区法案","BBC 原文配图（Getty Images）")},
{"id":"politics-kyiv","title":"俄罗斯白天大规模空袭乌克兰：基辅 5 死 54 伤，英国驻乌大使官邸被弹片击中，切尔卡瑟第聂伯河大桥受损",
"body":"美俄乌三方和谈上次在阿布扎比取得交换战俘等有限进展，但新一轮会谈仍无安排，俄方称与美国只保持工作层面接触。12 月 1 日俄罗斯发动大规模袭击，泽连斯基称使用了 4 枚弹道导弹、36 枚巡航导弹和近 100 架无人机，基辅地方当局称 5 人死亡、54 人受伤，切尔卡瑟一座第聂伯河主要跨河大桥被击中。英国首相 Andy Burnham 说英国驻乌大使官邸被弹片击中、人员安全，外交大臣 Ed Miliband 召见俄罗斯代办。泽连斯基指出袭击发生在美国代表团（含北约欧洲盟军最高司令）离开基辅之后。影响：和谈停滞、乌方防空导弹短缺，冬季能源与交通设施将持续承压。",
"links":[L("UK ambassador's residence in Kyiv hit by shrapnel in Russian attack","https://www.bbc.com/news/articles/c9vg28l85ev1o","BBC","2026-12-01")],
"image":I("news-11","1024/576","英国驻乌克兰大使 Neil Crompton","BBC 原文配图（Getty Images）")},
]

world=[
{"id":"world-buffett","title":"沃伦·巴菲特 12 月 1 日去世，享年 96 岁；伯克希尔称将在下届股东大会纪念他",
"body":"伯克希尔·哈撒韦 12 月 1 日发布公告，荣誉董事长沃伦·巴菲特当天平静离世，享年 96 岁。他今年 9 月已卸任董事长，现任董事长、其子 Howard Buffett 在声明中重申父亲当时的话：公司「交在可靠的人手里」；CEO Greg Abel 附上悼文，称历史会记住他是「有史以来最伟大的投资者」。公司和家人将在下一届股东大会上纪念他。这条在抖音热榜第 6（863.3 万）、小红书「猜你想搜」和 HN 首页（1,151 分）同时上榜。",
"links":[L("Berkshire Hathaway Announces the Passing of Warren E. Buffett","https://berkshirehathaway.com/news/dec0126.pdf","Berkshire Hathaway","2026-12-01"),L("Warren Buffett has died（HN）","https://news.ycombinator.com/item?id=50722317","Hacker News")]},
]

videos=[
{"title":"「超级智能会创造 500 万亿财富」，那没工作的普通人怎么办？——一个做机器人的人讲 AI 财富到底流向谁",
"detail":"切入点：抖音热榜第 3「发展智能经济新形态新趋势」914.5 万热度，词条下排第一的视频讲「超级智能凭空创造 500 万亿美元新财富」（1,061 赞、51 评论）；同期「2030 年 AI 接管 99.9% 工作」视频 2,450 赞、168 评论、1,880 收藏。热点来源与海外依据：国内热榜和评论区数据由浏览器代理读取；今天没有核实到 X / Reddit / HN 上同题的可量化讨论，海外部分如实写「未核实」。评论区在吵什么：「先等等，都没工作没钱，东西生产出来，谁消费啊？」「但财富不往下流动呀」「如果世界只剩下5项人类岗位……还轮得到你挤进去吗？」。戳中的痛点：就业焦虑和「红利只属于少数人」的无力感。和 AI 交叉：用真实数字拆「500 万亿」叙事——OpenAI 2026 年预计烧 450 亿美元、营收 350 亿美元（The Information 报道），AI 公司自己还在巨额亏损。你的视角：作为剑桥 CS、在 NTU 做人形机器人的人，可以讲清「脑力工作」和「体力工作」被自动化的速度差：机器人连稳定抓取都还在攻关，而写代码、做分析已经被 agent 大量接手。关键数字：914.5 万；2,450 赞 / 1,880 收藏；450 亿 vs 350 亿美元。结构：1）开场念两条高赞评论 2）「500 万亿」从哪来、可信度几何 3）AI 公司真实账本：先烧钱，财富暂时流向芯片和算力 4）哪些工作先被替代、哪些还早（机器人研究者视角） 5）普通人能做的三件事：用 AI 放大自己、往「判断和负责」的位置走、关注再分配政策"},
{"title":"巴菲特走了，他对 AI 的最后警告还剩几分道理？——「看不懂不投」在 AI 泡沫里还灵吗",
"detail":"切入点：巴菲特 12 月 1 日去世，抖音热榜第 6「“股神”巴菲特去世」863.3 万热度，小红书「猜你想搜」也有这条。热点来源与海外依据：HN 首页「Warren Buffett has died」1,151 分、441 条评论，是今天 HN 第一；他在 2024 年伯克希尔股东大会上把 AI 比作核武器，说「精灵已经出了一半瓶子」，还警告 deepfake 会让诈骗更有效（CNBC）。评论区在吵什么：国内评论区讨论未核实（今天没有抓取相关视频评论）。戳中的痛点：普通人想抓 AI 投资机会又怕追高，以及「老一代智慧在 AI 时代是否过时」的困惑。和 AI 交叉：巴菲特一生回避看不懂的科技股，而今天 AI 公司一边烧钱一边被高估值追捧（OpenAI 2026 年预计现金消耗 450 亿美元），他的「能力圈」和「安全边际」正好是判断 AI 泡沫的工具。你的视角：你懂 AI 技术，可以讲哪些 AI 进展是真突破、哪些是叙事，帮观众建立自己的「AI 能力圈」；不提供投资建议。关键数字：96 岁；863.3 万；HN 1,151 分；450 亿美元。结构：1）开场：巴菲特去世，中英文互联网同时刷屏 2）他对 AI 说过什么（核武器、deepfake 诈骗） 3）能力圈：研究者眼里 AI 哪些看得懂、哪些看不懂 4）泡沫信号：烧钱速度与收入 5）结尾：AI 时代最值钱的还是长期主义和独立判断"},
{"title":"AI 博士去哪读？「mbzuai是什么学校」上了小红书——一个正在申 PhD 的剑桥 CS 毕业生聊选校",
"detail":"切入点：小红书「猜你想搜」出现「mbzuai是什么学校」，搜索结果第一条是 MBZUAI ATLAS Lab 新博导招生笔记（462 赞）。热点来源与海外依据：国内讨论来自小红书；海外今天没有找到对应的可核实讨论，如实注明。评论区在吵什么：「NUS和MBZUAI选哪个比较好？」笔记（页面计数 109 / 70 / 53，推测为赞、收藏、评论）下，有人说「MBZUAI给工资诶……新加坡已经很难留了」，也有人说「不读博来mbzuai纯遭罪 又上课又要发论文」。戳中的痛点：AI 热导致读博选校焦虑：去老牌名校还是钱多、新兴的 AI 专门学校，毕业后能否留下、能否找到工作。和 AI 交叉：AI 博士需求和薪资的变化、新兴 AI 大学靠奖学金和算力抢人，以及「AI 都能做研究了，读博还值不值」。你的视角：你本人剑桥 CS 硕士、在新加坡 NTU MMLab 做 research engineer、正在申具身智能 PhD，对「新加坡能不能留」「选导师还是选学校」有第一手判断；不要替任何学校背书。关键数字：462 赞；109 / 70 / 53；具体奖学金数额需另查官方页面，不在口播里估。结构：1）开场：小红书上大家在搜 MBZUAI 2）选 AI 博士的三个维度：导师和组、算力和资源、毕业去向 3）新加坡 vs 中东 vs 英美：你自己的真实考量 4）AI 会不会让读博贬值：研究者视角 5）给正在申请的人的三条建议"},
]

d={"issueDate":"2026-12-02","dateLabel":"2026年12月2日（星期三）","weekday":"星期三","timezone":"新加坡时间（Asia/Singapore，UTC+8）",
"window":"新闻覆盖新加坡时间 12 月 1 日上午约 10:50 至 12 月 2 日上午约 10:45，入选条目都点开了原始报道或官方发布，aihot.news 只作线索。论文部分：12 月 2 日约 10:34 抓取 arXiv cs.RO 的 new 列表，最新为「Tuesday, 1 December 2026」批次（224 篇新投稿、50 篇交叉列表），此前几天都没写过这一批；按三层筛选出 3 篇，分别读了 arXiv HTML 全文和论文表格，部分配图从论文源文件 PDF 导出原图。精读不受时间窗口限制。平台热榜：抖音热榜与小红书由另一个浏览器代理约 10:35 用已登录账号读取；HN 首页约 10:40 读取；X 和 B 站今天没有查。",
"focus":"今日精读 ACT / ALOHA：动作块的源头；新论文三篇——Amazon FAR 开源可复现的 G1 全身 tracker、Berkeley 不改权重的 VLA steering、AIST 证明 VLA 成功率会随评测设置大幅变化。",
"cover":hs_teaser,
"highlights":[
{"lead":"1","title":"精读 ACT / ALOHA：不到 2 万美元的硬件 + 一次预测一段动作，50 条示教学会插电池","detail":"Slot Battery 插入成功率 96%，四个基线全是 0；action chunking 后来成了 π0、GR00T 的默认写法。","meta":"arXiv:2304.13705","target":"paper-act"},
{"lead":"2","title":"Amazon FAR 开源 Holosoma-Tracker：只用公开数据的 G1 全身 tracker，统一协议重测 9 个基线","detail":"Global 版把真机根部漂移从 0.59 m 降到 0.06 m；代码、checkpoint、评测协议全开源。","meta":"arXiv:2611.40248","target":"paper-holosoma"},
{"lead":"3","title":"英国 AISI：GPT-6.2 Astra 12 次全部攻破最难网络靶场，最快 5 小时 18 分、约 50 美元","detail":"靶场没有预埋攻击路径，模型表现出「原创安全研究」行为。","meta":"AISI","target":"industry-aisi"},
{"lead":"4","title":"巴菲特去世，享年 96 岁：抖音热榜第 6、HN 首页第一","detail":"伯克希尔 12 月 1 日发布公告；今天的选题 2 从这里切 AI。","meta":"Berkshire Hathaway","target":"world-buffett"}],
"callout":"和你最相关：Holosoma-Tracker 是可以直接替换 SONIC 的开源 G1 下层控制器，适合拿来采 loco-manipulation 遥操作数据；CDS 给冻结的 flow / diffusion 策略提供不用重训的「方向旋钮」；AIST 那篇提醒你报成功率时要写清初始状态、指令文本和执行步数。另外，小红书上大家在搜 MBZUAI 读博，正好是你可以现身说法的题。",
"papersIntro":"今天 arXiv cs.RO 有新批次（12 月 1 日，224 篇新投稿），人形、VLA 和 WAM 论文很多，按三层筛选只留 3 篇：一篇开放可复现的人形 tracker、一篇有清晰 insight 的 VLA steering、一篇揭示 VLA 评测问题的诊断。精读选 ACT / ALOHA，它是今天几篇论文共同依赖的「遥操作 + 动作块」范式的源头。被筛掉的包括只在 LIBERO 上小幅提升的 VLA 变体、多篇只有仿真结果的 WAM，以及数字亮眼但只和自家旧版比的 HoloMotion-1.5。",
"papers":papers,"labs":labs,"industry":industry,"platforms":platforms,"business":business,"politics":politics,"world":world,"videos":videos}

src=[]
for sec in ("papers","labs","industry","platforms","business","politics","world"):
  for it in d[sec]:
    for l in it["links"]:
      if l["href"] not in src: src.append(l["href"])
    v=it.get("video")
    if v and v["href"] not in src: src.append(v["href"])
extra=["https://arxiv.org/list/cs.RO/new","https://aihot.news/","https://news.ycombinator.com/","https://www.cnbc.com/2024/05/06/warren-buffett-ai-has-enormous-potential-for-harm.html","https://www.cnbc.com/video/2024/05/04/warren-buffett-compares-ai-advances-to-nuclear-weapons-the-genie-is-part-way-out-of-the-bottle.html","https://www.xiaohongshu.com/explore"]
for e in extra:
  if e not in src: src.append(e)
d["sources"]=src
json.dump(d,open("/workspace/daily-brief-design/data/2026-12-02.json","w"),ensure_ascii=False,indent=1)
print("ok",len(src))
