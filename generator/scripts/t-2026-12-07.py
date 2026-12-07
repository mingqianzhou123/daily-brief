import json
A=lambda s,r,alt,credit: {"src":"asset:"+s,"ratio":r,"alt":alt,"credit":credit}
T2=lambda caption,source,cols,rows,align=None: {"caption":caption,"source":source,"columns":cols,"rows":rows,"align":align or (["start"]+["end"]*(len(cols)-1))}
L=lambda t,h,s=None,d=None: {"title":t,"href":h,**({"site":s} if s else {}),**({"date":d} if d else {})}

img_v1=A("paper-1","1327/670","ViT 模型总览（arXiv:2010.11929 Figure 1）：左边把图像切成固定大小的 patch，每块展平后经线性投影（Linear Projection of Flattened Patches）得到 patch 嵌入，加上位置嵌入（0、1、2…9），最前面接一个可学习的 [class] 嵌入（标 *），送进右边的标准 Transformer 编码器（L× 层：Norm → Multi-Head Attention → 残差 → Norm → MLP → 残差），再用 [class] 位置的输出接 MLP Head 做分类","arXiv:2010.11929 Figure 1（HTML 全文原图）")
img_v2=A("paper-1b","411/375","ViT-L/32 学到的位置嵌入相似度（arXiv:2010.11929 Figure 7 中）：每个小格对应一个 patch 的行列位置，格内颜色是该位置嵌入与所有其他位置嵌入的余弦相似度；离得近的 patch、同一行或同一列的 patch 更相似","arXiv:2010.11929 Figure 7 中（HTML 全文原图）")
img_v3=A("paper-5","466/443","ImageNet 线性 5-shot 准确率随 JFT 预训练子集大小（9M、30M、90M、300M）的变化（arXiv:2010.11929 Figure 4）：ResNet 在小数据上更好但更早饱和，ViT 在大数据上反超","arXiv:2010.11929 Figure 4（HTML 全文原图）")
img_v4=A("paper-6","229/376","从输出 token 到输入图像的注意力示例（arXiv:2010.11929 Figure 6）：狗、飞机、蛇等图像旁边是 Attention Rollout 得到的注意力图，亮的区域集中在与类别相关的物体上","arXiv:2010.11929 Figure 6（HTML 全文原图）")

img_m1=A("paper-2","1465/926","MotionRelay 总览（arXiv:2612.05191 Figure 2）：(a) Continuation-Aware Generation 用随机长度前缀和自己预测的历史训练分块运动生成器；(b) Trajectory-Guided Distillation 把 50 步 flow-matching 教师蒸馏成 4 步学生；(c) Execution-Aligned Relay 在跟踪策略执行的同时，把新生成的运动块对齐到执行时间轴、锁住已提交的帧，再在前缀之后做局部混合","arXiv:2612.05191 Figure 2（HTML 全文原图）")
img_m2=A("paper-2b","1531/1633","MotionRelay 在 Unitree G1 真机上的执行（arXiv:2612.05191 Figure S1）：上半部分是文本指令驱动的动作（上肢动作、行走转向等多段指令），下半部分是由一分钟音乐驱动的连续全身舞蹈","arXiv:2612.05191 Figure S1（HTML 全文原图）")
img_a1=A("paper-3","1600/900","AWARE 示意（arXiv:2612.05733 Figure 1）：完整 embodied CoT 在每个控制步生成全部推理原语，AWARE 按当前状态只生成与动作相关的部分；右侧比较归一化解码延迟与任务成功率，并展示篡改推理后的因果干预结果","arXiv:2612.05733 Figure 1（HTML 全文原图）")
img_a2=A("paper-7","1680/933","WidowX 真机上的 AWARE（arXiv:2612.05733 Figure 8）：左为一次 OpenVLA-ECoT rollout 中三种推理原语在 25 次策略调用里的保留热图，运输阶段省略 gripper-path 推理，接近对齐和放下时保留；右为四个真机任务上与完整推理的成功率对比","arXiv:2612.05733 Figure 8（HTML 全文原图）")
img_w1=A("paper-4","4292/2038","WAIT 特征构造总览（arXiv:2612.06308 Figure 1）：每个推理步收集策略输入、注意力权重、value 向量、隐状态和梯度归因，构造世界敏感性、注意力-归因一致性、内部协调、时间一致性四类关系特征，再由 GRU 在时间上汇总，输出这一回合最终失败的概率","arXiv:2612.06308 Figure 1（HTML 全文原图）")

