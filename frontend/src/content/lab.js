// Public content allowlist. Do not add contact details, office locations, CVs,
// funding, internal schedules or member records to this module.
export const lab = {
  name: '北航粒子物理研究组',
  provisional: true,
  shortName: 'BUAA · HEP',
  institution: '北京航空航天大学物理学院',
  field: '高能粒子物理唯象学',
  english: 'Particle Physics Phenomenology',
  advisor: '王小平',
  source: 'https://physics.buaa.edu.cn/info/1265/3153.htm',
  intro: '连接理论模型与实验信号，探索标准模型之外的物理。我们关注暗物质、中微子、希格斯与新粒子，通过加速器和非加速器探测研究基本相互作用。',
}

export const advisorProfile = {
  name: lab.advisor,
  groupRole: '导师',
  english: 'Xiao-Ping Wang',
  institution: lab.institution,
  title: '副教授 · 博士生导师',
  field: lab.field,
  topics: ['超出标准模型的新粒子', '暗物质模型与探测', '中微子模型与非标准相互作用', '希格斯物理', '加速器与非加速器新物理探测'],
  intro: '长期从事新物理理论与唯象学研究，关注基本粒子与相互作用的新机制，结合理论模型和实验观测，探索新粒子的可检验信号及不同探测途径的互补性。',
  source: lab.source,
  orcid: '0000-0002-2258-7741',
  inspire_url: 'https://inspirehep.net/authors/1074529',
}

// Group roles confirmed by the user; public academic details checked on faculty homepages.
export const collaborators = [
  {
    name: '刘佳',
    english: 'Jia Liu',
    groupRole: '学术指导',
    institution: '北京大学物理学院',
    title: '长聘副教授',
    field: '粒子物理理论',
    intro: '从事粒子物理理论研究，研究涵盖暗物质物理、对撞机物理、希格斯物理、中微子物理与粒子天体物理，围绕基本粒子、相互作用及标准模型之外的物理开展研究。',
    highlights: ['相关研究成果发表于 Physical Review Letters、Nature Communications、Physical Review D、JHEP、JCAP 和 Communications Physics 等学术期刊。'],
    topics: ['暗物质物理', '对撞机物理', '希格斯物理', '中微子物理', '粒子天体物理'],
    source: 'https://faculty.pku.edu.cn/liujia/zh_CN/index.htm',
    orcid: '0000-0001-7386-0253',
    inspire_url: 'https://inspirehep.net/authors/1336279',
  },
]

// All five directions and all sixteen publications approved by the group on 2026-10-20.
export const directions = [
  {
    "id": "dark",
    "number": "01",
    "title": "暗物质与暗扇区",
    "en": "DARK MATTER & DARK SECTORS",
    "symbol": "χ",
    "text": "研究热遗迹、共湮灭、非弹性暗物质与超轻标量模型，连接对撞机、直接探测和宇宙学检验。",
    "detail": "信号依赖模型参数、宇宙学历史与局域晕假设；模型预言和实验允许/排除范围须在一致假设下比较。",
    "question": "暗物质如何产生并留下可观测信号？不同质量尺度和相互作用如何连接宇宙学与实验？",
    "methods": "研究热冻结、共湮灭与非弹性暗物质，以及超轻标量的味耦合；在具体模型中比较产生机制和探测预言。",
    "probes": "联系直接探测、精密味观测、原子钟与对撞机搜索，考察不同探测途径对同一暗扇区模型的互补性。",
    "references": ["2603.17237", "2508.13276", "2407.11653"],
    "tags": [
      "暗物质模型",
      "暗扇区",
      "互补约束"
    ]
  },
  {
    "id": "neutrino",
    "number": "02",
    "title": "中微子与新相互作用",
    "en": "NEUTRINOS & NEW INTERACTIONS",
    "symbol": "ν",
    "text": "研究中微子质量相关模型、惰性中微子，以及轻子与中微子的新相互作用。联系太阳中微子、早期宇宙、精密观测与对撞机搜索。",
    "detail": "限制依赖质量、耦合、寿命和宇宙学史；缪子磁矩只在具体模型有相应贡献时才构成约束。",
    "question": "与中微子相关的新粒子如何影响早期宇宙和低能过程？轻子新相互作用能否在不同实验中交叉检验？",
    "methods": "研究轻标量、惰性中微子与轻子新相互作用的模型，分析粒子质量、耦合、寿命及其对应的观测量。",
    "probes": "联系宇宙学信息、太阳中微子、缪子磁矩和位移轻子信号，研究低能测量与未来对撞机搜索的关联。",
    "references": ["2608.27258", "2510.20672", "2409.17243"],
    "tags": [
      "惰性中微子",
      "新相互作用",
      "非加速器探测"
    ]
  },
  {
    "id": "collider",
    "number": "03",
    "title": "希格斯与对撞机唯象",
    "en": "HIGGS & COLLIDER PHENOMENOLOGY",
    "symbol": "H",
    "text": "通过希格斯、顶夸克和长寿命粒子的产生与衰变，研究标准模型之外的新粒子与耦合。关注 LHC 与未来对撞机的可检验信号。",
    "detail": "区分理论截面、探测器接受度与实际实验约束；未来灵敏度是在给定运行条件和分析假设下的预测。",
    "question": "希格斯、顶夸克和长寿命粒子的产生与衰变，如何检验新耦合、轻新粒子和暗扇区？",
    "methods": "从理论模型的粒子谱和相互作用出发，分析产生道、衰变链与自旋关联，研究 LHC 和未来对撞机中的信号。",
    "probes": "关注可见末态、缺失能量和位移顶点；将轻子精密观测与对撞机搜索结合，比较不同实验条件下的检验能力。",
    "references": ["2610.04971", "2509.23925", "2210.09335"],
    "tags": [
      "希格斯物理",
      "长寿命粒子",
      "未来对撞机"
    ]
  },
  {
    "id": "phase",
    "number": "04",
    "title": "相变与引力波",
    "en": "PHASE TRANSITIONS & GRAVITATIONAL WAVES",
    "symbol": "Ω",
    "text": "研究暗扇区与电弱相变中的动力学问题，探索粒子物理模型与随机引力波背景之间的联系，并与对撞机信号进行互补分析。",
    "detail": "标准模型电弱热演化是 crossover 而非一阶；强一阶相变通常需要新物理扩展，GW 预测依赖成核和源项假设。",
    "question": "暗扇区与电弱相变能否产生可检验的引力波背景？同一模型的对撞机信号又能提供什么信息？",
    "methods": "结合具体标量相互作用与相变分析，研究暗物质模型的宇宙学演化、引力波预言，以及量子信息量与相变之间的联系。",
    "probes": "比较引力波和粒子搜索的互补性；讨论探测前景时，需要说明成核过程、相变完成条件与引力波谱模型的假设。",
    "references": ["2604.01304", "2509.23925", "2508.13276", "2505.06001"],
    "tags": [
      "一阶相变",
      "暗扇区",
      "引力波预言"
    ]
  },
  {
    "id": "precision",
    "number": "05",
    "title": "量子计量学与精密测量",
    "en": "QUANTUM METROLOGY & PRECISION",
    "symbol": "I",
    "text": "研究量子信息在对撞机精密测量中的作用，比较量子 Fisher 信息、可测观测量和统计分析能够保留的信息。",
    "detail": "量子精度极限描述理想条件下的界限；实际精度还受到衰变道、相空间选择、探测效率与系统误差影响。",
    "question": "一次碰撞能够提供多少关于新耦合的信息？实际可测的粒子动量与角分布距离理想量子精度极限有多远？",
    "methods": "利用量子 Fisher 信息与自旋密度矩阵研究对撞机过程，比较自旋关联、角分布和不同可观测量保留的信息。",
    "probes": "面向磁矩、希格斯相互作用和顶夸克耦合等测量；把理想信息界限与有限样本、实验选择和系统误差分开讨论。",
    "references": ["2506.10673", "2610.04971"],
    "tags": [
      "量子 Fisher 信息",
      "自旋关联",
      "对撞机精度"
    ]
  }
]

export const publicationCategories = [
  {
    "id": "dark",
    "label": "暗物质与暗扇区"
  },
  {
    "id": "neutrino",
    "label": "中微子与新相互作用"
  },
  {
    "id": "collider",
    "label": "希格斯与对撞机"
  },
  {
    "id": "llp",
    "label": "长寿命粒子"
  },
  {
    "id": "phase",
    "label": "相变与引力波"
  },
  {
    "id": "precision",
    "label": "量子计量与精度"
  }
]

// Public navigation to primary academic sources; never embed third-party trackers or private data.
export const publicResourceCheckedAt = '2026-10-21'
export const publicResources = [
  { id: 'pdg', name: 'Particle Data Group', category: '文献与综述', url: 'https://pdg.lbl.gov/', description: '粒子性质、标准模型综述与实验方法参考；引用时核对具体版本和勘误。' },
  { id: 'inspire', name: 'INSPIRE-HEP', category: '文献与综述', url: 'https://inspirehep.net/', description: '检索高能物理论文、作者和引用关系，交叉核对期刊与 DOI 信息。' },
  { id: 'arxiv', name: 'arXiv · hep-ph', category: '文献与综述', url: 'https://arxiv.org/list/hep-ph/recent', description: '高能唯象学预印本与版本记录；预印本和期刊发表状态需分别核对。' },
  { id: 'hepdata', name: 'HEPData', category: '实验与数据', url: 'https://www.hepdata.net/', description: '实验论文配套的表格、直方图与机器可读数据，用于追溯分析输入和数据版本。' },
  { id: 'cern-open-data', name: 'CERN Open Data', category: '实验与数据', url: 'https://opendata.cern.ch/', description: '公开实验数据、软件、文档与分析环境；使用前核对数据发布级别与条件。' },
  { id: 'feyncalc', name: 'FeynCalc', category: '计算与复现', url: 'https://feyncalc.github.io/', description: 'Mathematica 中的量子场论符号计算，查阅 Dirac 代数、迹与圈图计算文档。' },
  { id: 'madgraph', name: 'MadGraph5_aMC@NLO', category: '计算与复现', url: 'https://launchpad.net/mg5amcnlo', description: '矩阵元与事例生成工具的官方项目页；按分析需求核对软件版本和模型设置。' },
  { id: 'root', name: 'ROOT', category: '计算与复现', url: 'https://root.cern/', description: '高能物理数据分析框架，提供数据处理、统计分析与可视化的官方教程和参考。' },
  { id: 'reana', name: 'REANA', category: '计算与复现', url: 'https://reanahub.io/', description: '可复现分析工作流平台，参考输入、软件环境、执行流程和输出的组织方式。' },
]

