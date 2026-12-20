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
    "citation_title": "High-Energy Nuclear Recoils from $2\\to3$ Dark Matter Scattering"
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
    "citation_title": "Probing anomalous $Wtb$ couplings through $bW$ spin correlations in top-quark pair production at the HL-LHC"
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
    "citation_title": "An Axial $U_A(1)_{L_\\mu-L_\\tau}$: UV Completion and Experimental Searches"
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
    "citation_title": "Flavor--Kinetic Entanglement Production from Decay and Scattering at Finite Density"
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
    "citation_title": "Collider Spin Tomography with Missing Neutrinos"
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
    "citation_title": "Supermassive Primordial Black Holes from a Catalyzed Dark Phase Transition for Little Red Dots"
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
    "citation_title": "Ultralight Scalar Dark Matter with Off-Diagonal Flavor Couplings"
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
    "citation_title": "Parameter inference from final-state entanglement in Higgs boson decays"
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
    "citation_title": "An Axial-Vector Leptophilic Fifth Force Sourced by Solar Neutrinos"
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
    "citation_title": "Probing Scalar-Mediated Sterile Neutrinos with Gravitational Wave and Colliders Signals"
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
    "citation_title": "Probing Purely Inelastic Scalar Dark Matter Across Colliders and Gravitational Wave Observatories"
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
    "citation_title": "Ultimate Quantum Precision Limit at Colliders: Conditions and Case Studies"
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
    "citation_title": "Scattering Entanglement Entropy and Its Implications for Electroweak Phase Transitions"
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
    "citation_title": "Implications of the KM3NeT ultrahigh-energy event on neutrino self-interactions"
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
    "citation_title": "Testing the fifth force on lepton spins through neutrino oscillations"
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
    "citation_title": "Long-lived Sterile Neutrino Searches at Future Muon Colliders"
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
    "citation_title": "Particle Conversions Beyond the WKB Approximation and Solar-Induced Gravitational Waves from Dark Photon Dark Matter"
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
    "citation_title": "Lepton flavor of four-fermion operator and fermion portal dark matter"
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
    "citation_title": "Muon $(g-2)$, long-range muon spin force, and neutrino oscillations"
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
    "citation_title": "Enhanced monochromatic photon emission from millicharged co-interacting dark matter"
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
    "citation_title": "Long-lived searches of vectorlike lepton and its accompanying scalar at colliders"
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
    "citation_title": "Constraining ultralight dark matter through an accelerated resonant search"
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
    "citation_title": "Amplifying nonresonant production of dark sector particles in scattering dominance regime"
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
    "citation_title": "Dark matter search with a resonantly-coupled hybrid spin system"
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
    "citation_title": "The ALP explanation to muon $(g-2)$ and its test at future Tera-$Z$ and Higgs factories"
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
    "citation_title": "Heavy long-lived coannihilation partner from inelastic Dark Matter model and its signatures at the LHC"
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
    "citation_title": "A $\\nu$ scalar in the early universe and $(g-2)_{\\mu}$"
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
    "citation_title": "Searching for lepton portal dark matter with colliders and gravitational waves"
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
    "citation_title": "Challenges for a QCD Axion at the 10 MeV Scale"
  }
]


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