VIT="https://arxiv.org/abs/2010.11929"
deep_paper={
 "id":"paper-vit","deepRead":True,"short":"ViT",
 "title":"An Image is Worth 16x16 Words: Transformers for Image Recognition at Scale",
 "orgs":"Google Research, Brain Team（Alexey Dosovitskiy、Lucas Beyer、Alexander Kolesnikov、Dirk Weissenborn、Xiaohua Zhai、Neil Houlsby 等）",
 "body":"今天精读 AI 基础线的 ViT（π0.5 用到的 PaliGemma 的前置）。只讲两件事：一张 224×224 的图怎样变成 Transformer 能吃的一串 token，以及「大规模数据胜过归纳偏置」这句话在 Table 2、Table 5 和 Figure 4 里到底有多少证据。结尾点名 RT-2 和 π0 各自在哪一层用了它。",
 "tags":["architecture","foundation","vision encoder"],
 "image":img_v1,"images":[img_v1,img_v2,img_v3,img_v4],
 "deep":{
  "scope":"材料范围：arXiv:2010.11929 v2 HTML 全文（Sec. 1–5、Table 1–2、Figure 1–7，附录 B.1、C 的 Table 5–6、D.1–D.7 含 Table 8）。Figure 3、Figure 5 在 HTML 里只有图注，对应数字取自附录 Table 5、Table 6。「与你的研究」和图谱的边另外打开核对了 RT-2（arXiv:2307.15818 Sec. 3.1、附录 D）和 π0（arXiv:2410.24164 附录 A-C）的 HTML 全文。没有读 vision_transformer 代码，也没有复现。",
  "twoThings":[
   "一张 224×224 的图怎样变成 Transformer 的输入：patch 怎么切、[class] token 和位置嵌入各干什么，换分辨率时又要改什么？",
   "「大规模训练胜过归纳偏置」这句话，Table 2、Table 5 和 Figure 4 各自支持了什么，又没有支持什么？"],
  "opening":[
   "2020 年的图像分类，主力仍是 ResNet 一类的卷积网络。已经有人把自注意力加进 CNN，或者用注意力替换部分卷积，但作者在 Sec. 1 指出，那些专门设计的注意力模式在现有硬件上没能高效扩展，所以大规模图像识别的最强结果仍是 ResNet 类模型（BiT、Noisy Student）。最自然的强做法是继续把 CNN 做大、在更大的数据上预训练（BiT 就是在 JFT-300M 上训练 ResNet152x4）。",
   "作者押的注是反过来：几乎不改 NLP 里的标准 Transformer，只把图像切成 16×16 的块当作「词」。代价也写在 Sec. 1：Transformer 没有卷积自带的平移等变和局部性，在 ImageNet 这种中等规模数据上训练，会比同等大小的 ResNet 低几个百分点。如果押注成立，实验里应该看到两件事：数据量从 1.3M 涨到 300M 时，ViT 会从落后变成反超；在同样的预训练算力下，ViT 比 ResNet 更划算。"],
  "method":[
   {"q":"一张 224×224 的图片，进到 ViT 之后经过了哪些变换？","blocks":[
     {"p":"【说明性示例】拿一张预训练分辨率 224×224 的 RGB 图（Table 3 图注：训练分辨率为 224），用 ViT-B/16 走一遍。按 Sec. 3.1 的公式 N = HW/P²，切成 224×224/16² = 196 个 16×16 的块；每块展平成 16×16×3 = 768 维，乘一个可训练的线性矩阵 E 映射到 D 维（ViT-B 的 D=768，Table 1）。这一步就是全部的「图像专用」处理。"},
     {"steps":[
       {"k":"拼成序列","v":"在 196 个 patch 嵌入前面加一个可学习的 [class] 嵌入，序列长度变成 N+1 = 197；再逐位置加上可学习的一维位置嵌入 E_pos ∈ R^((N+1)×D)（Eq. 1）。"},
       {"k":"编码器","v":"L 层标准 Transformer 编码器，每层先 LayerNorm 再多头自注意力、加残差，再 LayerNorm、两层 GELU MLP、加残差（Eq. 2–3，Pre-LN 写法）。ViT-B 是 12 层、12 头、MLP 3072 维、86M 参数；ViT-L 24 层、307M；ViT-H 32 层、632M（Table 1）。"},
       {"k":"输出","v":"只取最后一层 [class] 位置的输出 z_L^0，过一次 LayerNorm 得到图像表示 y（Eq. 4）。预训练时后面接一个带一个隐层的 MLP 分类头，微调时换成一个线性层（Sec. 3.1）。"},
       {"k":"训练","v":"在 ImageNet-21k（14M 张、21k 类）或内部 JFT-300M（303M 张、18k 类）上做有监督分类预训练（Sec. 4.1）；Adam（β₁=0.9、β₂=0.999）、batch 4096、weight decay 0.1、warmup 1 万步（Sec. 4.1、Table 3）。"},
       {"k":"迁移","v":"去掉预训练分类头，接一个零初始化的 D×K 线性层（K 是下游类别数），用带动量的 SGD、batch 512 微调（Sec. 3.2、4.1）。另一种评测是 few-shot：冻结表示，用正则化最小二乘闭式求解一个线性分类器（Sec. 4.1 Metrics）。"}]},
     {"figure":{"img":img_v1,"read":"怎么读这张图：从左下往上读。图像被切成 9 块（示意），每块展平后进同一个 Linear Projection，变成一排粉色方块；每个方块旁边紫色的数字 1–9 是位置嵌入，最左边带 * 的是 [class] 嵌入，位置 0。这一排进入右侧放大画出的 Transformer Encoder（L× 层，Norm 在注意力和 MLP 之前，两处残差）。最上面只有 [class] 那一路接 MLP Head 输出类别。"}}]},
   {"q":"为什么要额外放一个 [class] token，位置嵌入又为什么只用一维？","blocks":[
     {"p":"【原文结果】[class] token 是照搬 BERT 的做法，目的是「尽量贴近原始 Transformer」（附录 D.3）。作者也试过不加它、对所有 patch 输出做全局平均池化（GAP）再接线性层：一开始效果很差，但他们发现差距既不来自额外的 token，也不来自 GAP，而是完全由学习率不同解释，调好学习率后两者差不多（附录 D.3、Figure 9）。"},
     {"p":"【原文结果】位置嵌入的消融在 Table 8（ViT-B/16，ImageNet 5-shot 线性）：不加位置信息 0.61382，一维学习式 0.64206，二维 0.64001，相对位置 0.64032。有位置信息和没有差得多，几种编码方式之间几乎没差别。【作者解释】作者推测是因为输入是 14×14 的 patch 网格而不是 224×224 的像素，在这个分辨率上学空间关系对几种编码都一样容易（附录 D.4）。Figure 7 中间那张图显示，一维嵌入自己学出了二维结构：近的 patch、同行同列的 patch 嵌入更相似（Sec. 4.5）。"},
     {"figure":{"img":img_v2,"read":"怎么读这张图：整张图是一个 7×7 的大网格（ViT-L/32 在 224 输入下每边 7 个 patch），每个大格对应一个 patch 位置；大格里面的小热图，是这个位置的嵌入与所有位置嵌入的余弦相似度。看任意一个大格：最亮的点就在它自己的位置，亮带沿着同一行、同一列延伸。这就是「一维嵌入学出了二维拓扑」的证据。"}}]},
   {"q":"换到更高分辨率微调时，哪些东西必须跟着改？","blocks":[
     {"p":"【原文结果】微调时常用比预训练更高的分辨率（Table 2 里 ViT-L/16 用 512、ViT-H/14 用 518；Table 5 统一用 384）。patch 大小不变，所以序列变长：【说明性示例】384×384 配 16×16 的 patch，N = 384²/16² = 576，比预训练时的 196 多出两倍。Transformer 本身能接收任意长度的序列，但预训练学到的位置嵌入只有 197 个，作者按每个位置在原图上的二维坐标做插值（Sec. 3.2）。"},
     {"p":"【原文结果】作者明确写道，切 patch 和这一步分辨率调整，是整个模型里仅有的两处人为注入「图像是二维的」这一归纳偏置的地方（Sec. 3.1 Inductive bias、Sec. 3.2）。这也是为什么后面说「归纳偏置少」：除了 MLP 是逐 patch 的，自注意力从第一层起就是全局的。"},
     {"p":"【原文结果】patch 大小是决定计算量的关键参数：序列长度与 patch 边长的平方成反比，所以 /16 比 /32 贵得多（Sec. 4.1）。附录 D.2 的形状消融发现，减小 patch（不加参数、只加序列长度）带来稳健提升，深度比宽度更值得加。"}]}],
  "experiments":[
   {"title":"Table 2：ViT 赢 BiT，是结构更好，还是数据和算力更多？",
    "question":"要区分两种解释：ViT 在 ImageNet 等任务上的领先来自架构本身，还是来自更大的预训练数据和算力。",
    "setup":"看 Table 2 的 ImageNet、CIFAR-100、VTAB 三行和最后一行 TPUv3-core-days。关键对照是 Ours-JFT (ViT-L/16) 和 BiT-L (ResNet152x4)：两者都在 JFT-300M 上预训练，这一列对比才把数据集固定住。Noisy Student 用的是 JFT-300M 去掉标签的半监督设置，不完全可比。注意数字是三次微调的均值和标准差，预训练只有一次。",
    "observed":"【原文结果】同在 JFT-300M 上预训练：ViT-L/16 的 ImageNet 87.76±0.03，BiT-L 87.54±0.02；CIFAR-100 93.90 对 93.51；VTAB 76.28 对 76.29。预训练成本 ViT-L/16 0.68k TPUv3-core-days，BiT-L 9.9k。更大的 ViT-H/14 达到 88.55、94.55、77.63，成本 2.5k，Noisy Student 是 12.3k。只用公开的 ImageNet-21k 预训练的 ViT-L/16 为 85.30，成本 0.23k。",
    "verdict":"在固定 JFT-300M 这一前提下，ViT-L/16 以约十四分之一的预训练成本拿到与 BiT-L 相当或略高的结果；但 VTAB 上两者几乎相同（76.28 对 76.29），「全面超越」只对 ViT-H/14 成立。作者自己也提醒，预训练效率还受训练时长、优化器、weight decay 等影响（Sec. 4.2），所以这张表本身不能把功劳全归给架构。",
    "lookAgain":"BiT-L 的 VTAB 标准差是 ±1.70，比 ViT 大得多，0.01 的差距没有意义。受控的「同算力比较」要看 Sec. 4.4 的 Table 6，而不是这张表。",
    "table":T2("Table 2：与当时最好结果的比较（节选，准确率 %）","照 arXiv:2010.11929 Table 2 原文抄录；± 为三次微调的标准差，原表 Noisy Student 只报了 ImageNet 和 ReaL，「-」为原表未给出，* 为 Touvron et al. 报告的 88.5",
      ["数据集","ViT-H/14（JFT）","ViT-L/16（JFT）","ViT-L/16（I21k）","BiT-L","Noisy Student"],
      [["ImageNet","88.55 ± 0.04","87.76 ± 0.03","85.30 ± 0.02","87.54 ± 0.02","88.4/88.5*"],
       ["ImageNet ReaL","90.72 ± 0.05","90.54 ± 0.03","88.62 ± 0.05","90.54","90.55"],
       ["CIFAR-100","94.55 ± 0.04","93.90 ± 0.05","93.25 ± 0.05","93.51 ± 0.08","-"],
       ["VTAB（19 任务）","77.63 ± 0.23","76.28 ± 0.46","72.72 ± 0.21","76.29 ± 1.70","-"],
       ["TPUv3-core-days","2.5k","0.68k","0.23k","9.9k","12.3k"]]),
    "read":"怎么读这张表：先看最后一行，ViT 的三列是 0.23k–2.5k，BiT-L 和 Noisy Student 是 9.9k 和 12.3k，差一个数量级。再横着看 ImageNet 一行，ViT-L/16（JFT）只比 BiT-L 高 0.22。第二眼回到 VTAB 一行修正第一印象：ViT-L/16 和 BiT-L 打平，只有 ViT-H/14 明显领先；而 I21k 那一列落后 BiT-L 3.57，说明公开数据规模不够时优势没有出现。",
    "figure":{"img":img_v4,"read":"这张图不是证据而是直觉：Attention Rollout（把各层各头的注意力平均后逐层相乘，附录 D.8）显示，[class] 输出主要从与类别有关的物体区域取信息。图是作者挑的代表样本（Figure 14 有随机样本）。"}},
   {"title":"Table 5 与 Figure 4：数据从 1.3M 涨到 300M，ViT 是怎样从落后变成反超的？",
    "question":"要区分两种解释：ViT 在小数据上差，是因为模型太大、正则化没调好，还是因为它缺少卷积的归纳偏置、必须靠数据补。",
    "setup":"两组实验（Sec. 4.3）。第一组：ImageNet、ImageNet-21k、JFT-300M 三个预训练集，各自调了 weight decay、dropout、label smoothing，再在 ImageNet 上微调（384 分辨率，Table 5，对应 Figure 3）。第二组：JFT 的 9M、30M、90M、300M 随机子集，所有子集用同一组超参、不额外正则化，只用早停，评测 ImageNet 线性 5-shot（Figure 4）。",
    "observed":"【原文结果】Table 5 的 ImageNet 微调准确率：只在 ImageNet 上预训练时，ViT-L/16 76.53 反而低于 ViT-B/16 的 77.91；ImageNet-21k 上两者接近（85.15 对 83.97，H/14 85.13）；到 JFT-300M，L/16 87.12、B/16 84.15、H/14 88.04，大模型的优势才完全出现。Figure 4：在 9M 子集上 ViT-B/32 明显差于速度相近的 ResNet50，90M 以上反超；ResNet152x2 与 ViT-L/16 同理（Sec. 4.3 正文）。",
    "verdict":"第二组实验固定了超参、只改数据量，能支持「同等计算量下，ViT 在小数据上比 ResNet 更容易过拟合，在大数据上更好」；但「原因是缺少归纳偏置」是作者的解释（Sec. 4.3「reinforces the intuition」），实验没有单独操纵归纳偏置这个变量。",
    "lookAgain":"Figure 4 的点用的是早停后的最好验证准确率，而且是 5-shot 线性评测，不是完整微调；Table 5 的 ImageNet 数字没用 Table 2 那套 512 分辨率和 Polyak 平均，两张表不能直接对数。",
    "table":T2("Table 5：不同预训练集上的 ImageNet top-1（%，微调分辨率 384）","照 arXiv:2010.11929 Table 5 原文抄录（只取 ImageNet 一行）；「-」为原表未给出",
      ["预训练集","ViT-B/16","ViT-B/32","ViT-L/16","ViT-L/32","ViT-H/14"],
      [["ImageNet（1.3M）","77.91","73.38","76.53","71.16","-"],
       ["ImageNet-21k（14M）","83.97","81.28","85.15","80.99","85.13"],
       ["JFT-300M（303M）","84.15","80.73","87.12","84.37","88.04"]]),
    "read":"怎么读这张表：先竖着看 ViT-L/16 一列，76.53 → 85.15 → 87.12，数据每大一个量级都在涨。再横着比第一行的 B/16 和 L/16：小数据上大模型反而低 1.38。第二眼看最后一列：ViT-H/14 在 ImageNet-21k 上（85.13）甚至略低于 L/16（85.15），到 JFT 才拉开，说明「大模型要配大数据」在这张表里是成立的，但点数很少，每格只有一次预训练。",
    "figure":{"img":img_v3,"read":"怎么读这张图：横轴是 JFT 子集大小（对数刻度），纵轴是 ImageNet 线性 5-shot。看两条线什么时候交叉：在 9M 处 ResNet 在上，到 90M 之后 ViT 在上；ResNet 的线在右端变平，ViT 还在升。"}},
   {"title":"Table 8 与 Table 6：位置编码和「混合 CNN」到底重不重要？",
    "question":"要区分两种解释：ViT 能 work 是因为某个关键的图像专用设计（二维位置编码、CNN 前端），还是这些设计在规模够大时都不重要。",
    "setup":"附录 D.4 的 Table 8：ViT-B/16，ImageNet 5-shot 线性，只改位置编码的类型和加在哪里，其他不变。附录 C 的 Table 6（对应 Figure 5）：都在 JFT-300M 上预训练 7 或 14 个 epoch，比较 ViT、ResNet 和「ResNet50 前端 + ViT」混合模型，最后一列是预训练算力（exaFLOPs）。",
    "observed":"【原文结果】Table 8：无位置嵌入 0.61382，一维 0.64206，二维 0.64001，相对位置 0.64032；一维每层都加 0.63964、每层共享 0.64292。Table 6 的 ImageNet 列：小算力下，ViT-B/32（55 exaFLOPs）80.73，R50x1+ViT-B/32（106）84.90，ResNet50x1（50）77.54；大算力下，ViT-L/16 14 epoch（1567）87.12，R50x1+ViT-L/16 14 epoch（1668）87.12，ResNet152x2 14 epoch（1126）85.56，ViT-H/14（4262）88.08，ResNet200x3（3306）87.22。",
    "verdict":"位置编码「有没有」影响约 3 个点，「哪一种」几乎不影响；混合模型在小算力下明显好于纯 ViT，算力变大后差距消失（Sec. 4.4 的结论，Table 6 两行 87.12 打平）。作者据此说 ViT 达到同样性能约省 2–4 倍算力（5 个数据集平均），这是在 JFT-300M、数据不构成瓶颈的条件下。",
    "lookAgain":"Table 8 每格只有一次结果，0.64206 和 0.64292 这种差距在噪声范围内；Table 6 里 ResNet 用的也是 Adam（附录 D.1 显示在 7 epoch 设置下 Adam 略好于 SGD），这是作者为公平比较做的选择。",
    "table":T2("Table 6：JFT-300M 预训练后的 ImageNet 迁移准确率与算力（节选）","照 arXiv:2010.11929 Table 6 原文抄录（ImageNet 列与算力列）",
      ["模型","Epochs","ImageNet（%）","预训练算力（exaFLOPs）"],
      [["ResNet50x1","7","77.54","50"],["ViT-B/32","7","80.73","55"],["R50x1+ViT-B/32","7","84.90","106"],
       ["ResNet152x2","14","85.56","1126"],["ViT-L/16","14","87.12","1567"],["R50x1+ViT-L/16","14","87.12","1668"],
       ["ResNet200x3","14","87.22","3306"],["ViT-H/14","14","88.08","4262"]]),
    "read":"怎么读这张表：按算力从小到大排着看。前三行算力都在 50–106 之间，混合模型 84.90 明显高于纯 ViT 的 80.73，CNN 前端在小规模下有用。再看 1100–1700 那三行：ViT-L/16 和混合模型都是 87.12，比算力更少的 ResNet152x2 高 1.56。最后两行修正第一眼：ResNet200x3 用 3306 拿到 87.22，ViT-H/14 用 4262 到 88.08，同等准确率下 ViT 更省，但这里没有完全相同算力的配对。"}],
  "failure":{
   "title":"只用 ImageNet 预训练时，为什么更大的 ViT 反而更差？",
   "task":"【原文结果】在 ImageNet（1.3M 张）上预训练、再在 ImageNet 上微调（Table 5，Sec. 4.3）。这是 2020 年绝大多数视觉研究者手头的数据规模。",
   "right":"【原文结果】模型能训起来，ViT-B/16 有 77.91%，作者也按小数据调了 weight decay、dropout 和 label smoothing。",
   "wrong":"【原文结果】ViT-L/16 只有 76.53%，比 B/16 低；L/32 只有 71.16%。Figure 3 显示，这一档上所有 ViT 都落在 BiT ResNet 的范围之下（Sec. 4.3）。Sec. 1 也写明，在 ImageNet 上不加强正则化，ViT 比同等大小的 ResNet 低几个百分点。",
   "cause":"【作者解释】Transformer 缺少 CNN 的平移等变和局部性，数据不够时泛化差（Sec. 1、Sec. 4.3）。【原文结果】JFT 子集实验（Figure 4）固定超参只改数据量，看到 ViT 在 9M 上比算力相近的 ResNet 过拟合更严重，这与解释一致；但没有单独加减归纳偏置的对照，所以「原因就是归纳偏置」没有被直接验证。",
   "lesson":"这个案例帮读者区分「架构上限」和「数据下的表现」。机器人数据通常是几万到几十万条轨迹，远小于 JFT-300M；在这种规模上，从头训练一个 ViT 当视觉编码器，处境更像 Table 5 第一行。具身论文几乎都用在大规模图文数据上预训练好的 ViT，原因要从这里理解，而不是因为 ViT 天生更适合机器人。"},
  "takeaways":[
   "ViT 对图像只做了一件专门的事：把 H×W 的图切成 N = HW/P² 个 patch 当 token，再用 [class] 输出和可学习的一维位置嵌入接一个标准 Transformer 编码器；换分辨率时 patch 大小不变、序列变长，位置嵌入按二维坐标插值（Sec. 3.1–3.2）。",
   "在 JFT-300M 规模、受控比较下，ViT 比 ResNet 以更少预训练算力达到相同迁移性能（Table 6、Figure 5）；在只有 ImageNet 的规模上，它比 ResNet 差，大模型还不如小模型（Table 5）。「数据胜过归纳偏置」是作者对这两组结果的解释，不是被单独隔离出来的因果。"],
  "lookHere":"附录 C 的 Table 6 加上 Sec. 4.4。带着这个问题去看：哪两行的算力最接近，它们之间的差距能不能归给架构？另外留意混合模型在小算力下的优势，在机器人这种数据少的场景里意味着什么。",
  "research":"它出现在 VLA 和机器人策略的「视觉编码器」这一层，而且决定了图像变成多少个 token。RT-2：PaLI-X 用 ViT-22B 处理图像，n 张图得到 n×k 个 token（k 是每张图的 patch 数），经投影进入 32B 的编码器-解码器；PaLM-E-12B 用的是 ViT-4B（RT-2 附录 D）。π0：主模型和对照的 π0-small 都用预训练的 ViT 图像编码器，π0-small 用的是 R26-S-32 这个 ResNet-ViT 混合结构（π0 附录 A-C），正是本文 Sec. 3.1 的 Hybrid Architecture 这一路。【我的解读】做人形全身 VLA 时，最具体的迁移点是 patch 大小和分辨率：224 输入、patch 16 时每路相机 196 个 token，多相机多帧会很快让序列变长；如果你要提高输入分辨率看清手部接触，按 Sec. 3.2 的做法需要插值位置嵌入，token 数随分辨率平方增长。【待验证】ViT 自己的结果是在大规模图像分类上得到的；在几万条机器人轨迹上冻结还是微调预训练 ViT 更好，本文没有证据，需要在自己的数据上做冻结 / 微调对照。",
  "history":"【原文结果】论文 2020 年 10 月挂上 arXiv，HTML 版为 v2（2021 年 6 月），发表于 ICLR 2021。主结果依赖 Google 内部的 JFT-300M，公开数据上能复现的是 ImageNet-21k 那一列。【我的解读】今天被保留下来的是「切 patch → 线性投影 → 标准 Transformer 编码器」这条主干和插值位置嵌入的做法；有监督 JFT 预训练这一部分，在 VLA 里多被图文对比或生成式预训练的视觉编码器替代（例如 π0 从 PaliGemma 初始化），这些后续工作的具体比较要以各自论文为准，本文没有涉及。",
  "followups":[
   {"name":"RT-2: Vision-Language-Action Models Transfer Web Knowledge to Robotic Control（arXiv:2307.15818）","href":"https://arxiv.org/abs/2307.15818",
    "kept":"【原文结果】沿用 ViT 把图像切成 patch token 的做法：PaLI-X 的 ViT-22B 每张图输出 k 个 patch token，n 张图共 n×k 个（附录 D）。",
    "changed":"【原文结果】ViT 不再接分类头，图像 token 经投影进入大语言模型骨干，与文本一起自回归生成，动作被离散成文本 token 输出（Sec. 3.1–3.2、附录 D）。"},
   {"name":"π0: A Vision-Language-Action Flow Model for General Robot Control（arXiv:2410.24164）","href":"https://arxiv.org/abs/2410.24164",
    "kept":"【原文结果】主模型和 π0-small 都使用预训练的 ViT 图像编码器（附录 A-C）。",
    "changed":"【原文结果】视觉 token 送入从 PaliGemma 初始化的 VLM 骨干，动作由单独一套权重的 action expert 用 flow matching 生成（Sec. IV）；π0-small 换成 ResNet-ViT 混合编码器，各路图像编码器不共享权重（附录 A-C）。"}],
  "corrections":["常见说法「ViT 比 CNN 好」需要加条件：论文自己的 Table 5 和 Figure 4 显示，在 ImageNet 规模上 ViT 不如 ResNet，小算力下混合模型也明显好于纯 ViT（Table 6）；ViT 的优势是在 14M–300M 规模预训练、按算力比较时才出现。"]
 },
 "links":[L("arXiv:2010.11929",VIT,"arXiv"),L("HTML 全文（v2）","https://arxiv.org/html/2010.11929v2","arXiv"),L("代码与预训练模型","https://github.com/google-research/vision_transformer","GitHub"),L("RT-2 HTML 全文（核对用）","https://arxiv.org/html/2307.15818","arXiv"),L("π0 HTML 全文（核对用）","https://arxiv.org/html/2410.24164","arXiv")],
 "library":{
  "id":"vit","short":"ViT","title":"An Image is Worth 16x16 Words: Transformers for Image Recognition at Scale","year":2020,"venue":"ICLR 2021（arXiv v2）",
  "orgs":"Google Research, Brain Team",
  "links":[L("arXiv:2010.11929",VIT),L("HTML 全文 v2","https://arxiv.org/html/2010.11929v2"),L("代码","https://github.com/google-research/vision_transformer")],
  "areas":[{"area":"arch","sub":"fnd-backbone"},{"area":"arch","sub":"arch-transformer"}],
  "whatItDoes":"把图像切成 16×16 的 patch 当作 token，几乎不改地套用 NLP 的标准 Transformer 编码器做图像分类；在 ImageNet-21k 或 JFT-300M 上预训练后迁移，以明显更少的预训练算力达到或超过 BiT 等 ResNet 的结果。",
  "mechanism":"N = HW/P² 个展平的 patch 经线性投影得到 D 维嵌入，前面加可学习的 [class] token，加一维可学习位置嵌入，进入 Pre-LN 的多头自注意力 + GELU MLP 编码器；取 [class] 输出做分类。高分辨率微调时 patch 不变、序列变长，位置嵌入按二维坐标插值。",
  "keyResults":[
   {"text":"同在 JFT-300M 上预训练：ViT-L/16 的 ImageNet 87.76，BiT-L 87.54，预训练成本 0.68k 对 9.9k TPUv3-core-days；ViT-H/14 为 88.55（2.5k）。VTAB 上 ViT-L/16 与 BiT-L 打平（76.28 对 76.29）。","loc":"Table 2，Sec. 4.2"},
   {"text":"只用 ImageNet 预训练时 ViT-L/16 76.53，低于 ViT-B/16 的 77.91；到 JFT-300M，L/16 87.12、H/14 88.04。","loc":"Table 5，Sec. 4.3"},
   {"text":"JFT 子集固定超参只改数据量：9M 上 ViT-B/32 明显差于 ResNet50，90M 以上反超。","loc":"Figure 4，Sec. 4.3"},
   {"text":"同等迁移性能下 ViT 约省 2–4 倍预训练算力；混合模型小算力时更好（84.90 对 80.73），大算力时与 ViT 打平（87.12 对 87.12）。","loc":"Table 6、Figure 5，Sec. 4.4"},
   {"text":"位置编码：无 0.61382，一维 0.64206，二维 0.64001，相对 0.64032（ImageNet 5-shot 线性）。","loc":"Table 8，附录 D.4"}],
  "limitations":[
   {"label":"原文结果","text":"在 ImageNet 规模上不如同等大小的 ResNet，大模型还不如小模型。","source":"Sec. 1、Table 5"},
   {"label":"作者解释","text":"把小数据上的劣势归因于缺少平移等变和局部性等归纳偏置；实验没有单独操纵这个变量。","source":"Sec. 1、Sec. 4.3"},
   {"label":"原文结果","text":"自监督（masked patch prediction）的 ViT-B/16 在 ImageNet 上 79.9%，比从头训练高 2%，但比有监督预训练低 4%。","source":"Sec. 4.6"},
   {"label":"原文结果","text":"主结果依赖内部 JFT-300M；Table 5、Table 8 每格只有一次预训练，没有方差。","source":"Sec. 4.1、Table 5、Table 8"},
   {"label":"我的解读","text":"只做了图像分类；检测、分割等任务在 Sec. 5 列为未来工作，论文对密集预测和机器人控制没有证据。","source":"Sec. 5"}],
  "openQuestions":[
   {"qid":"q-attn-tokens","note":"ViT 的序列长度由 patch 大小和分辨率决定（N = HW/P²）；附录 D.2 显示减小 patch、加长序列能稳健涨点，这与机器人多相机多帧下 token 爆炸的代价直接冲突。","label":"原文结果"},
   {"qid":"q-vit-small-data","note":"ViT 在 ImageNet 规模上不如 ResNet（Table 5），而机器人数据量远小于此；具身策略里视觉编码器该冻结、微调还是换成带卷积前端的混合结构，本文没有回答。","label":"我的解读"}],
  "newQuestions":{"q-vit-small-data":{"area":"arch","text":"机器人数据量级下，预训练 ViT 视觉编码器该冻结、全量微调还是用带卷积前端的混合结构？ViT 自己的结果显示小数据上它不如 CNN，但具身论文几乎都直接用它。"}},
  "borrow":"读或设计 VLA 时，先写下视觉编码器的 patch 大小、输入分辨率和每路相机的 token 数（224/16 → 196 个），再决定多相机、多帧时用全注意力还是先压缩 token。想提高分辨率看清接触时，记得位置嵌入要插值、token 数按分辨率平方增长。前提：用的是预训练 ViT，而不是在机器人数据上从头训。",
  "uncertain":["Figure 3、Figure 5 在 HTML 中没有图像，只有图注，相关数字按附录 Table 5、Table 6 记录。","venue 按 arXiv 页面与常见引用记为 ICLR 2021，HTML 正文里没有核到会议页脚。","π0 主模型的视觉编码器在 π0 论文里只写了「预训练 ViT 图像编码器」和「从 PaliGemma 初始化」，具体是哪个 ViT 没有在 π0 原文核到。","RT-1 用的是 EfficientNet + TokenLearner 而不是 ViT，二者是否算「同一问题的不同路线」需要 RT-1 原文对 ViT 的讨论作依据，本次没有核对，未加边。"],
  "nodes":[],
  "edges":[
   {"source":"vit","target":"transformer","type":"沿用","reason":"ViT 尽量原样沿用 Vaswani 等人的 Transformer 编码器（多头自注意力 + MLP + 残差 + LayerNorm），只把图像 patch 当作 token 输入。","loc":"ViT Sec. 3、Sec. 3.1","label":"原文结果"},
   {"source":"rt-2","target":"vit","type":"沿用","reason":"RT-2 的 PaLI-X 用 ViT-22B 处理图像，n 张图得到 n×k 个 patch token；PaLM-E-12B 用 ViT-4B 把图像投影到语言嵌入空间。","loc":"RT-2 附录 D","label":"原文结果"},
   {"source":"pi0","target":"vit","type":"沿用","reason":"π0 主模型和 π0-small 都使用预训练 ViT 图像编码器，π0-small 用的是 R26-S-32 ResNet-ViT 混合结构。","loc":"π0 附录 A-C","label":"原文结果"}]
 }
}

