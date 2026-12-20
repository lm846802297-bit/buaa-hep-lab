// Non-confidential study notes. Kept out of the approved public homepage.
// Source checking does not constitute group academic review or independent reproduction.
export const learningRevision = { version: '0.4', checkedAt: '2026-10-21', status: '学习初稿 · 待学术审核', maintainer: '待课题组指定' }

export const learningSources = [
  { id: 'pdg', name: 'Particle Data Group · Review of Particle Physics 2026', category: '理论与数据', url: 'https://pdg.lbl.gov/2026/', use: '当前版粒子性质、标准模型和实验方法综述入口。引用数值或限制时记录具体版本、条目、数据日期与勘误；不要把上一版数值直接当作当前限制。', checked: '已核对 2026 版官方入口' },
  { id: 'kinematics', name: 'PDG · Kinematics（2026 版）', category: '理论与数据', url: 'https://pdg.lbl.gov/2026/reviews/rpp2026-rev-kinematics.pdf', use: '第 49.3–49.5 节：不变振幅、粒子衰变与截面；本指南的相空间归一化和两体衰变公式按此版核对。引用时仍应记录具体公式编号和版本。', checked: '已核对 2026 版正文' },
  { id: 'smeft', name: 'Brivio & Trott · SMEFT 综述', category: '理论与数据', url: 'https://arxiv.org/abs/1706.08945', use: '有效场论的能标展开、算符、匹配和重整化群；阅读时核对文中基底与归一化。', checked: '已核对论文记录' },
  { id: 'singlet', name: 'Cline 等 · 实标量暗物质模型', category: '理论与数据', url: 'https://arxiv.org/abs/1306.4710v5', use: 'Z₂ 单态标量与 Higgs 门户的原始研究参考。历史实验限制不作为当前数值；本指南的树级有界条件由所列势能配方得到。', checked: '已核对论文记录 · 约束为历史结果' },
  { id: 'ewpt-sm-lattice', name: 'D’Onofrio 等 · Standard Model EW crossover（格点）', category: '理论与数据', url: 'https://doi.org/10.1103/PhysRevLett.113.141602', use: '最小标准模型的格点基线：电弱演化是 crossover，而非一阶相变；扩展模型须另行分析。', checked: '已核对 APS 摘要' },
  { id: 'ewpt-lattice', name: 'Niemi 等 · 实标量单态扩展的电弱相变格点研究', category: '理论与数据', url: 'https://doi.org/10.1103/PhysRevD.110.115016', use: '单态扩展中，相变阶数依赖混合角和门户耦合；小混合区域仍可为 crossover。', checked: '已核对期刊记录与摘要' },
  { id: 'feyncalc', name: 'FeynCalc · DiracTrace 手册', category: '计算工具', url: 'https://feyncalc.github.io/FeynCalcBookDev/DiracTrace.html', use: 'Dirac 迹与求值示例。该链接为开发版手册，语法须与本机安装版核对。', checked: '已核对正文' },
  { id: 'simplify', name: 'FeynCalc · DiracSimplify 手册', category: '计算工具', url: 'https://feyncalc.github.io/FeynCalcBookDev/DiracSimplify.html', use: 'Dirac 代数化简、四维与 D 维的处理；不能忽略 γ₅ 与维数约定。', checked: '已核对正文' },
  { id: 'hepdata', name: 'HEPData', category: '实验与文献', url: 'https://www.hepdata.net/', use: '实验论文关联的表格和机器可读数据。保存记录 DOI、版本和相关系统误差；不把高层数据表当作完整事例数据。', checked: '检索记录可用 · 正文读取受限' },
  { id: 'opendata', name: 'CERN Open Data', category: '实验与文献', url: 'https://opendata.cern.ch/', use: '公开数据、软件、环境和文档；先核对发布级别、许可证和推荐分析环境。', checked: '已核对入口' },
  { id: 'arxiv', name: 'arXiv · hep-ph', category: '实验与文献', url: 'https://arxiv.org/list/hep-ph/recent', use: '发现高能唯象学预印本；引用须保存具体编号和版本，预印本不等于期刊发表。', checked: '官方资源索引' },
  { id: 'inspire', name: 'INSPIRE-HEP', category: '实验与文献', url: 'https://inspirehep.net/', use: '交叉核对作者、期刊、DOI 与引用关系，并返回原始论文核实重要结论。', checked: '官方资源索引' },
  { id: 'reana', name: 'REANA · Reusable Analyses', category: '计算工具', url: 'https://reanahub.io/', use: '参考其组织输入、环境、工作流与输出的方式；本站没有部署 REANA 服务。', checked: '已核对入口' },
  { id: 'scherrer-turner', name: 'Scherrer & Turner · 热遗迹丰度（PRD 33, 1585）', category: '理论与数据', url: 'https://doi.org/10.1103/physrevd.33.1585', use: '热退耦冻结机制与 Boltzmann 方程解析近似的经典原始文献；具体精确遗迹丰度须结合相对论自由度表与数值求解。', checked: '已核对 APS DOI 记录' },
  { id: 'bramante-idm', name: 'Bramante 等 · 高反冲能非弹性暗物质（PRD 94, 115026）', category: '理论与数据', url: 'https://doi.org/10.1103/physrevd.94.115026', use: '非弹性暗物质核反冲运动学、质量劈裂上限与高反冲能区直接探测策略。', checked: '已核对 APS DOI 记录' },
  { id: 'baudis-idm', name: 'Baudis 等 · 核非弹性暗物质散射特征（arXiv:1309.0825）', category: '理论与数据', url: 'https://doi.org/10.48550/arxiv.1309.0825', use: '氙靶等重核直接探测中的非弹性散射最小速度、核形状因子与退激信号分析。', checked: '已核对 DOI 记录' },
  { id: 'quiros-ftqft', name: 'M. Quirós · 有限温场论与相变讲义（hep-ph/9901312）', category: '理论与数据', url: 'https://doi.org/10.48550/arxiv.hep-ph/9901312', use: 'Coleman–Weinberg 单圈有效势、热分布函数、Daisy 重求和与欧几里得泡成核作用量 S₃/T 的系统推导讲义。', checked: '已核对 DOI 记录' },
  { id: 'caprini-lisa-2016', name: 'Caprini 等 · eLISA 相变引力波白皮书（arXiv:1512.06239）', category: '理论与数据', url: 'https://doi.org/10.48550/arxiv.1512.06239', use: '早期宇宙一阶相变三类引力波源（泡壁碰撞、声波、磁流体湍流）的峰频标度与能量谱基准。', checked: '已核对 DOI 记录' },
  { id: 'caprini-lisa-2020', name: 'Caprini 等 · LISA 相变引力波探测更新（JCAP 03 (2020) 024）', category: '理论与数据', url: 'https://doi.org/10.1088/1475-7516/2020/03/024', use: '声波寿命修正、热力学参数 (α, β/H*, T*, vw) 提取口径与 LISA 灵敏度分析更新。', checked: '已核对 IOP DOI 记录' },
]

