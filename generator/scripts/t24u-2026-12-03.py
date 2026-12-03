# 2026-12-03 论文板块按 t24u（精读 deep / 泛读 skim 新结构）重写。
# 用法：python3 scripts/t24u-2026-12-03.py  → 就地改写 data/2026-12-03.json 的 papers / highlights / callout / papersIntro
import json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
P = ROOT / "data" / "2026-12-03.json"
d = json.load(open(P))
old = {p["id"]: p for p in d["papers"]}

RT2_ABS = "https://arxiv.org/abs/2307.15818"

fig1 = {"src": "asset:paper-1", "ratio": "1300/1247",
        "alt": "RT-2 总览（arXiv:2307.15818 Figure 1）：网页 VQA 样本与机器人动作样本用同一种「Q: … A: …」格式 co-fine-tune 一个 VLM；部署时动作 token 被反 token 化成 ΔT、ΔR，闭环控制真机",
        "credit": "RT-2 项目页 fig1.png（即 arXiv:2307.15818 Figure 1）"}
tok = {"src": "asset:paper-1b", "ratio": "2976/540",
       "alt": "RT-2 一步动作的 8 个位置：Terminate or continue、Δ Pos X/Y/Z、Δ Rot X/Y/Z、Gripper",
       "credit": "RT-2 项目页 fig3.png（项目页示意图，arXiv 正文没有对应编号的图）"}
fig6b = {"src": "asset:news-11", "ratio": "2140/1214",
         "alt": "RT-2-PaLI-X 消融（arXiv:2307.15818 Figure 6b）：Unseen Objects / Backgrounds / Environments / Average 四组，红 = from scratch（仅 5B），绿 = fine-tuned，蓝 = co-fine-tuned；浅色内柱 5B，深色外柱 55B",
         "credit": "RT-2 项目页 ablations.png（即 arXiv:2307.15818 Figure 6b）"}
fig9 = {"src": "asset:paper-5", "ratio": "2665/541",
        "alt": "Appendix G Figure 9：Language-Table 真机失败案例。左：Push the red marker to the video game controller，机械臂到达马克笔后，笔被推得滚到桌边；右：Push the banana to the apple，接触点在香蕉一端，香蕉绕接触点转动",
        "credit": "arXiv:2307.15818 Figure 9（由论文 PDF 第 23 页按原分辨率截取）"}

table4 = dict(old["paper-rt2"]["table"])
table4["caption"] = "Appendix Table 4：真机评测成功率（%），Unseen 分 easy / hard"
table4["source"] = "数字从论文原文抄录（arXiv:2307.15818 Appendix H.1 Table 4，第 23 页）"

table6 = {
    "caption": "Appendix Table 6：RT-2-PaLI-X 规模与训练方式消融，Unseen 成功率（%）",
    "source": "数字从论文原文抄录（arXiv:2307.15818 Appendix H.3 Table 6，第 24 页）",
    "columns": ["规模 · 训练", "Objects 易/难", "Backgrounds 易/难", "Environments 易/难", "平均"],
    "rows": [
        ["5B · from scratch", "0 / 10", "46 / 0", "0 / 0", "9"],
        ["5B · fine-tuning", "24 / 38", "79 / 50", "36 / 23", "42"],
        ["5B · co-fine-tuning", "60 / 38", "67 / 29", "44 / 24", "44"],
        ["55B · fine-tuning", "60 / 62", "75 / 38", "57 / 19", "52"],
        ["55B · co-fine-tuning", "70 / 62", "96 / 48", "63 / 35", "63"],
    ],
    "align": ["start", "end", "end", "end", "end"],
}
table5 = {
    "caption": "Appendix Table 5：涌现能力评测成功率（%），各类平均",
    "source": "数字从论文原文抄录（arXiv:2307.15818 Appendix H.2 Table 5，第 24 页）；每条指令 5 次（Appendix F.2）",
    "columns": ["方法", "Symbol 1", "符号平均", "Math", "推理平均", "人物平均", "总平均"],
    "rows": [
        ["VC-1", "7", "11", "0", "10", "13", "11"],
        ["RT-1", "27", "16", "5", "16", "20", "17"],
        ["RT-2-PaLI-X-55B", "93", "82", "25", "46", "53", "60"],
        ["RT-2-PaLM-E-12B", "67", "36", "35", "43", "43", "40"],
    ],
    "align": ["start", "end", "end", "end", "end", "end", "end"],
}