mr={
 "id":"paper-motionrelay","short":"MotionRelay 边生成边跟踪","title":"MotionRelay: Real-Time Generation and Continuous Execution of Long-Horizon Humanoid Motions",
 "orgs":"中科院计算所、国科大、Noetix Robotics（Yuwei Gui、Shuai Yuan、Ruibing Hou、Bingpeng Ma、Shiguang Shan 等）",
 "body":"文本 / 音乐驱动的人形运动生成和全身跟踪并行跑：新运动块到达时锁住已提交的 30 帧，只在之后做 12 帧局部混合，4 步蒸馏生成器延迟 0.117 s。仿真里段间速度跳变从 1.894 降到 0.107 m/s；G1 真机只有定性展示。",
 "tags":["humanoid","WBC","motion tracking"],
 "image":img_m1,"images":[img_m1,img_m2],
 "skim":{
  "problem":"人形机器人边生成参考动作边跟踪时，新生成的一段怎样接上正在执行的一段，又不改动已经交给控制器的帧？",
  "change":"把生成器条件化在「已提交的前缀」上，到达后对齐执行时间、只在前缀之后局部混合；再把 50 步 flow 生成器蒸馏成 4 步。",
  "result":"仿真、同一个 MimicLite 跟踪器、G1 动作表示：文本条件下段间根速度跳变 1.894 → 0.107 m/s，过渡 jerk 51.71 → 1.52（Table 1）；音乐生成延迟 2.44 → 0.19 s。",
  "value":"收藏作参考：做人形实时指令切换时，可直接借「锁前缀 + 局部混合」这套接口。",
  "qualifiers":["定量结果全在仿真","真机 G1 只有定性演示","跟踪器固定为 MimicLite","60 秒音乐序列仍有 4/28 跌倒"],
  "verdict":"收藏作参考",
  "chase":"如果升级精读，追这个问题：Table 1 里「锁前缀」和「局部混合」各自改善了什么？前缀改善跟踪误差、混合改善跳变，两者单独都有代价（Delay + Blend 在音乐条件下 MPJPE 升到 106.99），去看 Table 1(b) 和 Sec. 4.3，再对照 Table 4 去掉随机前缀训练时 28/28 跌倒。",
  "signals":["证据扎实","可复用"],
  "more":[
   {"k":"方法要点","v":"【原文结果】控制频率 50 Hz，生成器每次给 250 帧、看 250 帧历史；已提交前缀 L_p = 30 帧（0.6 s），混合窗口 12 帧（Sec. 4 Implementation）。训练时用随机长度的前缀和自己预测的历史（CAG），缓解在线续写的暴露偏差；4 步学生同时监督教师采样轨迹的终点和中间状态（TGD）。数据是 HumanML3D 和 FineDance 经 GMR 重定向到 G1、再用特权 PPO 在仿真里跟踪过滤后的轨迹。"},
   {"k":"关键证据","v":"【原文结果】Table 2：同一跟踪器下，文本条件 FID 4.61、R@3 74.83，跌倒率 3.24%，对比 Kimodo 28.46 / 52.87 / 4.28%；音乐条件跌倒率 26.42%，GENMO+GMR 35.85%。Table 3：4 步教师直接采样音乐 FID-K 282.19，蒸馏后 40.05，接近 50 步教师的 40.22。"},
   {"k":"局限与判据","v":"【原文结果】跌倒率（Fall*）和跟踪误差都在仿真里测；真机上生成器跑在外部电脑、跟踪策略在机载，论文只给图和视频（Sec. 4.1、Figure 4）。【我的解读】音乐条件 26.42% 的跌倒率说明「生成的动作能不能跟住」仍是瓶颈，接口本身解决的是衔接，不是可执行性。"}]},
 "table":T2("Table 1(a)：文本条件下的连续执行（仿真）","照 arXiv:2612.05191 Table 1(a) 原文抄录；D = 延迟对齐，P = 已提交前缀条件，B = 局部混合；Root Δv 单位 m/s，Trans. Jerk 单位 10³ rad/s³",
   ["配置","R@3（%）","MPJPE（mm）","Root Δv","Trans. Jerk"],
   [["Offline Oracle","74.91","29.34","–","–"],["Naive Async","73.55","30.60","1.807","49.64"],["Delay-Aligned","73.18","30.63","1.894","51.71"],
    ["Delay + Prefix","74.64","29.82","2.438","26.49"],["Delay + Blend","74.35","30.45","0.108","1.81"],["Full EAR","74.83","29.83","0.107","1.52"]]),
 "links":[L("arXiv:2612.05191","https://arxiv.org/abs/2612.05191","arXiv"),L("HTML 全文","https://arxiv.org/html/2612.05191v1","arXiv")]}