// Bibliographic metadata cross-checked against arXiv and INSPIRE-HEP. arxivSubmitted is the first arXiv submission date; year is the citation/journal year for published papers.
export const publications = [
  {
    "id": "2611.37424",
    "year": "2026",
    "category": "neutrino",
    "categories": [
      "neutrino",
      "precision"
    ],
    "tags": [
      "RELICS",
      "液氙 TPC",
      "CEνNS"
    ],
    "tag": "RELICS · 液氙 TPC · CEνNS",
    "title": "Oxygen Outgassing Measurements and Mitigation for the RELICS Liquid Xenon Time Projection Chamber",
    "authors": [
      "RELICS Collaboration",
      "Xiao-Ping Wang",
      "et al. (40 authors)"
    ],
    "journal": "",
    "doi": "",
    "summary": "测量并抑制 RELICS 双相液氙时间投影室中的氧气放气本底，以满足反应堆中微子相干弹性散射实验的纯电离探测要求。",
    "summaryEn": "Measures and mitigates oxygen outgassing backgrounds for the RELICS dual-phase liquid-xenon TPC targeting reactor neutrino CEνNS detection.",
    "arxivSubmitted": "2026-11-27",
    "status": "preprint",
    "primary_class": "physics.ins-det",
    "source_url": "https://arxiv.org/abs/2611.37424",
    "inspire_url": "https://inspirehep.net/literature/3235355",
    "last_verified_at": "2026-12-19",
    "citation_title": "Oxygen Outgassing Measurements and Mitigation for the RELICS Liquid Xenon Time Projection Chamber",
    "featured": false
  },
  {
    "id": "2611.35653",
    "year": "2026",
    "category": "dark",
    "categories": [
      "dark"
    ],
    "tags": [
      "暗物质散射",
      "高能核反冲",
      "直接探测"
    ],
    "tag": "暗物质散射 · 高能核反冲 · 直接探测",
    "title": "High-Energy Nuclear Recoils from 2→3 Dark Matter Scattering",
    "authors": [
      "Rundong Fang",
      "Ji-Heng Guo",
      "Ming Li",
      "Jia Liu",
      "Xiao-Ping Wang"
    ],
    "journal": "",
    "doi": "",
    "summary": "研究 2→3 辐射型暗物质-原子核非弹性散射产生高能核反冲的机制，并讨论其与液氙直接探测实验高能事例的联系。",
    "summaryEn": "Studies high-energy nuclear recoils induced by radiative 2→3 inelastic dark-matter–nucleus scattering and discusses connections to high-energy events in liquid-xenon direct detection experiments.",
    "arxivSubmitted": "2026-11-26",
    "status": "preprint",
    "source_url": "https://arxiv.org/abs/2611.35653",
    "inspire_url": "https://inspirehep.net/literature/3234457",
    "last_verified_at": "2026-12-19",
    "citation_title": "High-Energy Nuclear Recoils from $2\\to3$ Dark Matter Scattering",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2610.04971",
    "year": "2026",
    "category": "precision",
    "categories": [
      "precision",
      "collider"
    ],
    "tags": [
      "顶夸克",
      "自旋关联"
    ],
    "tag": "顶夸克 · 自旋关联",
    "title": "Probing anomalous Wtb couplings through bW spin correlations in top-quark pair production at the HL-LHC",
    "authors": [
      "Qi Bi",
      "Zekun Li",
      "Chuntao Liu",
      "Jia Liu",
      "Xiao-Ping Wang"
    ],
    "journal": "",
    "doi": "",
    "summary": "研究利用 b 夸克与 W 玻色子自旋关联检验异常 Wtb 耦合的方法，并估算 HL-LHC 条件下的统计灵敏度。",
    "summaryEn": "Investigates anomalous Wtb couplings via b-quark and W-boson spin correlations in top-quark pair production and estimates statistical sensitivity at the HL-LHC.",
    "arxivSubmitted": "2026-10-04",
    "status": "preprint",
    "source_url": "https://arxiv.org/abs/2610.04971",
    "inspire_url": "https://inspirehep.net/literature/3211613",
    "last_verified_at": "2026-10-20",
    "citation_title": "Probing anomalous $Wtb$ couplings through $bW$ spin correlations in top-quark pair production at the HL-LHC",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2609.17412",
    "year": "2026",
    "category": "dark",
    "categories": [
      "dark"
    ],
    "tags": [
      "轴子门户",
      "非弹性暗物质",
      "LZ 实验"
    ],
    "tag": "轴子门户 · 非弹性暗物质 · LZ 实验",
    "title": "Cosmological Constrained Axion-Portal Inelastic Dark Matter for the LZ Event",
    "authors": [
      "Haipeng An",
      "Fei Gao",
      "Jia Liu",
      "Minghao Liu",
      "Changlong Xu"
    ],
    "journal": "",
    "doi": "",
    "summary": "在宇宙学约束下研究轴子门户两态非弹性暗物质模型，分析其非标准核反冲运动学对 LZ 高能反冲候选事例的解释。",
    "summaryEn": "Studies a cosmologically constrained axion-portal two-state inelastic dark matter model to interpret high-recoil candidate events reported by LZ.",
    "arxivSubmitted": "2026-09-15",
    "status": "preprint",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/2609.17412",
    "inspire_url": "https://inspirehep.net/literature/3204104",
    "last_verified_at": "2026-12-19",
    "citation_title": "Cosmological Constrained Axion-Portal Inelastic Dark Matter for the LZ Event",
    "featured": false
  },
  {
    "id": "2608.27258",
    "year": "2026",
    "category": "neutrino",
    "categories": [
      "neutrino",
      "collider"
    ],
    "tags": [
      "轴矢量规范相互作用",
      "UV 完备性"
    ],
    "tag": "轴矢量规范相互作用 · UV 完备性",
    "title": "An Axial U_A(1)_{Lμ−Lτ}: UV Completion and Experimental Searches",
    "authors": [
      "Rundong Fang",
      "Jinhui Guo",
      "Ming Li",
      "Jia Liu",
      "Xiao-Ping Wang",
      "Yiheng Xiong"
    ],
    "journal": "",
    "doi": "",
    "summary": "构建轴矢量轻子规范相互作用的紫外完备模型，研究现有实验约束和未来对撞机的检验途径。",
    "summaryEn": "Constructs UV-complete models for an axial-vector leptophilic U_A(1)_{Lμ−Lτ} gauge interaction and analyzes existing experimental bounds and future collider tests.",
    "arxivSubmitted": "2026-08-27",
    "status": "preprint",
    "source_url": "https://arxiv.org/abs/2608.27258",
    "inspire_url": "https://inspirehep.net/literature/3196970",
    "last_verified_at": "2026-10-20",
    "citation_title": "An Axial $U_A(1)_{L_\\mu-L_\\tau}$: UV Completion and Experimental Searches",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2608.07995",
    "year": "2026",
    "category": "precision",
    "categories": [
      "precision",
      "neutrino"
    ],
    "tags": [
      "有限密度",
      "量子纠缠",
      "味-动量关联"
    ],
    "tag": "有限密度 · 量子纠缠 · 味-动量关联",
    "title": "Flavor–Kinetic Entanglement Production from Decay and Scattering at Finite Density",
    "authors": [
      "Zekun Li",
      "Jia Liu",
      "Xiao-Ping Wang",
      "Jing-Jun Zhang"
    ],
    "journal": "",
    "doi": "",
    "summary": "将散射与衰变中的量子纠缠字典拓展至有限密度环境，分析味自由度与动量自由度之间的纠缠产生规律。",
    "summaryEn": "Extends the quantum-entanglement dictionary for scattering and decay processes to finite-density media, analyzing entanglement production between flavor and kinetic degrees of freedom.",
    "arxivSubmitted": "2026-08-08",
    "status": "preprint",
    "source_url": "https://arxiv.org/abs/2608.07995",
    "inspire_url": "https://inspirehep.net/literature/3189089",
    "last_verified_at": "2026-12-19",
    "citation_title": "Flavor--Kinetic Entanglement Production from Decay and Scattering at Finite Density",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2607.28346",
    "year": "2026",
    "category": "precision",
    "categories": [
      "precision",
      "collider"
    ],
    "tags": [
      "自旋层析",
      "缺失中微子",
      "对撞机"
    ],
    "tag": "自旋层析 · 缺失中微子 · 对撞机",
    "title": "Collider Spin Tomography with Missing Neutrinos",
    "authors": [
      "Tengyu Ai",
      "Qi Bi",
      "Yuxin He",
      "Zekun Li",
      "Jia Liu",
      "Xiao-Ping Wang"
    ],
    "journal": "",
    "doi": "",
    "summary": "针对含不可见中微子的末态建立粗粒化 POVM 自旋层析框架，评估存在运动学歧义时重建自旋密度矩阵的可行性。",
    "summaryEn": "Develops a coarse-grained POVM spin-tomography framework for collider final states with missing neutrinos and assesses spin-density-matrix reconstruction under kinematic ambiguities.",
    "arxivSubmitted": "2026-07-30",
    "status": "preprint",
    "source_url": "https://arxiv.org/abs/2607.28346",
    "inspire_url": "https://inspirehep.net/literature/3184893",
    "last_verified_at": "2026-12-19",
    "citation_title": "Collider Spin Tomography with Missing Neutrinos",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2606.22814",
    "year": "2026",
    "category": "dark",
    "categories": [
      "dark",
      "precision"
    ],
    "tags": [
      "类轴子暗物质",
      "铁磁转换",
      "精密磁力计"
    ],
    "tag": "类轴子暗物质 · 铁磁转换 · 精密磁力计",
    "title": "Ferromagnetic conversion and sensing of axionlike dark matter",
    "authors": [
      "Chenhao Peng",
      "Dmitry Budker",
      "Yuanning Gao",
      "Xinran Li",
      "Jia Liu",
      "Wei Ji",
      "Jing Shu",
      "Zhenxing Tang",
      "Liheng Wang"
    ],
    "journal": "",
    "doi": "",
    "summary": "研究低频类轴子暗物质的铁磁转换与宽带磁传感方案，分析悬浮磁体等精密磁力计对轴子-光子耦合的探测灵敏度。",
    "summaryEn": "Investigates ferromagnetic conversion and broadband magnetometer sensing schemes for low-frequency axion-like dark matter via axion–photon coupling.",
    "arxivSubmitted": "2026-06-22",
    "status": "preprint",
    "primary_class": "hep-ex",
    "source_url": "https://arxiv.org/abs/2606.22814",
    "inspire_url": "https://inspirehep.net/literature/3170906",
    "last_verified_at": "2026-12-19",
    "citation_title": "Ferromagnetic conversion and sensing of axionlike dark matter",
    "featured": false
  },
  {
    "id": "2604.12572",
    "year": "2026",
    "category": "neutrino",
    "categories": [
      "neutrino",
      "precision"
    ],
    "tags": [
      "RELICS",
      "液氙纯化",
      "CEνNS"
    ],
    "tag": "RELICS · 液氙纯化 · CEνNS",
    "title": "Projection of purification performance for the RELICS experiment",
    "authors": [
      "RELICS Collaboration",
      "Xiao-Ping Wang",
      "et al. (50 authors)"
    ],
    "journal": "",
    "doi": "",
    "summary": "评估 RELICS 双相液氙探测器的纯化系统性能，以支持亚 keV 能区反应堆中微子相干弹性核散射的探测目标。",
    "summaryEn": "Projects liquid-xenon purification performance for the RELICS dual-phase TPC to reach sub-keV sensitivity for reactor neutrino CEνNS.",
    "arxivSubmitted": "2026-04-14",
    "status": "preprint",
    "primary_class": "physics.ins-det",
    "source_url": "https://arxiv.org/abs/2604.12572",
    "inspire_url": "https://inspirehep.net/literature/3144712",
    "last_verified_at": "2026-12-19",
    "citation_title": "Projection of purification performance for the RELICS experiment",
    "featured": false
  },
  {
    "id": "2604.01304",
    "year": "2026",
    "category": "phase",
    "categories": [
      "phase",
      "dark"
    ],
    "tags": [
      "暗扇区",
      "原初黑洞"
    ],
    "tag": "暗扇区 · 原初黑洞",
    "title": "Supermassive Primordial Black Holes from a Catalyzed Dark Phase Transition for Little Red Dots",
    "authors": [
      "Jinhui Guo",
      "Jia Liu",
      "Masanori Tanaka",
      "Xiao-Ping Wang",
      "Huangyu Xiao"
    ],
    "journal": "",
    "doi": "",
    "summary": "提出畴壁催化暗相变形成超大质量原初黑洞的模型，并讨论其与 Little Red Dots 和 PTA 引力波信号的关联。",
    "summaryEn": "Proposes supermassive primordial black hole formation from a domain-wall-catalyzed dark phase transition and explores links to Little Red Dots and pulsar timing array gravitational waves.",
    "arxivSubmitted": "2026-04-01",
    "status": "preprint",
    "source_url": "https://arxiv.org/abs/2604.01304",
    "inspire_url": "https://inspirehep.net/literature/3138837",
    "last_verified_at": "2026-10-20",
    "citation_title": "Supermassive Primordial Black Holes from a Catalyzed Dark Phase Transition for Little Red Dots",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2603.17237",
    "year": "2026",
    "category": "dark",
    "categories": [
      "dark"
    ],
    "tags": [
      "超轻标量",
      "味物理"
    ],
    "tag": "超轻标量 · 味物理",
    "title": "Ultralight Scalar Dark Matter with Off-Diagonal Flavor Couplings",
    "authors": [
      "Jinhui Guo",
      "Jia Liu",
      "Chenhao Peng",
      "Xiao-Ping Wang",
      "Hang Zhao"
    ],
    "journal": "Phys.Rev.D 114 (2026) 015022",
    "doi": "10.1103/3c9n-gfvj",
    "summary": "研究具有非对角味耦合的超轻标量暗物质，以及时域观测和味物理检验的互补性。",
    "summaryEn": "Investigates ultralight scalar dark matter with off-diagonal flavor couplings and maps complementary constraints from time-domain observations and precision flavor physics.",
    "arxivSubmitted": "2026-03-18",
    "status": "published",
    "source_url": "https://arxiv.org/abs/2603.17237",
    "inspire_url": "https://inspirehep.net/literature/3131006",
    "last_verified_at": "2026-10-20",
    "citation_title": "Ultralight Scalar Dark Matter with Off-Diagonal Flavor Couplings",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2602.06726",
    "year": "2026",
    "category": "dark",
    "categories": [
      "dark",
      "precision"
    ],
    "tags": [
      "轴子暗物质",
      "谐振腔",
      "集总电路",
      "自旋探测"
    ],
    "tag": "轴子暗物质 · 谐振腔 · 集总电路 · 自旋探测",
    "title": "Cavity, Lumped Circuit, and Spin-Based Detection of Axion Dark Matter: Differences and Similarities",
    "authors": [
      "Deniz Aybas",
      "Hendrik Bekker",
      "Dmitry Budker",
      "Wei Ji",
      "On Kim",
      "Younggeun Kim",
      "Derek F. Jackson Kimball",
      "Jia Liu",
      "Xiaolin Ma",
      "Chiara P. Salemi",
      "Yannis K. Semertzidis",
      "Alexander O. Sushkov",
      "Kai Wei",
      "Arne Wickenbrock",
      "Yuzhe Zhang"
    ],
    "journal": "Universe 12 (2026) 106",
    "doi": "10.3390/universe12040106",
    "summary": "系统比较谐振腔、集总电路与自旋磁共振三类轴子暗物质晕探测方案的物理机制、异同与互补灵敏度。",
    "summaryEn": "Compares resonant cavity, lumped-element circuit, and spin-based haloscope concepts for ultralight axion dark matter detection.",
    "arxivSubmitted": "2026-02-06",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/2602.06726",
    "inspire_url": "https://inspirehep.net/literature/3117300",
    "last_verified_at": "2026-12-19",
    "citation_title": "Cavity, Lumped Circuit, and Spin-Based Detection of Axion Dark Matter: Differences and Similarities",
    "featured": false
  },
  {
    "id": "2512.05850",
    "year": "2026",
    "category": "dark",
    "categories": [
      "dark"
    ],
    "tags": [
      "直接探测",
      "LZ / PandaX-4T / XENONnT",
      "高能核反冲"
    ],
    "tag": "直接探测 · LZ / PandaX-4T / XENONnT · 高能核反冲",
    "title": "Dark matter implications from the LZ, PandaX-4T and XENONnT data",
    "authors": [
      "Haipeng An",
      "Fei Gao",
      "Jia Liu",
      "Minghao Liu",
      "Haoming Nie",
      "Changlong Xu"
    ],
    "journal": "Phys.Lett.B 881 (2026) 140947",
    "doi": "10.1016/j.physletb.2026.140947",
    "summary": "结合 LZ、PandaX-4T 与 XENONnT 液氙时间投影室数据，分析可解释高能类核反冲事例的暗物质相互作用唯象学。",
    "summaryEn": "Analyzes dark-matter-motivated interactions capable of explaining high-energy nuclear-recoil-like events across LZ, PandaX-4T, and XENONnT data.",
    "arxivSubmitted": "2025-12-05",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/2512.05850",
    "inspire_url": "https://inspirehep.net/literature/3089757",
    "last_verified_at": "2026-12-19",
    "citation_title": "Dark matter implications from the LZ, PandaX-4T and XENONnT data",
    "featured": false
  },
  {
    "id": "2511.18693",
    "year": "2026",
    "category": "neutrino",
    "categories": [
      "neutrino",
      "precision"
    ],
    "tags": [
      "RELICS",
      "双相液氙原型机",
      "CEνNS"
    ],
    "tag": "RELICS · 双相液氙原型机 · CEνNS",
    "title": "Development of a dual-phase xenon time projection chamber prototype for the RELICS experiment",
    "authors": [
      "RELICS Collaboration",
      "Xiao-Ping Wang",
      "et al. (55 authors)"
    ],
    "journal": "Eur.Phys.J.C 86 (2026) 348",
    "doi": "10.1140/epjc/s10052-026-15529-y",
    "summary": "介绍 RELICS 反应堆中微子相干弹性散射实验双相液氙时间投影室原型机的研制与性能验证。",
    "summaryEn": "Reports the development and validation of a dual-phase liquid-xenon TPC prototype for the RELICS reactor neutrino CEνNS experiment.",
    "arxivSubmitted": "2025-11-24",
    "status": "published",
    "primary_class": "physics.ins-det",
    "source_url": "https://arxiv.org/abs/2511.18693",
    "inspire_url": "https://inspirehep.net/literature/3085908",
    "last_verified_at": "2026-12-19",
    "citation_title": "Development of a dual-phase xenon time projection chamber prototype for the RELICS experiment",
    "featured": false
  },
  {
    "id": "2511.17321",
    "year": "2026",
    "category": "precision",
    "categories": [
      "precision",
      "collider"
    ],
    "tags": [
      "希格斯衰变",
      "末态纠缠",
      "参数推断"
    ],
    "tag": "希格斯衰变 · 末态纠缠 · 参数推断",
    "title": "Parameter inference from final-state entanglement in Higgs boson decays",
    "authors": [
      "Jia Liu",
      "Masanori Tanaka",
      "Xiao-Ping Wang",
      "Jing-Jun Zhang",
      "Zifan Zheng"
    ],
    "journal": "Phys.Rev.D 114 (2026) 015036",
    "doi": "10.1103/jynb-w9kq",
    "summary": "以希格斯玻色子衰变末态纠缠为检验对象，研究量子信息观测量对标准模型与新物理参数推断的敏感度。",
    "summaryEn": "Uses final-state entanglement in Higgs boson decays to evaluate the sensitivity of quantum-information observables for Standard Model and new-physics parameter inference.",
    "arxivSubmitted": "2025-11-21",
    "status": "published",
    "source_url": "https://arxiv.org/abs/2511.17321",
    "inspire_url": "https://inspirehep.net/literature/3085487",
    "last_verified_at": "2026-12-19",
    "citation_title": "Parameter inference from final-state entanglement in Higgs boson decays",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2510.24196",
    "year": "2026",
    "category": "neutrino",
    "categories": [
      "neutrino",
      "precision"
    ],
    "tags": [
      "RELICS",
      "光电传感器",
      "探测器研制"
    ],
    "tag": "RELICS · 光电传感器 · 探测器研制",
    "title": "Design and characterization of a photosensor system for the RELICS experiment",
    "authors": [
      "RELICS Collaboration",
      "Xiao-Ping Wang",
      "et al. (48 authors)"
    ],
    "journal": "JINST 21 (2026) P02039",
    "doi": "10.1088/1748-0221/21/02/P02039",
    "summary": "设计并标定 RELICS 实验的光电倍增管读出与宽动态范围基座系统，以抑制地面强宇宙线缪子本底导致的信号饱和。",
    "summaryEn": "Presents the design and characterization of the RELICS photosensor system with extended dynamic range bases to mitigate cosmic-muon PMT saturation.",
    "arxivSubmitted": "2025-10-28",
    "status": "published",
    "primary_class": "physics.ins-det",
    "source_url": "https://arxiv.org/abs/2510.24196",
    "inspire_url": "https://inspirehep.net/literature/3074291",
    "last_verified_at": "2026-12-19",
    "citation_title": "Design and characterization of a photosensor system for the RELICS experiment",
    "featured": false
  },
  {
    "id": "2510.20672",
    "year": "2026",
    "category": "neutrino",
    "categories": [
      "neutrino"
    ],
    "tags": [
      "太阳中微子",
      "第五力"
    ],
    "tag": "太阳中微子 · 第五力",
    "title": "An Axial-Vector Leptophilic Fifth Force Sourced by Solar Neutrinos",
    "authors": [
      "Rundong Fang",
      "Ji-Heng Guo",
      "Jia Liu",
      "Xiao-Ping Wang",
      "YanLi Zhao"
    ],
    "journal": "Phys.Rev.D 113 (2026) 055041",
    "doi": "10.1103/mrm8-qv1j",
    "summary": "研究太阳中微子作为源产生的轴矢量轻子第五力及其唯象学约束。",
    "summaryEn": "Analyzes an axial-vector leptophilic fifth force sourced by solar neutrinos and derives phenomenological constraints across precision experiments.",
    "arxivSubmitted": "2025-10-23",
    "status": "published",
    "source_url": "https://arxiv.org/abs/2510.20672",
    "inspire_url": "https://inspirehep.net/literature/3072560",
    "last_verified_at": "2026-10-20",
    "citation_title": "An Axial-Vector Leptophilic Fifth Force Sourced by Solar Neutrinos",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2510.05260",
    "year": "2026",
    "category": "collider",
    "categories": [
      "collider",
      "precision"
    ],
    "tags": [
      "CEPC",
      "参考探测器",
      "技术设计报告"
    ],
    "tag": "CEPC · 参考探测器 · 技术设计报告",
    "title": "CEPC Technical Design Report - Reference Detector",
    "authors": [
      "CEPC Study Group",
      "Jia Liu",
      "Xiao-Ping Wang",
      "et al. (1337 authors)"
    ],
    "journal": "Radiat.Detect.Technol.Methods 11 (2026) 1",
    "doi": "10.3724/rdtm-2026-0001",
    "summary": "环形正负电子对撞机（CEPC）参考探测器技术设计报告，系统规划希格斯精密测量与标准模型检验的探测器方案。",
    "summaryEn": "Presents the CEPC Reference Detector Technical Design Report detailing detector design for precision Higgs physics and Standard Model tests.",
    "arxivSubmitted": "2025-10-06",
    "status": "published",
    "primary_class": "hep-ex",
    "source_url": "https://arxiv.org/abs/2510.05260",
    "inspire_url": "https://inspirehep.net/literature/3064336",
    "last_verified_at": "2026-12-19",
    "citation_title": "CEPC Technical Design Report - Reference Detector",
    "featured": false
  },
  {
    "id": "2509.23925",
    "year": "2026",
    "category": "neutrino",
    "categories": [
      "neutrino",
      "phase",
      "collider"
    ],
    "tags": [
      "惰性中微子",
      "相变与引力波",
      "对撞机"
    ],
    "tag": "惰性中微子 · 相变与引力波 · 对撞机",
    "title": "Probing Scalar-Mediated Sterile Neutrinos with Gravitational Wave and Colliders Signals",
    "authors": [
      "Qi Bi",
      "Jinhui Guo",
      "Jian Liao",
      "Jia Liu",
      "Xiao-Ping Wang"
    ],
    "journal": "Phys.Rev.D 113 (2026) 095006",
    "doi": "10.1103/29kg-f6jb",
    "summary": "研究标量介导惰性中微子模型的引力波与对撞机位移顶点互补信号。",
    "summaryEn": "Explores complementary gravitational-wave and displaced-vertex collider signatures for scalar-mediated sterile neutrino models.",
    "arxivSubmitted": "2025-09-28",
    "status": "published",
    "source_url": "https://arxiv.org/abs/2509.23925",
    "inspire_url": "https://inspirehep.net/literature/2974387",
    "last_verified_at": "2026-10-20",
    "citation_title": "Probing Scalar-Mediated Sterile Neutrinos with Gravitational Wave and Colliders Signals",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2505.24822",
    "year": "2026",
    "category": "dark",
    "categories": [
      "dark",
      "precision"
    ],
    "tags": [
      "轴子",
      "WZW 相互作用",
      "三味手征拉氏量"
    ],
    "tag": "轴子 · WZW 相互作用 · 三味手征拉氏量",
    "title": "Wess-Zumino-Witten interactions of axions: three-flavor",
    "authors": [
      "Yang Bai",
      "Ting-Kuo Chen",
      "Jia Liu",
      "Xiaolin Ma"
    ],
    "journal": "JHEP 02 (2026) 117",
    "doi": "10.1007/JHEP02(2026)117",
    "summary": "在三轻味夸克框架下建立包含标准手征拉氏量与完整 Wess-Zumino-Witten 项的轴子-介子相互作用完整理论。",
    "summaryEn": "Derives the complete three-flavor chiral Lagrangian including Wess–Zumino–Witten terms for axion interactions with pseudoscalar and vector mesons.",
    "arxivSubmitted": "2025-05-30",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/2505.24822",
    "inspire_url": "https://inspirehep.net/literature/2926967",
    "last_verified_at": "2026-12-19",
    "citation_title": "Wess-Zumino-Witten interactions of axions: three-flavor",
    "featured": false
  },
  {
    "id": "2504.20163",
    "year": "2026",
    "category": "neutrino",
    "categories": [
      "neutrino"
    ],
    "tags": [
      "KM3NeT",
      "超高能中微子",
      "中微子自相互作用"
    ],
    "tag": "KM3NeT · 超高能中微子 · 中微子自相互作用",
    "title": "Implications of the KM3NeT ultrahigh-energy event on neutrino self-interactions",
    "authors": [
      "Yuxuan He",
      "Jia Liu",
      "Xiao-Ping Wang",
      "Yi-Ming Zhong"
    ],
    "journal": "Phys.Rev.D 113 (2026) 043022",
    "doi": "10.1103/bb85-7kyf",
    "summary": "结合 KM3NeT 超高能中微子事例分析轻玻色子介导的中微子自相互作用及其对天体中微子能谱的吸收特征。",
    "summaryEn": "Analyzes light-boson-mediated neutrino self-interactions in light of the KM3NeT ultrahigh-energy event and their absorption imprints on astrophysical neutrino spectra.",
    "arxivSubmitted": "2025-04-28",
    "status": "published",
    "source_url": "https://arxiv.org/abs/2504.20163",
    "inspire_url": "https://inspirehep.net/literature/2916539",
    "last_verified_at": "2026-12-19",
    "citation_title": "Implications of the KM3NeT ultrahigh-energy event on neutrino self-interactions",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2407.06523",
    "year": "2026",
    "category": "dark",
    "categories": [
      "dark",
      "neutrino"
    ],
    "tags": [
      "四费米子算符",
      "轻子味",
      "费米子门户暗物质"
    ],
    "tag": "四费米子算符 · 轻子味 · 费米子门户暗物质",
    "title": "Lepton flavor of four-fermion operator and fermion portal dark matter",
    "authors": [
      "Yuxuan He",
      "Gang Li",
      "Jia Liu",
      "Xiao-Ping Wang",
      "Xiang Zhao"
    ],
    "journal": "Chin.Phys.C 50 (2026) 063101",
    "doi": "10.1088/1674-1137/ae4a08",
    "summary": "研究包含马约拉纳暗物质的半轻子四费米子算符紫外实现，分析轻子味守恒与味破坏过程的一圈效应与检验。",
    "summaryEn": "Examines UV completions of semileptonic four-fermion operators with Majorana dark matter and analyzes one-loop lepton-flavor-conserving and violating observables.",
    "arxivSubmitted": "2024-07-08",
    "status": "published",
    "source_url": "https://arxiv.org/abs/2407.06523",
    "inspire_url": "https://inspirehep.net/literature/2806150",
    "last_verified_at": "2026-12-19",
    "citation_title": "Lepton flavor of four-fermion operator and fermion portal dark matter",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2402.17140",
    "year": "2026",
    "category": "dark",
    "categories": [
      "dark",
      "precision"
    ],
    "tags": [
      "暗光子暗物质",
      "JWST",
      "红外直接探测"
    ],
    "tag": "暗光子暗物质 · JWST · 红外直接探测",
    "title": "Direct detection of dark photon dark matter with the James Webb Space Telescope",
    "authors": [
      "Haipeng An",
      "Shuailiang Ge",
      "Jia Liu",
      "Zhiyao Lu"
    ],
    "journal": "JCAP 02 (2026) 009",
    "doi": "10.1088/1475-7516/2026/02/009",
    "summary": "提出利用詹姆斯·韦伯空间望远镜（JWST）等高灵敏度空间红外探测器直接搜寻红外频段超轻暗光子暗物质的新方案。",
    "summaryEn": "Proposes direct detection of infrared-band dark photon dark matter using high-sensitivity space infrared detectors such as the James Webb Space Telescope.",
    "arxivSubmitted": "2024-02-26",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/2402.17140",
    "inspire_url": "https://inspirehep.net/literature/2762113",
    "last_verified_at": "2026-12-19",
    "citation_title": "Direct detection of dark photon dark matter with the James Webb Space Telescope",
    "featured": false
  },
  {
    "id": "2508.13276",
    "year": "2025",
    "category": "dark",
    "categories": [
      "dark",
      "llp",
      "phase",
      "collider"
    ],
    "tags": [
      "非弹性暗物质",
      "长寿命粒子",
      "相变与引力波"
    ],
    "tag": "非弹性暗物质 · 长寿命粒子 · 相变与引力波",
    "title": "Probing Purely Inelastic Scalar Dark Matter Across Colliders and Gravitational Wave Observatories",
    "authors": [
      "Jinhui Guo",
      "Jia Liu",
      "Chenhao Peng",
      "Xiao-Ping Wang"
    ],
    "journal": "Phys.Rev.D 112 (2025) 115014",
    "doi": "10.1103/9myr-9xx5",
    "summary": "研究纯非弹性标量暗物质模型在对撞机和引力波观测途径中的互补信号。",
    "summaryEn": "Studies complementary collider searches and gravitational-wave observatory probes of purely inelastic scalar dark matter.",
    "arxivSubmitted": "2025-08-18",
    "status": "published",
    "source_url": "https://arxiv.org/abs/2508.13276",
    "inspire_url": "https://inspirehep.net/literature/2962219",
    "last_verified_at": "2026-10-20",
    "citation_title": "Probing Purely Inelastic Scalar Dark Matter Across Colliders and Gravitational Wave Observatories",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2506.10673",
    "year": "2025",
    "category": "precision",
    "categories": [
      "precision",
      "collider"
    ],
    "tags": [
      "量子精度",
      "对撞机"
    ],
    "tag": "量子精度 · 对撞机",
    "title": "Ultimate Quantum Precision Limit at Colliders: Conditions and Case Studies",
    "authors": [
      "Tengyu Ai",
      "Qi Bi",
      "Yuxin He",
      "Jia Liu",
      "Xiao-Ping Wang"
    ],
    "journal": "Phys.Rev.Lett. 135 (2025) 241804",
    "doi": "10.1103/3m4t-pk9b",
    "summary": "研究对撞机测量达到量子精度极限的条件，并通过案例讨论可用信息与可达精度。",
    "summaryEn": "Examines conditions for approaching the ultimate quantum precision limit at colliders and illustrates accessible information and precision through case studies.",
    "arxivSubmitted": "2025-06-12",
    "status": "published",
    "source_url": "https://arxiv.org/abs/2506.10673",
    "inspire_url": "https://inspirehep.net/literature/2933814",
    "last_verified_at": "2026-10-20",
    "citation_title": "Ultimate Quantum Precision Limit at Colliders: Conditions and Case Studies",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2505.24810",
    "year": "2025",
    "category": "collider",
    "categories": [
      "collider",
      "dark",
      "llp"
    ],
    "tags": [
      "CEPC",
      "新物理搜索",
      "未来对撞机"
    ],
    "tag": "CEPC · 新物理搜索 · 未来对撞机",
    "title": "New physics search at the CEPC: a general perspective",
    "authors": [
      "CEPC Study Group",
      "Jia Liu",
      "Xiao-Ping Wang",
      "et al. (214 authors)"
    ],
    "journal": "Chin.Phys.C 49 (2025) 123108",
    "doi": "10.1088/1674-1137/ae1194",
    "summary": "综合评述环形正负电子对撞机（CEPC）在干净轻子对撞环境下探索超出标准模型新物理的广泛前景与探测灵敏度。",
    "summaryEn": "Reviews the broad physics potential and discovery reach for beyond-the-Standard-Model searches at the Circular Electron–Positron Collider (CEPC).",
    "arxivSubmitted": "2025-05-30",
    "status": "published",
    "primary_class": "hep-ex",
    "source_url": "https://arxiv.org/abs/2505.24810",
    "inspire_url": "https://inspirehep.net/literature/2927088",
    "last_verified_at": "2026-12-19",
    "citation_title": "New physics search at the CEPC: a general perspective",
    "featured": false
  },
  {
    "id": "2505.06001",
    "year": "2025",
    "category": "phase",
    "categories": [
      "phase",
      "precision"
    ],
    "tags": [
      "电弱相变",
      "散射纠缠熵"
    ],
    "tag": "电弱相变 · 散射纠缠熵",
    "title": "Scattering Entanglement Entropy and Its Implications for Electroweak Phase Transitions",
    "authors": [
      "Jia Liu",
      "Masanori Tanaka",
      "Xiao-Ping Wang",
      "Jing-Jun Zhang",
      "Zifan Zheng"
    ],
    "journal": "Phys.Rev.D 112 (2025) 015028",
    "doi": "10.1103/958t-h23m",
    "summary": "提出以散射纠缠熵极大值诊断一阶电弱相变的可能性，非普适判据。",
    "summaryEn": "Investigates scattering entanglement entropy maxima as a possible diagnostic of first-order electroweak phase transitions while noting it is not a universal criterion.",
    "arxivSubmitted": "2025-05-09",
    "status": "published",
    "source_url": "https://arxiv.org/abs/2505.06001",
    "inspire_url": "https://inspirehep.net/literature/2919815",
    "last_verified_at": "2026-10-20",
    "citation_title": "Scattering Entanglement Entropy and Its Implications for Electroweak Phase Transitions",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2412.19743",
    "year": "2025",
    "category": "precision",
    "categories": [
      "precision",
      "collider"
    ],
    "tags": [
      "CEPC",
      "味物理",
      "Z 玻色子工厂"
    ],
    "tag": "CEPC · 味物理 · Z 玻色子工厂",
    "title": "Flavor Physics at the CEPC: a General Perspective",
    "authors": [
      "CEPC Study Group",
      "Jia Liu",
      "Xiao-Ping Wang",
      "et al. (150 authors)"
    ],
    "journal": "Chin.Phys.C 49 (2025) 103003",
    "doi": "10.1088/1674-1137/adf1f0",
    "summary": "基于 CEPC 技术设计报告的名义亮度规划，系统评估 Z 极点等多运行模式下的重味与轻子味物理前景。",
    "summaryEn": "Surveys the flavor physics landscape at CEPC across its Z-pole and multi-energy running modes based on Technical Design Report luminosities.",
    "arxivSubmitted": "2024-12-27",
    "status": "published",
    "primary_class": "hep-ex",
    "source_url": "https://arxiv.org/abs/2412.19743",
    "inspire_url": "https://inspirehep.net/literature/2863363",
    "last_verified_at": "2026-12-19",
    "citation_title": "Flavor Physics at the CEPC: a General Perspective",
    "featured": false
  },
  {
    "id": "2412.10724",
    "year": "2025",
    "category": "neutrino",
    "categories": [
      "neutrino",
      "precision"
    ],
    "tags": [
      "轻子自旋",
      "第五力",
      "中微子振荡"
    ],
    "tag": "轻子自旋 · 第五力 · 中微子振荡",
    "title": "Testing the fifth force on lepton spins through neutrino oscillations",
    "authors": [
      "Rundong Fang",
      "Ji-Heng Guo",
      "Jia Liu",
      "Xiao-Ping Wang"
    ],
    "journal": "Phys.Rev.D 112 (2025) L051701",
    "doi": "10.1103/r9p5-fxzb",
    "summary": "研究耦合到轻子自旋与核子的轻矢量玻色子第五力，并利用中微子振荡实验给出参数空间约束。",
    "summaryEn": "Studies a light vector-boson fifth force coupling to lepton spins and nucleons and places parameter-space constraints using neutrino oscillation experiments.",
    "arxivSubmitted": "2024-12-14",
    "status": "published",
    "source_url": "https://arxiv.org/abs/2412.10724",
    "inspire_url": "https://inspirehep.net/literature/2859896",
    "last_verified_at": "2026-12-19",
    "citation_title": "Testing the fifth force on lepton spins through neutrino oscillations",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2409.17243",
    "year": "2025",
    "category": "llp",
    "categories": [
      "llp",
      "neutrino",
      "collider"
    ],
    "tags": [
      "惰性中微子",
      "未来 μ 子对撞机"
    ],
    "tag": "惰性中微子 · 未来 μ 子对撞机",
    "title": "Long-lived Sterile Neutrino Searches at Future Muon Colliders",
    "authors": [
      "Qi Bi",
      "Jinhui Guo",
      "Jia Liu",
      "Yan Luo",
      "Xiao-Ping Wang"
    ],
    "journal": "Phys.Rev.D 111 (2025) 075001",
    "doi": "10.1103/PhysRevD.111.075001",
    "summary": "研究未来 μ 子对撞机中长寿命惰性中微子的搜索潜力。",
    "summaryEn": "Evaluates the discovery potential for long-lived sterile neutrinos at future muon colliders.",
    "arxivSubmitted": "2024-09-25",
    "status": "published",
    "source_url": "https://arxiv.org/abs/2409.17243",
    "inspire_url": "https://inspirehep.net/literature/2833950",
    "last_verified_at": "2026-10-20",
    "citation_title": "Long-lived Sterile Neutrino Searches at Future Muon Colliders",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2406.11948",
    "year": "2025",
    "category": "dark",
    "categories": [
      "dark",
      "precision"
    ],
    "tags": [
      "轴子",
      "WZW 相互作用",
      "规范不变性"
    ],
    "tag": "轴子 · WZW 相互作用 · 规范不变性",
    "title": "Wess-Zumino-Witten Interactions of Axions",
    "authors": [
      "Yang Bai",
      "Ting-Kuo Chen",
      "Jia Liu",
      "Xiaolin Ma"
    ],
    "journal": "Phys.Rev.Lett. 134 (2025) 081803",
    "doi": "10.1103/PhysRevLett.134.081803",
    "summary": "通过将轴子场导数处理为背景规范场，自洽推导了满足标准模型规范不变性的完整轴子 Wess-Zumino-Witten 相互作用与反项。",
    "summaryEn": "Presents a gauge-invariant derivation of complete axion Wess–Zumino–Witten interactions and counterterms by treating axion derivatives as background gauge fields.",
    "arxivSubmitted": "2024-06-17",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/2406.11948",
    "inspire_url": "https://inspirehep.net/literature/2799888",
    "last_verified_at": "2026-12-19",
    "citation_title": "Wess-Zumino-Witten Interactions of Axions",
    "featured": false
  },
  {
    "id": "2405.12285",
    "year": "2025",
    "category": "dark",
    "categories": [
      "dark",
      "precision"
    ],
    "tags": [
      "暗光子暗物质",
      "帕克太阳探测器",
      "等离子体转换"
    ],
    "tag": "暗光子暗物质 · 帕克太阳探测器 · 等离子体转换",
    "title": "In Situ Measurements of Dark Photon Dark Matter Using Parker Solar Probe: Going beyond the Radio Window",
    "authors": [
      "Haipeng An",
      "Shuailiang Ge",
      "Jia Liu",
      "Mingzhe Liu"
    ],
    "journal": "Phys.Rev.Lett. 134 (2025) 171001",
    "doi": "10.1103/PhysRevLett.134.171001",
    "summary": "利用帕克太阳探测器（PSP）日冕原位观测数据，突破地面射电窗口限制搜寻超轻暗光子暗物质在等离子体中的共振转换信号。",
    "summaryEn": "Uses in situ Parker Solar Probe measurements to search for resonant dark-photon dark matter conversion in solar plasma beyond the ground radio window.",
    "arxivSubmitted": "2024-05-20",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/2405.12285",
    "inspire_url": "https://inspirehep.net/literature/2788770",
    "last_verified_at": "2026-12-19",
    "citation_title": "In Situ Measurements of Dark Photon Dark Matter Using Parker Solar Probe: Going beyond the Radio Window",
    "featured": false
  },
  {
    "id": "2306.08039",
    "year": "2025",
    "category": "dark",
    "categories": [
      "dark",
      "precision"
    ],
    "tags": [
      "混合自旋系统",
      "暗物质探测",
      "量子传感"
    ],
    "tag": "混合自旋系统 · 暗物质探测 · 量子传感",
    "title": "Dark matter search with a resonantly-coupled hybrid spin system",
    "authors": [
      "Kai Wei",
      "Zitong Xu",
      "Yuxuan He",
      "Xiaolin Ma",
      "Xing Heng",
      "Xiaofei Huang",
      "Wei Quan",
      "Wei Ji",
      "Jia Liu",
      "Xiao-Ping Wang",
      "Dmitry Budker",
      "Jiancheng Fang"
    ],
    "journal": "Rept.Prog.Phys. 88 (2025) 057801",
    "doi": "10.1088/1361-6633/adca52",
    "summary": "利用共振耦合混合自旋量子传感体系拓展宽质量区间超轻暗物质的非引力相互作用探测灵敏度。",
    "summaryEn": "Uses a resonantly coupled hybrid spin quantum sensor to extend sensitivity to non-gravitational ultralight dark matter interactions across a broad mass range.",
    "arxivSubmitted": "2023-06-13",
    "status": "published",
    "source_url": "https://arxiv.org/abs/2306.08039",
    "inspire_url": "https://inspirehep.net/literature/2668858",
    "last_verified_at": "2026-12-19",
    "citation_title": "Dark matter search with a resonantly-coupled hybrid spin system",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2407.11653",
    "year": "2024",
    "category": "dark",
    "categories": [
      "dark",
      "phase"
    ],
    "tags": [
      "暗光子",
      "引力波",
      "WKB 近似"
    ],
    "tag": "暗光子 · 引力波 · WKB 近似",
    "title": "Particle Conversions Beyond the WKB Approximation and Solar-Induced Gravitational Waves from Dark Photon Dark Matter",
    "authors": [
      "Tengyu Ai",
      "Yuxuan He",
      "Jia Liu",
      "Xiaolin Ma",
      "Xiao-Ping Wang"
    ],
    "journal": "Phys.Rev.D 110 (2024) 115026",
    "doi": "10.1103/PhysRevD.110.115026",
    "summary": "研究超出 WKB 近似的粒子转换，并讨论暗光子暗物质在太阳环境中的引力波产生。",
    "summaryEn": "Studies particle conversions beyond the WKB approximation and discusses solar-induced gravitational-wave production from dark-photon dark matter.",
    "arxivSubmitted": "2024-07-16",
    "status": "published",
    "source_url": "https://arxiv.org/abs/2407.11653",
    "inspire_url": "https://inspirehep.net/literature/2808213",
    "last_verified_at": "2026-10-20",
    "citation_title": "Particle Conversions Beyond the WKB Approximation and Solar-Induced Gravitational Waves from Dark Photon Dark Matter",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2407.05831",
    "year": "2024",
    "category": "precision",
    "categories": [
      "precision",
      "neutrino",
      "collider"
    ],
    "tags": [
      "轻子味破坏",
      "Z′ 玻色子",
      "唯象约束"
    ],
    "tag": "轻子味破坏 · Z′ 玻色子 · 唯象约束",
    "title": "Revisiting for maximal flavor violating Z′_eμ and its phenomenology constraints",
    "authors": [
      "Jia Liu",
      "Muyuan Song",
      "Haohao Zhang"
    ],
    "journal": "JHEP 10 (2024) 128",
    "doi": "10.1007/JHEP10(2024)128",
    "summary": "重新检验最大轻子味破坏规范玻色子 Z′_eμ 的唯象学约束，系统连接带电轻子味破坏精密测量与对撞机搜索。",
    "summaryEn": "Revisits phenomenological constraints on a maximally lepton-flavor-violating Z′_eμ boson across charged lepton flavor violation and collider probes.",
    "arxivSubmitted": "2024-07-08",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/2407.05831",
    "inspire_url": "https://inspirehep.net/literature/2805804",
    "last_verified_at": "2026-12-19",
    "citation_title": "Revisiting for maximal flavor violating $ {Z}_{e\\mu}^{\\prime } $ and its phenomenology constraints",
    "featured": false
  },
  {
    "id": "2405.05554",
    "year": "2024",
    "category": "neutrino",
    "categories": [
      "neutrino",
      "precision"
    ],
    "tags": [
      "RELICS",
      "CEνNS",
      "反应堆中微子"
    ],
    "tag": "RELICS · CEνNS · 反应堆中微子",
    "title": "Reactor neutrino liquid xenon coherent elastic scattering experiment",
    "authors": [
      "RELICS Collaboration",
      "Xiao-Ping Wang",
      "et al. (49 authors)"
    ],
    "journal": "Phys.Rev.D 110 (2024) 072011",
    "doi": "10.1103/PhysRevD.110.072011",
    "summary": "提出并论证基于液氙时间投影室的反应堆中微子相干弹性核散射实验（RELICS），用于检验中微子性质与低能新物理。",
    "summaryEn": "Introduces the RELICS reactor neutrino liquid-xenon coherent elastic scattering experiment as a probe of neutrino properties and BSM physics.",
    "arxivSubmitted": "2024-05-09",
    "status": "published",
    "primary_class": "hep-ex",
    "source_url": "https://arxiv.org/abs/2405.05554",
    "inspire_url": "https://inspirehep.net/literature/2784703",
    "last_verified_at": "2026-12-19",
    "citation_title": "Reactor neutrino liquid xenon coherent elastic scattering experiment",
    "featured": false
  },
  {
    "id": "2405.02084",
    "year": "2024",
    "category": "neutrino",
    "categories": [
      "neutrino",
      "precision"
    ],
    "tags": [
      "缪子反常磁矩",
      "自旋长程力",
      "中微子振荡"
    ],
    "tag": "缪子反常磁矩 · 自旋长程力 · 中微子振荡",
    "title": "Muon (g−2), long-range muon spin force, and neutrino oscillations",
    "authors": [
      "Rundong Fang",
      "Ji-Heng Guo",
      "Jia Liu",
      "Xiao-Ping Wang"
    ],
    "journal": "Phys.Rev.D 110 (2024) 035037",
    "doi": "10.1103/PhysRevD.110.035037",
    "summary": "分析地心缪子自旋长程力对缪子反常磁矩的贡献，并讨论中微子振荡观测对该机制的互补限制。",
    "summaryEn": "Analyzes contributions from a geocentric long-range muon spin force to the muon anomalous magnetic moment and complementary bounds from neutrino oscillations.",
    "arxivSubmitted": "2024-05-03",
    "status": "published",
    "source_url": "https://arxiv.org/abs/2405.02084",
    "inspire_url": "https://inspirehep.net/literature/2783235",
    "last_verified_at": "2026-12-19",
    "citation_title": "Muon $(g-2)$, long-range muon spin force, and neutrino oscillations",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2403.07528",
    "year": "2024",
    "category": "dark",
    "categories": [
      "dark"
    ],
    "tags": [
      "毫荷暗物质",
      "单色光子",
      "暗光子"
    ],
    "tag": "毫荷暗物质 · 单色光子 · 暗光子",
    "title": "Enhanced monochromatic photon emission from millicharged co-interacting dark matter",
    "authors": [
      "Mingxuan Du",
      "Jia Liu",
      "Xiao-Ping Wang",
      "Tianhao Wu"
    ],
    "journal": "JHEP 10 (2024) 026",
    "doi": "10.1007/JHEP10(2024)026",
    "summary": "研究以暗光子为主组分、毫荷费米子为次组分的共相互作用暗物质模型及其增强单色光子发射信号。",
    "summaryEn": "Studies a co-interacting dark matter model dominated by dark photons with a subdominant millicharged fermion component and its enhanced monochromatic photon emission.",
    "arxivSubmitted": "2024-03-12",
    "status": "published",
    "source_url": "https://arxiv.org/abs/2403.07528",
    "inspire_url": "https://inspirehep.net/literature/2767780",
    "last_verified_at": "2026-12-19",
    "citation_title": "Enhanced monochromatic photon emission from millicharged co-interacting dark matter",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2312.14363",
    "year": "2024",
    "category": "collider",
    "categories": [
      "collider"
    ],
    "tags": [
      "CEPC",
      "加速器",
      "技术设计报告"
    ],
    "tag": "CEPC · 加速器 · 技术设计报告",
    "title": "CEPC Technical Design Report: Accelerator",
    "authors": [
      "CEPC Study Group",
      "Jia Liu",
      "Xiao-Ping Wang",
      "et al. (1108 authors)"
    ],
    "journal": "Radiat.Detect.Technol.Methods 8 (2024) 1",
    "doi": "10.1007/s41605-024-00463-y",
    "summary": "环形正负电子对撞机（CEPC）加速器技术设计报告，涵盖直线加速器、阻尼环、增强器与主对撞环的总体设计。",
    "summaryEn": "Details the CEPC Accelerator Technical Design Report covering the linac, damping ring, booster, and main collider ring complex.",
    "arxivSubmitted": "2023-12-21",
    "status": "published",
    "primary_class": "physics.acc-ph",
    "source_url": "https://arxiv.org/abs/2312.14363",
    "inspire_url": "https://inspirehep.net/literature/2740505",
    "last_verified_at": "2026-12-19",
    "citation_title": "CEPC Technical Design Report: Accelerator",
    "featured": false
  },
  {
    "id": "2312.09491",
    "year": "2024",
    "category": "dark",
    "categories": [
      "dark",
      "precision"
    ],
    "tags": [
      "类轴子粒子",
      "碱金属-惰性气体",
      "量子传感"
    ],
    "tag": "类轴子粒子 · 碱金属-惰性气体 · 量子传感",
    "title": "Axion-Like Particle Detection in Alkali-Noble-Gas Haloscopes",
    "authors": [
      "Lei Cong",
      "Wei Quan",
      "Kai Wei",
      "Xiaofei Huang",
      "Xiaolin Ma",
      "Wei Ji",
      "Jia Liu"
    ],
    "journal": "JAIS 2024 (2024) 505",
    "doi": "10.31526/jais.2024.505",
    "summary": "评述基于碱金属-惰性气体共磁力计晕探测器搜寻亚 10 eV 超轻类轴子暗物质的原理、实验进展与灵敏度前景。",
    "summaryEn": "Reviews ultralight axion-like particle detection strategies using alkali–noble-gas comagnetometer haloscopes below the 10 eV mass scale.",
    "arxivSubmitted": "2023-12-14",
    "status": "published",
    "primary_class": "hep-ex",
    "source_url": "https://arxiv.org/abs/2312.09491",
    "inspire_url": "https://inspirehep.net/literature/2745054",
    "last_verified_at": "2026-12-19",
    "citation_title": "Axion-Like Particle Detection in Alkali-Noble-Gas Haloscopes",
    "featured": false
  },
  {
    "id": "2312.03340",
    "year": "2024",
    "category": "precision",
    "categories": [
      "precision",
      "dark"
    ],
    "tags": [
      "电子电偶极矩",
      "暗扇区 CP 破坏",
      "2HDM"
    ],
    "tag": "电子电偶极矩 · 暗扇区 CP 破坏 · 2HDM",
    "title": "Probing CP violation in dark sector through the electron electric dipole moment",
    "authors": [
      "Jia Liu",
      "Yuichiro Nakai",
      "Yoshihiro Shigekami",
      "Muyuan Song"
    ],
    "journal": "JHEP 02 (2024) 082",
    "doi": "10.1007/JHEP02(2024)082",
    "summary": "在双希格斯二重态模型框架下研究暗扇区 CP 破坏通过两圈机制对电子电偶极矩（eEDM）的贡献与精密检验。",
    "summaryEn": "Explores probing CP violation in a dark sector mediated by a two-Higgs-doublet portal via precision electron electric dipole moment measurements.",
    "arxivSubmitted": "2023-12-06",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/2312.03340",
    "inspire_url": "https://inspirehep.net/literature/2731365",
    "last_verified_at": "2026-12-19",
    "citation_title": "Probing CP violation in dark sector through the electron electric dipole moment",
    "featured": false
  },
  {
    "id": "2311.12934",
    "year": "2024",
    "category": "llp",
    "categories": [
      "llp",
      "collider"
    ],
    "tags": [
      "类矢量轻子",
      "长寿命粒子",
      "对撞机"
    ],
    "tag": "类矢量轻子 · 长寿命粒子 · 对撞机",
    "title": "Long-lived searches of vectorlike lepton and its accompanying scalar at colliders",
    "authors": [
      "Qing-Hong Cao",
      "Jinhui Guo",
      "Jia Liu",
      "Yan Luo",
      "Xiao-Ping Wang"
    ],
    "journal": "Phys.Rev.D 110 (2024) 015029",
    "doi": "10.1103/PhysRevD.110.015029",
    "summary": "研究类矢量轻子及其伴随轻标量在对撞机中的长寿命衰变特征与位移信号搜索灵敏度。",
    "summaryEn": "Investigates long-lived decay signatures and displaced-signal collider sensitivities for vectorlike leptons and their accompanying light scalar.",
    "arxivSubmitted": "2023-11-21",
    "status": "published",
    "source_url": "https://arxiv.org/abs/2311.12934",
    "inspire_url": "https://inspirehep.net/literature/2725482",
    "last_verified_at": "2026-12-19",
    "citation_title": "Long-lived searches of vectorlike lepton and its accompanying scalar at colliders",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2309.16600",
    "year": "2024",
    "category": "dark",
    "categories": [
      "dark",
      "precision"
    ],
    "tags": [
      "超轻暗物质",
      "加速共振搜索",
      "量子传感"
    ],
    "tag": "超轻暗物质 · 加速共振搜索 · 量子传感",
    "title": "Constraining ultralight dark matter through an accelerated resonant search",
    "authors": [
      "Zitong Xu",
      "Xiaolin Ma",
      "Kai Wei",
      "Yuxuan He",
      "Xing Heng",
      "Xiaofei Huang",
      "Tengyu Ai",
      "Jian Liao",
      "Wei Ji",
      "Jia Liu",
      "Xiao-Ping Wang",
      "Dmitry Budker"
    ],
    "journal": "Commun.Phys. 7 (2024) 226",
    "doi": "10.1038/s42005-024-01713-7",
    "summary": "提出并验证突破常规共振带宽限制的加速扫描策略，对超轻暗物质参数空间给出新的实验约束。",
    "summaryEn": "Proposes and demonstrates an accelerated resonant scanning strategy beyond conventional bandwidth limits to place new experimental bounds on ultralight dark matter.",
    "arxivSubmitted": "2023-09-28",
    "status": "published",
    "source_url": "https://arxiv.org/abs/2309.16600",
    "inspire_url": "https://inspirehep.net/literature/2703879",
    "last_verified_at": "2026-12-19",
    "citation_title": "Constraining ultralight dark matter through an accelerated resonant search",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2309.01739",
    "year": "2024",
    "category": "dark",
    "categories": [
      "dark",
      "phase"
    ],
    "tags": [
      "QCD 轴子",
      "原初黑洞",
      "畴壁"
    ],
    "tag": "QCD 轴子 · 原初黑洞 · 畴壁",
    "title": "New mechanism for primordial black hole formation from the QCD axion",
    "authors": [
      "Shuailiang Ge",
      "Jinhui Guo",
      "Jia Liu"
    ],
    "journal": "Phys.Rev.D 109 (2024) 123030",
    "doi": "10.1103/PhysRevD.109.123030",
    "summary": "提出暴胀期 Peccei-Quinn 对称性破缺与 QCD 轴子畴壁动力学触发原初黑洞形成的新机制。",
    "summaryEn": "Proposes a new mechanism for primordial black hole formation from QCD axion domain-wall dynamics when Peccei–Quinn symmetry breaks during inflation.",
    "arxivSubmitted": "2023-09-04",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/2309.01739",
    "inspire_url": "https://inspirehep.net/literature/2693587",
    "last_verified_at": "2026-12-19",
    "citation_title": "New mechanism for primordial black hole formation from the QCD axion",
    "featured": false
  },
  {
    "id": "2309.00231",
    "year": "2024",
    "category": "dark",
    "categories": [
      "dark"
    ],
    "tags": [
      "暗扇区产生",
      "散射主导区",
      "介质振荡"
    ],
    "tag": "暗扇区产生 · 散射主导区 · 介质振荡",
    "title": "Amplifying nonresonant production of dark sector particles in scattering dominance regime",
    "authors": [
      "Mingxuan Du",
      "Jia Liu",
      "Xiao-Ping Wang",
      "Tianhao Wu"
    ],
    "journal": "Phys.Rev.D 109 (2024) 055041",
    "doi": "10.1103/PhysRevD.109.055041",
    "summary": "研究散射主导条件下介质振荡放大暗扇区粒子非共振产生的物理机制及其天体与宇宙学影响。",
    "summaryEn": "Examines medium-enhanced nonresonant production of dark-sector particles in the scattering-dominance regime and its astrophysical and cosmological implications.",
    "arxivSubmitted": "2023-08-31",
    "status": "published",
    "source_url": "https://arxiv.org/abs/2309.00231",
    "inspire_url": "https://inspirehep.net/literature/2692839",
    "last_verified_at": "2026-12-19",
    "citation_title": "Amplifying nonresonant production of dark sector particles in scattering dominance regime",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2301.03622",
    "year": "2024",
    "category": "dark",
    "categories": [
      "dark"
    ],
    "tags": [
      "超轻暗物质",
      "日冕转换",
      "LOFAR 射电数据"
    ],
    "tag": "超轻暗物质 · 日冕转换 · LOFAR 射电数据",
    "title": "Searching for ultralight dark matter conversion in solar corona using Low Frequency Array data",
    "authors": [
      "Haipeng An",
      "Xingyao Chen",
      "Shuailiang Ge",
      "Jia Liu",
      "Yan Luo"
    ],
    "journal": "Nature Commun. 15 (2024) 915",
    "doi": "10.1038/s41467-024-45033-4",
    "summary": "利用低频射电阵列（LOFAR）太阳观测数据，实际搜寻超轻暗光子与轴子暗物质在日冕等离子体中的共振转换信号。",
    "summaryEn": "Searches Low Frequency Array (LOFAR) solar observations for resonant conversion of ultralight dark photon and axion dark matter in the solar corona.",
    "arxivSubmitted": "2023-01-09",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/2301.03622",
    "inspire_url": "https://inspirehep.net/literature/2621892",
    "last_verified_at": "2026-12-19",
    "citation_title": "Searching for ultralight dark matter conversion in solar corona using Low Frequency Array data",
    "featured": false
  },
  {
    "id": "2305.08095",
    "year": "2023",
    "category": "neutrino",
    "categories": [
      "neutrino",
      "dark"
    ],
    "tags": [
      "惰性中微子暗物质",
      "超轻标量",
      "X/伽马射线"
    ],
    "tag": "惰性中微子暗物质 · 超轻标量 · X/伽马射线",
    "title": "Exploring ultralight scalar assistance in sterile neutrino dark matter: cold spectrum and unusual X/gamma-ray signatures",
    "authors": [
      "Yuxuan He",
      "Jia Liu",
      "Xiaolin Ma",
      "Xiao-Ping Wang"
    ],
    "journal": "JCAP 09 (2023) 047",
    "doi": "10.1088/1475-7516/2023/09/047",
    "summary": "研究超轻标量场辅助的早期宇宙惰性中微子暗物质振荡产生机制，预言更冷的相空间谱及独特 X/伽马射线信号。",
    "summaryEn": "Investigates ultralight-scalar-assisted early-Universe production of sterile neutrino dark matter yielding a colder spectrum and distinct X/gamma-ray signals.",
    "arxivSubmitted": "2023-05-14",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/2305.08095",
    "inspire_url": "https://inspirehep.net/literature/2659745",
    "last_verified_at": "2026-12-19",
    "citation_title": "Exploring ultralight scalar assistance in sterile neutrino dark matter: cold spectrum and unusual X/gamma-ray signatures",
    "featured": false
  },
  {
    "id": "2304.05435",
    "year": "2023",
    "category": "collider",
    "categories": [
      "collider",
      "dark"
    ],
    "tags": [
      "类轴子粒子",
      "双耦合协同",
      "束流卸靶"
    ],
    "tag": "类轴子粒子 · 双耦合协同 · 束流卸靶",
    "title": "Investigation of the concurrent effects of ALP-photon and ALP-electron couplings in Collider and Beam Dump Searches",
    "authors": [
      "Jia Liu",
      "Yan Luo",
      "Muyuan Song"
    ],
    "journal": "JHEP 09 (2023) 104",
    "doi": "10.1007/JHEP09(2023)104",
    "summary": "研究类轴子粒子同时存在光子与电子耦合时在对撞机和束流卸靶实验中的协同产生、衰变与联合约束效应。",
    "summaryEn": "Examines concurrent ALP–photon and ALP–electron couplings in collider and beam-dump searches beyond single-coupling assumptions.",
    "arxivSubmitted": "2023-04-11",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/2304.05435",
    "inspire_url": "https://inspirehep.net/literature/2650788",
    "last_verified_at": "2026-12-19",
    "citation_title": "Investigation of the concurrent effects of ALP-photon and ALP-electron couplings in Collider and Beam Dump Searches",
    "featured": false
  },
  {
    "id": "2304.01056",
    "year": "2023",
    "category": "dark",
    "categories": [
      "dark"
    ],
    "tags": [
      "超轻暗物质",
      "太阳射电辐射",
      "共振转换"
    ],
    "tag": "超轻暗物质 · 太阳射电辐射 · 共振转换",
    "title": "Solar Radio Emissions and Ultralight Dark Matter",
    "authors": [
      "Haipeng An",
      "Shuailiang Ge",
      "Jia Liu"
    ],
    "journal": "Universe 9 (2023) 142",
    "doi": "10.3390/universe9030142",
    "summary": "评述超轻轴子与暗光子暗物质在太阳等离子体中满足等离子体频率共振条件时转化为射电电磁波的机制与观测检验。",
    "summaryEn": "Reviews resonant conversion of ultralight axion and dark-photon dark matter into electromagnetic waves inside solar plasma and radio observations.",
    "arxivSubmitted": "2023-04-03",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/2304.01056",
    "inspire_url": "https://inspirehep.net/literature/2641826",
    "last_verified_at": "2026-12-19",
    "citation_title": "Solar Radio Emissions and Ultralight Dark Matter",
    "featured": false
  },
  {
    "id": "2210.09335",
    "year": "2023",
    "category": "collider",
    "categories": [
      "collider",
      "dark"
    ],
    "tags": [
      "ALP",
      "缪子反常磁矩"
    ],
    "tag": "ALP · 缪子反常磁矩",
    "title": "The ALP explanation to muon (g−2) and its test at future Tera-Z and Higgs factories",
    "authors": [
      "Jia Liu",
      "Xiaolin Ma",
      "Lian-Tao Wang",
      "Xiao-Ping Wang"
    ],
    "journal": "Phys.Rev.D 107 (2023) 095016",
    "doi": "10.1103/PhysRevD.107.095016",
    "summary": "研究类轴子对缪子反常磁矩的解释及未来 Tera-Z 和希格斯工厂的检验。",
    "summaryEn": "Investigates axion-like particle explanations of the muon (g−2) anomaly and their tests at future Tera-Z and Higgs factories.",
    "arxivSubmitted": "2022-10-17",
    "status": "published",
    "source_url": "https://arxiv.org/abs/2210.09335",
    "inspire_url": "https://inspirehep.net/literature/2166736",
    "last_verified_at": "2026-10-20",
    "citation_title": "The ALP explanation to muon $(g-2)$ and its test at future Tera-$Z$ and Higgs factories",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2207.05767",
    "year": "2023",
    "category": "dark",
    "categories": [
      "dark",
      "precision"
    ],
    "tags": [
      "暗光子暗物质",
      "射电望远镜",
      "局域吸收"
    ],
    "tag": "暗光子暗物质 · 射电望远镜 · 局域吸收",
    "title": "Direct Detection of Dark Photon Dark Matter Using Radio Telescopes",
    "authors": [
      "Haipeng An",
      "Shuailiang Ge",
      "Wen-Qing Guo",
      "Xiaoyuan Huang",
      "Jia Liu",
      "Zhiyao Lu"
    ],
    "journal": "Phys.Rev.Lett. 130 (2023) 181001",
    "doi": "10.1103/PhysRevLett.130.181001",
    "summary": "提出利用射电望远镜天线反射面直接吸收局域超轻暗光子暗物质的桌面/射电直接探测新方法。",
    "summaryEn": "Proposes direct detection of ultralight dark photon dark matter via local electromagnetic absorption on radio telescope dish reflectors.",
    "arxivSubmitted": "2022-07-12",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/2207.05767",
    "inspire_url": "https://inspirehep.net/literature/2111202",
    "last_verified_at": "2026-12-19",
    "citation_title": "Direct Detection of Dark Photon Dark Matter Using Radio Telescopes",
    "featured": false
  },
  {
    "id": "2206.14221",
    "year": "2023",
    "category": "dark",
    "categories": [
      "dark",
      "collider"
    ],
    "tags": [
      "超轻玻色暗物质",
      "时变信号",
      "对撞机与束流卸靶"
    ],
    "tag": "超轻玻色暗物质 · 时变信号 · 对撞机与束流卸靶",
    "title": "Unveiling time-varying signals of ultralight bosonic dark matter at collider and beam dump experiments",
    "authors": [
      "Jinhui Guo",
      "Yuxuan He",
      "Jia Liu",
      "Xiao-Ping Wang",
      "Ke-Pan Xie"
    ],
    "journal": "Commun.Phys. 6 (2023) 225",
    "doi": "10.1038/s42005-023-01350-6",
    "summary": "揭示波状超轻玻色暗物质通过暗光子等媒介在对撞机与束流卸靶实验中诱导周期性时变观测量的新探测途径。",
    "summaryEn": "Demonstrates how wave-like ultralight bosonic dark matter induces time-varying observable signatures at collider and beam-dump experiments via dark mediators.",
    "arxivSubmitted": "2022-06-28",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/2206.14221",
    "inspire_url": "https://inspirehep.net/literature/2103442",
    "last_verified_at": "2026-12-19",
    "citation_title": "Unveiling time-varying signals of ultralight bosonic dark matter at collider and beam dump experiments",
    "featured": false
  },
  {
    "id": "2111.01164",
    "year": "2022",
    "category": "llp",
    "categories": [
      "llp",
      "dark",
      "collider"
    ],
    "tags": [
      "非弹性暗物质",
      "共湮灭",
      "LHC"
    ],
    "tag": "非弹性暗物质 · 共湮灭 · LHC",
    "title": "Heavy long-lived coannihilation partner from inelastic Dark Matter model and its signatures at the LHC",
    "authors": [
      "Jinhui Guo",
      "Yuxuan He",
      "Jia Liu",
      "Xiao-Ping Wang"
    ],
    "journal": "JHEP 04 (2022) 024",
    "doi": "10.1007/JHEP04(2022)024",
    "summary": "研究非弹性暗物质模型中长寿命共湮灭伙伴在 LHC 的信号。",
    "summaryEn": "Studies heavy long-lived coannihilation partners in inelastic dark matter models and their displaced signatures at the LHC.",
    "arxivSubmitted": "2021-11-01",
    "status": "published",
    "source_url": "https://arxiv.org/abs/2111.01164",
    "inspire_url": "https://inspirehep.net/literature/1958894",
    "last_verified_at": "2026-10-20",
    "citation_title": "Heavy long-lived coannihilation partner from inelastic Dark Matter model and its signatures at the LHC",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2110.14665",
    "year": "2022",
    "category": "neutrino",
    "categories": [
      "neutrino"
    ],
    "tags": [
      "早期宇宙",
      "轻标量",
      "缪子反常磁矩"
    ],
    "tag": "早期宇宙 · 轻标量 · 缪子反常磁矩",
    "title": "A ν scalar in the early universe and (g−2)μ",
    "authors": [
      "Jia Liu",
      "Navin McGinnis",
      "Carlos E. M. Wagner",
      "Xiao-Ping Wang"
    ],
    "journal": "Phys.Rev.D 105 (2022) L051702",
    "doi": "10.1103/PhysRevD.105.L051702",
    "summary": "研究轻标量、中微子相互作用、早期宇宙约束与缪子反常磁矩之间的联系。",
    "summaryEn": "Explores connections between a light neutrinophilic scalar, early-universe cosmological bounds, and the muon anomalous magnetic moment.",
    "arxivSubmitted": "2021-10-27",
    "status": "published",
    "source_url": "https://arxiv.org/abs/2110.14665",
    "inspire_url": "https://inspirehep.net/literature/1954952",
    "last_verified_at": "2026-10-20",
    "citation_title": "A $\\nu$ scalar in the early universe and $(g-2)_{\\mu}$",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2109.07479",
    "year": "2022",
    "category": "dark",
    "categories": [
      "dark",
      "phase"
    ],
    "tags": [
      "瞬态湮灭",
      "早期宇宙",
      "遗迹丰度"
    ],
    "tag": "瞬态湮灭 · 早期宇宙 · 遗迹丰度",
    "title": "Dark matter transient annihilations in the early Universe",
    "authors": [
      "Katsuya Hashino",
      "Jia Liu",
      "Xiao-Ping Wang",
      "Ke-Pan Xie"
    ],
    "journal": "Phys.Rev.D 105 (2022) 055009",
    "doi": "10.1103/PhysRevD.105.055009",
    "summary": "提出暗物质在早期宇宙因宇宙学演化发生瞬态增强湮灭的新机制，重新审视遗迹丰度与当今间接探测约束的关系。",
    "summaryEn": "Proposes transient dark matter annihilation in the early Universe driven by cosmological evolution, modifying the relic-abundance vs. today-constraint relation.",
    "arxivSubmitted": "2021-09-15",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/2109.07479",
    "inspire_url": "https://inspirehep.net/literature/1922743",
    "last_verified_at": "2026-12-19",
    "citation_title": "Dark matter transient annihilations in the early Universe",
    "featured": false
  },
  {
    "id": "2012.00773",
    "year": "2022",
    "category": "collider",
    "categories": [
      "collider",
      "precision"
    ],
    "tags": [
      "双希格斯二重态",
      "希格斯对齐",
      "CP 破坏"
    ],
    "tag": "双希格斯二重态 · 希格斯对齐 · CP 破坏",
    "title": "Higgs alignment and novel CP-violating observables in two-Higgs-doublet models",
    "authors": [
      "Ian Low",
      "Nausheen R. Shah",
      "Xiao-Ping Wang"
    ],
    "journal": "Phys.Rev.D 105 (2022) 035009",
    "doi": "10.1103/PhysRevD.105.035009",
    "summary": "系统分析双希格斯二重态模型中希格斯对齐极限与新颖 CP 破坏可观测量之间的关联及 LHC 检验前景。",
    "summaryEn": "Systematically studies the interplay between Higgs alignment and novel CP-violating observables in two-Higgs-doublet models at the LHC.",
    "arxivSubmitted": "2020-12-01",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/2012.00773",
    "inspire_url": "https://inspirehep.net/literature/1834425",
    "last_verified_at": "2026-12-19",
    "citation_title": "Higgs alignment and novel CP-violating observables in two-Higgs-doublet models",
    "featured": false
  },
  {
    "id": "2104.06421",
    "year": "2021",
    "category": "dark",
    "categories": [
      "dark",
      "phase",
      "collider"
    ],
    "tags": [
      "轻子门户",
      "对撞机",
      "引力波"
    ],
    "tag": "轻子门户 · 对撞机 · 引力波",
    "title": "Searching for lepton portal dark matter with colliders and gravitational waves",
    "authors": [
      "Jia Liu",
      "Xiao-Ping Wang",
      "Ke-Pan Xie"
    ],
    "journal": "JHEP 06 (2021) 149",
    "doi": "10.1007/JHEP06(2021)149",
    "summary": "联系对撞机与引力波途径研究轻子门户暗物质。",
    "summaryEn": "Connects collider searches and gravitational-wave probes to test lepton-portal dark matter models.",
    "arxivSubmitted": "2021-04-13",
    "status": "published",
    "source_url": "https://arxiv.org/abs/2104.06421",
    "inspire_url": "https://inspirehep.net/literature/1858217",
    "last_verified_at": "2026-10-20",
    "citation_title": "Searching for lepton portal dark matter with colliders and gravitational waves",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2102.10118",
    "year": "2021",
    "category": "dark",
    "categories": [
      "dark"
    ],
    "tags": [
      "QCD 轴子"
    ],
    "tag": "QCD 轴子",
    "title": "Challenges for a QCD Axion at the 10 MeV Scale",
    "authors": [
      "Jia Liu",
      "Navin McGinnis",
      "Carlos E. M. Wagner",
      "Xiao-Ping Wang"
    ],
    "journal": "JHEP 05 (2021) 138",
    "doi": "10.1007/JHEP05(2021)138",
    "summary": "分析约 10 MeV 尺度 QCD 轴子模型面临的唯象学挑战与约束。",
    "summaryEn": "Analyzes phenomenological challenges and experimental constraints facing a QCD axion around the 10 MeV mass scale.",
    "arxivSubmitted": "2021-02-19",
    "status": "published",
    "source_url": "https://arxiv.org/abs/2102.10118",
    "inspire_url": "https://inspirehep.net/literature/1847786",
    "last_verified_at": "2026-10-20",
    "citation_title": "Challenges for a QCD Axion at the 10 MeV Scale",
    "featured": true,
    "primary_class": "hep-ph"
  },
  {
    "id": "2010.15836",
    "year": "2021",
    "category": "dark",
    "categories": [
      "dark"
    ],
    "tags": [
      "暗光子暗物质",
      "太阳射电观测",
      "动力学混合"
    ],
    "tag": "暗光子暗物质 · 太阳射电观测 · 动力学混合",
    "title": "Radio-frequency Dark Photon Dark Matter across the Sun",
    "authors": [
      "Haipeng An",
      "Fa Peng Huang",
      "Jia Liu",
      "Wei Xue"
    ],
    "journal": "Phys.Rev.Lett. 126 (2021) 181102",
    "doi": "10.1103/PhysRevLett.126.181102",
    "summary": "提出利用射电望远镜观测太阳方向来搜寻动力学混合超轻暗光子暗物质在日冕中共振转化的射频信号。",
    "summaryEn": "Proposes searching for radio-frequency signals from ultralight dark photon dark matter converting in the solar atmosphere using radio telescopes.",
    "arxivSubmitted": "2020-10-29",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/2010.15836",
    "inspire_url": "https://inspirehep.net/literature/1827337",
    "last_verified_at": "2026-12-19",
    "citation_title": "Radio-frequency Dark Photon Dark Matter across the Sun",
    "featured": false
  },
  {
    "id": "2008.11847",
    "year": "2020",
    "category": "collider",
    "categories": [
      "collider",
      "dark"
    ],
    "tags": [
      "超对称",
      "电弱微子",
      "HL-LHC"
    ],
    "tag": "超对称 · 电弱微子 · HL-LHC",
    "title": "The scale of superpartner masses and electroweakino searches at the high-luminosity LHC",
    "authors": [
      "Jia Liu",
      "Navin McGinnis",
      "Carlos E.M. Wagner",
      "Xiao-Ping Wang"
    ],
    "journal": "JHEP 12 (2020) 087",
    "doi": "10.1007/JHEP12(2020)087",
    "summary": "研究高亮度 LHC 上以 Wino 和 Bino 为主导的电弱微子搜寻，揭示标量夸克 t 道贡献对超伴子质量标度探测的关键作用。",
    "summaryEn": "Studies Wino- and Bino-dominated electroweakino searches at the HL-LHC, highlighting the impact of squark-induced t-channel production.",
    "arxivSubmitted": "2020-08-26",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/2008.11847",
    "inspire_url": "https://inspirehep.net/literature/1813610",
    "last_verified_at": "2026-12-19",
    "citation_title": "The scale of superpartner masses and electroweakino searches at the high-luminosity LHC",
    "featured": false
  },
  {
    "id": "2006.14598",
    "year": "2020",
    "category": "dark",
    "categories": [
      "dark",
      "precision"
    ],
    "tags": [
      "太阳轴子",
      "XENON1T",
      "电子反冲"
    ],
    "tag": "太阳轴子 · XENON1T · 电子反冲",
    "title": "Reexamining the Solar Axion Explanation for the XENON1T Excess",
    "authors": [
      "Christina Gao",
      "Jia Liu",
      "Lian-Tao Wang",
      "Xiao-Ping Wang",
      "Wei Xue",
      "Yi-Ming Zhong"
    ],
    "journal": "Phys.Rev.Lett. 125 (2020) 131806",
    "doi": "10.1103/PhysRevLett.125.131806",
    "summary": "重新检验太阳轴子模型对 XENON1T 低能电子反冲超出事例的解释，并分析其与恒星冷却等天体物理约束之间的张力。",
    "summaryEn": "Reexamines the solar axion interpretation of the XENON1T low-energy electronic recoil excess alongside stellar cooling constraints.",
    "arxivSubmitted": "2020-06-25",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/2006.14598",
    "inspire_url": "https://inspirehep.net/literature/1802897",
    "last_verified_at": "2026-12-19",
    "citation_title": "Reexamining the Solar Axion Explanation for the XENON1T Excess",
    "featured": false
  },
  {
    "id": "2006.07389",
    "year": "2020",
    "category": "collider",
    "categories": [
      "collider",
      "dark"
    ],
    "tags": [
      "Higgsino-Bino",
      "重希格斯衰变",
      "13 TeV LHC"
    ],
    "tag": "Higgsino-Bino · 重希格斯衰变 · 13 TeV LHC",
    "title": "Searching for the Higgsino-Bino Sector at the LHC",
    "authors": [
      "Jia Liu",
      "Navin McGinnis",
      "Carlos E.M. Wagner",
      "Xiao-Ping Wang"
    ],
    "journal": "JHEP 09 (2020) 073",
    "doi": "10.1007/JHEP09(2020)073",
    "summary": "在重标量超伴子情形下研究 13 TeV LHC 上轻 Higgsino-Bino 扇区的直接产生与重希格斯衰变级联搜寻策略。",
    "summaryEn": "Investigates 13 TeV LHC searches for a light Higgsino–Bino sector via both direct production and heavy Higgs boson decays.",
    "arxivSubmitted": "2020-06-12",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/2006.07389",
    "inspire_url": "https://inspirehep.net/literature/1801141",
    "last_verified_at": "2026-12-19",
    "citation_title": "Searching for the Higgsino-Bino Sector at the LHC",
    "featured": false
  },
  {
    "id": "2005.10836",
    "year": "2020",
    "category": "llp",
    "categories": [
      "llp",
      "collider"
    ],
    "tags": [
      "长寿命粒子",
      "高粒度量能器",
      "CMS HGCAL"
    ],
    "tag": "长寿命粒子 · 高粒度量能器 · CMS HGCAL",
    "title": "Enhancing Sensitivities to Long-lived Particles with High Granularity Calorimeters at the LHC",
    "authors": [
      "Jia Liu",
      "Zhen Liu",
      "Lian-Tao Wang",
      "Xiao-Ping Wang"
    ],
    "journal": "JHEP 11 (2020) 066",
    "doi": "10.1007/JHEP11(2020)066",
    "summary": "提出利用 CMS 高粒度量能器（HGCAL）空间与时间分辨能力显著提升 LHC 长寿命粒子搜索灵敏度的新分析策略。",
    "summaryEn": "Develops a search strategy leveraging the CMS High Granularity Calorimeter (HGCAL) to boost LHC sensitivity to long-lived particles.",
    "arxivSubmitted": "2020-05-21",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/2005.10836",
    "inspire_url": "https://inspirehep.net/literature/1797452",
    "last_verified_at": "2026-12-19",
    "citation_title": "Enhancing Sensitivities to Long-lived Particles with High Granularity Calorimeters at the LHC",
    "featured": false
  },
  {
    "id": "2001.06522",
    "year": "2020",
    "category": "precision",
    "categories": [
      "precision",
      "collider"
    ],
    "tags": [
      "缪子 g-2",
      "KOTO 反常",
      "轻标量粒子"
    ],
    "tag": "缪子 g-2 · KOTO 反常 · 轻标量粒子",
    "title": "A light scalar explanation of (g-2)_μ and the KOTO anomaly",
    "authors": [
      "Jia Liu",
      "Navin McGinnis",
      "Carlos E.M. Wagner",
      "Xiao-Ping Wang"
    ],
    "journal": "JHEP 04 (2020) 197",
    "doi": "10.1007/JHEP04(2020)197",
    "summary": "构建轻标量新物理模型以同时解释缪子反常磁矩与 KOTO 实验中性 K 介子稀有衰变候选事例，并给出互补实验检验。",
    "summaryEn": "Constructs a light scalar model addressing both the muon (g−2) and KOTO rare neutral-kaon decay observations with complementary probes.",
    "arxivSubmitted": "2020-01-17",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/2001.06522",
    "inspire_url": "https://inspirehep.net/literature/1776630",
    "last_verified_at": "2026-12-19",
    "citation_title": "A light scalar explanation of $(g-2)_{\\mu}$ and the KOTO anomaly",
    "featured": false
  },
  {
    "id": "1903.04497",
    "year": "2020",
    "category": "llp",
    "categories": [
      "llp",
      "collider"
    ],
    "tags": [
      "长寿命粒子",
      "LHC 白皮书",
      "位移顶点"
    ],
    "tag": "长寿命粒子 · LHC 白皮书 · 位移顶点",
    "title": "Searching for long-lived particles beyond the Standard Model at the Large Hadron Collider",
    "authors": [
      "Juliette Alimena",
      "Jia Liu",
      "Xiao-Ping Wang",
      "et al. (201 authors)"
    ],
    "journal": "J.Phys.G 47 (2020) 090501",
    "doi": "10.1088/1361-6471/ab4574",
    "summary": "大型强子对撞机超出标准模型长寿命粒子（LLP）联合社区白皮书，系统综述理论动机、探测器触发与重建策略。",
    "summaryEn": "Comprehensive LHC community report reviewing theoretical motivations, signatures, triggers, and reconstruction strategies for long-lived particles.",
    "arxivSubmitted": "2019-03-11",
    "status": "published",
    "primary_class": "hep-ex",
    "source_url": "https://arxiv.org/abs/1903.04497",
    "inspire_url": "https://inspirehep.net/literature/1724682",
    "last_verified_at": "2026-12-19",
    "citation_title": "Searching for long-lived particles beyond the Standard Model at the Large Hadron Collider",
    "featured": false
  },
  {
    "id": "1904.05360",
    "year": "2019",
    "category": "neutrino",
    "categories": [
      "neutrino",
      "precision"
    ],
    "tags": [
      "强 CP 问题",
      "狄拉克跷跷板",
      "中微子质量"
    ],
    "tag": "强 CP 问题 · 狄拉克跷跷板 · 中微子质量",
    "title": "ν solution to the strong CP problem",
    "authors": [
      "Marcela Carena",
      "Da Liu",
      "Jia Liu",
      "Nausheen R. Shah",
      "Carlos E.M. Wagner",
      "Xiao-Ping Wang"
    ],
    "journal": "Phys.Rev.D 100 (2019) 094018",
    "doi": "10.1103/PhysRevD.100.094018",
    "summary": "提出利用产生微小中微子质量的狄拉克跷跷板机制自然导出极小上夸克质量虚部，从而给出强 CP 问题的新解。",
    "summaryEn": "Presents a Dirac-seesaw solution to the strong CP problem linked to small neutrino mass generation via a tiny imaginary up-quark mass component.",
    "arxivSubmitted": "2019-04-10",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1904.05360",
    "inspire_url": "https://inspirehep.net/literature/1729235",
    "last_verified_at": "2026-12-19",
    "citation_title": "$\\nu$ solution to the strong CP problem",
    "featured": false
  },
  {
    "id": "1904.01020",
    "year": "2019",
    "category": "llp",
    "categories": [
      "llp",
      "neutrino",
      "collider"
    ],
    "tags": [
      "长寿命惰性中微子",
      "位移轻子",
      "LHC"
    ],
    "tag": "长寿命惰性中微子 · 位移轻子 · LHC",
    "title": "Seeking for sterile neutrinos with displaced leptons at the LHC",
    "authors": [
      "Jia Liu",
      "Zhen Liu",
      "Lian-Tao Wang",
      "Xiao-Ping Wang"
    ],
    "journal": "JHEP 07 (2019) 159",
    "doi": "10.1007/JHEP07(2019)159",
    "summary": "研究 LHC 上由 W 玻色子衰变产生的长寿命惰性中微子信号，通过瞬发硬轻子加位移轻子特征显著压低标准模型本底。",
    "summaryEn": "Studies LHC searches for long-lived sterile neutrinos from W decays using a prompt hard lepton paired with a displaced lepton signature.",
    "arxivSubmitted": "2019-04-01",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1904.01020",
    "inspire_url": "https://inspirehep.net/literature/1727793",
    "last_verified_at": "2026-12-19",
    "citation_title": "Seeking for sterile neutrinos with displaced leptons at the LHC",
    "featured": false
  },
  {
    "id": "1902.02348",
    "year": "2019",
    "category": "dark",
    "categories": [
      "dark"
    ],
    "tags": [
      "共相互作用暗物质",
      "双组分暗物质",
      "星系核轮廓"
    ],
    "tag": "共相互作用暗物质 · 双组分暗物质 · 星系核轮廓",
    "title": "Co-Interacting Dark Matter",
    "authors": [
      "Jia Liu",
      "Xiao-Ping Wang",
      "Wei Xue"
    ],
    "journal": "Phys.Rev.D 100 (2019) 123012",
    "doi": "10.1103/PhysRevD.100.123012",
    "summary": "提出双组分共相互作用暗物质机制：次要超轻暗光子组分热化主要 GeV–TeV 暗物质组分，自然形成星系中心平缓核轮廓。",
    "summaryEn": "Proposes a two-component co-interacting dark matter mechanism where a subdominant ultralight component thermalizes the dominant DM to form galactic cores.",
    "arxivSubmitted": "2019-02-06",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1902.02348",
    "inspire_url": "https://inspirehep.net/literature/1718889",
    "last_verified_at": "2026-12-19",
    "citation_title": "Co-Interacting Dark Matter",
    "featured": false
  },
  {
    "id": "1901.04643",
    "year": "2019",
    "category": "collider",
    "categories": [
      "collider",
      "precision"
    ],
    "tags": [
      "三顶夸克产生",
      "味改变中性流",
      "LHC"
    ],
    "tag": "三顶夸克产生 · 味改变中性流 · LHC",
    "title": "What can We Learn from Triple Top-Quark Production?",
    "authors": [
      "Qing-Hong Cao",
      "Shao-Long Chen",
      "Yandong Liu",
      "Xiao-Ping Wang"
    ],
    "journal": "Phys.Rev.D 100 (2019) 055035",
    "doi": "10.1103/PhysRevD.100.055035",
    "summary": "分析对撞机上三顶夸克产生过程如何同时检验顶夸克味改变中性相互作用与味守恒中性耦合的新物理效应。",
    "summaryEn": "Analyzes triple top-quark production as a unique simultaneous probe of flavor-violating and flavor-conserving neutral top interactions.",
    "arxivSubmitted": "2019-01-14",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1901.04643",
    "inspire_url": "https://inspirehep.net/literature/1713785",
    "last_verified_at": "2026-12-19",
    "citation_title": "What can We Learn from Triple Top-Quark Production?",
    "featured": false
  },
  {
    "id": "1810.11028",
    "year": "2019",
    "category": "precision",
    "categories": [
      "precision",
      "collider"
    ],
    "tags": [
      "电子与缪子 g-2",
      "轻复标量",
      "精密测量"
    ],
    "tag": "电子与缪子 g-2 · 轻复标量 · 精密测量",
    "title": "A light complex scalar for the electron and muon anomalous magnetic moments",
    "authors": [
      "Jia Liu",
      "Carlos E.M. Wagner",
      "Xiao-Ping Wang"
    ],
    "journal": "JHEP 03 (2019) 008",
    "doi": "10.1007/JHEP03(2019)008",
    "summary": "构建轻复标量场模型以同时解释电子与缪子反常磁矩精密测量结果，并检验其对撞机与味物理限制。",
    "summaryEn": "Examines a light complex scalar model simultaneously addressing electron and muon anomalous magnetic moment measurements.",
    "arxivSubmitted": "2018-10-25",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1810.11028",
    "inspire_url": "https://inspirehep.net/literature/1700577",
    "last_verified_at": "2026-12-19",
    "citation_title": "A light complex scalar for the electron and muon anomalous magnetic moments",
    "featured": false
  },
  {
    "id": "1805.05957",
    "year": "2019",
    "category": "llp",
    "categories": [
      "llp",
      "collider"
    ],
    "tags": [
      "精密时间测量",
      "长寿命粒子",
      "LHC"
    ],
    "tag": "精密时间测量 · 长寿命粒子 · LHC",
    "title": "Enhancing Long-Lived Particles Searches at the LHC with Precision Timing Information",
    "authors": [
      "Jia Liu",
      "Zhen Liu",
      "Lian-Tao Wang"
    ],
    "journal": "Phys.Rev.Lett. 122 (2019) 131801",
    "doi": "10.1103/PhysRevLett.122.131801",
    "summary": "提出利用 LHC 探测器皮秒级精密时间延迟信息识别大质量长寿命粒子衰变产物，极大压低本底并拓展参数空间。",
    "summaryEn": "Demonstrates how precision timing delays of massive long-lived particle decay products dramatically enhance LLP search sensitivity at the LHC.",
    "arxivSubmitted": "2018-05-15",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1805.05957",
    "inspire_url": "https://inspirehep.net/literature/1673386",
    "last_verified_at": "2026-12-19",
    "citation_title": "Enhancing Long-Lived Particles Searches at the LHC with Precision Timing Information",
    "featured": false
  },
  {
    "id": "1805.01476",
    "year": "2018",
    "category": "collider",
    "categories": [
      "collider",
      "precision"
    ],
    "tags": [
      "轻希格斯",
      "96 GeV 超出",
      "B 介子反常"
    ],
    "tag": "轻希格斯 · 96 GeV 超出 · B 介子反常",
    "title": "A Light Higgs at the LHC and the B-Anomalies",
    "authors": [
      "Da Liu",
      "Jia Liu",
      "Carlos E.M. Wagner",
      "Xiao-Ping Wang"
    ],
    "journal": "JHEP 06 (2018) 150",
    "doi": "10.1007/JHEP06(2018)150",
    "summary": "探讨约 96 GeV 轻希格斯共振态在 LHC 双光子道的信号特征及其与 B 介子味反常之间的理论联系。",
    "summaryEn": "Explores a light Higgs resonance around 96 GeV in LHC diphoton searches and its possible connection to B-physics anomalies.",
    "arxivSubmitted": "2018-05-03",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1805.01476",
    "inspire_url": "https://inspirehep.net/literature/1671786",
    "last_verified_at": "2026-12-19",
    "citation_title": "A Light Higgs at the LHC and the B-Anomalies",
    "featured": false
  },
  {
    "id": "1712.07237",
    "year": "2018",
    "category": "collider",
    "categories": [
      "collider",
      "dark",
      "llp"
    ],
    "tags": [
      "未来 Z 工厂",
      "Z 玻色子奇异衰变",
      "暗扇区"
    ],
    "tag": "未来 Z 工厂 · Z 玻色子奇异衰变 · 暗扇区",
    "title": "Exposing the dark sector with future Z factories",
    "authors": [
      "Jia Liu",
      "Lian-Tao Wang",
      "Xiao-Ping Wang",
      "Wei Xue"
    ],
    "journal": "Phys.Rev.D 97 (2018) 095044",
    "doi": "10.1103/PhysRevD.97.095044",
    "summary": "系统评估未来正负电子对撞机 Giga-Z / Tera-Z 运行模式下通过 Z 玻色子奇异衰变探测四类暗扇区模型的前景。",
    "summaryEn": "Evaluates future Giga-Z and Tera-Z e+e− collider sensitivity to four classes of dark sector models via exotic Z-boson decays.",
    "arxivSubmitted": "2017-12-19",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1712.07237",
    "inspire_url": "https://inspirehep.net/literature/1644390",
    "last_verified_at": "2026-12-19",
    "citation_title": "Exposing the dark sector with future Z factories",
    "featured": false
  },
  {
    "id": "1712.05802",
    "year": "2018",
    "category": "collider",
    "categories": [
      "collider",
      "dark",
      "precision"
    ],
    "tags": [
      "底夸克前后不对称性",
      "暗物质",
      "LHC"
    ],
    "tag": "底夸克前后不对称性 · 暗物质 · LHC",
    "title": "Bottom-quark Forward-Backward Asymmetry, Dark Matter and the LHC",
    "authors": [
      "Da Liu",
      "Jia Liu",
      "Carlos E. M. Wagner",
      "Xiao-Ping Wang"
    ],
    "journal": "Phys.Rev.D 97 (2018) 055021",
    "doi": "10.1103/PhysRevD.97.055021",
    "summary": "联系 LEP 底夸克前后不对称性偏差、暗物质遗迹丰度与 LHC 对撞机搜寻，构建可检验的新物理相互作用模型。",
    "summaryEn": "Connects the LEP bottom-quark forward–backward asymmetry anomaly with dark matter phenomenology and LHC collider probes.",
    "arxivSubmitted": "2017-12-15",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1712.05802",
    "inspire_url": "https://inspirehep.net/literature/1643846",
    "last_verified_at": "2026-12-19",
    "citation_title": "Bottom-quark Forward-Backward Asymmetry, Dark Matter and the LHC",
    "featured": false
  },
  {
    "id": "1711.01265",
    "year": "2018",
    "category": "dark",
    "categories": [
      "dark"
    ],
    "tags": [
      "e-ASTROGAM",
      "MeV-GeV 伽马射线",
      "暗物质间接探测"
    ],
    "tag": "e-ASTROGAM · MeV-GeV 伽马射线 · 暗物质间接探测",
    "title": "Science with e-ASTROGAM: A space mission for MeV–GeV gamma-ray astrophysics",
    "authors": [
      "e-ASTROGAM Collaboration",
      "Jia Liu",
      "Xiao-Ping Wang",
      "et al. (250 authors)"
    ],
    "journal": "JHEAp 19 (2018) 1",
    "doi": "10.1016/j.jheap.2018.07.001",
    "summary": "e-ASTROGAM 空间任务科学白皮书，系统论述 0.3 MeV–3 GeV 伽马射线天文观测在暗物质及非热宇宙研究中的科学目标。",
    "summaryEn": "Presents the e-ASTROGAM MeV–GeV gamma-ray space mission science case covering non-thermal astrophysics and dark matter indirect searches.",
    "arxivSubmitted": "2017-11-03",
    "status": "published",
    "primary_class": "astro-ph.HE",
    "source_url": "https://arxiv.org/abs/1711.01265",
    "inspire_url": "https://inspirehep.net/literature/1634531",
    "last_verified_at": "2026-12-19",
    "citation_title": "Science with e-ASTROGAM: A space mission for MeV–GeV gamma-ray astrophysics",
    "featured": false
  },
  {
    "id": "1710.02146",
    "year": "2018",
    "category": "dark",
    "categories": [
      "dark"
    ],
    "tags": [
      "3.5 keV X 射线线",
      "keV 暗物质湮灭",
      "间接探测"
    ],
    "tag": "3.5 keV X 射线线 · keV 暗物质湮灭 · 间接探测",
    "title": "X-Ray Lines from Dark Matter Annihilation at the keV Scale",
    "authors": [
      "Vedran Brdar",
      "Joachim Kopp",
      "Jia Liu",
      "Xiao-Ping Wang"
    ],
    "journal": "Phys.Rev.Lett. 120 (2018) 061301",
    "doi": "10.1103/PhysRevLett.120.061301",
    "summary": "研究 keV 能标暗物质湮灭产生星系及星系团 3.5 keV 单色 X 射线谱线的粒子物理机制与宇宙学限制。",
    "summaryEn": "Investigates keV-scale dark matter annihilation models capable of generating astrophysical 3.5 keV X-ray line signals from galaxies and clusters.",
    "arxivSubmitted": "2017-10-05",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1710.02146",
    "inspire_url": "https://inspirehep.net/literature/1628936",
    "last_verified_at": "2026-12-19",
    "citation_title": "X-Ray Lines from Dark Matter Annihilation at the keV Scale",
    "featured": false
  },
  {
    "id": "1705.09455",
    "year": "2018",
    "category": "neutrino",
    "categories": [
      "neutrino",
      "dark"
    ],
    "tags": [
      "模糊暗物质",
      "非标准中微子相互作用",
      "中微子振荡"
    ],
    "tag": "模糊暗物质 · 非标准中微子相互作用 · 中微子振荡",
    "title": "Fuzzy dark matter and nonstandard neutrino interactions",
    "authors": [
      "Vedran Brdar",
      "Joachim Kopp",
      "Jia Liu",
      "Pascal Prass",
      "Xiao-Ping Wang"
    ],
    "journal": "Phys.Rev.D 97 (2018) 043001",
    "doi": "10.1103/PhysRevD.97.043001",
    "summary": "提出利用中微子振荡实验探测约 10⁻²² eV 超轻“模糊”暗物质与中微子之间非标准相互作用的新途径。",
    "summaryEn": "Shows how neutrino oscillation experiments can probe nonstandard interactions between neutrinos and ~10⁻²² eV ultralight fuzzy dark matter.",
    "arxivSubmitted": "2017-05-26",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1705.09455",
    "inspire_url": "https://inspirehep.net/literature/1601366",
    "last_verified_at": "2026-12-19",
    "citation_title": "Fuzzy dark matter and nonstandard neutrino interactions",
    "featured": false
  },
  {
    "id": "1704.00730",
    "year": "2017",
    "category": "collider",
    "categories": [
      "collider",
      "dark"
    ],
    "tags": [
      "双暗门户",
      "未来 e+e- 对撞机",
      "暗 U(1)"
    ],
    "tag": "双暗门户 · 未来 e+e- 对撞机 · 暗 U(1)",
    "title": "A Tale of Two Portals: Testing Light, Hidden New Physics at Future e⁺e⁻ Colliders",
    "authors": [
      "Jia Liu",
      "Xiao-Ping Wang",
      "Felix Yu"
    ],
    "journal": "JHEP 06 (2017) 077",
    "doi": "10.1007/JHEP06(2017)077",
    "summary": "研究同时具有矢量与标量双门户耦合的希格斯化暗 U(1)_D 模型在未来正负电子对撞机上的轻暗态产生与检验。",
    "summaryEn": "Investigates light hidden states in a Higgsed U(1)_D Double Dark Portal model with simultaneous vector and scalar couplings at future e+e− colliders.",
    "arxivSubmitted": "2017-04-03",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1704.00730",
    "inspire_url": "https://inspirehep.net/literature/1589434",
    "last_verified_at": "2026-12-19",
    "citation_title": "A Tale of Two Portals: Testing Light, Hidden New Physics at Future $e^+ e^-$ Colliders",
    "featured": false
  },
  {
    "id": "1611.04598",
    "year": "2017",
    "category": "neutrino",
    "categories": [
      "neutrino"
    ],
    "tags": [
      "惰性中微子",
      "IceCube",
      "中微子味比"
    ],
    "tag": "惰性中微子 · IceCube · 中微子味比",
    "title": "Sterile Neutrinos and Flavor Ratios in IceCube",
    "authors": [
      "Vedran Brdar",
      "Joachim Kopp",
      "Xiao-Ping Wang"
    ],
    "journal": "JCAP 01 (2017) 026",
    "doi": "10.1088/1475-7516/2017/01/026",
    "summary": "分析惰性中微子混合如何改变 IceCube 观测到的高能天体物理中微子味比例分布，并讨论其与天体产生机制的区分度。",
    "summaryEn": "Studies how sterile neutrinos modify the astrophysical neutrino flavor ratios measured by IceCube relative to standard production mechanisms.",
    "arxivSubmitted": "2016-11-14",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1611.04598",
    "inspire_url": "https://inspirehep.net/literature/1498042",
    "last_verified_at": "2026-12-19",
    "citation_title": "Sterile Neutrinos and Flavor Ratios in IceCube",
    "featured": false
  },
  {
    "id": "1607.04278",
    "year": "2017",
    "category": "dark",
    "categories": [
      "dark"
    ],
    "tags": [
      "暗伽马射线暴",
      "恒星俘获",
      "暗物质湮灭"
    ],
    "tag": "暗伽马射线暴 · 恒星俘获 · 暗物质湮灭",
    "title": "Dark Gamma Ray Bursts",
    "authors": [
      "Vedran Brdar",
      "Joachim Kopp",
      "Jia Liu"
    ],
    "journal": "Phys.Rev.D 95 (2017) 055031",
    "doi": "10.1103/PhysRevD.95.055031",
    "summary": "追踪暗物质在恒星内部被俘获、凝聚成暗核并湮灭的演化过程，提出可能引发瞬变“暗伽马射线暴”的天体物理信号。",
    "summaryEn": "Traces stellar dark matter capture, core condensation, and annihilation to propose transient Dark Gamma Ray Burst signatures.",
    "arxivSubmitted": "2016-07-14",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1607.04278",
    "inspire_url": "https://inspirehep.net/literature/1476321",
    "last_verified_at": "2026-12-19",
    "citation_title": "Dark Gamma Ray Bursts",
    "featured": false
  },
  {
    "id": "1609.02147",
    "year": "2016",
    "category": "dark",
    "categories": [
      "dark"
    ],
    "tags": [
      "受阻暗物质",
      "近简并湮灭",
      "热遗迹"
    ],
    "tag": "受阻暗物质 · 近简并湮灭 · 热遗迹",
    "title": "Impeded Dark Matter",
    "authors": [
      "Joachim Kopp",
      "Jia Liu",
      "Tracy R. Slatyer",
      "Xiao-Ping Wang",
      "Wei Xue"
    ],
    "journal": "JHEP 12 (2016) 033",
    "doi": "10.1007/JHEP12(2016)033",
    "summary": "提出“受阻暗物质”（Impeded Dark Matter）机制，研究暗物质与湮灭末态质量劈裂极小时的热退耦动力学与探测特征。",
    "summaryEn": "Introduces Impeded Dark Matter, analyzing thermal freeze-out and phenomenology when the mass splitting to annihilation products is tiny.",
    "arxivSubmitted": "2016-09-07",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1609.02147",
    "inspire_url": "https://inspirehep.net/literature/1485662",
    "last_verified_at": "2026-12-19",
    "citation_title": "Impeded Dark Matter",
    "featured": false
  },
  {
    "id": "1605.08056",
    "year": "2016",
    "category": "dark",
    "categories": [
      "dark",
      "collider"
    ],
    "tags": [
      "共湮灭",
      "双喷注共振",
      "缺失横能量"
    ],
    "tag": "共湮灭 · 双喷注共振 · 缺失横能量",
    "title": "Hunting for dark matter coannihilation by mixing dijet resonances and missing transverse energy",
    "authors": [
      "Malte Buschmann",
      "Sonia El Hedri",
      "Anna Kaminska",
      "Jia Liu",
      "Maikel de Vries",
      "Xiao-Ping Wang",
      "Felix Yu",
      "Jose Zurita"
    ],
    "journal": "JHEP 09 (2016) 033",
    "doi": "10.1007/JHEP09(2016)033",
    "summary": "基于共湮灭分类体系，提出在 LHC 联合双喷注共振峰与缺失横能量来搜寻暗物质共湮灭伴子的新对撞机信号。",
    "summaryEn": "Proposes LHC searches combining dijet resonances with missing transverse energy to probe simplified dark matter coannihilation models.",
    "arxivSubmitted": "2016-05-25",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1605.08056",
    "inspire_url": "https://inspirehep.net/literature/1465845",
    "last_verified_at": "2026-12-19",
    "citation_title": "Hunting for dark matter coannihilation by mixing dijet resonances and missing transverse energy",
    "featured": false
  },
  {
    "id": "1601.02616",
    "year": "2016",
    "category": "collider",
    "categories": [
      "collider",
      "precision"
    ],
    "tags": [
      "味破坏希格斯耦合",
      "顶夸克与陶轻子",
      "LHC"
    ],
    "tag": "味破坏希格斯耦合 · 顶夸克与陶轻子 · LHC",
    "title": "New Signatures of Flavor Violating Higgs Couplings",
    "authors": [
      "Malte Buschmann",
      "Joachim Kopp",
      "Jia Liu",
      "Xiao-Ping Wang"
    ],
    "journal": "JHEP 06 (2016) 149",
    "doi": "10.1007/JHEP06(2016)149",
    "summary": "探索夸克与轻子味破坏希格斯耦合在 LHC 顶夸克与 τ 轻子末态的新型信号，并利用 LHC 数据给出定量限制。",
    "summaryEn": "Explores novel LHC collider signatures of quark- and lepton-flavor-violating Higgs couplings in top-quark and tau channels.",
    "arxivSubmitted": "2016-01-11",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1601.02616",
    "inspire_url": "https://inspirehep.net/literature/1414949",
    "last_verified_at": "2026-12-19",
    "citation_title": "New Signatures of Flavor Violating Higgs Couplings",
    "featured": false
  },
  {
    "id": "1512.07885",
    "year": "2015",
    "category": "collider",
    "categories": [
      "collider"
    ],
    "tags": [
      "双光子超出",
      "色共振态",
      "SU(3) 扩展"
    ],
    "tag": "双光子超出 · 色共振态 · SU(3) 扩展",
    "title": "LHC diphoton excess from colorful resonances",
    "authors": [
      "Jia Liu",
      "Xiao-Ping Wang",
      "Wei Xue"
    ],
    "journal": "",
    "doi": "",
    "summary": "构建 SU(3)₁×SU(3)₂ 破缺色子与彩色共振态模型，分析其在 13 TeV LHC 上诱导高能双光子共振信号的唯象特征。",
    "summaryEn": "Analyzes colorful resonances from an SU(3)₁ × SU(3)₂ coloron framework to account for high-mass diphoton signatures at the 13 TeV LHC.",
    "arxivSubmitted": "2015-12-24",
    "status": "preprint",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1512.07885",
    "inspire_url": "https://inspirehep.net/literature/1411325",
    "last_verified_at": "2026-12-19",
    "citation_title": "LHC diphoton excess from colorful resonances",
    "featured": false
  },
  {
    "id": "1510.03434",
    "year": "2015",
    "category": "dark",
    "categories": [
      "dark",
      "collider"
    ],
    "tags": [
      "共湮灭图谱",
      "简化模型",
      "LHC 暗物质"
    ],
    "tag": "共湮灭图谱 · 简化模型 · LHC 暗物质",
    "title": "The Coannihilation Codex",
    "authors": [
      "Michael J. Baker",
      "Joachim Brod",
      "Sonia El Hedri",
      "Anna Kaminska",
      "Joachim Kopp",
      "Jia Liu",
      "Andrea Thamm",
      "Maikel de Vries",
      "Xiao-Ping Wang",
      "Felix Yu",
      "José Zurita"
    ],
    "journal": "JHEP 12 (2015) 120",
    "doi": "10.1007/JHEP12(2015)120",
    "summary": "系统建立暗物质共湮灭简化模型完整分类图谱（The Coannihilation Codex），为对撞机暗物质搜索提供系统理论框架。",
    "summaryEn": "Establishes a systematic classification of simplified dark matter coannihilation models (the Coannihilation Codex) for collider search programs.",
    "arxivSubmitted": "2015-10-12",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1510.03434",
    "inspire_url": "https://inspirehep.net/literature/1397646",
    "last_verified_at": "2026-12-19",
    "citation_title": "The Coannihilation Codex",
    "featured": false
  },
  {
    "id": "1505.07459",
    "year": "2015",
    "category": "dark",
    "categories": [
      "dark",
      "collider"
    ],
    "tags": [
      "轻子喷注",
      "辐射暗物质",
      "扩展暗扇区"
    ],
    "tag": "轻子喷注 · 辐射暗物质 · 扩展暗扇区",
    "title": "Lepton Jets from Radiating Dark Matter",
    "authors": [
      "Malte Buschmann",
      "Joachim Kopp",
      "Jia Liu",
      "Pedro A. N. Machado"
    ],
    "journal": "JHEP 07 (2015) 045",
    "doi": "10.1007/JHEP07(2015)045",
    "summary": "研究扩展暗扇区中暗物质辐射轻媒介衰变产生的“轻子喷注”（Lepton Jets）特征及其对撞机探测前景。",
    "summaryEn": "Examines lepton-jet signatures arising from radiating dark matter within an extended dark sector containing light mediators.",
    "arxivSubmitted": "2015-05-27",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1505.07459",
    "inspire_url": "https://inspirehep.net/literature/1373528",
    "last_verified_at": "2026-12-19",
    "citation_title": "Lepton Jets from Radiating Dark Matter",
    "featured": false
  },
  {
    "id": "1503.02669",
    "year": "2015",
    "category": "dark",
    "categories": [
      "dark",
      "neutrino"
    ],
    "tags": [
      "加速暗物质",
      "IceCube",
      "银心"
    ],
    "tag": "加速暗物质 · IceCube · 银心",
    "title": "Boosted Dark Matter in IceCube and at the Galactic Center",
    "authors": [
      "Joachim Kopp",
      "Jia Liu",
      "Xiao-Ping Wang"
    ],
    "journal": "JHEP 04 (2015) 105",
    "doi": "10.1007/JHEP04(2015)105",
    "summary": "提出高能加速暗物质（Boosted Dark Matter）散射作为 IceCube TeV–PeV 超出事例的替代解释，并联系银心探测。",
    "summaryEn": "Investigates highly boosted dark matter scattering as an alternative interpretation of TeV–PeV IceCube events connected to the Galactic Center.",
    "arxivSubmitted": "2015-03-09",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1503.02669",
    "inspire_url": "https://inspirehep.net/literature/1351455",
    "last_verified_at": "2026-12-19",
    "citation_title": "Boosted Dark Matter in IceCube and at the Galactic Center",
    "featured": false
  },
  {
    "id": "1501.04486",
    "year": "2015",
    "category": "dark",
    "categories": [
      "dark",
      "collider"
    ],
    "tags": [
      "亲轻子暗物质",
      "Z′ 媒介",
      "AMS-02 与 e+e- 对撞机"
    ],
    "tag": "亲轻子暗物质 · Z′ 媒介 · AMS-02 与 e+e- 对撞机",
    "title": "The leptophilic dark matter with Z′ interaction: from indirect searches to future e⁺e⁻ collider searches",
    "authors": [
      "Ning Chen",
      "Jian Wang",
      "Xiao-Ping Wang"
    ],
    "journal": "",
    "doi": "",
    "summary": "研究仅通过矢量媒介 Z′ 与带电轻子耦合的亲轻子暗物质模型，联合 AMS-02 正电子谱拟合与未来正负电子对撞机搜寻。",
    "summaryEn": "Studies leptophilic Z′-mediated dark matter fitting AMS-02 positron fluxes alongside complementary prospects at future e+e− colliders.",
    "arxivSubmitted": "2015-01-19",
    "status": "preprint",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1501.04486",
    "inspire_url": "https://inspirehep.net/literature/1340059",
    "last_verified_at": "2026-12-19",
    "citation_title": "The leptophilic dark matter with $Z'$ interaction: from indirect searches to future $e^+ e^-$ collider searches",
    "featured": false
  },
  {
    "id": "1412.1485",
    "year": "2015",
    "category": "dark",
    "categories": [
      "dark"
    ],
    "tags": [
      "轻暗力",
      "银心伽马超出",
      "低质量暗物质"
    ],
    "tag": "轻暗力 · 银心伽马超出 · 低质量暗物质",
    "title": "Signals of a Light Dark Force in the Galactic Center",
    "authors": [
      "Jia Liu",
      "Neal Weiner",
      "Wei Xue"
    ],
    "journal": "JHEP 08 (2015) 050",
    "doi": "10.1007/JHEP08(2015)050",
    "summary": "针对银心 GeV 伽马射线超出，分析低质量暗物质与轻暗力媒介模型在间接探测与高能实验中的可检验信号。",
    "summaryEn": "Analyzes low-mass dark matter models with a light dark force mediator motivated by the Galactic Center GeV gamma-ray excess.",
    "arxivSubmitted": "2014-12-03",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1412.1485",
    "inspire_url": "https://inspirehep.net/literature/1332710",
    "last_verified_at": "2026-12-19",
    "citation_title": "Signals of a Light Dark Force in the Galactic Center",
    "featured": false
  },
  {
    "id": "1312.4965",
    "year": "2015",
    "category": "collider",
    "categories": [
      "collider",
      "dark"
    ],
    "tags": [
      "双不可见超对称",
      "缺失横能量",
      "LHC"
    ],
    "tag": "双不可见超对称 · 缺失横能量 · LHC",
    "title": "Hiding Missing Energy in Missing Energy",
    "authors": [
      "Daniele S. M. Alves",
      "Jia Liu",
      "Neal Weiner"
    ],
    "journal": "JHEP 04 (2015) 088",
    "doi": "10.1007/JHEP04(2015)088",
    "summary": "研究“双不可见”超对称（SUSY）情景下缺失横能量被另一不可见态掩盖的对撞机运动学特征与搜寻策略。",
    "summaryEn": "Investigates double-invisible supersymmetry scenarios where standard missing-transverse-energy searches are challenged at the LHC.",
    "arxivSubmitted": "2013-12-17",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1312.4965",
    "inspire_url": "https://inspirehep.net/literature/1272696",
    "last_verified_at": "2026-12-19",
    "citation_title": "Hiding Missing Energy in Missing Energy",
    "featured": false
  },
  {
    "id": "1405.1800",
    "year": "2014",
    "category": "collider",
    "categories": [
      "collider"
    ],
    "tags": [
      "额外中性希格斯",
      "带电希格斯",
      "LHC"
    ],
    "tag": "额外中性希格斯 · 带电希格斯 · LHC",
    "title": "On Extra Neutral and Charged Higgs bosons at the LHC",
    "authors": [
      "Xiao-Ping Wang",
      "Zhu Shou-hua"
    ],
    "journal": "",
    "doi": "",
    "summary": "在 125 GeV 类标准模型希格斯发现背景下，研究 LHC 上搜寻额外中性与带电希格斯玻色子的产生道与灵敏度。",
    "summaryEn": "Examines LHC search strategies for extra neutral and charged Higgs bosons alongside the discovered 125 GeV SM-like Higgs boson.",
    "arxivSubmitted": "2014-05-08",
    "status": "preprint",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1405.1800",
    "inspire_url": "https://inspirehep.net/literature/1294943",
    "last_verified_at": "2026-12-19",
    "citation_title": "On Extra Neutral and Charged Higgs bosons at the LHC",
    "featured": false
  },
  {
    "id": "1310.3634",
    "year": "2013",
    "category": "collider",
    "categories": [
      "collider"
    ],
    "tags": [
      "双希格斯产生",
      "额外希格斯",
      "HL-LHC"
    ],
    "tag": "双希格斯产生 · 额外希格斯 · HL-LHC",
    "title": "Discovering extra Higgs boson via pair production of the SM-like Higgs bosons",
    "authors": [
      "Jia Liu",
      "Xiao-Ping Wang",
      "Shou-hua Zhu"
    ],
    "journal": "",
    "doi": "",
    "summary": "提出通过类标准模型希格斯玻色子对产生过程（hh）发现额外重希格斯共振态的对撞机探测策略。",
    "summaryEn": "Proposes discovering an additional heavy Higgs boson through pair production of SM-like Higgs bosons at the LHC.",
    "arxivSubmitted": "2013-10-14",
    "status": "preprint",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1310.3634",
    "inspire_url": "https://inspirehep.net/literature/1258422",
    "last_verified_at": "2026-12-19",
    "citation_title": "Discovering extra Higgs boson via pair production of the SM-like Higgs bosons",
    "featured": false
  },
  {
    "id": "1303.4404",
    "year": "2013",
    "category": "dark",
    "categories": [
      "dark",
      "collider"
    ],
    "tags": [
      "磁矩暗物质",
      "瑞利暗物质",
      "带电新态"
    ],
    "tag": "磁矩暗物质 · 瑞利暗物质 · 带电新态",
    "title": "Looking for new charged states at the LHC: Signatures of Magnetic and Rayleigh Dark Matter",
    "authors": [
      "Jia Liu",
      "Brian Shuve",
      "Neal Weiner",
      "Itay Yavin"
    ],
    "journal": "JHEP 07 (2013) 144",
    "doi": "10.1007/JHEP07(2013)144",
    "summary": "针对高维算符描述的磁矩与瑞利暗物质模型，分析紫外完备所需新带电粒子在 LHC 上的对撞机信号。",
    "summaryEn": "Studies LHC collider signatures of heavier new charged states motivated by dimension-5 magnetic and dimension-7 Rayleigh dark matter operators.",
    "arxivSubmitted": "2013-03-18",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1303.4404",
    "inspire_url": "https://inspirehep.net/literature/1224268",
    "last_verified_at": "2026-12-19",
    "citation_title": "Looking for new charged states at the LHC: Signatures of Magnetic and Rayleigh Dark Matter",
    "featured": false
  },
  {
    "id": "1301.6608",
    "year": "2013",
    "category": "collider",
    "categories": [
      "collider"
    ],
    "tags": [
      "带电希格斯",
      "极化顶夸克",
      "II 型 2HDM"
    ],
    "tag": "带电希格斯 · 极化顶夸克 · II 型 2HDM",
    "title": "Searching for Charged Higgs Boson in Polarized Top Quark",
    "authors": [
      "Qing-Hong Cao",
      "Xia Wan",
      "Xiao-Ping Wang",
      "Shou-hua Zhu"
    ],
    "journal": "Phys.Rev.D 87 (2013) 055022",
    "doi": "10.1103/PhysRevD.87.055022",
    "summary": "在 II 型双希格斯二重态模型中利用极化顶夸克自旋信息提升重带电希格斯衰变至 tb 道的 LHC 搜寻灵敏度。",
    "summaryEn": "Uses polarized top-quark observables in Type-II 2HDM to enhance LHC sensitivity to a heavy charged Higgs boson decaying to tb.",
    "arxivSubmitted": "2013-01-28",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1301.6608",
    "inspire_url": "https://inspirehep.net/literature/1216543",
    "last_verified_at": "2026-12-19",
    "citation_title": "Searching for Charged Higgs Boson in Polarized Top Quark",
    "featured": false
  },
  {
    "id": "1111.6133",
    "year": "2012",
    "category": "collider",
    "categories": [
      "collider"
    ],
    "tags": [
      "四喷注末态",
      "百 GeV 新物理",
      "强子对撞机"
    ],
    "tag": "四喷注末态 · 百 GeV 新物理 · 强子对撞机",
    "title": "Four Jets as a Probe of O(100 GeV) Physics beyond Standard Model at Hadron Colliders",
    "authors": [
      "Xiao-Ping Wang",
      "Jia Xu",
      "Shou-hua Zhu"
    ],
    "journal": "Phys.Rev.D 85 (2012) 115001",
    "doi": "10.1103/PhysRevD.85.115001",
    "summary": "探讨在强子对撞机上利用四喷注末态发掘隐藏在喷注或希格斯扇区中的 O(100 GeV) 超出标准模型新物理。",
    "summaryEn": "Studies four-jet final states at hadron colliders as a probe of hidden O(100 GeV) beyond-the-Standard-Model resonances.",
    "arxivSubmitted": "2011-11-28",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1111.6133",
    "inspire_url": "https://inspirehep.net/literature/963350",
    "last_verified_at": "2026-12-19",
    "citation_title": "Four Jets as a Probe of O(100 GeV) Physics beyond Standard Model at Hadron Colliders",
    "featured": false
  },
  {
    "id": "1104.4127",
    "year": "2011",
    "category": "collider",
    "categories": [
      "collider"
    ],
    "tags": [
      "有效 Z′",
      "高维算符",
      "强子对撞机"
    ],
    "tag": "有效 Z′ · 高维算符 · 强子对撞机",
    "title": "An Effective Z′",
    "authors": [
      "Patrick J. Fox",
      "Jia Liu",
      "David Tucker-Smith",
      "Neal Weiner"
    ],
    "journal": "Phys.Rev.D 84 (2011) 115006",
    "doi": "10.1103/PhysRevD.84.115006",
    "summary": "提出不让标准模型场带 U(1)′ 荷而通过有效高维算符耦合的新型有效 Z′ 规范玻色子模型及其唯象分析。",
    "summaryEn": "Introduces an Effective Z′ framework coupling to SM fields via higher-dimensional operators without charging SM fields under U(1)′.",
    "arxivSubmitted": "2011-04-21",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1104.4127",
    "inspire_url": "https://inspirehep.net/literature/896959",
    "last_verified_at": "2026-12-19",
    "citation_title": "An Effective Z'",
    "featured": false
  },
  {
    "id": "1104.1917",
    "year": "2011",
    "category": "collider",
    "categories": [
      "collider"
    ],
    "tags": [
      "色八重态矢量玻色子",
      "双喷注不变质量",
      "Tevatron"
    ],
    "tag": "色八重态矢量玻色子 · 双喷注不变质量 · Tevatron",
    "title": "New color-octet vector boson revisited",
    "authors": [
      "Xiao-Ping Wang",
      "You-Kai Wang",
      "Bo Xiao",
      "Jia Xu",
      "Shou-hua Zhu"
    ],
    "journal": "Phys.Rev.D 83 (2011) 115010",
    "doi": "10.1103/PhysRevD.83.115010",
    "summary": "结合 CDF 轻子伴随双喷注不变质量谱观测，重新评估大质量色八重态轴矢量玻色子 Z_c 的对撞机模拟与约束。",
    "summaryEn": "Re-examines a massive color-octet axial-vector boson Z_c in light of CDF dijet invariant-mass measurements associated with leptons and MET.",
    "arxivSubmitted": "2011-04-11",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1104.1917",
    "inspire_url": "https://inspirehep.net/literature/895687",
    "last_verified_at": "2026-12-19",
    "citation_title": "New color-octet vector boson revisited",
    "featured": false
  },
  {
    "id": "1104.1161",
    "year": "2011",
    "category": "collider",
    "categories": [
      "collider"
    ],
    "tags": [
      "弱耦合 W′/Z′",
      "Tevatron 与 LHC",
      "百 GeV 新物理"
    ],
    "tag": "弱耦合 W′/Z′ · Tevatron 与 LHC · 百 GeV 新物理",
    "title": "O(100 GeV) Deci-weak W′/Z′ at Tevatron and LHC",
    "authors": [
      "Xiao-Ping Wang",
      "You-Kai Wang",
      "Bo Xiao",
      "Jia Xu",
      "Shou-hua Zhu"
    ],
    "journal": "Phys.Rev.D 83 (2011) 117701",
    "doi": "10.1103/PhysRevD.83.117701",
    "summary": "分析百 GeV 量级弱耦合 W′/Z′ 规范玻色子在 Tevatron 与 LHC 双规范玻色子及双喷注谱中的信号与检验。",
    "summaryEn": "Studies O(100 GeV) deci-weak W′/Z′ gauge bosons in diboson and dijet invariant-mass spectra at the Tevatron and LHC.",
    "arxivSubmitted": "2011-04-06",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1104.1161",
    "inspire_url": "https://inspirehep.net/literature/895065",
    "last_verified_at": "2026-12-19",
    "citation_title": "$\\mathscr{O}(100 GeV)$ Deci-weak $W^\\prime/Z^\\prime$ at Tevatron and LHC",
    "featured": false
  },
  {
    "id": "1011.1915",
    "year": "2011",
    "category": "dark",
    "categories": [
      "dark"
    ],
    "tags": [
      "暗物质直接探测",
      "天体物理不确定度",
      "无晕依赖映射"
    ],
    "tag": "暗物质直接探测 · 天体物理不确定度 · 无晕依赖映射",
    "title": "Integrating Out Astrophysical Uncertainties",
    "authors": [
      "Patrick J. Fox",
      "Jia Liu",
      "Neal Weiner"
    ],
    "journal": "Phys.Rev.D 83 (2011) 103514",
    "doi": "10.1103/PhysRevD.83.103514",
    "summary": "发展去除暗晕速度分布等天体物理不确定度的方法，实现不同暗物质直接探测实验信号之间的无模型映射比较。",
    "summaryEn": "Develops halo-independent methods to map direct-detection dark matter signals across experiments while factoring out astrophysical uncertainties.",
    "arxivSubmitted": "2010-11-09",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1011.1915",
    "inspire_url": "https://inspirehep.net/literature/876620",
    "last_verified_at": "2026-12-19",
    "citation_title": "Integrating Out Astrophysical Uncertainties",
    "featured": false
  },
  {
    "id": "1004.0697",
    "year": "2010",
    "category": "dark",
    "categories": [
      "dark"
    ],
    "tags": [
      "CoGeNT",
      "轻暗物质直接探测",
      "自旋无关散射"
    ],
    "tag": "CoGeNT · 轻暗物质直接探测 · 自旋无关散射",
    "title": "CoGeNT Interpretations",
    "authors": [
      "Spencer Chang",
      "Jia Liu",
      "Aaron Pierce",
      "Neal Weiner",
      "Itay Yavin"
    ],
    "journal": "JCAP 08 (2010) 018",
    "doi": "10.1088/1475-7516/2010/08/018",
    "summary": "针对 CoGeNT 地下实验低能超出事例，系统评估多种轻暗物质直接探测散射情景的参数空间与实验兼容性。",
    "summaryEn": "Analyzes light dark matter direct-detection scenarios to interpret the low-energy event excess reported by the CoGeNT experiment.",
    "arxivSubmitted": "2010-04-06",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/1004.0697",
    "inspire_url": "https://inspirehep.net/literature/851032",
    "last_verified_at": "2026-12-19",
    "citation_title": "CoGeNT Interpretations",
    "featured": false
  },
  {
    "id": "0908.1429",
    "year": "2009",
    "category": "dark",
    "categories": [
      "dark"
    ],
    "tags": [
      "暗物质湮灭",
      "推进概念",
      "理论探讨"
    ],
    "tag": "暗物质湮灭 · 推进概念 · 理论探讨",
    "title": "Dark Matter as a Possible New Energy Source for Future Rocket Technology",
    "authors": [
      "Jia Liu"
    ],
    "journal": "",
    "doi": "",
    "summary": "从理论物理视角探讨利用银河系暗物质湮灭能量作为深空推进能源的物理原理与能量标度估算。",
    "summaryEn": "Explores the theoretical concept and energetics of harnessing dark matter annihilation as a potential propulsion energy source for spaceflight.",
    "arxivSubmitted": "2009-08-11",
    "status": "preprint",
    "primary_class": "astro-ph.CO",
    "source_url": "https://arxiv.org/abs/0908.1429",
    "inspire_url": "https://inspirehep.net/literature/828252",
    "last_verified_at": "2026-12-19",
    "citation_title": "Dark Matter as a Possible New Energy Source for Future Rocket Technology",
    "featured": false
  },
  {
    "id": "0905.2736",
    "year": "2009",
    "category": "dark",
    "categories": [
      "dark"
    ],
    "tags": [
      "索末菲增强",
      "暗物质成团",
      "宇宙线反质子/正电子"
    ],
    "tag": "索末菲增强 · 暗物质成团 · 宇宙线反质子/正电子",
    "title": "Clumpiness enhancement of charged cosmic rays from dark matter annihilation with Sommerfeld effect",
    "authors": [
      "Qiang Yuan",
      "Xiao-Jun Bi",
      "Jia Liu",
      "Peng-Fei Yin",
      "Juan Zhang",
      "Shou-Hua Zhu"
    ],
    "journal": "JCAP 12 (2009) 011",
    "doi": "10.1088/1475-7516/2009/12/011",
    "summary": "计入索末菲（Sommerfeld）增强效应，定量研究暗物质子结构成团对宇宙线反质子与正负电子湮灭流强的增强因子。",
    "summaryEn": "Quantifies dark matter substructure boost factors for cosmic-ray antiprotons and electrons/positrons incorporating the Sommerfeld enhancement.",
    "arxivSubmitted": "2009-05-18",
    "status": "published",
    "primary_class": "astro-ph.HE",
    "source_url": "https://arxiv.org/abs/0905.2736",
    "inspire_url": "https://inspirehep.net/literature/820690",
    "last_verified_at": "2026-12-19",
    "citation_title": "Clumpiness enhancement of charged cosmic rays from dark matter annihilation with Sommerfeld effect",
    "featured": false
  },
  {
    "id": "0904.4644",
    "year": "2009",
    "category": "collider",
    "categories": [
      "collider",
      "dark"
    ],
    "tags": [
      "轻亲轻子规范玻色子",
      "BESIII",
      "U 玻色子"
    ],
    "tag": "轻亲轻子规范玻色子 · BESIII · U 玻色子",
    "title": "Detecting light leptophilic gauge boson at BESIII detector",
    "authors": [
      "Peng-fei Yin",
      "Jia Liu",
      "Shou-hua Zhu"
    ],
    "journal": "Phys.Lett.B 679 (2009) 362",
    "doi": "10.1016/j.physletb.2009.07.014",
    "summary": "研究解释 PAMELA 与 ATIC 观测所需的 GeV 级轻亲轻子 U(1) 规范玻色子在 BESIII 探测器上的直接搜寻前景。",
    "summaryEn": "Studies BESIII sensitivity to an O(GeV) leptophilic U-boson mediating lepton–dark-matter interactions motivated by PAMELA and ATIC.",
    "arxivSubmitted": "2009-04-29",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/0904.4644",
    "inspire_url": "https://inspirehep.net/literature/819027",
    "last_verified_at": "2026-12-19",
    "citation_title": "Detecting light leptophilic gauge boson at BESIII detector",
    "featured": false
  },
  {
    "id": "0812.0964",
    "year": "2009",
    "category": "dark",
    "categories": [
      "dark",
      "neutrino"
    ],
    "tags": [
      "PAMELA / ATIC",
      "暗物质中微子信号",
      "湮灭与衰变"
    ],
    "tag": "PAMELA / ATIC · 暗物质中微子信号 · 湮灭与衰变",
    "title": "Prospects for Detecting Neutrino Signals from Annihilating/Decaying Dark Matter to Account for the PAMELA and ATIC results",
    "authors": [
      "Jia Liu",
      "Peng-fei Yin",
      "Shou-hua Zhu"
    ],
    "journal": "Phys.Rev.D 79 (2009) 063522",
    "doi": "10.1103/PhysRevD.79.063522",
    "summary": "针对解释 PAMELA 正电子与 ATIC 电子超出的湮灭/衰变暗物质模型，预言中微子望远镜可检验的高能中微子信号。",
    "summaryEn": "Predicts high-energy neutrino signals from annihilating or decaying dark matter scenarios explaining PAMELA and ATIC cosmic-ray excesses.",
    "arxivSubmitted": "2008-12-04",
    "status": "published",
    "primary_class": "astro-ph",
    "source_url": "https://arxiv.org/abs/0812.0964",
    "inspire_url": "https://inspirehep.net/literature/804338",
    "last_verified_at": "2026-12-19",
    "citation_title": "Prospects for Detecting Neutrino Signals from Annihilating/Decaying Dark Matter to Account for the PAMELA and ATIC results",
    "featured": false
  },
  {
    "id": "0812.0522",
    "year": "2009",
    "category": "dark",
    "categories": [
      "dark"
    ],
    "tags": [
      "同步辐射与逆康普顿",
      "宇宙线正负电子",
      "PAMELA / ATIC"
    ],
    "tag": "同步辐射与逆康普顿 · 宇宙线正负电子 · PAMELA / ATIC",
    "title": "Discriminating different scenarios to account for the cosmic e + /- excess by synchrotron and inverse Compton radiation",
    "authors": [
      "Juan Zhang",
      "Xiao-Jun Bi",
      "Jia Liu",
      "Si-Ming Liu",
      "Peng-Fei Yin",
      "Qiang Yuan",
      "Shou-Hua Zhu"
    ],
    "journal": "Phys.Rev.D 80 (2009) 023007",
    "doi": "10.1103/PhysRevD.80.023007",
    "summary": "提出利用同步辐射与逆康普顿辐射多波段观测区分暗物质湮灭/衰变与脉冲星等宇宙线正负电子超出起源。",
    "summaryEn": "Uses synchrotron and inverse-Compton radiation signatures to discriminate dark matter vs. astrophysical origins of PAMELA/ATIC e± excesses.",
    "arxivSubmitted": "2008-12-02",
    "status": "published",
    "primary_class": "astro-ph",
    "source_url": "https://arxiv.org/abs/0812.0522",
    "inspire_url": "https://inspirehep.net/literature/804138",
    "last_verified_at": "2026-12-19",
    "citation_title": "Discriminating different scenarios to account for the cosmic e + /- excess by synchrotron and inverse Compton radiation",
    "featured": false
  },
  {
    "id": "0811.0176",
    "year": "2009",
    "category": "dark",
    "categories": [
      "dark"
    ],
    "tags": [
      "PAMELA",
      "轻子衰变暗物质",
      "宇宙线传播"
    ],
    "tag": "PAMELA · 轻子衰变暗物质 · 宇宙线传播",
    "title": "PAMELA data and leptonically decaying dark matter",
    "authors": [
      "Peng-fei Yin",
      "Qiang Yuan",
      "Jia Liu",
      "Juan Zhang",
      "Xiao-jun Bi",
      "Shou-hua Zhu"
    ],
    "journal": "Phys.Rev.D 79 (2009) 023512",
    "doi": "10.1103/PhysRevD.79.023512",
    "summary": "结合宇宙线传播模型计算次级正电子与反质子能谱，分析轻子道衰变暗物质对 PAMELA 最新数据的解释能力。",
    "summaryEn": "Analyzes cosmic-ray propagation models and leptonically decaying dark matter interpretations of PAMELA positron and antiproton ratio measurements.",
    "arxivSubmitted": "2008-11-03",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/0811.0176",
    "inspire_url": "https://inspirehep.net/literature/801351",
    "last_verified_at": "2026-12-19",
    "citation_title": "PAMELA data and leptonically decaying dark matter",
    "featured": false
  },
  {
    "id": "0806.3689",
    "year": "2008",
    "category": "dark",
    "categories": [
      "dark",
      "neutrino"
    ],
    "tags": [
      "暗物质中微子限制",
      "暗晕子结构",
      "IceCube"
    ],
    "tag": "暗物质中微子限制 · 暗晕子结构 · IceCube",
    "title": "Constraints on the Dark Matter Annihilations by Neutrinos with Substructure Effects Included",
    "authors": [
      "Peng-fei Yin",
      "Jia Liu",
      "Qiang Yuan",
      "Xiao-jun Bi",
      "Shou-hua Zhu"
    ],
    "journal": "Phys.Rev.D 78 (2008) 065027",
    "doi": "10.1103/PhysRevD.78.065027",
    "summary": "计入银河系暗晕子结构增强效应，评估 IceCube、ANTARES 与 Super-Kamiokande 等中微子望远镜对暗物质湮灭的约束。",
    "summaryEn": "Evaluates neutrino-telescope bounds (IceCube, ANTARES, Super-K) on Galactic dark matter annihilation including halo substructure effects.",
    "arxivSubmitted": "2008-06-23",
    "status": "published",
    "primary_class": "astro-ph",
    "source_url": "https://arxiv.org/abs/0806.3689",
    "inspire_url": "https://inspirehep.net/literature/788922",
    "last_verified_at": "2026-12-19",
    "citation_title": "Constraints on the Dark Matter Annihilations by Neutrinos with Substructure Effects Included",
    "featured": false
  },
  {
    "id": "0803.2164",
    "year": "2008",
    "category": "dark",
    "categories": [
      "dark",
      "neutrino"
    ],
    "tags": [
      "太阳中性微子湮灭",
      "AMSB 超对称",
      "太阳高能中微子"
    ],
    "tag": "太阳中性微子湮灭 · AMSB 超对称 · 太阳高能中微子",
    "title": "Neutrino Signals from Solar Neutralino Annihilations in Anomaly Mediated Supersymmetry Breaking Model",
    "authors": [
      "Jia Liu",
      "Peng-fei Yin",
      "Shou-hua Zhu"
    ],
    "journal": "Phys.Rev.D 77 (2008) 115014",
    "doi": "10.1103/PhysRevD.77.115014",
    "summary": "在反常破缺超对称（AMSB）模型中研究太阳核心引力俘获的中性微子暗物质湮灭产生的高能中微子探测信号。",
    "summaryEn": "Studies high-energy neutrino signals from solar-captured neutralino dark matter annihilation within Anomaly Mediated Supersymmetry Breaking models.",
    "arxivSubmitted": "2008-03-16",
    "status": "published",
    "primary_class": "hep-ph",
    "source_url": "https://arxiv.org/abs/0803.2164",
    "inspire_url": "https://inspirehep.net/literature/781390",
    "last_verified_at": "2026-12-19",
    "citation_title": "Neutrino Signals from Solar Neutralino Annihilations in Anomaly Mediated Supersymmetry Breaking Model",
    "featured": false
  }
]