deep = {
    "scope": "材料范围：arXiv:2307.15818 v1 全文，包括正文 Sec 1–6，附录 B 数据、C 基线、D 模型结构、E 训练细节、F 评测指令、G 失败案例、H 全部数字表；项目页 robotics-transformer2.github.io 的图和失败视频。为核对 RT-1 的说法，另读了 RT-1 论文（arXiv:2212.06817）Sec 3。",
    "twoThings": [
        "一张相机图加一句指令，怎样变成机械臂这一步的 8 个整数，又怎样闭环执行？",
        "62% 对 32% 的泛化提升，哪一部分能归因到网页预训练权重，哪一部分来自混训和规模？",
    ],
    "opening": [
        "场景：一台 7-DoF 移动机械臂站在办公室厨房台面前（Sec 4），每一步只拿到一张相机图和一句英文指令，例如「move coke can near 3」，要输出末端位姿增量和夹爪开合，闭环完成拾取、移动、放置这类任务。机器人数据就是 RT-1 那一份：13 台机器人、17 个月采集（Sec 4），RT-1 论文给出的规模约 13 万条示教（RT-1 Sec 5.2）。难点不在动作本身，这些动作示教里都有；难在桌上的东西机器人数据里没见过。【原文结果】论文把「泛化」拆成三条轴：unseen objects、unseen backgrounds、unseen environments，每条再分 easy / hard（Sec 4.1、Figure 3）；另有 symbol、reasoning、person recognition 三类语义指令（Sec 4.2、Table 3）。这里的泛化不包括新动作，也不包括新本体。",
        "动手前最强的两条路：一是 RT-1 这种专门的机器人 Transformer。它有 35M 参数，用 ImageNet 预训练的 EfficientNet-B3 看图，用 Universal Sentence Encoder 编码指令，策略只在机器人数据上训练，分布内成功率 92%，同一套 unseen 评测平均却只有 32%（Table 4）。二是把 VLM 当外挂模块，例如 MOO 先用 VLM 在图上点出目标物体的一个像素，再交给 RT-1 结构的策略，平均 35%。卡点可以用「move coke can near 3」这类指令看：RT-1 见过 coke can 和 near，但没有任何机器人样本把「3」和桌上的数字卡片对应起来，Symbol 1 组只有 27%，RT-2-PaLI-X 是 93%（Table 5）。作者的押注是：不给 VLM 加任何新层，把动作直接写成它词表里的 token，让同一套权重既回答 VQA，也「回答」动作。如果押对了，应该看到四件事：分布内不掉点；unseen 轴上大幅提升；同架构去掉预训练权重会崩；新动作不会凭空出现。后面的实验基本就是逐条检验这四点。",
    ],
    "method": [
        {
            "q": "一张图、一句指令，怎样变成机械臂这一步的 8 个整数？",
            "blocks": [
                {"p": "跟着一条真实指令走一遍：Table 3 里 Symbol 1 组的「move coke can near 3」。机器人数据里有「Move Object Near Object」这个技能（Appendix B），也有 coke can，但没有「3」。"},
                {"steps": [
                    {"k": "这一刻模型看到什么", "v": "【原文结果】一张机器人相机图像，加一段 VQA 格式的文字：「Q: what action should the robot take to move coke can near 3? A:」（Sec 3.2）。论文没有提到输入历史帧或关节状态；RT-1 则一次输入 6 帧历史图像（RT-1 Sec 3）。训练时可用、部署时拿不到的是两样东西：示教者在这一步实际执行的动作标签，以及和它混在同一个 batch 里的网页图文样本。"},
                    {"k": "输入经过什么变换", "v": "【原文结果】RT-2-PaLI-X-55B：图像先被 ViT-22B 切成 patch token，经投影层送进 32B 参数、50 层的 encoder-decoder 主干，和文字 token 一起编码。RT-2-PaLM-E-12B：用 ViT-4B 把图像投影到语言 embedding 空间，再进 decoder-only 的 PaLM（Appendix D）。两者都没有新增动作头，输出端仍是原来的语言解码器，逐个 token 自回归生成。"},
                    {"k": "模型预测什么", "v": "【原文结果】8 个整数，顺序固定为「terminate Δpos_x Δpos_y Δpos_z Δrot_x Δrot_y Δrot_z gripper_extension」（Sec 3.2）。除 terminate 外的 7 个连续维度，各自在取值范围内均匀切成 256 个 bin，输出的是 bin 序号。论文 Sec 4.4 给出的一条真实输出是「1 128 124 136 121 158 111 255」。terminate 不参与 256 等分，它是一个单独的离散命令，由策略在认为任务完成时触发。【我的解读】原文没写这一位的取值约定。项目页示意图把它标成「Terminate or continue」，Sec 4.4 和 Figure 7 里执行途中的动作首位都是 1，可以推测 1 表示继续，但论文没有说明。另外 Sec 3.2 举的例子「1 128 91 241 5 101 127」只有 7 个数，和 8 维格式对不上，原文没有解释。"},
                    {"k": "bin 怎样放进两个 VLM 的词表", "v": "【原文结果】PaLI-X 的词表里，1000 以内的每个整数本来就有独立 token，所以 bin k 直接对应数字 k 的 token。PaLM-E 没有这种数字表示，作者把词表里使用频率最低的 256 个 token 覆盖成动作符号（Sec 3.2），并称之为一种 symbol tuning。【我的解读】前者让动作 token 带上了数字顺序的先验，128 挨着 127；后者是完全任意的符号。两种实现的 unseen 平均都是 62%（Table 4），至少在这套评测上，动作 token「像不像数字」不是决定因素。"},
                    {"k": "训练时正确答案从哪来，损失在鼓励什么", "v": "【原文结果】答案就是该时间步遥操作示教的动作，按同样规则离散成 8 个 token。损失是标准的 next-token prediction，作者说明它对应机器人学习里的行为克隆（Appendix E）。混训时，同一个 batch 里还有网页 VQA 和 caption 样本：PaLI-X 版本里机器人数据约占 50%，PaLM-E 版本约占 66%（Appendix B）。【我的解读】交叉熵把 256 个 bin 当成互不相关的类别：真值是 128 时，预测 127 和预测 0 受到同样的惩罚，损失本身不知道动作是连续的。"},
                    {"k": "部署时怎样变成动作，新观测什么时候到", "v": "【原文结果】机器人任务的提示下，解码只允许从合法的动作 token 里采样；同一个模型做 VQA 时仍可输出完整词表（Sec 3.2 Output Constraint）。这保证每一步输出都能解析成动作。55B 模型部署在多 TPU 云服务上，机器人通过网络查询，频率 1–3 Hz；5B 版本约 5 Hz（Sec 3.3）。每次查询只得到一步：反 token 化成末端位移、旋转和夹爪量，执行后拍下一张图再查询，没有 action chunk。末端增量如何转成关节指令、由哪个控制器跟踪，论文没有描述。"},
                ]},
                {"figure": {"img": fig1, "read": "怎么读这张图：从左上往下看，前两个是网页 VQA 样本，第三个是机器人样本，三者格式相同，都是「Q: … A: 一串符号」。中间箭头进入同一个 ViT + 大语言模型，没有单独的动作分支。右侧 De-Tokenize 把数字变回 ΔT、ΔR，再进入闭环控制。图里的动作串只是示意，只有 6 个数；真实格式是 8 个（Sec 3.2）。"}},
                {"figure": {"img": tok, "read": "怎么读这张图：从左往右是一步动作的 8 个位置。第 1 位是继续还是结束，接着是 3 个平移增量、3 个旋转增量，最后是夹爪。除第 1 位外，每一格都是 256 个 bin 里的一个序号。"}},
            ],
        },
        {
            "q": "RT-1 已经输出离散动作，RT-2 在这条流程里到底换掉了哪一段？",
            "blocks": [
                {"p": "沿着同一条流程逐段对比。【原文结果】动作接口几乎没变：RT-2 的离散化直接沿用 RT-1（Sec 3.2），RT-1 也是每维 256 个 bin（RT-1 Sec 3）。不同在于，RT-1 还有 3 维底座运动和一个在「控制手臂 / 控制底座 / 结束」之间切换的模式位；RT-2 的动作空间只有手臂 6-DoF、夹爪和终止。真正换掉的是中间那段：RT-1 是 16M 参数的 FiLM-EfficientNet 图像-指令编码器，加 TokenLearner 和一个小 Transformer，共 35M；RT-2 换成 5B–55B 的整个 VLM，并且训练时一直混着网页数据。"},
                {"p": "【原文结果】核查旧版说法：旧版写 RT-1 是「从头训练的机器人 Transformer」，这不准确。RT-1 的视觉编码器是 ImageNet 预训练的 EfficientNet-B3，指令用预训练的 Universal Sentence Encoder 编码（RT-1 Sec 3）；只在机器人数据上训练的是它的策略。RT-2 论文自己的措辞是 RT-1「does not use VLM-based pre-training」（Appendix C）。所以 RT-1 对 RT-2，比的是「ImageNet 视觉骨干，策略只用机器人数据训练」和「网页规模图文预训练的整个 VLM，机器人数据与网页数据混训」，不是「无预训练」对「有预训练」。论文里真正的「from scratch」只出现在 Table 6：同一个 5B PaLI-X 架构完全不加载 VLM 权重。"},
                {"p": "【我的解读】因此从 RT-1 到 RT-2，至少同时变了六件事：预训练来源（ImageNet 加句向量 → 网页图文 VLM）、参数量（35M → 12B / 55B）、主干结构、输入（6 帧历史 → 论文描述的单张图）、训练数据（只有机器人数据 → 混入网页数据）、推理频率（RT-1 为 3 Hz，55B 为 1–3 Hz）。Table 4 只能告诉你整套换掉之后的效果；想知道单个因素的贡献，要看 Table 6。"},
            ],
        },
    ],
    "experiments": [
        {
            "title": "Table 4 的 32% → 62%：整套换成 VLA 后，分布外能涨多少？",
            "question": "作者想区分两种可能：VLA 的优势只是模型更大、分布内拟合得更好；还是优势集中在机器人数据没覆盖的物体、背景和环境上。",
            "setup": "看 Appendix Table 4（对应 Figure 4）。先比 Seen Tasks 一列里 RT-1 和两个 RT-2 行，再比最后一列 Unseen Average。所有方法用同一份机器人数据、同一套真机场景（Sec 4、Appendix C）。但 RT-1 到 RT-2 同时换了预训练、规模、结构和训练混合，所以这张表回答的是整套系统的差别。MOO 行可以看作「VLM 当外挂感知模块」的对照；VC-1、R3M 是「机器人专用预训练表征 + RT-1 主干」。",
            "observed": "【原文结果】真机。Seen Tasks：RT-1 92%，RT-2-PaLI-X-55B 91%，RT-2-PaLM-E-12B 93%。Unseen Average：RT-1 32%，MOO 35%，两个 RT-2 都是 62%，VC-1 10%，R3M 12%。unseen 评测超过 280 条任务，以 pick-and-place 为主，每条指令跑 1–5 次（Sec 4.1、Appendix F.2），没有给置信区间。全文约 6,000 次评测是所有实验的总数，不是这一张表的。",
            "verdict": "在这套以 pick-and-place 为主的真机评测里，换成 VLA 后分布内持平、分布外平均翻倍。这张表本身不能把收益归到「网页知识」上，同时变化的因素太多，归因要看 Table 6。",
            "lookAgain": "Unseen Backgrounds 的 hard 格：RT-1 只有 9%，PaLI-X 48%，PaLM-E 71%，差距远大于平均值。再看 RT-1 的 Objects 一组，easy 31% 反而低于 hard 43%，说明 easy / hard 是按场景人为划分的，难度不一定对每个模型都单调。另外 Table 4 的脚注写明，PaLM-E 原预训练混合里有机器人图像的高层 VQA 规划数据，图像可能和泛化场景相似，但不含底层动作；论文没有分析这对 PaLM-E 结果的影响。",
            "table": table4,
            "read": "怎么读这张表：第一眼看最后一列，得到「RT-2 是 RT-1 的两倍」。第二眼回到 Seen Tasks：三者都在 91–93%，提升完全来自分布外，不是整体更强。第三眼拆开六个子格：PaLI-X 在 easy 格更强（Backgrounds easy 96、Environments easy 63），PaLM-E 在 hard 格更强（Objects hard 76、Backgrounds hard 71），两者平均相同是互相抵消的结果，Sec 4.1 也指出了这一点。最后看 MOO：同样用了 VLM，只当感知模块时是 35%，和 RT-1 接近。这提示「VLM 放在策略的哪个位置」很重要，但 MOO 和 RT-2 规模也不同，不是受控对照。",
        },
        {
            "title": "Table 6 的 9% → 42% → 44% 和 52% → 63%：各自回答哪个问题？",
            "question": "Table 4 里混在一起的三件事，在这里被拆开：预训练权重本身有没有用？混入网页数据有没有额外的用？规模起什么作用？",
            "setup": "看 Appendix Table 6（对应 Figure 6b），全部是 RT-2-PaLI-X，只测 unseen 三轴，去掉了 Seen。三组比较各自固定了什么：①5B from scratch 对 5B fine-tuning，架构、参数量、机器人数据都相同，只差是否加载 VLM 预训练权重；②同一尺寸下 fine-tuning 对 co-fine-tuning，只差训练时是否混入原 VLM 的网页数据；③5B 对 55B，训练方式相同、规模不同，但训练步数也不同：55B co-fine-tuning 跑了 80K 步，5B 跑了 270K 步（Appendix E），两行 fine-tuning 的步数论文没给。55B 没做 from scratch，作者因 5B 的结果太差而跳过（Sec 4.3）。",
            "observed": "【原文结果】Unseen 平均：5B from scratch 9%，5B fine-tuning 42%，5B co-fine-tuning 44%；55B fine-tuning 52%，55B co-fine-tuning 63%。按问题读：①9 → 42，加载预训练权重 +33 点，这是全文最接近「只改一个因素」的对照；②5B 上 42 → 44，只 +2；55B 上 52 → 63，+11；③fine-tuning 从 42 到 52，co-fine-tuning 从 44 到 63，规模在两种训练方式下都有帮助，混训时更明显。",
            "verdict": "在同一个 5B 架构上，网页预训练权重是分布外成功率从 9% 到 42% 的主要来源。混训网页数据的额外收益在 55B 上清楚（+11），在 5B 上平均只有 +2，不足以单独下结论。",
            "lookAgain": "被平均值掩盖的一格在 5B。co-fine-tuning 相对 fine-tuning，Unseen Objects easy 从 24% 升到 60%（+36），但 Unseen Backgrounds easy 从 79% 降到 67%（−12），hard 从 50% 降到 29%（−21）；正负相抵，平均才 +2。55B 上六格都不降：Objects hard 持平在 62，其余五格 +6 到 +21。所以混训对子条件的影响并不一致，方向还随规模变化。另一个细节：5B from scratch 的 9% 几乎全来自 Backgrounds easy 的 46%，其余五格是 0、10、0、0、0。",
            "notes": [
                {"k": "「避免遗忘」有多少证据", "v": "【作者解释】作者把 co-fine-tuning 更好归因于：保留原始数据，模型就不会忘掉 VLM 训练中学到的概念（Sec 4.3）。【我的解读】这条解释的证据是间接的。论文只测了机器人任务的分布外成功率，没有测 fine-tuning 前后模型在 VQA 等原任务上的表现，也没有探针或表征分析，「遗忘」本身没有被直接测量；混训也可能只是起了正则化或数据增广的作用，现有实验区分不了。再加上每条指令只跑 1–5 次、没有误差条，5B 上的 +2 点很可能在评测噪声以内。【待验证】最能查清的实验：在同一批 checkpoint 上测 VQA 基准，看 fine-tuning 是否真的掉点，以及掉点幅度能否对应机器人分布外成功率的差距。"},
                {"k": "两张表里的同一行", "v": "【原文结果】Table 6 的 55B co-fine-tuning 和 Table 4 的 RT-2-PaLI-X-55B，六个子格数字完全相同（70 / 62 / 96 / 48 / 63 / 35），平均却分别写作 63 和 62；这六格的简单平均是 62.3。原文没有解释，引用时注明出自哪张表即可。"},
            ],
            "table": table6,
            "read": "怎么读这张表：不要从上往下读成「越来越好」。先比前两行，同为 5B，只差预训练权重；再在每个尺寸内比 fine-tuning 和 co-fine-tuning 两行，逐格看，不只看平均；最后比同一训练方式下的 5B 和 55B，记住步数也不同。读完第二步，第一眼「混训总是更好」的印象，要修正为「55B 上更好，5B 上有升有降」。",
            "figure": {"img": fig6b, "read": "怎么读这张图：每组三根柱，红是 from scratch（只有 5B），绿是只用机器人数据 fine-tune，蓝是 co-fine-tune；浅色内柱是 5B，深色外柱是 55B。前三组的柱高看起来是 easy、hard 两格的平均，和 Table 6 大致对得上；精确数字以 Table 6 为准。先看最右的 Average：55B 上绿到蓝差距明显，5B 上几乎持平。再看 Unseen Backgrounds：5B 的浅蓝柱比浅绿柱低，这就是平均值掩盖的那一格。"},
        },
        {
            "title": "Table 5：机器人数据里没有的概念，真机上能执行到什么程度？",
            "question": "Table 4 的 unseen 物体仍是熟悉的拾取指令。这组实验要分清：VLA 只是「认得新物体」，还是能把机器人数据里从未出现的语义（数字、图标、颜色匹配、多语言、人物）落到已有技能上。",
            "setup": "看 Appendix Table 5（对应 Figure 6a），指令清单在 Table 3。只比四个模型：VC-1、RT-1 和两个 RT-2。四个模型在完全相同的条件下依次评测（A/B testing），以降低方差；每条指令跑 5 次（Sec 4.2、Appendix F.2）。",
            "observed": "【原文结果】总平均：VC-1 11%，RT-1 17%，RT-2-PaLI-X-55B 60%，RT-2-PaLM-E-12B 40%。Symbol 1（如 move coke can near 3）RT-1 27%，PaLI-X 93%；Math 一项 PaLM-E 35%，高于 PaLI-X 的 25%。【我的解读】按 Table 3 的指令条数乘以 5 次推算，每个子组只有 15–40 次试验。例如 Symbol 1 是 3 条 × 5 次 = 15 次，93% 对应约 14/15。",
            "verdict": "VLA 把网页上的符号和语义概念接到了机器人已有的移动、放置技能上，RT-1 和 VC-1 基本做不到。但每个子组只有 15–40 次，子组之间几个点的差别不宜细读。",
            "lookAgain": "PaLM-E 在 Math 上赢了 PaLI-X，作者归因于 PaLM-E 的预训练混合更偏语言和数学计算（【作者解释】，Sec 4.2，没有实验验证）。另外 PaLM-E 的 Symbol 2、Symbol 3 都只有 20%，Symbol 2 和 RT-1 相同。可见「VLA 都能理解符号」并不成立，换一个底座差别很大。",
            "table": table5,
            "read": "怎么读这张表：先看总平均一列，确认 RT-2 相对 RT-1 的倍数；再看 Symbol 1 和 Math 两列，它们是两个 RT-2 排名相反的地方；最后记住每格背后只有 15–40 次试验。",
        },
    ],
    "failure": {
        "title": "附录 G：认对了物体，为什么还是推不过去？",
        "task": "【原文结果】Appendix G、Figure 9 的两个真机案例都在 Language-Table 环境里，不是前面的移动机械臂。这是一个桌面推动任务，动作是二维末端增量「X Y」，每个分量取 −10 到 +10（Sec 4.1）。两条指令是「Push the red marker to the video game controller」和「Push the banana to the apple」，而这个环境的训练数据里只有少量积木类物体。原文没写这两个案例用的是哪个 checkpoint；同一环境的真机演示（Figure 5）用的是 RT-2-PaLI-3B。",
        "right": "【原文结果】作者写明，模型能正确对应语言指令，并移动到第一个正确物体：机械臂先到了红色马克笔，先碰到了香蕉。也就是说，「理解指令」和「找到要推的物体」这两步都成功了。",
        "wrong": "【原文结果】失败发生在接触之后的推动阶段。马克笔被推得滚动，最后滚下桌面（Figure 9 左）；香蕉的质心离机械臂的接触点很远，推的时候香蕉绕接触点转动，没有向苹果平移（Figure 9 右）。",
        "cause": "【作者解释】作者把原因归为没见过的物体动力学：这些物体和训练里的积木差别很大，推动动力学本来就难预测和控制；他们假设，扩大跨环境、跨物体的数据，例如包含更多样推动动力学的数据集，可能改善这一点。【我的解读】这个原因没有被实验验证，论文没有改变数据或物体去检验它。附录 G 还列了真机上表现差的几类情形：按特定部位抓取（如把手）、数据里没有的新动作（用毛巾擦、使用工具）、灵巧精细动作（叠毛巾）、多层间接推理。这些都是定性描述，没有给成功率。",
        "lesson": "这个案例把一次「失败」拆成了两段：语义泛化（理解指令、选对物体）已经完成，物理交互（选接触点、推动时控制物体运动）失败了。Table 4、Table 5 的成功率把这两种失败记成同一个 0；Unseen Objects 的 hard 组本身就包含「更难抓」的物体（Sec 4.1），hard 格的低分里有多少是语义问题、多少是物理问题，从表里分不出来。【待验证】最直接的检查：对同一批 unseen-object rollout 逐条标注「首次接触的是不是目标物体」，再把失败按语义失败和物理失败分开报告。",
        "figure": {"img": fig9, "read": "怎么读这张图：左组（红色马克笔）第 1 帧机械臂在笔附近，中间两帧推到了笔，最后一帧笔已经到了桌边，离游戏手柄更远，失败发生在接触之后的推动阶段。右组（香蕉）机械臂接触的是香蕉一端，后几帧香蕉在转动，没有向苹果移动。两组里「找对物体」都已完成。"},
        "video": {"title": "项目页失败视频：Language-Table 推马克笔（fail_01_marker.mp4）", "href": "https://robotics-transformer2.github.io/videos/langtable/fails/fail_01_marker.mp4", "site": "robotics-transformer2.github.io"},
    },
    "takeaways": [
        "在同一份 RT-1 机器人数据上，把策略换成网页预训练的 VLM、让它直接输出动作 token，真机分布外（新物体、新背景、新环境）平均成功率从 32% 升到 62%，分布内持平（Table 4）。最能归因的证据是：同一个 5B 架构去掉预训练权重，只剩 9%（Table 6）。迁移来的是语义和视觉概念，不是新动作（Sec 5）。",
        "混训网页数据的好处取决于规模：55B 上六个子格都不降，平均 +11；5B 上平均只 +2，背景两格还降了 12 和 21 点。「混训避免遗忘」是作者解释，论文没有直接测量遗忘。",
    ],
    "lookHere": "打开 Appendix Table 6（PDF 第 24 页），带着这个问题看：5B 的 co-fine-tuning 为什么在 Unseen Backgrounds 两格都低于 fine-tuning，而 55B 不会？再对照 Figure 6b 的浅色柱，判断 42 → 44 是否超出了每条指令只跑 1–5 次的评测噪声。",
    "research": "可以直接用到你的人形 VLA / WBC 评测里：把每次失败按阶段记录，分成目标是否识别对、首次接触是否落在目标物体上、接触后是否完成，而不是只报一个成功率。RT-2 的附录 G 说明，语义泛化成功、物理交互失败，在总成功率里和完全没理解是同一个 0。人形 loco-manipulation 里，接触之后的失败（滑脱、推歪、失衡）可能占比更高，混在一起会高估或低估「语义泛化」的进步。前提：需要每条 rollout 的视频，以及每条约一个阶段标注（人工即可）；想自动标注的话，需要物体位姿或接触检测。",
    "history": "【原文结果】论文在摘要里把「直接输出动作 token 的视觉语言模型」这一类命名为 vision-language-action（VLA）模型；作者称，据他们所知，55B 是用于直接闭环控制的最大模型，比之前的大一个数量级以上（Sec 3.3）。下面两篇后续工作分别延续和替换了它的动作表示。",
    "followups": [
        {"name": "OpenVLA（2024，arXiv:2406.09246）", "href": "https://arxiv.org/abs/2406.09246",
         "kept": "沿用每维 256 个 bin 的离散化，并照 RT-2 的做法，用动作 token 覆盖 Llama tokenizer 里最少用的 256 个 token（OpenVLA Sec 3.2）。",
         "changed": "bin 的范围改为训练数据中动作的第 1 到第 99 百分位，而不是 RT-2 用的最小值到最大值，以忽略离群动作；7B 模型，权重公开。"},
        {"name": "FAST（2025，arXiv:2501.09747）", "href": "https://arxiv.org/abs/2501.09747",
         "kept": "仍让 VLA 自回归地输出离散动作 token。",
         "changed": "把 RT-2 式逐维、逐时间步分 bin，换成先对一段动作做 DCT 压缩再编码；作者发现逐维分 bin 在高频、灵巧任务上效果差（FAST 摘要与 Sec 1）。"},
    ],
    "corrections": [
        "旧版说 RT-1 是「从头训练」：RT-1 的视觉编码器是 ImageNet 预训练的 EfficientNet-B3，指令用预训练的 Universal Sentence Encoder；只在机器人数据上训练的是策略部分（RT-1 Sec 3）。",
        "旧版说「7 维末端动作和结束标志各离散成 256 个 bin」：终止位不参与 256 等分，是单独的离散命令（Sec 3.2）。",
        "旧版把「约 6,000 次真机评测」写在 Table 4 名下：这是全文所有实验的总数（摘要、Sec 4）。",
        "旧版说「差别只来自 web 预训练和模型规模」：RT-1 到 RT-2 还同时变了主干结构、输入历史、训练混合和推理频率；单因素归因要看 Table 6。",
        "旧版把项目页的动作 token 示意图标成「对应 arXiv Figure 3」：arXiv 的 Figure 3 是泛化评测场景，这张示意图只在项目页上。",
        "旧版说「Octo 这类同期开源策略没进对比」：Octo 发布于 2024 年，晚于 RT-2（2023 年 7 月），不能算作同期基线。",
        "旧版说「模型和数据都没有开源」：RT-2 的权重确实没有公开，但它用的 Google Robot（RT-1）数据后来成了公开的 Open X-Embodiment 数据集的一部分。",
        "删除了没有单独依据的历史判断：「第一次在真机上做通」「成为之后所有 generalist robot policy 的默认起点」「已被普遍取代」「今天几乎所有 VLA 都从这里出发」。改写成具体的沿用和替换：OpenVLA 仍用 256-bin token，FAST 换掉了逐维分 bin。",
        "旧版说附录 G 显示 RT-2「对没见过的物体动力学束手无策」，但没说明这两个案例在 Language-Table 推动环境里，不是主评测用的移动机械臂。",
    ],
}