aware={
 "id":"paper-aware","short":"AWARE 按需推理的 VLA","title":"Think Less, Act Better: Adaptive Reasoning for Vision-Language-Action Models",
 "orgs":"ETH Zürich、Microsoft、Georgia Tech、INSAIT（Šimon Sukup、Albert Wilcox、Marc Pollefeys、Oier Mees 等）","pick":True,
 "body":"从完整 embodied CoT 策略出发，用它自己的动作误差挑出「对动作有用」的推理片段，再自蒸馏回去，让 VLA 每步只生成需要的推理。WidowX 真机少生成 40.85% 的推理原语、成功率与完整推理相当；把推理换成别的阶段的，LIBERO-90 成功率从 88% 掉到 46%。",
 "tags":["VLA","reasoning","real robot"],
 "image":img_a1,"images":[img_a1,img_a2],
 "skim":{
  "problem":"embodied CoT 的 VLA 每个控制步都写完整推理，很慢；哪些推理真正影响动作，能不能按状态省掉？",
  "change":"用冻结的完整推理策略给候选「推理掩码」打分（动作误差最小优先），再自蒸馏成一个会自己决定推理什么、推理多少的策略。",
  "result":"WidowX 真机、OpenVLA-ECoT、4 个抓放任务共 96 回合：少生成 40.85% 的推理原语，成功率与完整推理相当（Fig. 8）；LIBERO-90 仿真 88.2% 对 87.6%，换用其他阶段的推理降到约 46%。",
  "value":"值得升级精读：它给出一个可检验的判据，回答 VLA 的推理到底有没有在用。",
  "qualifiers":["省下的主要是推理 token，延迟只降 17.8%","真机为 WidowX 四个抓放任务","因果干预在仿真里做","基座是 OpenVLA-ECoT 和 MiniVLA"],
  "verdict":"升级精读",
  "chase":"如果升级精读，追这个问题：「推理在因果上影响动作」这件事，Fig. 6 的五种干预能区分到什么程度？重点看在相同 token 预算下，篡改高频原语（LIBERO 82.3%、RoboCasa 3.0%）与低频原语（86.0%、11.0%）的差距，以及跨阶段替换为何在 LIBERO 上比同阶段替换伤得更重（Sec. IV-C）；再对照 Sec. IV-D 固定掩码在新指令下 4/12 对 10/12 的抓取次数。",
  "signals":["Insight","证据扎实","来源可信"],
  "more":[
   {"k":"方法要点","v":"【原文结果】两步：先在离线示教上对每一步采样 30 个推理掩码（加全空、全满两个；RoboCasa 3 个原语就枚举全部 8 个），用冻结的完整推理策略算动作误差，误差最小者为目标，长度只用来打破平局；再让学生学这条短推理和动作，同时在动作 token 的 logits 和隐状态上对齐完整推理的教师（Sec. III、Fig. 2）。推理时没有外部路由器。"},
   {"k":"关键证据","v":"【原文结果】Table I：LIBERO 上对齐阶段比抓取阶段平均多跳过 47.5 个百分点的推理原语（Holm 校正 p = 0.0006）；RoboCasa 的 next-motion 在放下阶段比运输阶段多跳过 49.1 个百分点。RoboCasa 上没有推理的基线只有 11.5%，AWARE 32.0%、完整推理 28.5%（Fig. 3）。"},
   {"k":"局限与判据","v":"【原文结果】WidowX 上推理解码从 1343.5 ms 降到 1104.1 ms（Table II），每次调用仍超过 1 秒；新指令下 AWARE 反而保留更多推理（只省 27%）。【我的解读】RoboCasa 的绝对成功率只有约 30%，在这个量级上「相当」的置信区间论文没有给出。"}]},
 "table":T2("Table II：推理与解码开销（节选）","照 arXiv:2612.05733 Table II 原文抄录；Full → AWARE 为数据集均值，P5–P95 为 AWARE 每回合均值的 5–95 分位",
   ["设置 / 指标","Full → AWARE","降幅（%）","P5–P95"],
   [["LIBERO-90 · 推理 token","229 → 192.0","16.2","140.9–260.2"],["LIBERO-90 · 推理解码（ms）","537 → 450","16.2","330–520"],
    ["WidowX · 原语跳过率（%）","40.85","—","16.3–71.1"],["WidowX · 推理 token","187 → 135.3","27.65","71.8–188.0"],["WidowX · 推理解码（ms）","1,343.5 → 1,104.1","17.8","811–1,315"],
    ["RoboCasa · 推理 token","108 → 76.3","29.4","46.9–98.3"]]),
 "video":{"title":"AWARE 项目页（含真机视频）","href":"https://adaptive-vla-reasoning.github.io/","site":"项目页"},
 "links":[L("arXiv:2612.05733","https://arxiv.org/abs/2612.05733","arXiv"),L("HTML 全文","https://arxiv.org/html/2612.05733v1","arXiv"),L("项目页","https://adaptive-vla-reasoning.github.io/","项目页")]}