export const featuredPublications = publications.filter(paper => paper.featured)


// Public profile review date. This is editorial review metadata, not a claim of a complete roster.
export const publicContentIndexCheckedAt = '2026-12-19'
// Backward-compatible alias; this date tracks index/source checking, not independent scientific peer review.

// Only confirmed public profiles are exposed. Do not add student names, personal contacts,
// unpublished CV details, or internal member records without explicit approval.
export const publicPeople = [
  {
    id: 'advisor',
    name: advisorProfile.name,
    english: advisorProfile.english,
    groupRole: '课题组导师',
    institution: advisorProfile.institution,
    title: advisorProfile.title,
    field: advisorProfile.field,
    intro: advisorProfile.intro,
    topics: advisorProfile.topics,
    source_url: advisorProfile.source,
    orcid: advisorProfile.orcid,
    inspire_url: advisorProfile.inspire_url,
    last_verified_at: '2026-12-19',
    visibility: 'public',
  },
  ...collaborators.map((person, index) => ({
    id: `academic-guidance-${index + 1}`,
    name: person.name,
    english: person.english,
    groupRole: person.groupRole,
    institution: person.institution,
    title: person.title,
    field: person.field,
    intro: person.intro,
    topics: person.topics,
    source_url: person.source,
    orcid: person.orcid,
    inspire_url: person.inspire_url,
    last_verified_at: '2026-12-19',
    visibility: 'public',
  })),
]

/**
 * Public event record contract (only records explicitly approved for public release):
 * id, title, speaker, start_at, end_at (ISO 8601 with offset), timezone,
 * location, abstract, series_id, visibility='public', status='scheduled'|'cancelled'|'completed',
 * materials_url?, source_url, last_verified_at.
 * Keep internal seminar schedules in authenticated APIs; never derive this list from D1.
 */
export const publicSeminarSeries = []
export const publicEvents = []