rt2 = {
    "id": "paper-rt2",
    "deepRead": True,
    "short": "RT-2",
    "title": "RT-2: Vision-Language-Action Models Transfer Web Knowledge to Robotic Control",
    "orgs": "Google DeepMind（Anthony Brohan、Noah Brown、Yevgen Chebotar、Chelsea Finn、Karol Hausman、Sergey Levine、Tianhe Yu 等 54 位作者，按字母序），CoRL 2023",
    "body": "这篇精读只讲两件事。第一，一张相机图和一句指令，怎样变成 8 个动作 token 并闭环执行。第二，62% 对 32% 的泛化提升，哪部分能归因到网页预训练权重，哪部分来自混训和规模（Table 4 对照 Table 6）。最后用附录 G 的推马克笔失败案例，区分语义泛化和物理交互。",
    "tags": ["VLA", "foundation model", "web co-training", "manipulation"],
    "image": fig1,
    "images": [fig1, tok, fig6b, fig9],
    "video": old["paper-rt2"].get("video"),
    "deep": deep,
    "links": [
        {"title": "arXiv:2307.15818", "href": RT2_ABS, "site": "arXiv"},
        {"title": "PDF 全文（附录 G、H 在第 23–24 页）", "href": "https://arxiv.org/pdf/2307.15818", "site": "arXiv"},
        {"title": "项目页", "href": "https://robotics-transformer2.github.io/", "site": "Google DeepMind"},
        {"title": "RT-1 论文（核对视觉骨干预训练与动作空间）", "href": "https://arxiv.org/abs/2212.06817", "site": "arXiv"},
        {"title": "OpenVLA", "href": "https://arxiv.org/abs/2406.09246", "site": "arXiv"},
        {"title": "FAST", "href": "https://arxiv.org/abs/2501.09747", "site": "arXiv"},
        {"title": "Open X-Embodiment（含 Google Robot 数据）", "href": "https://arxiv.org/abs/2310.08864", "site": "arXiv"},
    ],
}