wait={
 "id":"paper-wait","short":"从 VLA 内部信号提前预测失败","title":"Introspective Features for Failure Prediction in Vision-Language-Action Models",
 "orgs":"Yale University（Ziyao Shangguan、Ann Song、Tesca Fitzgerald）",
 "body":"不看单个信号是否异常，而是把注意力、value、隐状态、梯度归因之间的关系做成 WAIT 特征，用 GRU 预测这一回合最终会不会失败。在 π0.5、π0-FAST、OpenVLA-OFT 的 LIBERO 回放上，换到训练时没见过的任务仍领先；10% 误报率下最早的报警出现在回合约 13% 处。只有仿真。",
 "tags":["VLA","failure prediction","benchmark"],
 "image":img_w1,
 "skim":{
  "problem":"能不能在 VLA 执行早期，就从它的内部信号判断这一回合最终会失败，而且换到没见过的任务也成立？",
  "change":"从单个信号打分，改成刻画信号之间的关系（注意力与归因是否一致、各层是否协调、对观测是否敏感、随时间是否稳定），再用 GRU 汇总。",
  "result":"仿真 LIBERO-10 / LIBERO-Plus、三种 VLA、40 次任务不相交划分：未见任务上 AUROC 多数时段领先 SAFE、FAIL-Detect（Fig. 2）；10% 误报下最早报警在回合的 13.0–13.6% 处（Table 5）。",
  "value":"收藏作参考：做可靠性和失败检测评测时，看它的任务不相交协议。",
  "qualifiers":["只有仿真 LIBERO","需要白盒访问注意力和梯度","报警时刻对比中基线用各自原始阈值","每种策略选出的 6 个特征不同"],
  "verdict":"收藏作参考",
  "signals":["Insight","证据扎实"],
  "more":[
   {"k":"关键证据","v":"【原文结果】Table 5（任务不相交，40 折均值）：π0.5 在 10% 误报率下最早报警时刻 0.131，SAFE 0.214、FAIL-Detect 0.383、FIPER 0.476；π0-FAST 为 0.130，INSIGHT 0.291。同样 GRU、同样 6 个输入时，关系特征优于直接用原始信号（Fig. 4）。FAIL-Detect 在未见任务上接近或低于随机（Sec. 5.3）。"},
   {"k":"局限与判据","v":"【原文结果】报警时刻只在被正确检出的失败回合上计算；作者的阈值按 5%/10%/20% 误报率标定，基线用各自原论文的工作点，两者不是同一误报率下的比较（Table 5 图注）。LIBERO-Plus 的语言扰动因指令损坏被排除。"}]},
 "links":[L("arXiv:2612.06308","https://arxiv.org/abs/2612.06308","arXiv"),L("HTML 全文","https://arxiv.org/html/2612.06308v1","arXiv")]}