export const learningTopics = [
  {
    id: 'standard-model', number: '01', recommendedToolTab: 'units', title: '标准模型与电弱对称性破缺', level: '理论基础', prerequisites: '相对论量子力学、场论与群表示基础',
    summary: '先约定规范群、场的表示与超荷归一化，再从 Higgs 动能项和势能辨认质量与相互作用。',
    goals: ['写清场的量子数和协变导数约定。', '区分树级关系、重整化参数与实际测量。'],
    sections: [
      { id: 'conventions', title: '规范群与约定', paragraphs: ['采用自然单位 ℏ = c = 1、度规 (+,−,−,−)，并取 Q = T₃ + Y。Higgs 双重态的超荷为 Y = 1/2；其他资料若取 Q = T₃ + Y/2，须先转换超荷定义。', '标准模型拉格朗日量包含规范场动能、费米子动能、Higgs 动能与势能、Yukawa 相互作用。规范固定与鬼场项在量子化计算中也不可省略。'], formulas: [{ label: '规范群与电荷约定', latex: String.raw`G_{\rm SM}=SU(3)_C\times SU(2)_L\times U(1)_Y,\qquad Q=T_3+Y` }], sources: ['pdg', 'smeft'] },
      { id: 'lagrangian', title: '拉格朗日量的各部分', paragraphs: ['下式中 F 表示三种规范场强，求和包含其群指标；ψ 为各手征费米子多重态。Dμ 含各规范耦合与生成元，V(H) 为 Higgs 势，LY 为 Yukawa 相互作用。', '这只是经典拉格朗日量的结构。建立 Feynman 规则时仍须明确指标、动量流与协变导数的符号；圈图计算还需要规范固定、鬼场项及重整化约定。'], formulas: [{ label: '标准模型的经典拉格朗日量结构', latex: String.raw`\mathcal L_{\rm SM}=-\frac14 G^A_{\mu\nu}G^{A\mu\nu}-\frac14 W^I_{\mu\nu}W^{I\mu\nu}-\frac14 B_{\mu\nu}B^{\mu\nu}+\sum_\psi\bar\psi i\!\not\!D\psi+(D_\mu H)^\dagger D^\mu H-V(H)+\mathcal L_Y` }], sources: ['pdg', 'smeft'] },
      { id: 'symmetry-breaking', title: '从势能到树级质量', paragraphs: ['对 V(H) = −μ²H†H + λ(H†H)²，取 μ² > 0、λ > 0。沿中性方向写 H = (0, v+h)ᵀ/√2，极小值条件给出 v² = μ²/λ。', '将这一展开代入 Higgs 动能项得到 W、Z 的质量关系；展开势能得到 Higgs 质量。费米子质量来自 Yukawa 项，而不是裸质量项。'], formulas: [{ label: '树级质量关系', latex: String.raw`m_W=\frac{gv}{2},\quad m_Z=\frac{v}{2}\sqrt{g^2+g'^2},\quad m_h^2=2\lambda v^2,\quad m_f=\frac{y_fv}{\sqrt{2}}` }], sources: ['pdg', 'smeft'] },
      { id: 'checks', title: '阅读时做三个检查', paragraphs: ['检查质量项系数与场的规范化；实标量的质量项带 1/2，复场的写法不同。检查拉格朗日量各项的总质量维数是否为 4。', '把树级参数关系直接用于精密拟合之前，要说明输入方案、重整化尺度与圈级修正。最小标准模型中的中微子质量问题需要额外机制，不能把无质量中微子当作现实世界的完整描述。'], sources: ['pdg', 'smeft'] },
    ],
    assumptions: ['上述质量关系是树级关系，未包含电弱/QCD 辐射修正。', '不提供实验参数拟合；数值输入应来自具体版本的 PDG 或原始实验。'],
    exercise: '自行展开 (DμH)†DμH，并核对电荷、质量项和 hWW、hZZ 顶点之间的关系。记录所用协变导数符号。',
  },
  {
    id: 'amplitudes', number: '02', recommendedToolTab: 'kinematics', title: '振幅、截面与衰变宽度', level: '理论基础', prerequisites: '四动量、矩阵元与基本积分',
    summary: '从不变振幅到相空间积分，明确初态平均、末态求和和相同粒子因子。',
    goals: ['分清振幅、截面、宽度与事例数。', '用两体衰变练习阈值、量纲和相空间检查。'],
    sections: [
      { id: 'phase-space', title: '相空间与归一化', paragraphs: ['定义 dΦₙ 包含完整的 (2π)⁴δ⁴ 因子；因此下式的 dΓ 前面不再额外乘 (2π)⁴。对照 PDG 时须注意其相空间定义把该因子放在外面，两种写法等价。', '对未极化的散射通常平均初态自旋/颜色并求和末态；衰变也需明确母粒子的自旋态约定。末态有相同粒子时加入相应组合因子。'], formulas: [{ label: '本指南的相空间定义', latex: String.raw`d\Phi_n=(2\pi)^4\delta^{(4)}\!\left(P-\sum_i p_i\right)\prod_i\frac{d^3p_i}{(2\pi)^3 2E_i},\qquad d\Gamma=\frac{\overline{|\mathcal M|^2}}{2M}\,d\Phi_n` }], sources: ['kinematics'] },
      { id: 'two-body', title: '两体衰变的可检查基准', paragraphs: ['在母粒子静止系中，两末态粒子三动量大小相等。若振幅无角度依赖，可积分立体角得到下式。S 为对称因子的分母：可区分末态 S = 1，两个相同末态 S = 2。', '随附脚本采用三个不同的实标量，L_int = −g Xab，所以顶点大小为 g，且 S = 1。它不是 Higgs 衰变模型，也没有使用实验拟合。'], formulas: [{ label: '两体动量与常振幅宽度', latex: String.raw`p_* = \frac{\sqrt{[M^2-(m_1+m_2)^2][M^2-(m_1-m_2)^2]}}{2M},\qquad \Gamma=\frac{p_*|\mathcal M|^2}{8\pi M^2 S}` }], sources: ['kinematics'] },
      { id: 'events', title: '截面到实验事例数', paragraphs: ['散射截面还需要初态通量。质子碰撞须对部分子分布函数卷积，并说明能量、因子化尺度与微扰阶数。', '预期信号数可写为截面 × 积分亮度 × 分支比 × 接受度 × 效率；宽度没有面积单位。阈值以下的衰变为运动学禁止，不能对负根号取绝对值后继续计算。'], sources: ['kinematics'] },
    ],
    assumptions: ['两体积分公式假定角度无关的振幅；一般情况须积分角分布。', '本地基准仅检验树级标量例题的运动学与实现一致性，不验证真实研究论文。'],
    exercise: '运行两体衰变脚本，检查无质量极限、阈值、末态互换、g² 标度和质量量纲；再自行推导相同末态的 1/2 因子。',
    download: { path: 'learning/two_body_decay.py', filename: 'two_body_decay.py', label: '下载两体衰变 Python 基准', status: '仅用标准库；本地运行记录见本轮验收报告' },
  },
  {
    id: 'bsm-consistency', number: '03', recommendedToolTab: 'units', title: 'BSM 模型构建与一致性', level: '模型方法', prerequisites: '标准模型、对称性与拉格朗日量',
    summary: '用最简实标量 Z₂ 模型练习：先证明模型的内部一致性，再讨论它在实验中的适用范围。',
    goals: ['区分理论一致性、实验约束与尚未评估。', '为模型检查记录可追溯的输入与近似。'],
    sections: [
      { id: 'model', title: '定义一个具体模型', paragraphs: ['令实标量 S 为标准模型规范单态，在 S → −S 下为奇，标准模型场为偶。取下式的势能约定；Z₂ 禁止奇数次 S 项。', '只有选定真空不自发破坏 Z₂，且 S 是最轻的奇粒子时，才能用这一对称性保护其稳定性。加入一个新 U(1) 规范对称性时，还需逐项检查混合规范异常与引力异常。'], formulas: [{ label: 'Z₂ 对称实标量势', latex: String.raw`V=-\mu_H^2 H^\dagger H+\lambda_H(H^\dagger H)^2+\frac{\mu_S^2}{2}S^2+\frac{\lambda_S}{4}S^4+\frac{\lambda_{HS}}{2}H^\dagger H S^2` }], sources: ['singlet'] },
      { id: 'stability', title: '树级大场稳定性与真空质量谱', paragraphs: ['按上述归一化，令 x = H†H、y = S²，四次势可配方为 (√λ_H x − √λ_S y/2)² + (λ_HS/2 + √(λ_H λ_S))xy。因为 x,y ≥ 0，严格有界条件为 λ_H>0、λ_S>0、λ_HS>−2√(λ_H λ_S)；等号对应可能的平坦方向，需单独分析。', '在 H†H=v²/2、S=0 处，mS²=μ_S²+λ_HS v²/2；mS²>0只检验 S 方向局部稳定，不能证明全局最低。微扰性、幺正性与稳定性是不同判据；高能外推须检查 RG 演化。'], formulas: [{ label: '这一归一化下的严格四次势有界条件', latex: String.raw`\lambda_H>0,\qquad\lambda_S>0,\qquad\lambda_{HS}>-2\sqrt{\lambda_H\lambda_S}` }, { label: '电弱真空 S=0 处的树级质量平方', latex: String.raw`m_{S,\mathrm{tree}}^2=\mu_S^2+\frac{\lambda_{HS}}{2}v^2,\qquad m_{h,\mathrm{tree}}^2=2\lambda_Hv^2` }], sources: ['singlet'] },
      { id: 'thermal-ewpt', title: '零温真空条件不决定有限温相变', paragraphs: ['零温势有界与质量谱不能判断相变阶数。最小标准模型的格点结果显示电弱演化是 crossover；扩展标量模型则可随质量、混合和门户耦合出现不同相变类型。', '有限温有效势须说明微扰阶数、热重求和与规范处理；一阶相变的引力波预测还依赖成核/完成条件、泡壁速度、效率因子和源项模型。灵敏度覆盖不等于观测。'], sources: ['ewpt-sm-lattice', 'ewpt-lattice'] },
      { id: 'evidence', title: '从模型到约束', paragraphs: ['固定场的表示、参数定义、目标真空和微扰阶数后，才生成质量谱与相互作用。对每项约束保存原始实验、数据版本、统计定义与所映射的参数。', '没有计算某项约束的参数点应标记为“未评估”；通过某项理论条件不代表实验允许，处于预计灵敏度内也不代表实际观测。'], sources: ['pdg', 'opendata'] },
    ],
    assumptions: ['标量例题只分析给定树级势，不包含热效应、隧穿或圈级修正。', '本页未计算遗迹丰度、直接探测或 LHC 排除区间。'],
    exercise: '令 x = H†H ≥ 0、y = S² ≥ 0，将四次势配方，独立推导混合耦合条件；再检查电弱真空中 S 的质量平方。',
  },
  {
    id: 'eft', number: '04', recommendedToolTab: 'collider', title: 'SMEFT 与 UV–EFT 匹配', level: '模型方法', prerequisites: '场的质量维数、低能展开与重整化基础',
    summary: '把 EFT 看成有明确截断误差的能标展开，并记录基底、尺度和系数约定。',
    goals: ['说明算符维数与展开阶数。', '辨认匹配、RG 演化与 EFT 有效性各自解决的问题。'],
    sections: [
      { id: 'expansion', title: '从能标展开开始', paragraphs: ['在指定轻场和对称性后，用高维算符组织低能效应。Wilson 系数的含义取决于是否把耦合或尺度因子吸收入定义；比较不同代码之前先统一约定。', 'Weinberg 五维算符可产生 Majorana 中微子质量；六维算符可修正许多标准模型过程。单个系数的约束不是对所有 UV 模型都通用的结论。'], formulas: [{ label: '有效拉格朗日量的维数展开', latex: String.raw`\mathcal L_{\rm EFT}=\mathcal L_{\rm SM}+\sum_{d>4}\sum_i\frac{C_i^{(d)}(\mu)}{\Lambda^{d-4}}\mathcal O_i^{(d)}` }], sources: ['smeft'] },
      { id: 'matching', title: '匹配与演化', paragraphs: ['匹配使 UV 理论和 EFT 在同一低能量下的物理振幅一致；树级和圈级匹配对应不同精度。RG 演化将匹配尺度的系数带到观测尺度，并可能混合算符。', '记录算符基底、输入参数方案、重整化方案、匹配尺度和演化尺度。改变基底不能只替换系数名称，还要转换算符关系与输入参数。'], sources: ['smeft'] },
      { id: 'validity', title: '截断与高能尾部', paragraphs: ['观测量中的维六干涉项为 1/Λ² 阶；维六平方项与维八干涉项都可能在 1/Λ⁴ 阶出现。保留某些项而舍弃另一些项，需要明确计数与误差假设。', '示意地展开一个重传播子需要 |q²| ≪ M²；接近极点时不能继续信任低阶展开。具体事件分析中，相关硬尺度、耦合和截断策略都必须说明。'], formulas: [{ label: '重传播子的低能展开示意', latex: String.raw`\frac{1}{M^2-q^2}=\frac{1}{M^2}\left(1+\frac{q^2}{M^2}+\cdots\right),\qquad |q^2|\ll M^2` }], sources: ['smeft'] },
    ],
    assumptions: ['传播子例子只演示级数展开，省略宽度、张量结构与耦合，不是完整匹配结果。', '本页未执行 SMEFT 拟合，也未给出通用的新物理能标下限。'],
    exercise: '选一个重标量交换过程，对低能振幅展开并做量纲检查；记录需要保留的算符与误差阶数，再与完整传播子比较。',
  },
  {
    id: 'feyncalc', number: '05', recommendedToolTab: 'units', title: 'FeynCalc 与可复现计算', level: '计算实践', prerequisites: 'Dirac 代数与 Mathematica 基础',
    summary: '从可手算的迹开始，保留环境、符号约定与独立校验，而不是只保留软件输出。',
    goals: ['用简单恒等式检查环境与维数约定。', '为后续研究计算留下可以重复执行的记录。'],
    sections: [
      { id: 'environment', title: '先记录环境', paragraphs: ['记录 Mathematica 与 FeynCalc 的实际安装版本、操作系统、加载方式及包来源。参考链接指向开发版文档，因此须核对本机版本支持的函数。本站不提供云端 Mathematica 执行服务。', '四维与 D 维对象不能随意混用；γ₅、Levi-Civita 张量和维数正则化的方案也要明确。符号名字相同不代表两个表达式使用了相同约定。'], sources: ['feyncalc', 'simplify'] },
      { id: 'trace', title: '从两矩阵迹做独立检查', paragraphs: ['先手工用 Clifford 代数与 Tr(1) = 4 得到下式，再用 DiracTrace 和 DiracSimplify 对照。这个测试仅限四维、不含 γ₅ 的表达式。', '示例代码需要在本机有许可证的 Mathematica 环境执行。本轮没有运行 Mathematica，不能将预期恒等式标记为软件实测通过。'], formulas: [{ label: '四维、无 γ₅ 的二矩阵迹', latex: String.raw`\mathrm{Tr}(\gamma^\mu\gamma^\nu)=4g^{\mu\nu},\qquad\mathrm{Tr}(\not p\not q)=4p\cdot q` }, { label: '四维、无 γ₅ 的四矩阵迹', latex: String.raw`\mathrm{Tr}(\gamma^\mu\gamma^\nu\gamma^\rho\gamma^\sigma)=4(g^{\mu\nu}g^{\rho\sigma}-g^{\mu\rho}g^{\nu\sigma}+g^{\mu\sigma}g^{\nu\rho})` }], code: 'Needs["FeynCalc`"]\nPrint[$Version];\nClearAll[p, q, trace, check];\ntrace = DiracSimplify[DiracTrace[GS[p] . GS[q]]];\ncheck = FullSimplify[trace - 4 SP[p, q]];\nIf[check === 0, Print["PASS: Tr[GS[p].GS[q]] = 4 SP[p,q]"], (Print["FAIL: ", check]; Abort[])];', sources: ['feyncalc', 'simplify'] },
      { id: 'reproduce', title: '保存输入与验证证据', paragraphs: ['保存完整脚本、输入参数、软件版本、运行命令、预期输出和容差；随机过程还须记录种子。若输入来自实验，保存记录 DOI、版本与下载日期。', '先检查量纲、质量极限和对称性，再做独立方法对照；同一段代码重复运行不算独立推导。REANA 提供组织输入、环境、工作流和输出的参考结构，本站暂不部署该服务。'], sources: ['reana', 'opendata'] },
    ],
    assumptions: ['示例未在 Mathematica 中执行；学术审核与工具实测均待完成。', '不含圈图、γ₅ 或维数正则化计算；这些问题需额外方案与基准。'],
    exercise: '在本机运行示例，保存版本和输出；再手算四矩阵迹，用指标收缩与特殊动量检查两种实现。',
  },
  {
    id: 'dark-matter-freezeout', number: '06', recommendedToolTab: 'kinematics', title: '暗物质热退耦与非弹性直接探测运动学', level: '前沿专题', prerequisites: '热力学统计、两体运动学与 BSM 模型基础',
    summary: '把早期宇宙的 Boltzmann 热退耦方程与地下直接探测的弹性/非弹性核反冲运动学连成一条可逐项检验的分析链。',
    goals: ['写清共动数密度 Y = n/s 与冻结参数 xf = mχ/Tf 的物理含义。', '掌握非弹性散射最小速度 vmin 与银河系逃逸速度截断的运动学判据。'],
    sections: [
      {
        id: 'boltzmann',
        title: '热退耦与 Boltzmann 方程',
        paragraphs: [
          '当暗物质粒子 χ 在早期宇宙辐射主导时期处于化学平衡时，其数密度由平衡分布维持；随着宇宙膨胀，当湮灭速率 Γ = nχ⟨σv⟩ 低于哈勃膨胀率 H(T) 时发生热退耦（freeze-out）。引入共动数密度 Y = nχ/s 与无量纲变量 x = mχ/T，可将膨胀稀释效应从微分方程中分离。',
          '在标准 s 波主导近似下，今日遗迹丰度近似反比于热平均湮灭截面 ⟨σv⟩。若存在质量接近的伴随态（Δm/mχ ≲ 10%），须引入共湮灭有效自由度 geff 与有效热平均截面 ⟨σeff v⟩；在共振峰或运动学阈值附近则不可直接套用低速展开 ⟨σv⟩ ≈ a + b v²。',
        ],
        formulas: [
          { label: '共动数密度演化的 Boltzmann 方程', latex: String.raw`\frac{dY}{dx}=-\frac{s(m_\chi)}{H(m_\chi)\,x^2}\langle\sigma v\rangle\left(Y^2-Y_{\rm eq}^2\right),\qquad x\equiv\frac{m_\chi}{T}` },
          { label: '热遗迹丰度与有效湮灭截面的标度关系', latex: String.raw`\Omega_\chi h^2 \simeq \frac{1.07\times 10^9\,{\rm GeV}^{-1}}{M_{\rm Pl}}\frac{x_f}{\sqrt{g_*(T_f)}\,J(x_f)},\qquad J(x_f)=\int_{x_f}^{\infty}\frac{\langle\sigma_{\rm eff} v\rangle}{x^2}\,dx` },
        ],
        sources: ['pdg', 'scherrer-turner', 'singlet'],
      },
      {
        id: 'inelastic-kinematics',
        title: '弹性与非弹性核反冲最小速度',
        paragraphs: [
          '在直接探测实验 χ + N → χ′ + N 中，若末态暗物质比初态重 δ = mχ′ − mχ（吸热非弹性散射，δ > 0），能量动量守恒在非相对论极限下给出产生反冲能 ER 所需的最小入射暗物质速度 vmin。令 δ = 0 即平滑退化回标准弹性散射公式。',
          '因为本地银河系暗物质在地球参考系中的最大速度受限于 vmax = vesc + vE（标准暗晕模型常取 vesc ≈ 544 km/s、vE ≈ 232 km/s），存在最大可探测质量劈裂 δmax = ½ μχN vmax²。重靶核（如 Xe-131）因约化质量 μχN 更大，对百 keV 量级的质量劈裂显著优于轻靶核（如 Ar-40、Si-28）。',
        ],
        formulas: [
          { label: '约化质量与非弹性核反冲最小速度', latex: String.raw`\mu_{\chi N}=\frac{m_\chi m_N}{m_\chi+m_N},\qquad v_{\min}=\frac{1}{\sqrt{2m_N E_R}}\left|\frac{m_N E_R}{\mu_{\chi N}}+\delta\right|` },
          { label: '吸热散射最优反冲能与质量劈裂运动学上限', latex: String.raw`E_R^{\rm opt}=\frac{\mu_{\chi N}}{m_N}\delta,\qquad \delta_{\max}=\frac{1}{2}\mu_{\chi N}(v_{\rm esc}+v_E)^2` },
        ],
        sources: ['bramante-idm', 'baudis-idm', 'kinematics'],
      },
      {
        id: 'dm-python-check',
        title: '独立 Python 运动学核验脚本',
        paragraphs: [
          '以下最小脚本仅使用 Python 标准库，检验弹性极限、最优反冲能点以及 Xe-131 与 Ar-40 靶核在 δ = 100 keV 时的 vmin 差异。也可直接点击页面顶部“在物理计算抽屉中验证”按钮交互对照数值。',
        ],
        code: 'import math\nC_KMS = 299792.458\ndef vmin_kms(m_chi_gev, m_n_gev, er_kev, delta_kev=0.0):\n    mu = m_chi_gev * m_n_gev / (m_chi_gev + m_n_gev)\n    er, d = er_kev * 1e-6, delta_kev * 1e-6\n    vmin_c = abs(m_n_gev * er / mu + d) / math.sqrt(2.0 * m_n_gev * er)\n    return vmin_c * C_KMS\n\nfor name, m_n in [("Xe-131", 122.0), ("Ar-40", 37.2)]:\n    print(name, "elastic:", round(vmin_kms(100, m_n, 20, 0), 1), "km/s;",\n          "inelastic (100 keV):", round(vmin_kms(100, m_n, 50, 100), 1), "km/s")',
        sources: ['bramante-idm', 'baudis-idm'],
      },
    ],
    assumptions: [
      '非相对论反冲公式要求动量转移 q = √(2 mN ER) 远小于靶核质量 mN，且忽略核非弹性激发与实验能量分辨率。',
      '上述标度未包含核形状因子 F²(q)、天体物理暗晕速度分布不确定度及具体实验的曝光效率与本底模型。',
    ],
    exercise: '在物理计算抽屉的“运动学与暗物质反冲”标签中，固定 mχ = 100 GeV、δ = 120 keV，比较 Xe-131 与 Ar-40 的 vmin 与 δmax，并验证 ER = E_R^opt 时 vmin 达到极小值。',
  },
  {
    id: 'phase-transition-gw', number: '07', recommendedToolTab: 'gw', title: '有限温有效势与一阶相变随机引力波谱', level: '前沿专题', prerequisites: '单圈有效势、电弱对称性破缺与宇宙学热史基础',
    summary: '梳理从有限温有效势、热质量重求和欧几里得泡成核作用量 S₃/T 到空间/地面引力波探测频段映射的核心物理框架与微扰局限。',
    goals: ['辨认有限温有效势中树级、Coleman–Weinberg 圈修正、热积分与 Daisy 重求和各自的角色。', '理解相变热力学参数 (α, β/H*, T*, vw) 如何决定声波主导的随机引力波峰频。'],
    sections: [
      {
        id: 'finite-t-potential',
        title: '有限温有效势与微扰适用边界',
        paragraphs: [
          '研究早期宇宙对称性破缺需要考察有限温有效势 Veff(φ, T)，其标准微扰构造由树级势、零温单圈 Coleman–Weinberg 项、玻色/费米有限温热函数以及消除红外发散的环图（Daisy）热质量重求和共同组成。',
          '在高温展开下，玻色子零模贡献的立方项 −E T φ³ 可在对称真空与破缺真空之间形成势垒，诱发一阶相变。但须牢记：微扰有效势存在规范依赖性与红外非微扰效应；格点计算已确立最小标准模型在 mh ≈ 125 GeV 处为平滑 crossover，而扩展标量模型的强一阶相变边界亦需与维度约化/格点结果对照。',
        ],
        formulas: [
          { label: '单圈有限温有效势结构（含 Daisy 重求和）', latex: String.raw`V_{\rm eff}(\phi,T)=V_0(\phi)+V_{\rm CW}(\phi)+V_T(\phi,T)+V_{\rm daisy}(\phi,T)` },
          { label: '高温展开下的示意势垒结构', latex: String.raw`V_{\rm high\text{-}T}(\phi,T)\simeq D(T^2-T_0^2)\phi^2-E\,T\,\phi^3+\frac{\lambda_T}{4}\phi^4` },
        ],
        sources: ['quiros-ftqft', 'ewpt-sm-lattice', 'ewpt-lattice'],
      },
      {
        id: 'nucleation-params',
        title: '泡成核作用量与相变特征参数',
        paragraphs: [
          '当温度降至临界温度 Tc 以下时，真空气泡通过三维热隧穿产生，单位体积成核率由 O(3) 对称欧几里得弹跳解作用量 S₃(T)/T 控制。在电弱能标附近，每个哈勃体积出现一个气泡的近似成核条件为 S₃(Tn)/Tn ≈ 140（强过冷相变则须改用渗流温度 Tp 与真空占比评估）。',
          '描述随机引力波源强与频谱的四个核心宏观输入为：相变特征温度 T*、相对辐射能量的潜热强度 α、逆相变持续时间 β/H* 以及气泡壁终速度 vw。',
        ],
        formulas: [
          { label: '热隧穿泡成核率与逆持续时间定义', latex: String.raw`\Gamma(T)\simeq T^4\left(\frac{S_3}{2\pi T}\right)^{3/2}e^{-S_3/T},\qquad \frac{\beta}{H_*}=T_*\left.\frac{d(S_3/T)}{dT}\right|_{T_*}` },
          { label: '相对辐射密度的相变强度参数', latex: String.raw`\alpha=\frac{\Delta\rho_{\rm vac}}{\rho_{\rm rad}(T_*)},\qquad \rho_{\rm rad}(T_*)=\frac{\pi^2}{30}g_* T_*^4` },
        ],
        sources: ['quiros-ftqft', 'caprini-lisa-2016'],
      },
      {
        id: 'gw-spectrum',
        title: '声波引力波峰频与多波段探测映射',
        paragraphs: [
          '对于非失控（non-runaway）电弱能标相变，气泡膨胀激发的等离子体声波通常主导随机引力波背景。经宇宙膨胀红移至今日后，声波与磁流体湍流峰频正比于 (β/H*)(T*/100 GeV)/vw：百 GeV 级电弱相变自然落入 LISA / 太极 / 天琴 的毫赫兹频段，百 MeV 级暗区或 QCD 能标相变对应 PTA 纳赫兹频段，而多 TeV 能标相变则移向 DECIGO / 地面干涉仪频段。',
          '下列 Python 片段可快速核对红移峰频标度，与工作台“相变引力波”计算标签一致。实际灵敏度判断还须结合能量转移效率 κv、声波持续时间压低因子以及具体探测器的噪声功率谱密度（PLS 曲线）。',
        ],
        formulas: [
          { label: '声波主导随机引力波的今日红移峰频（Caprini et al.）', latex: String.raw`f_{\rm sw}\simeq 1.9\times 10^{-5}\,{\rm Hz}\,\frac{1}{v_w}\left(\frac{\beta}{H_*}\right)\left(\frac{T_*}{100\,{\rm GeV}}\right)\left(\frac{g_*}{100}\right)^{1/6}` },
        ],
        code: 'def f_sw_hz(T_gev, beta_over_H, vw=0.9, g_star=106.75):\n    return 1.9e-5 * (1.0 / vw) * beta_over_H * (T_gev / 100.0) * (g_star / 100.0) ** (1.0 / 6.0)\n\nfor label, params in [("EWPT", (100, 100, 0.9, 106.75)), ("Dark/QCD", (0.15, 10, 0.9, 15))]:\n    print(label, f"f_sw = {f_sw_hz(*params):.3e} Hz")',
        sources: ['caprini-lisa-2016', 'caprini-lisa-2020'],
      },
    ],
    assumptions: [
      '上述峰频标度采用标准绝热辐射主导红移历史，未考虑早期物质主导阶段或强过冷时的非平衡熵注入修正。',
      '峰频落入某探测器频段不代表可被探测；仍须独立计算振幅 Ω_GW h²、声波寿命因子与信噪比 SNR。',
    ],
    exercise: '在物理计算抽屉的“相变引力波”标签中，分别输入 T* = 100 GeV (β/H* = 100) 与 T* = 0.15 GeV (β/H* = 10)，核对峰频 f_sw、哈勃尺标 H* 与自动匹配的探测频段。',
  },
]

export const reproductionChecklist = [
  '研究问题、模型定义、场与参数的归一化', '假设、近似、微扰阶数与适用能标', '代码版本或 commit、软件与依赖版本',
  '输入参数、数据 DOI / 版本、许可证与获取日期', '运行命令、随机种子（如适用）和资源需求', '预期输出、单位、数值容差与运行日志',
  '独立解析极限或另一实现的验证证据', '未完成的检查、已知问题、维护者与修订记录',
]