def skim_paper(pid, skim, body, keep=("image", "images", "table", "chart", "video", "links", "tags", "short", "title", "orgs", "pick")):
    o = old[pid]
    p = {"id": pid}
    for k in keep:
        if k in o:
            p[k] = o[k]
    p["body"] = body
    p["skim"] = skim
    return p

wild = skim_paper("paper-wildwbc", {
    "problem": "四足加机械臂在楼梯、碎石上边走边操作时，末端能否按上层命令保持厘米级精度。",
    "change": "相对同组只在平地训练的末端 twist 跟踪 [25]，把感知地形行走并进同一个 RL 控制器，命令定义在贴合地形的控制坐标系里。",
    "result": "真机 ALMA-D、动捕测量，五类参考轨迹各 30 次，平均误差 1.58 cm / 0.91°；和 [25] 的对比只在仿真里做，G1 也只有仿真结果。",
    "value": "收藏作「VLA 下层接口」参考，了解结论即可。",
    "qualifiers": ["真机为四足 + 机械臂 ALMA-D", "G1 只有仿真", "与基线 [25] 的对比在仿真", "高力任务为 VR 遥操作"],
    "verdict": "收藏作参考",
    "signals": ["证据扎实", "Insight", "来源可信"],
    "more": [
        {"k": "方法要点", "v": "【原文结果】teacher 用 multi-critic PPO 在崎岖地形课程上训练，能看到接触状态、摩擦和外力等特权信息；再用 DAgger 蒸馏成只看带噪本体感觉和高度扫描的 student 上机（Materials and Methods）。末端目标在根据高度扫描拟合的控制坐标系 C 里采样，用 ScLERP 生成恒定 twist 的参考，并扣除底座运动（Fig. 2）。上层接口是「底座平面速度 + 末端 twist」。"},
        {"k": "关键证据", "v": "【原文结果】Fig. 6B：hold、linear、circular、sweep、rotation 五类参考各 30 次，真机平均 1.58 cm / 0.91°；仿真 ALMA-D 0.38 cm / 0.26°，G1 0.24 cm / 0.61°（Table S13）。图注写明，平地训练基线 [25] 的数字是仿真结果。Fig. 4：草书书写，实验室 2.4 cm（11 段文字），户外楼梯 4.9 cm（12 段）；湿楼梯上 72 个定时目标中位误差 3.4 cm；投掷末端速度最高 7.7 m/s，真机投掷 19 次。消融：去掉底座运动补偿，位置误差 0.60 → 1.61 cm。"},
        {"k": "局限与判据", "v": "【原文结果】作者写明无法处理缝隙、高踏脚石这类负障碍；30 N·m 阀门和 30 kg 箱子都是 VR 遥操作下的定性演示，外力靠本体感觉历史隐式估计，没有力传感器闭环。【我的解读】书写、投掷的次数有限，没有跨次方差；人形上能否保持毫米级精度，从论文看不出。"},
    ],
}, "ETH Hutter 组的四足加机械臂全身控制器：上层只给「底座往哪走、手往哪动」，下层自己处理楼梯、碎石和斜坡。真机一边爬户外楼梯一边写草书，平均误差 4.9 cm；人形 G1 只有仿真结果。")