labs=[
 {"id":"labs-minimax-m4","title":"MiniMax 伙伴日：闫俊杰给 M4 打 50 分，强化学习只用了预训练 20% 的算力，下一版要到 50%",
  "body":"12 月 3 日 MiniMax 发布开源旗舰 M4（总参数 2.74 万亿、每 token 激活 660 亿），12 月 6 日在上海的伙伴日上，闫俊杰复盘了这一年。他说 M3 不及预期的核心原因是当时公司里只有一个部门在做大模型，之后把组织、技术和基础设施围绕同一个目标重构，过去一年自建了约 80% 的基础设施。M4 两个月前就完成预训练，推迟发布是把时间花在强化学习上：RL 投入相当于预训练 20% 的算力，在 28 个专业领域训练专家模型再整合，下一版计划提到 50%。他称 M4「大概率是目前国内最好的模型」，但内部只给 50 分；对你的意义在于，这是国内实验室少见的公开 RL 算力占比数字，可以和做机器人 RL 后训练时的算力分配对照着看。",
  "image":A("news-1","1931/1279","闫俊杰在 MiniMax 2026 伙伴日台上演讲，身后大屏写着「MiniMax H3 已成为最活跃的开权重视频生态，开放权重四个月累计下载 2 亿+」，屏幕底部标注 Shang Hai DEC. 06. 2026","澎湃新闻原文配图"),
  "links":[L("闫俊杰谈MiniMax上市后表现：给M4打50分，过去一年跌宕起伏像短剧","https://www.thepaper.cn/newsDetail_forward_34640090","澎湃新闻","2026-12-06")]},
 {"id":"labs-openrouter-ds-claude","title":"OpenRouter 用真实 Claude Code 会话比价：DeepSeek V4.1 Flash 中位成本 $0.027，Opus 5.5 是 $1.33",
  "body":"OpenRouter 12 月 7 日发布对比报告，用平台上 10–49 轮的真实 Claude Code 会话统计中位成本：DeepSeek V4.1 Flash 1017 为 $0.027、Claude Haiku 5.5 $0.043、Sonnet 5.5 $0.53、Opus 5.5 $1.33。基准分数方向相反：Artificial Analysis Intelligence Index 上 Opus 5.5 为 59.1、Sonnet 5.5 为 54.5，DeepSeek V4.1 Flash 只有 28.6。在他们自己写的一个账本编码任务上，五个模型两次运行都通过了全部 10 个隐藏测试，所以报告建议规格清楚的常规任务用 DeepSeek，规格模糊、需要推理的用 Sonnet 或 Opus。另一个数字是用量：10 月 5 日到 11 月 3 日，DeepSeek V4.1 Flash 占 OpenRouter 全部 token 的 27.6%，排第一。对你的意义：如果用编码智能体批量写数据生成或评测脚本，这组数字可以直接拿来估预算，但「难任务上 Claude 更好」是报告根据基准分数推断的，他们没有在难任务上实测。",
  "image":A("news-2","1376/768","OpenRouter 博客这篇报告的题图：紫色线条和几何图形组成的抽象插画","OpenRouter 博客原文题图"),
  "table":T2("真实 Claude Code 会话（10–49 轮）中位成本与智能指数","照 OpenRouter 原文抄录；智能指数为 Artificial Analysis Intelligence Index，取各模型最高推理设置",
    ["模型","会话中位成本","Intelligence Index"],[["DeepSeek V4.1 Flash 1017","$0.027","28.6"],["Claude Haiku 5.5","$0.043","36.5"],["Claude Sonnet 5.5","$0.53","54.5"],["Claude Opus 5.5","$1.33","59.1"]]),
  "links":[L("DeepSeek vs Claude: Price, Quality and Real Usage Compared","https://openrouter.ai/blog/insights/deepseek-vs-claude/","OpenRouter","2026-12-07")]}]

industry=[
 {"id":"industry-nsa-crypto","title":"路透独家：NSA 考虑要求 AI 公司做密码学研究须持安全许可，谷歌、OpenAI、Anthropic 已应要求暂停相关研究",
  "body":"这是本周「AI 发现密码学弱点」一事的后续。路透 12 月 6 日援引两名知情人士报道，NSA 正在考虑一套大范围限制：AI 行业里做敏感密码学研究的人需要美国政府颁发的安全许可，商业 AI 用户发现加密算法弱点的能力也要受限，重大 AI 破解成果须先交 NSA 审阅。报道称谷歌、OpenAI、Anthropic 已应 NSA 要求暂停 AI 驱动的密码学研究，谷歌在 11 月基本停下，Anthropic 自 10 月起处于搁置状态；NSA 已把拟议规则发给这些公司。路透也写明，它无法确认这些提议会不会成为正式要求、怎样执行；SiliconANGLE 转述的专家认为不可行，「没法垄断数学」。对你的意义：如果落地，这将是 1990 年代以来最严的密码学管制，它把前沿模型的某一类研究按安全许可来管，外籍研究员能否继续参与会成为问题（SiliconANGLE 转述的专家意见）。",
  "links":[L("EXCLUSIVE: US NSA weighing restrictions on AI-powered cryptography work","https://www.reuters.com/world/us-nsa-weighing-restrictions-ai-powered-cryptography-work-2026-12-06/","Reuters","2026-12-06"),
           L("NSA told AI labs to halt AI-enabled encryption research as it mulls tighter restrictions","https://siliconangle.com/2026/12/06/nsa-told-ai-labs-to-halt-ai-enabled-encryption-research-as-it-mulls-tighter-restrictions/","SiliconANGLE","2026-12-06"),
           L("NSA weighs restrictions on AI-powered cryptography research","https://www.theblock.co/news/regulation/2026-12-06-nsa-weighs-restrictions-on-ai-powered-cryptography-research-as-google-openai-and-anthropic-pause-work-reuters-450823","The Block","2026-12-06")]},
 {"id":"industry-optimus-london","title":"特斯拉 Optimus V2.5 首次在英国公开亮相：伦敦巴特西电站假日活动上挥手、桌面取放小物件",
  "body":"The Robotics Media 12 月 6 日报道，特斯拉在 12 月 5–6 日伦敦巴特西电站的 Glide 假日活动上，第一次向英国公众展示 Optimus V2.5，旁边是 Cybertruck 和能源产品展台，免费入场、每天 9:30 到 23:00。机器人向观众挥手，并在桌面上拿放小物件展示手部精细动作。报道写明 Optimus 仍不对消费者出售，特斯拉没有公布英国的售价和时间表，这次属于品牌曝光。背景是上周股东会上马斯克说 Optimus 长期会占特斯拉营收约 80%。对你的意义：这类公开场合的展示只给出「能挥手、能拿小物件」，没有自主程度、遥操作与否和成功率的信息，不能当作能力证据。",
  "links":[L("Tesla Brings Optimus V2.5 Humanoid Robot to London for First UK Public Display","https://theroboticsmedia.com/article/tesla-optimus-v2-5-london-battersea-power-station","The Robotics Media","2026-12-06"),
           L("Tesla at Glide at Battersea Power Station","https://www.tesla.com/event/glide-battersea-power-station","Tesla")]}]

platforms=[
 {"id":"platforms-douyin","title":"抖音热榜：「美股 12 月 7 日启动 23 小时交易」排第 2（1209.4 万），前 50 几乎没有 AI 话题",
  "body":"浏览器助手约 10:40 SGT 读取的抖音热榜（已登录、只读）：第 1 位「人民文艺为人民」（热度未显示），第 2 位「美股12月7日启动23小时交易」1209.4 万，第 4 位「多款国产新装备在航展首秀」1130.8 万，第 6 位「第十六届中国航展」1051.3 万，第 14 位「阿莫西林是\"万能消炎药\"吗」914.7 万，第 20 位「一代人有一代人的电子手办」783.0 万；其余大多是北京初雪、体育和明星。前 50 条里没有直接和 AI、职场、学习相关的条目，和科技沾边的只有美股夜盘和航展。抖音评论区数据今天没有抓取。",
  "links":[L("抖音热榜","https://www.douyin.com/hot","抖音")]},
 {"id":"platforms-xhs","title":"小红书：网页端拿不到热搜榜，「猜你想搜」里出现「黄仁勋最新发声」「OpenAI和A社联发声明」",
  "body":"小红书网页端没有 30 条的热搜榜，今日热榜聚合页 3 天未更新，不作参考。浏览器助手只拿到 6 条无排名的「猜你想搜」，其中两条和 AI 有关：「黄仁勋最新发声」「OpenAI和A社联发声明」，另有「英伟达董事长黄仁勋」。「黄仁勋最新发声」下点赞最多的是潇湘晨报的《黄仁勋被问觉得猫王还活着吗》（4000 赞、179 评），最高赞评论 3284 赞：「明显是友军 水时长的」。职场角度的笔记《黄仁勋罕见发声为什么淘汰垫底5%反而毁了》只有 13 赞。搜「OpenAI和A社联发声明」没有搜到讲声明本身的笔记。注意：这些是给你账号的个性化推荐，不是排名。",
  "links":[L("黄仁勋被问觉得猫王还活着吗","https://www.xiaohongshu.com/explore/6b123d5b000000000a03f717","小红书"),L("黄仁勋罕见发声为什么淘汰垫底5%反而毁了","https://www.xiaohongshu.com/explore/6b14dcb7000000001600a8cd","小红书")]},
 {"id":"platforms-hn","title":"HN 首页：腾讯混元「让开源模型成为数学家的研究助手」801 分登顶，「本地模型已经够用了」422 条评论",
  "body":"Hacker News 首页（Algolia 接口，约 11:00 SGT）：第一是腾讯混元的「Making open-source models reliable research assistants for mathematicians」801 分、293 评；其次「LLM UI smells and how to avoid them」772 分；「Local models are good enough now」531 分、422 条评论，是今天评论最多的一条。政治与科技交叉的「Lutnick Meddled in Nvidia Probes So Much That His Deputies Went to FBI」480 分；路透 NSA 那条 162 分、139 评。X 上 Face the Nation 发出的 Hugging Face CEO 采访片段约 4400 赞、222 条回复。",
  "links":[L("HN 首页（Algolia API）","https://hn.algolia.com/api/v1/search?tags=front_page","Hacker News"),L("HN：Making open-source models reliable research assistants for mathematicians","https://news.ycombinator.com/item?id=50784883","Hacker News"),L("HN：Local models are good enough now","https://news.ycombinator.com/item?id=50783316","Hacker News"),L("Face The Nation 的 X 帖子","https://x.com/FaceTheNation/status/2129622815192105429","X")]}]

business=[
 {"id":"business-hf-nvidia","title":"Hugging Face CEO 上 CBS：仍信任英伟达，称针对英伟达的指控「像抹黑」，收购在进行中",
  "body":"英伟达 9 月宣布以 129.3 亿美元收购 Hugging Face，目前交易仍在进行，而英伟达本周正处在国会调查和延迟提交 10-Q 的风波里。12 月 6 日 Delangue 在 CBS《Face the Nation》上被问「出了这些争议，你还信任英伟达吗」，他回答「是的」，并说整件事「几乎像一场抹黑、人格暗杀，像是靠头条审判」。被追问 FBI 正在调查相关人士时，他说应让调查走完、按事实来定监管，还提到美国占全球 72% 的算力。同一期节目里他也谈了 Anthropic 与 OpenAI 的密码学声明，认为这说明 AI 需要更多透明度。对你的意义：HF 是开源机器人模型和数据集（LeRobot 等）的主要托管处，收购方的监管风险会不会影响平台独立性，值得留意【猜测】。",
  "image":A("news-4","1200/630","CBS《Face the Nation》节目画面：Hugging Face CEO Clement Delangue 远程连线接受主持人 Margaret Brennan 采访","CBS News 原文配图"),
  "links":[L("Transcript: Hugging Face CEO Clement Delangue on \"Face the Nation with Margaret Brennan,\" Dec. 6, 2026","https://www.cbsnews.com/news/clement-delangue-hugging-face-ceo-face-the-nation-transcript-12-06-2026/","CBS News","2026-12-06")]},
 {"id":"business-23h","title":"美股今天起 23 小时交易：新加坡时间周一上午 10 点开第一个夜盘，英伟达是第一周的焦点",
  "body":"纳斯达克在 12 月 6 日美东时间晚 9 点（新加坡时间 12 月 7 日上午 10 点）把美股交易扩展到每周 5 天、每天 23 小时，美东每晚 8–9 点暂停一小时做维护；开盘和收盘集合竞价保留，纳斯达克自己也说大部分流动性仍会集中在美国常规时段。路透周一的亚洲市场稿写道，投资者盯着英伟达：它的 10-Q 季报须在周三前提交，周四黄仁勋要在众议院情报委员会闭门作证；英伟达周五大跌超 11%，自 10 月高点已蒸发 2.6 万亿美元市值，标普 500 的 AI 基础设施股同期跌 22%。对你的意义：亚洲白天时段也能在纳斯达克这样的注册交易所交易美股，美股消息和 AI 公司公告的定价不再等到晚上，但夜盘流动性薄、价差可能更大。",
  "image":A("news-5","900/600","纳斯达克新闻页配图：城市天际线","Nasdaq Newsroom 原文配图"),
  "links":[L("Nasdaq Explains: What is 23/5 Trading?","https://www.nasdaq.com/newsroom/nasdaq-explains-what-is-23-5-trading","Nasdaq"),L("Asia shares edge down, with wary eye on Nvidia","https://www.reuters.com/world/china/global-markets-global-markets-2026-12-07/","Reuters","2026-12-07")]}]

politics=[
 {"id":"politics-eisenkot","title":"以色列：艾森科特在期限前宣布组成「紧急政府」，内塔尼亚胡可能下台",
  "body":"10 月 27 日大选后内塔尼亚胡阵营只拿到 120 席中的 53 席，没过 61 席的组阁线，总统赫尔佐格把组阁权交给前军队总参谋长、Yashar 党领袖加迪·艾森科特（反对阵营 48 席，Yashar 21 席）。12 月 6 日深夜、组阁期限前不久，艾森科特宣布已通知总统组成新政府，说只能「先成立紧急政府，再谈扩大」。半岛电视台报道，他目前确认获得 46 名议员支持，极端正统派联合托拉犹太教党 7 席的立场未定，新政府须在一周内通过议会信任投票。影响：如果通过，将结束以色列任期最长总理的执政，加沙和对伊朗的政策可能随之调整；如果失败，以色列可能再度选举。",
  "image":A("news-6","1920/1440","以色列反对派领袖加迪·艾森科特抵达耶路撒冷议会（资料图）","半岛电视台原文配图（AFP / Ilia Yefimovich）"),
  "links":[L("Eisenkot says Israel emergency government clinched, ousting Netanyahu","https://www.aljazeera.com/news/2026/12/6/eisenkot-secures-agreement-to-form-government-in-israel","Al Jazeera","2026-12-06"),L("Eisenkot tells Herzog he has formed gov't","https://www.jpost.com/israel-news/politics-and-diplomacy/article-917230","The Jerusalem Post","2026-12-06")]},
 {"id":"politics-hamas-chief","title":"以军空袭加沙城，打死哈马斯军事派别领导人纳菲兹·萨比赫，加沙卫生部门称共 6 人死亡",
  "body":"以色列国防军 12 月 6 日说，它与辛贝特联合行动，夜间空袭加沙城一栋公寓楼，打死哈马斯军事派别（卡桑旅）领导人纳菲兹·萨比赫，哈马斯发言人在 Telegram 上确认。BBC 报道，哈马斯控制的加沙卫生部门称这次空袭共 6 人死亡，有报道称其中有儿童；以军称事前采取了精确弹药和空中监视等减少平民伤亡的措施。萨比赫是 2023 年 10 月战争开始以来第五位领导该派别的指挥官，前任穆罕默德·奥德 5 月被打死。内塔尼亚胡和国防部长卡茨的联合声明说「任何哈马斯领导人都不会被豁免」。影响：这发生在以色列政坛可能换人的同一天，加沙停火与人质问题的走向更不确定。",
  "image":A("news-7","1200/675","BBC 报道配图：加沙城遭空袭后的现场画面","BBC News 原文配图"),
  "links":[L("Hamas military chief killed in overnight Gaza strike","https://www.bbc.co.uk/news/articles/cmkgk17zkgqeo","BBC News","2026-12-06")]},
 {"id":"politics-houthi-riyadh","title":"胡塞武装无人机击中利雅得地标费萨尔大厦，沙特联军称无人受伤",
  "body":"背景是对伊朗战争延伸出的也门战线：沙特领导的联军 12 月 5 日警告萨那平民撤离某地点，准备对胡塞武装此前的袭击「军事回应」，胡塞方面随即威胁打击利雅得的一座地标摩天楼和沙特阿美总部。12 月 6 日，一架胡塞无人机击中利雅得费萨尔大厦，联军发言人图尔基·马利基说初步评估无人受伤，沙特民防部门称大厦轻微受损；胡塞发言人称这是对「沙特敌人侵略萨那」的回应。同日，萨那的也门石油公司一处站点遭空袭。影响：袭击直接打到沙特首都的商业地标，红海和海湾的航运与能源设施风险上升，沙特与伊朗的外交对峙也在多哈论坛上公开化。",
  "image":A("news-8","1200/630","利雅得法赫德国王路旁的费萨尔大厦（资料图）","半岛电视台原文配图（AP / Amr Nabil）"),
  "links":[L("Houthi drone strikes iconic Riyadh tower","https://www.aljazeera.com/news/2026/12/6/houthi-drone-strikes-iconic-riyadh-tower","Al Jazeera","2026-12-06"),L("Riyadh's iconic Faisaliah Tower struck by drone in Houthi attack","https://www.reuters.com/world/middle-east/drone-strikes-riyadhs-landmark-faisaliah-tower-2026-12-06/","Reuters","2026-12-06")]}]

world=[
 {"id":"world-airshow","title":"第十六届中国航展今天在珠海开幕：歼-35、空警-600 参加飞行表演，首设海上展区，055 驱逐舰向公众开放",
  "body":"第十六届中国国际航空航天博览会 12 月 7 日至 13 日在珠海举办，展期比上届多一天，恰逢中国航展创办三十周年；10 月的发布会称有近 50 个国家和地区的 1100 多家企业参展，参展装备超过 3000 件。IT之家汇总的安排显示，本届采用「一展三区」，在主展区之外新设高栏港海上装备展示区和莲洲无人装备展示区；海军派出歼-35、歼-15T、空警-600 等参加飞行表演，075 型两栖攻击舰、055 型驱逐舰、054A 护卫舰停泊高栏港向公众开放。今天抖音热榜上「多款国产新装备在航展首秀」排第 4（1130.8 万）。对你的意义：无人装备单独设区，可以留意其中有没有无人系统或机器人方向的展品。",
  "image":A("news-9","1920/1279","第十六届中国国际航空航天博览会新闻发布会现场，大屏写着「第十六届中国国际航空航天博览会 新闻发布会 PRESS CONFERENCE」","凤凰网原文配图（10 月 13 日发布会）"),
  "links":[L("歼-35、空警-600 将亮相 12 月 7 日珠海航展并首设海上展区","https://www.ithome.com/1/030/771.htm","IT之家","2026-11-23"),L("第十六届中国航展12月7日珠海开幕，「首展」「首秀」展品占10%","https://news.ifeng.com/c/8xBvEUjiXJA","凤凰网")]}]