reg = skim_paper("paper-registeer", {
    "problem": "冻结的 VLA 在杂乱场景里放不全目标物体时，能否不重训就把它引向指定的空间位置。",
    "change": "以往 steering 改动作生成的噪声或 flow；这篇发现 action token 的注意力集中在 padding 等无信息图像 token 上，改在这些 token 上加残差。",
    "result": "RoboLab 仿真、DROID 平台的 π0.5，物体位置由仿真 mask 三角化成 3D waypoint，七任务每任务 6 次，成功率 9.5% → 59.5%；真机只有 SO-101 上四个任务各 5 次。",
    "value": "了解结论；收藏「看 action token 注意力落在哪」这个诊断。",
    "qualifiers": ["RoboLab 仿真为主", "需要外部给 3D waypoint", "真机：SO-101 + MolmoAct2，共 20 次"],
    "verdict": "了解结论即可",
    "signals": ["Insight", "证据较扎实", "可复用"],
    "more": [
        {"k": "方法要点", "v": "【原文结果】在 π0、π0.5、GR00T N1.6 里，action query 对图像 token 的注意力集中在 padding 边框或背景边角；π0.5 里这些位置拿到 60% 的视觉注意力（Fig. 5）。遮掉它们造成的轨迹变化约 19%，遮掉内容 token 约 8%（Fig. 4）。RegiSteer 在这些 register 上加一个残差，用可微 FK 预测的末端终点与 waypoint 的距离作损失，一次反传求出；抓取和释放仍交给原策略。"},
        {"k": "关键证据", "v": "【原文结果】Table 1（冻结 π0.5，多 chunk 杂乱桌面，10 seed × 5 次）：放置数 RegiSteer 2.46，IK-EE 2.08，Flow Control 0.80，不引导 0.60。Fig. 7 / Table 2：七个 RoboLab 任务 OBJ / SR 从 28.6% / 9.5% 到 72.6% / 59.5%。Table 4：定位噪声下 RegiSteer 优于 IK-EE（60 个带噪 episode 的配对置换检验 p=0.021）。Table 16：真机 MolmoAct2 单独 8/20，加 IK-EE 5/20，加 RegiSteer 15/20，waypoint 为人工设定。"},
        {"k": "局限与判据", "v": "【原文结果】作者写明，引导受限于原策略的操作能力，补不了缺失的抓取先验；真机受 MolmoAct2 对视角敏感和 SO-101 关节回差的限制。【我的解读】action register 为什么出现，论文没有解释，换一个训练配方它可能就不存在；所有方法都依赖外部给出的目标位置。"},
    ],
}, "ETH、Google 和马普所的团队发现，π0、π0.5、GR00T N1.6 出动作时，注意力集中在画面边角那些没有内容的固定位置。在这些 token 上加一个小残差，不改权重就能把机器人往指定方向引导。π0.5 在 RoboLab 仿真七个杂乱任务上的成功率从 9.5% 提到 59.5%。")