videos=[
 {"title":"美股今天起 23 小时交易：你睡觉时，AI 已经替别人交易完了？",
  "detail":"切入点：抖音热榜第 2「美股12月7日启动23小时交易」1209.4 万热度，第一个夜盘就在新加坡 / 北京时间今天上午 10 点开盘。热点来源：纳斯达克官方说明、路透周一亚洲市场稿、抖音热榜。评论区在吵什么：国内讨论未核实（今天没抓到抖音评论）；海外报道的焦点是夜盘流动性薄、英伟达风波在第一周集中爆发。戳中的痛点：散户的信息差和时差焦虑，「消息出来时我在睡觉 / 在上班」。和 AI 交叉：交易时段拉长后，盯盘、读公告、读新闻这些事更依赖自动化工具，人和机器的反应速度差距会被放大；AI 公司自己的消息（英伟达 10-Q、国会作证）恰好是本周最大的变量。你的视角：你做 AI 研究、人在新加坡，可以讲清楚「24 小时市场里人还能比什么」：不是比速度，而是比判断哪些信息值得反应。关键数字：美东周日 21:00 到周五 20:00、每天暂停 1 小时；英伟达周五跌超 11%、10 月以来蒸发 2.6 万亿美元；10-Q 截止在周三。结构：1）开场：今天上午 10 点，纳斯达克在亚洲白天开门 2）23/5 到底怎么交易、哪里和以前的盘前盘后不一样 3）为什么第一周就撞上英伟达 4）自动化交易和普通人的差距会变大还是变小 5）给普通人的三条：别在流动性最薄的时候追消息、看清价差、把反应留给有判断的信息"},
 {"title":"黄仁勋说末位淘汰「100% 废掉了」：这段话其实来自一年前的剑桥",
  "detail":"切入点：小红书「猜你想搜」出现「黄仁勋最新发声」，职场号在传「黄仁勋：淘汰垫底 5% 纯属无稽之谈」；但 est 的博客 12 月 6 日追到出处，是 2025 年 11 月黄仁勋在剑桥联合会领取霍金奖学金时的问答：他说早年照搬过硅谷的「排名和打分」，「今天我可以告诉你，这些我 100% 都去掉了」。热点来源：小红书笔记、est 博客对原视频的转录。评论区在吵什么：est 博客下的观点是「5% 在有成熟成功路径的传统行业有效，但这种路径本该被 AI 自动化」；小红书相关笔记互动很少（13 赞），国内大规模讨论未核实。戳中的痛点：年底绩效季、末位淘汰和「AI 会不会先替掉我」的双重焦虑。和 AI 交叉：如果重复性的、可考核的工作正在被 AI 接管，按同一把尺子排名的管理方式还有没有意义。你的视角：你是剑桥 CS 毕业的，可以讲剑桥联合会这类场合的语境，也可以讲科研里「允许试错」和 KPI 排名的冲突；顺带示范怎么追一条刷屏语录的原始出处。关键数字：5%、100%、2025 年 11 月（剑桥联合会）、2026 年 12 月重新刷屏。结构：1）开场：这条「最新发声」其实一年前就说过 2）原话是什么、在什么场合 3）末位淘汰为什么在创新型工作里失灵 4）AI 让「可排名的工作」先被替代，人该往哪里放 5）收尾：转发之前先查出处"},
 {"title":"AI 破解密码要「持证上岗」？NSA 想管的其实是数学",
  "detail":"切入点：路透 12 月 6 日独家，NSA 考虑要求 AI 公司做密码学研究必须有政府安全许可、重大成果先交 NSA 看，谷歌、OpenAI、Anthropic 已经暂停相关研究。热点来源：路透原文、SiliconANGLE、Bloomberg 转引；aihot 热点榜第 2；小红书「猜你想搜」里有「OpenAI和A社联发声明」。评论区在吵什么：HN 上路透这条 162 分、139 条评论；SiliconANGLE 转述的专家说「没法垄断数学」，也有人担心停下来会让别国实验室追上（有专家估计差距约 90 天）；国内讨论未核实。戳中的痛点：普通人关心钱包和账号安全会不会出事；做技术的人关心研究自由和国籍门槛。和 AI 交叉：政府考虑按「安全许可」去管前沿模型的某一类研究能力。你的视角：你在高校实验室做研究，可以讲许可制对外籍研究员意味着什么，以及「模型能力」和「谁能用它做什么研究」怎样被分开管。关键数字：Anthropic 10 月起暂停、谷歌 11 月停下；1990 年代以来最严；比特币一度跌超 20%（SiliconANGLE）。结构：1）一周回顾：模型发现弱点 → 联合声明 → NSA 叫停 2）NSA 拟议的三条限制 3）为什么专家说做不到 4）对普通人：现在要不要担心 5）对研究者：能力管制会不会扩展到别的领域"}]

highlights=[
 {"lead":"1","title":"精读 ViT：一张图怎样变成 196 个 token","detail":"同在 JFT 上预训练，ViT-L/16 以 0.68k 对 9.9k TPU 核日打平 BiT-L；只用 ImageNet 时大模型反而更差（Table 2、Table 5）。","meta":"arXiv:2010.11929","target":"paper-vit"},
 {"lead":"2","title":"AWARE：VLA 只在需要时推理","detail":"WidowX 真机少生成 40.85% 推理、成功率相当；把推理换成别的阶段的，LIBERO 从 88% 掉到 46%。","meta":"arXiv:2612.05733","target":"paper-aware"},
 {"lead":"3","title":"MotionRelay：人形边生成边跟踪不跳帧","detail":"锁住 30 帧前缀再局部混合，段间速度跳变 1.894 → 0.107 m/s；定量全在仿真，G1 真机只有演示。","meta":"arXiv:2612.05191","target":"paper-motionrelay"},
 {"lead":"4","title":"NSA 拟要求 AI 密码学研究持证","detail":"路透独家：谷歌、OpenAI、Anthropic 已应要求暂停；是否落地、怎么执行都未确定。","meta":"Reuters","target":"industry-nsa-crypto"}]

brief={
 "issueDate":"2026-12-07","dateLabel":"2026年12月7日（星期一）","weekday":"星期一","timezone":"新加坡时间（Asia/Singapore，UTC+8）",
 "window":"新闻覆盖新加坡时间 12 月 6 日上午约 10:30 至 12 月 7 日上午约 11:00（航展条目引用的是 10 月、11 月的预告稿，展会今天开幕），入选条目都点开了原始报道或官方发布；路透两篇原文对抓取返回 401，内容通过搜索结果核对，并另附 SiliconANGLE、The Block 等打开过的转述。AI 线索来自 aihot.news、HN 首页（Algolia API，约 11:00）和网页搜索。论文部分：截至 11:00 arXiv cs.RO 仍显示 12 月 4 日（周五）的批次，周一新批次未出，三篇泛读继续从这一批（106 篇新投稿 + 交叉投稿共 175 条）里补选前两天没用过的，逐篇读了 HTML 全文；精读 ViT 读 arXiv HTML v2 全文和附录，并打开 RT-2、π0 核对图谱的边。平台：抖音热榜来自浏览器助手约 10:40 的只读抓取（第 1 位热度未显示）；小红书网页端没有热搜榜，只用了 6 条「猜你想搜」和两条笔记，今日热榜聚合页 3 天未更新未采用；抖音评论区未抓取。今天交付晚于 10:30。",
 "focus":"今天的论文都在问「哪一部分真的在起作用」。精读 ViT：图像只在切 patch 和插值位置嵌入两处被当成二维，它的优势要到 14M–300M 规模的预训练才出现。泛读里 AWARE 用干扰实验检验 VLA 的推理是否真被动作用到，MotionRelay 解决人形边生成边跟踪的衔接，WAIT 从 VLA 内部信号提前预测失败。AI 动态看 MiniMax 公开的 RL 算力占比和 NSA 对 AI 密码学研究的拟议管制。",
 "cover":img_m2,
 "highlights":highlights,
 "callout":"和你最相关：AWARE 值得升级精读。它不只是省 token，而是给了一个能复用的检验：在相同 token 预算下篡改或替换推理，看成功率掉多少（LIBERO 88% → 46%）；做人形 VLA 时，想知道语言或推理通道有没有被策略真正用上，可以照这个思路设计对照。精读 ViT 留给你一个具体数字：224 输入、patch 16 时每路相机 196 个 token，多相机多帧和提高分辨率都会按平方放大序列长度。",
 "papersIntro":"arXiv 周一的新批次截至 11:00 还没出，今天的泛读继续从 12 月 4 日（周五）cs.RO 那一批里补选前两天没用过的 3 篇，首屏按四问写：研究什么、改了什么、关键结果和条件、对你的阅读价值。精读按精读计划表走 AI 基础线的 ViT（π0.5 所用 PaliGemma 的前置），围绕两个问题：图像怎样变成 token，以及「数据胜过归纳偏置」的证据到底有多强。",
 "papers":[deep_paper,aware,mr,wait],
 "labs":labs,"industry":industry,"platforms":platforms,"business":business,"politics":politics,"world":world,"videos":videos,
 "sources":[
  "https://arxiv.org/abs/2010.11929","https://arxiv.org/html/2010.11929v2","https://arxiv.org/html/2307.15818","https://arxiv.org/html/2410.24164","https://arxiv.org/html/2504.16054",
  "https://arxiv.org/list/cs.RO/new","https://arxiv.org/html/2612.05191v1","https://arxiv.org/html/2612.05733v1","https://adaptive-vla-reasoning.github.io/","https://arxiv.org/html/2612.06308v1","https://arxiv.org/html/2612.05294v1",
  "https://aihot.news/","https://hn.algolia.com/api/v1/search?tags=front_page",
  "https://www.thepaper.cn/newsDetail_forward_34640090","https://openrouter.ai/blog/insights/deepseek-vs-claude/",
  "https://www.reuters.com/world/us-nsa-weighing-restrictions-ai-powered-cryptography-work-2026-12-06/","https://siliconangle.com/2026/12/06/nsa-told-ai-labs-to-halt-ai-enabled-encryption-research-as-it-mulls-tighter-restrictions/","https://www.theblock.co/news/regulation/2026-12-06-nsa-weighs-restrictions-on-ai-powered-cryptography-research-as-google-openai-and-anthropic-pause-work-reuters-450823",
  "https://theroboticsmedia.com/article/tesla-optimus-v2-5-london-battersea-power-station","https://theroboticsmedia.com/category/humanoid-robots/this-week",
  "https://www.cbsnews.com/news/clement-delangue-hugging-face-ceo-face-the-nation-transcript-12-06-2026/","https://x.com/FaceTheNation/status/2129622815192105429",
  "https://www.nasdaq.com/newsroom/nasdaq-explains-what-is-23-5-trading","https://www.reuters.com/world/china/global-markets-global-markets-2026-12-07/",
  "https://www.aljazeera.com/news/2026/12/6/eisenkot-secures-agreement-to-form-government-in-israel","https://www.jpost.com/israel-news/politics-and-diplomacy/article-917230",
  "https://www.bbc.co.uk/news/articles/cmkgk17zkgqeo","https://www.aljazeera.com/news/2026/12/6/houthi-drone-strikes-iconic-riyadh-tower","https://www.reuters.com/world/middle-east/drone-strikes-riyadhs-landmark-faisaliah-tower-2026-12-06/",
  "https://www.ithome.com/1/030/771.htm","https://news.ifeng.com/c/8xBvEUjiXJA","https://blog.est.im/2026/stdin-24",
  "https://www.douyin.com/hot","https://www.xiaohongshu.com/explore/6b123d5b000000000a03f717","https://www.xiaohongshu.com/explore/6b14dcb7000000001600a8cd"]
}
json.dump(brief,open('/workspace/daily-brief-design/data/2026-12-07.json','w'),ensure_ascii=False,indent=1)
print('ok')