t2m = skim_paper("paper-t2m-exec", {
    "problem": "文本生成的人体动作重定向到 G1 后能否执行，foot skating、穿地、悬空这些常用指标能否预测。",
    "change": "不提新生成器，把 7,920 条动作送进两个独立 tracker，按腾空时长分段控制动作强度后再检验指标。",
    "result": "仿真 G1、ProtoMotions 与 GMT 两个 tracker、躯干高度偏离参考超过 0.25 m 判失败：同强度下运动学指标的 AUROC 增益都不超过 0.013；腾空 ≥0.4 s 成功率 23–26%，但这两个 tracker 本身不会起跳。",
    "value": "值得升级精读：直接关系到你怎样筛参考动作、怎样报告能力。",
    "qualifiers": ["MuJoCo 仿真 G1", "两个特定 tracker：ProtoMotions、GMT", "失败 = 躯干高度偏差 >0.25 m", "PyRoki 重定向"],
    "verdict": "升级精读",
    "chase": "躯干高度 0.25 m 判据在长腾空动作上测到的，是 tracker 不会跳，还是这个动作在 G1 上物理不可执行？带着这个问题读 Eq. 1–2（判据与腾空高度的关系）、Sec 4.4（改用摔倒判据后，平衡指标在同强度下的 AUROC 增益是 +0.142，不再是「几乎没用」）和 Section S6（换阈值后，增益的排序保留、大小改变），把结论分成「跟着判据走」和「不跟判据走」两类。",
    "signals": ["Insight", "证据扎实", "可复用"],
    "more": [
        {"k": "评测流程", "v": "【原文结果】4 个生成器、每个提示 4 个样本，共 7,920 条动作；SMPL 拟合后用 PyRoki 重定向成 G1 参考，在 MuJoCo 里由预训练的 ProtoMotions 和 GMT 从第一帧开始跟踪。任一控制步躯干高度偏离参考超过 0.25 m 即判失败（Eq. 1）。两个 tracker 判定一致性 Cohen's κ 0.82（腾空分段内 0.62–0.78）。"},
        {"k": "关键证据", "v": "【原文结果】Table 1：腾空分段内，foot skating 的 AUROC 为 0.52 / 0.54，penetration 0.52 / 0.51，floating fraction 0.43 / 0.47；在四个强度描述子之上，基于关节计算的指标增益都不超过 0.013，平衡指标 XCoM 为 +0.037 / +0.061。脚相对躯干朝后的动作失败率 84% / 95%，其他为 30%；这些大多是左右骨架标反，换回后执行率恢复到 63% / 65%。"},
        {"k": "判据怎样改变结论", "v": "【原文结果】作者在摘要里写明，长腾空部分描述的是控制器而不是机器人：GMT 的 2,675 次失败里有 2,673 次是机器人低于参考；腾空 ≥0.4 s 且被执行的动作，仿真躯干只升高 2.7 cm，参考升高 17.9 cm。改用摔倒判据时，平衡指标在同强度下 AUROC 0.76、增益 +0.142，但超出姿态有效性检查的部分只剩 +0.017（Sec 4.4）。"},
    ],
}, "很多人形参考动作来自文本生成模型，大家用 foot skating、穿地、悬空这些指标判断动作好坏。这篇把 7,920 条生成动作送进两个仿真 G1 tracker 后发现：控制住动作强度以后，这些指标几乎预测不了能否执行；最有用的额外信号是骨架左右被标反。限定：仿真、两个 tracker、按躯干高度判失败。")

d["papers"] = [rt2, wild, reg, t2m]
d["papersIntro"] = "今天 arXiv cs.RO 有新批次（12 月 2 日，115 篇新投稿）。按三层筛选留下 3 篇，首屏按四问写：研究什么、改了什么、关键结果和条件、对你的阅读价值。精读 RT-2 围绕两个问题展开：动作怎样从图文模型里出来，泛化提升该归因给谁。LocoMan 人形数据集、Kairos 3.2、WAM 半监督模仿等也看过，未进前三。"
d["highlights"][0]["title"] = "精读 RT-2：图像和指令怎样变成 8 个动作 token，泛化提升该归因给谁"
d["highlights"][0]["detail"] = "Table 4：同一份机器人数据上整套换成 VLA，unseen 平均 32% → 62%；Table 6：同一 5B 架构去掉预训练权重只剩 9%，混训的收益在 5B 上有升有降。"
for h in d["highlights"]:
    if h.get("target") == "paper-registeer":
        h["detail"] = "RoboLab 仿真七个杂乱任务，π0.5 成功率 9.5% → 59.5%，不改权重，需外部给 3D waypoint。"
d["callout"] = "和你最相关：「看着合理≠能执行」值得升级精读。仿真 G1、两个 tracker、按躯干高度判失败时，同强度下 foot skating 类指标几乎不加信息；改用摔倒判据后平衡指标又有用。精读时追问判据到底在测控制器还是在测动作。ETH 那篇给了「底座速度 + 末端 twist」的全身下层接口，但人形只有仿真结果。"
json.dump(d, open(P, "w"), ensure_ascii=False, indent=1)
print("ok", P)
