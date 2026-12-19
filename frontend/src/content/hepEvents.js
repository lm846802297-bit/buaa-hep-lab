// Dates are local to each host. Only add facts confirmed on the organizer's page.
const firstEditionVerifiedOn = '2026-11-30'

export const hepEventSources = [
  { label: '中科院高能所 Indico 会议区', url: 'https://indico.ihep.ac.cn/category/208/' },
  { label: '中科院高能所夏令营与暑期学校', url: 'https://www.ihep.cas.cn/edu/bks/xly/' },
  { label: '中科院理论物理所学术报告', url: 'https://itp.cas.cn/kxyj/xshd/' },
  { label: '北大高能物理研究中心学术活动', url: 'https://rchep.pku.edu.cn/xshd.htm' },
  { label: '北大 KIAA 学术报告', url: 'https://kiaa.pku.edu.cn/Activities/KIAA_DoA_Seminar.htm' },
  { label: 'TUM/MPP 对撞机唯象学报告', url: 'https://indico.mpp.mpg.de/category/168/' },
  { label: 'CERN 学术活动', url: 'https://home.cern/upcoming-events/' },
  { label: 'CERN 粒子物理培训学校一览', url: 'https://training-panel.web.cern.ch/upcoming-schools/' },
  { label: 'Les Houches 学校和研讨会', url: 'https://www.houches-school-physics.com/program/program-2027/' },
]

export const hepEvents = [
  {
    "id": "fcc-week-2027",
    "name": "FCC Week 2027",
    "type": "conference",
    "region": "international",
    "city": "西班牙马德里 · Hotel Riu Plaza España",
    "format": "hybrid",
    "start": "2027-04-12",
    "end": "2027-04-16",
    "localStart": "08:30",
    "timeZone": "Europe/Madrid",
    "platform": "线上参会须单独登记，见主办方注册页",
    "topics": [
      "未来对撞机",
      "探测器",
      "加速器"
    ],
    "url": "https://indico.cern.ch/event/1711557/overview",
    "deadlines": [
      {
        "kind": "registration",
        "date": "2027-03-31",
        "url": "https://indico.cern.ch/event/1711557/registrations/"
      }
    ],
    "fundingNote": "3 月 31 日截止针对线下注册；线上登记为独立表单。",
    "checkedOn": "2026-12-17"
  },
  {
    "id": "chipp-winter-school-2027",
    "name": "CHIPP Winter School of Particle Physics 2027",
    "type": "school",
    "region": "international",
    "city": "瑞士格施塔德 · GolfHotel",
    "format": "onsite",
    "start": "2027-01-17",
    "end": "2027-01-22",
    "localStart": "18:00",
    "timeZone": "Europe/Zurich",
    "topics": [
      "粒子物理",
      "对撞机"
    ],
    "url": "https://indico.cern.ch/event/1715884/",
    "checkedOn": "2026-12-17"
  },
  {
    "id": "ibs-qcd-eic-lectures-2026",
    "name": "Lecture Series on QCD and EIC Physics",
    "type": "talk",
    "region": "international",
    "city": "韩国首尔 · 首尔大学天文物理系",
    "format": "hybrid",
    "start": "2026-12-14",
    "end": "2026-12-17",
    "localStart": "12:30",
    "timeZone": "Asia/Seoul",
    "speaker": "Chueng-Ryong Ji",
    "platform": "Zoom；须提前注册，注册已截止。首尔时间 12 月 14 日 12:30、15 日及 17 日 16:00。",
    "topics": [
      "QCD",
      "EIC",
      "强子物理"
    ],
    "url": "https://indico.ibs.re.kr/event/1435/",
    "deadlines": [
      {
        "kind": "registration",
        "date": "2026-12-07",
        "url": "https://indico.ibs.re.kr/event/1435/registrations/323/"
      }
    ],
    "checkedOn": "2026-12-14"
  },
  {
    "id": "ias-irrational-cft-2026",
    "name": "Irrational Conformal Field Theory as a Noncommutative Space",
    "type": "talk",
    "region": "international",
    "city": "美国普林斯顿 · IAS Bloomberg Lecture Hall",
    "format": "hybrid",
    "start": "2026-12-14",
    "end": "2026-12-14",
    "localStart": "14:30",
    "timeZone": "America/New_York",
    "speaker": "Dalimil Mazac",
    "platform": "活动已结束；主办方页面提供录像。",
    "topics": [
      "量子场论",
      "共形场论"
    ],
    "url": "https://www.ias.edu/video/irrational-conformal-field-theory-noncommutative-space",
    "checkedOn": "2026-12-14"
  },
  {
    "id": "les-houches-worldlines-qft-2027",
    "name": "Worldlines and Path Integrals in Quantum Field Theory: Wavefunctions, Particles and Fields",
    "type": "workshop",
    "region": "international",
    "city": "法国莱苏什 · École de Physique des Houches",
    "format": "onsite",
    "start": "2027-03-22",
    "end": "2027-04-02",
    "timeZone": "Europe/Paris",
    "topics": [
      "量子场论",
      "路径积分"
    ],
    "url": "https://www.houches-school-physics.com/program/program-2027/worldlines-and-path-integrals-in-quantum-field-theory-wavefunctions-particles-and-fields-1806932.kjsp?RH=1773398412117",
    "checkedOn": "2026-12-14"
  },
  {
    "id": "drd3-solid-state-detectors-2026",
    "name": "6th DRD3 Week on Solid State Detectors R&D",
    "type": "workshop",
    "region": "international",
    "city": "瑞士日内瓦 · CERN",
    "format": "hybrid",
    "start": "2026-12-14",
    "end": "2026-12-18",
    "localStart": "13:00",
    "timeZone": "Europe/Zurich",
    "platform": "Zoom（线上免费，须注册；以主办方公告为准）",
    "topics": [
      "半导体探测器",
      "粒子物理实验"
    ],
    "url": "https://indico.cern.ch/event/1646883/",
    "checkedOn": "2026-12-10"
  },
  {
    "id": "cosmofondue-2027",
    "name": "CosmoFONDUE 2027",
    "type": "workshop",
    "region": "international",
    "city": "瑞士日内瓦 · CERN Council Chamber（503/1-001）",
    "format": "hybrid",
    "start": "2027-01-25",
    "end": "2027-01-29",
    "timeZone": "Europe/Zurich",
    "platform": "可申请线上参加，须主办方审核",
    "topics": [
      "中微子",
      "粒子宇宙学",
      "引力波"
    ],
    "url": "https://indico.cern.ch/event/1638385/registrations/125018/",
    "deadlines": [
      {
        "kind": "abstract",
        "date": "2026-11-01",
        "url": "https://indico.cern.ch/event/1638385/abstracts/"
      }
    ],
    "checkedOn": "2026-12-10"
  },
  {
    "id": "gradient-flow-qcd-2027",
    "name": "Gradient Flow in QCD and Strongly Coupled Field Theories",
    "type": "workshop",
    "region": "mainland",
    "city": "中国武汉 · 华中师范大学粒子物理研究所中部中心主办",
    "format": "onsite",
    "start": "2027-03-02",
    "end": "2027-03-05",
    "localStart": "10:00",
    "timeZone": "Asia/Shanghai",
    "topics": [
      "格点 QCD",
      "强耦合场论",
      "核理论"
    ],
    "url": "https://indico.ihep.ac.cn/event/30090/",
    "checkedOn": "2026-12-10"
  },
  {
    "id": "ictp-pujolas-hecap-2026",
    "name": "HECAP Seminar by Oriol Pujolàs（题目待公布）",
    "type": "talk",
    "region": "international",
    "city": "意大利的里雅斯特 · ICTP Leonardo Building, Euler Lecture Hall",
    "format": "hybrid",
    "start": "2026-12-08",
    "end": "2026-12-08",
    "localStart": "16:00",
    "timeZone": "Europe/Rome",
    "speaker": "Oriol Pujolàs（IFAE）",
    "platform": "Zoom（参会方式见主办方公告）",
    "topics": [
      "高能物理",
      "宇宙学",
      "粒子天体物理"
    ],
    "url": "https://indico.ictp.it/event/11509/",
    "checkedOn": "2026-12-07"
  },
  {
    "id": "bonn-quantum-cosmological-signals-2026",
    "name": "Quantum sensing of cosmological signals",
    "type": "talk",
    "region": "international",
    "city": "德国波恩 · Kreuzbergweg 24/0.052（FTD）",
    "format": "hybrid",
    "start": "2026-12-10",
    "end": "2026-12-10",
    "localStart": "10:00",
    "timeZone": "Europe/Berlin",
    "speaker": "Takis Kontos（CNRS）",
    "platform": "Zoom（参会方式见主办方公告）",
    "topics": [
      "轴子暗物质",
      "量子传感",
      "宇宙学"
    ],
    "url": "https://indico.hiskp.uni-bonn.de/event/1884/",
    "checkedOn": "2026-12-07"
  },
  {
    "id": "mepa-2026",
    "name": "Workshop on Multi-front Exotic phenomena in Particle and Astrophysics (MEPA 2026)",
    "type": "workshop",
    "region": "mainland",
    "city": "中国深圳 · 香港中文大学（深圳） Conference Complex II 401",
    "format": "onsite",
    "start": "2026-12-11",
    "end": "2026-12-14",
    "localStart": "15:00",
    "timeZone": "Asia/Shanghai",
    "topics": [
      "暗物质",
      "中微子",
      "引力波",
      "微电荷粒子"
    ],
    "url": "https://indico.ihep.ac.cn/event/30088/",
    "deadlines": [
      {
        "kind": "registration",
        "date": "2026-11-30",
        "url": "https://indico.ihep.ac.cn/event/30088/registrations/2881/"
      },
      {
        "kind": "abstract",
        "date": "2026-11-30",
        "url": "https://indico.ihep.ac.cn/event/30088/abstracts/"
      }
    ],
    "checkedOn": "2026-12-07"
  },
  {
    "id": "tdli-inpac-winter-school-2027",
    "name": "Joint TDLI & INPAC Winter School in Particle Physics 2027",
    "type": "school",
    "region": "mainland",
    "city": "中国上海 · 李政道研究所",
    "format": "onsite",
    "start": "2027-01-20",
    "end": "2027-01-24",
    "localStart": "08:00",
    "timeZone": "Asia/Shanghai",
    "topics": [
      "粒子物理",
      "暗物质",
      "中微子",
      "对撞机",
      "缪子"
    ],
    "url": "https://indico-tdli.sjtu.edu.cn/event/5438/overview",
    "deadlines": [
      {
        "kind": "application",
        "date": "2026-12-25",
        "url": "https://indico-tdli.sjtu.edu.cn/event/5438/registrations/227/"
      }
    ],
    "fundingNote": "面向已有 2–3 年大学物理教育的学生；录取者获住宿和往返交通报销，交通上限 1000 元。",
    "checkedOn": "2026-12-07"
  },
  {
    "id": "eic-china-2027",
    "name": "第二届中国电子离子对撞机相关物理年会",
    "type": "conference",
    "region": "mainland",
    "city": "中国广州 · 黄埔君澜酒店",
    "format": "onsite",
    "start": "2027-04-09",
    "end": "2027-04-12",
    "localStart": "09:00",
    "timeZone": "Asia/Shanghai",
    "topics": [
      "电子离子对撞机",
      "QCD",
      "强子结构",
      "BSM"
    ],
    "url": "https://indico.ihep.ac.cn/event/31143/",
    "fundingNote": "线上注册已关闭；主办方公告 4 月 9 日可现场注册，学生 1000 元、教职人员及博后 2000 元。",
    "checkedOn": "2026-12-07"
  },
  {
    "id": "upc-qingdao-2027",
    "name": "第四届超周边碰撞物理研讨会",
    "type": "workshop",
    "region": "mainland",
    "city": "中国青岛",
    "format": "onsite",
    "start": "2027-04-16",
    "end": "2027-04-19",
    "localStart": "14:00",
    "timeZone": "Asia/Shanghai",
    "topics": [
      "超周边碰撞",
      "重离子",
      "QCD",
      "强场量子电动力学"
    ],
    "url": "https://indico.ihep.ac.cn/event/30778/",
    "deadlines": [
      {
        "kind": "registration",
        "date": "2026-11-25",
        "url": "https://indico.ihep.ac.cn/event/30778/registrations/2921/"
      }
    ],
    "checkedOn": "2026-12-07"
  },
  {
    id: 'pku-kiaa-fuzzy-dark-matter-dwarfs-2026',
    name: 'Exploring Fuzzy Dark Matter with Dwarf Galaxy Observations',
    type: 'talk',
    region: 'mainland',
    venueCity: 'beijing',
    city: '中国北京 · 北大 KIAA Shu Qi Meeting Room',
    format: 'onsite',
    start: '2026-12-07',
    end: '2026-12-07',
    localStart: '15:30',
    timeZone: 'Asia/Shanghai',
    speaker: 'Yu-Ming Yang（IHEP）',
    topics: ['暗物质', '矮星系', '动力学加热', 'Nube'],
    url: 'https://kiaa.pku.edu.cn/info/1025/12572.htm',
    checkedOn: '2026-12-04',
  },
  {
    id: "pku-lhcb-symmetry-tests-2026",
    name: "From Symmetries to Asymmetries: Testing Fundamental Physics at LHCb",
    type: "talk",
    region: "mainland",
    venueCity: "beijing",
    city: "中国北京 · 北京大学高能物理中心 B105",
    format: "hybrid",
    start: "2026-12-04",
    end: "2026-12-04",
    localStart: "10:00",
    timeZone: "Asia/Shanghai",
    speaker: "尹航",
    platform: "腾讯会议",
    topics: ["味物理","电弱精密物理","LHCb"],
    url: "https://indico.ihep.ac.cn/event/31432/",
    checkedOn: "2026-12-04",
  },
  {
    id: "pku-pinn-generative-models-2026",
    name: "物理信息神经网络与生成模型在高能物理中的应用",
    type: "talk",
    region: "mainland",
    venueCity: "beijing",
    city: "中国北京 · 北京大学高能物理中心 B105",
    format: "onsite",
    start: "2026-12-08",
    end: "2026-12-08",
    localStart: "10:30",
    timeZone: "Asia/Shanghai",
    speaker: "庞龙刚",
    topics: ["AI for HEP","科学计算"],
    url: "https://indico.ihep.ac.cn/event/31596/",
    checkedOn: "2026-12-04",
  },
  {
    id: "pku-onshell-gravitational-waveforms-2026",
    name: "On-shell Approaches for Gravitational Wave Physics: waveform and asymptotic metric",
    type: "talk",
    region: "mainland",
    venueCity: "beijing",
    city: "中国北京 · 北京大学高能物理中心 B105",
    format: "onsite",
    start: "2026-12-09",
    end: "2026-12-09",
    localStart: "10:30",
    timeZone: "Asia/Shanghai",
    speaker: "滕飞",
    topics: ["散射振幅","引力波","费曼积分"],
    url: "https://indico.ihep.ac.cn/event/31595/",
    checkedOn: "2026-12-04",
  },
  {
    id: "ihep-string-bootstrap-2026",
    name: "String bootstrap: How unique are string amplitudes?",
    type: "talk",
    region: "mainland",
    venueCity: "beijing",
    city: "中国北京 · 中科院高能所图书馆楼 319",
    format: "onsite",
    start: "2026-12-09",
    end: "2026-12-09",
    localStart: "15:00",
    timeZone: "Asia/Shanghai",
    speaker: "周双勇",
    topics: ["散射振幅","弦论","S 矩阵自举"],
    url: "https://indico.ihep.ac.cn/event/31110/",
    checkedOn: "2026-12-04",
  },
  {
    id: 'ihep-dark-freezeout-2026',
    name: 'A New Paradigm for Dark Matter Freeze-Out and Its Consequences',
    type: 'talk',
    region: 'mainland',
    format: 'online',
    start: '2026-12-03',
    end: '2026-12-03',
    localStart: '14:00',
    timeZone: 'Asia/Shanghai',
    speaker: '储晓勇',
    platform: '腾讯会议',
    topics: ['暗物质', '粒子宇宙学'],
    url: 'https://indico.ihep.ac.cn/event/31636/',
    checkedOn: '2026-12-03',
  },
  {
    id: 'cern-bsm-low-lumi-2026',
    name: 'New Opportunities for BSM Physics at Low Luminosity',
    type: 'workshop',
    region: 'international',
    city: '瑞士日内瓦 · CERN',
    format: 'hybrid',
    start: '2026-12-04',
    end: '2026-12-04',
    localStart: '09:00',
    timeZone: 'Europe/Zurich',
    platform: 'Zoom（参会条件见官方公告；最后一节仅限 ALICE）',
    topics: ['BSM', '对撞机', '长寿命粒子'],
    url: 'https://indico.cern.ch/event/1753135/overview',
    checkedOn: '2026-12-03',
  },
  {
    id: 'luojia-hep-2026',
    name: '2026 珞珈高能研讨会',
    type: 'workshop',
    region: 'mainland',
    city: '中国武汉 · 武汉大学物理科学与技术学院 D505',
    format: 'onsite',
    start: '2026-12-04',
    end: '2026-12-06',
    topics: ['QCD', '中微子', '希格斯', '暗物质'],
    url: 'https://indico.ihep.ac.cn/event/31401/overview',
    deadlines: [{ kind: 'registration', date: '2026-11-30', url: 'https://indico.ihep.ac.cn/event/31401/registrations/2990/' }],
    fundingNote: '12 月 4 日报到；主办方公布研究生免注册费。',
    checkedOn: '2026-12-03',
  },
  {
    id: 'itp-higgs-scalars-2026',
    name: 'The Emergence of New Higgs-like Scalars at the LHC',
    type: 'talk',
    region: 'mainland',
    venueCity: 'beijing',
    city: '中国北京 · 中科院理论物理所南楼 6420',
    format: 'onsite',
    start: '2026-12-17',
    end: '2026-12-17',
    localStart: '10:00',
    timeZone: 'Asia/Shanghai',
    speaker: 'Bruce Mellado',
    topics: ['希格斯', 'BSM', '对撞机唯象'],
    url: 'https://itp.cas.cn/kxyj/xshd/xsbg/202612/t20261201_8318390.html',
    checkedOn: '2026-12-03',
  },
  {
    id: 'fcc-ee-het-2027',
    name: 'FCC-ee Higgs, Electroweak and Top Workshop',
    type: 'workshop',
    region: 'international',
    city: '瑞士日内瓦 · CERN',
    format: 'onsite',
    start: '2027-01-25',
    end: '2027-01-29',
    localStart: '08:00',
    timeZone: 'Europe/Zurich',
    topics: ['希格斯', '电弱精密物理', '顶夸克', '对撞机'],
    url: 'https://indico.cern.ch/event/1741347/',
    deadlines: [{ kind: 'abstract', date: '2026-12-04', url: 'https://indico.cern.ch/event/1741347/abstracts/' }],
    checkedOn: '2026-12-03',
  },
  {
    id: 'lhcp-2027',
    name: '15th Large Hadron Collider Physics Conference (LHCP2027)',
    type: 'conference',
    region: 'international',
    city: '加拿大温哥华',
    format: 'onsite',
    start: '2027-05-31',
    end: '2027-06-04',
    topics: ['LHC', '对撞机', '唯象学', '粒子物理实验'],
    url: 'https://indico.cern.ch/event/1689315/',
    checkedOn: '2026-12-03',
  },
  {
    id: 'expanding-horizons-2027',
    name: 'Expanding our Horizons, Second Edition',
    type: 'school',
    region: 'international',
    city: '瑞士日内瓦 · CERN',
    format: 'onsite',
    start: '2027-07-21',
    end: '2027-07-30',
    topics: ['对撞机', 'FCC-ee', 'EIC', '加速器与探测器'],
    url: 'https://indico.cern.ch/event/1756580/overview',
    checkedOn: '2026-12-03',
  },
  {
    id: 'pku-muon-scattering-2026', name: '第二届高能缪子散射物理研讨会', type: 'workshop',
    region: 'mainland', venueCity: 'beijing', city: '中国北京 · 北京大学物理学院', format: 'onsite',
    start: '2026-12-04', end: '2026-12-06', topics: ['缪子物理', '散射', '对撞机'],
    url: 'https://indico.ihep.ac.cn/event/30837/',
    deadlines: [{ kind: 'registration', date: '2026-11-07', url: 'https://indico.ihep.ac.cn/event/30837/' }],
  },
  {
    id: 'itp-kajino-2026', name: 'Solving the Mysteries in Element Genesis: From the Big-Bang to Stellar Explosions',
    type: 'talk', region: 'mainland', venueCity: 'beijing', city: '中国北京 · 中科院理论物理所北楼 322', format: 'onsite',
    start: '2026-12-09', end: '2026-12-09', localStart: '16:00', timeZone: 'Asia/Shanghai', speaker: 'Taka Kajino',
    topics: ['核天体物理', '早期宇宙'], url: 'https://itp.cas.cn/kxyj/xshd/xsbg/202611/t20261109_8307121.html', checkedOn: '2026-12-07',
  },
  {
    id: 'kiaa-neutron-stars-2026', name: 'Oscillations and Instabilities of Neutron Stars: From Dynamical Tides to Rapid Rotation',
    type: 'talk', region: 'mainland', venueCity: 'beijing', city: '中国北京 · 北大 KIAA Shu Qi 会议室', format: 'onsite',
    start: '2026-12-22', end: '2026-12-22', localStart: '15:30', timeZone: 'Asia/Shanghai', speaker: 'Yong Gao',
    topics: ['中子星', '致密物质', '引力波'], url: 'https://kiaa.pku.edu.cn/info/1025/12512.htm',
  },
  {
    id: 'kiaa-gravity-eft-2026', name: 'Metric reconstruction as a solver for black holes in Effective Field Theory extensions of Einstein’s relativity',
    type: 'talk', region: 'mainland', venueCity: 'beijing', city: '中国北京 · 北大 KIAA Shu Qi 会议室', format: 'onsite',
    start: '2026-12-31', end: '2026-12-31', localStart: '10:30', timeZone: 'Asia/Shanghai', speaker: 'Jierui Hu',
    topics: ['有效场论', '引力', '黑洞'], url: 'https://kiaa.pku.edu.cn/info/1025/12362.htm',
  },
  {
    id: 'universe-plus-duhr-2026', name: 'Feynman integrals and Lie algebras', type: 'talk',
    region: 'international', format: 'online', start: '2026-12-02', end: '2026-12-02',
    localStart: '16:00', timeZone: 'Europe/Berlin', speaker: 'Claude Duhr', platform: 'UNIVERSE+ 系列（经主办方注册）',
    topics: ['费曼积分', '散射振幅', '数学物理'], url: 'https://indico.mpp.mpg.de/event/12316/',
  },
  {
    id: 'tum-mpp-zhang-2026', name: 'Feynman Integrals Meet Second-Order Partial Differential Equations',
    type: 'talk', region: 'international', city: '德国加兴 · 慕尼黑工业大学物理系', format: 'onsite',
    start: '2026-12-08', end: '2026-12-08', localStart: '10:45', timeZone: 'Europe/Berlin', speaker: 'Hantian Zhang',
    topics: ['费曼积分', '散射振幅', '对撞机唯象'], url: 'https://indico.mpp.mpg.de/event/12302/',
  },
  {
    id: 'cap-2026', name: 'Cosmo–Astro–Particle Symposium (CAP 2026)', type: 'workshop',
    region: 'mainland', venueCity: 'beijing', city: '中国北京 · 春晖园', format: 'onsite',
    start: '2026-12-17', end: '2026-12-21', topics: ['暗物质', 'BSM', '对撞机唯象', '粒子宇宙学'],
    url: 'https://indico.ihep.ac.cn/event/31247/',
    checkedOn: '2026-12-04',
    deadlines: [
      { kind: 'registration', date: '2026-12-05', url: 'https://indico.ihep.ac.cn/event/31247/registrations/2976/' },
      { kind: 'abstract', date: '2026-12-05', url: 'https://indico.ihep.ac.cn/event/31247/abstracts/' },
    ],
  },
  {
    id: 'higgs-potential-2026', name: '希格斯势 2026：探索粒子物理与早期宇宙中的对称性破缺', type: 'workshop',
    region: 'mainland', venueCity: 'beijing', city: '中国北京', format: 'onsite',
    start: '2026-12-18', end: '2026-12-22', topics: ['希格斯', '电弱对称性破缺', '粒子宇宙学'],
    url: 'https://indico.ihep.ac.cn/event/29309/',
  },
  {
    id: 'pearl-river-2026', name: '2026 珠江理论物理冬季学校', type: 'school', region: 'mainland', city: '中国广州',
    start: '2026-12-06', end: '2026-12-11', topics: ['粒子物理', '核物理', '机器学习'],
    url: 'https://indico.ihep.ac.cn/event/31307/',
    deadlines: [{ kind: 'application', date: '2026-11-21', url: 'https://indico.ihep.ac.cn/event/31307/registrations/2984/' }],
  },
  {
    id: 'hfcpv-2026', name: '第二十三届全国重味物理和 CP 破坏研讨会', type: 'workshop', region: 'mainland', city: '中国广州',
    start: '2026-12-11', end: '2026-12-15', topics: ['唯象学', '味物理', 'QCD', 'BSM'],
    url: 'https://indico.ihep.ac.cn/event/30552/overview',
  },
  {
    id: 'haikou-ai-qc-2026', name: '高能物理人工智能与量子计算冬季学校', type: 'school', region: 'mainland', city: '中国海口',
    start: '2026-12-27', end: '2027-01-06', topics: ['高能物理', '机器学习', '量子计算'],
    url: 'https://indico.ihep.ac.cn/event/31088/',
    deadlines: [{ kind: 'registration', date: '2026-12-10', url: 'https://indico.ihep.ac.cn/event/31088/registrations/2982/' }],
  },
  {
    id: 'hkust-ias-fp-2027', name: 'HKUST IAS Program on Fundamental Physics 2027',
    type: 'conference', region: 'hmt', city: '中国香港', start: '2027-01-18', end: '2027-01-22',
    topics: ['唯象学', 'BSM', '中微子', '对撞机', '宇宙学'],
    url: 'https://indico.global/event/18670/',
    checkedOn: '2026-12-03',
    deadlines: [
      { kind: 'registration', date: '2026-12-31', url: 'https://indico.global/event/18670/registrations/4509/' },
      { kind: 'abstract', date: '2026-12-31', url: 'https://indico.global/event/18670/abstracts/' },
    ],
  },
  {
    id: 'ihep-mhenp-2027', name: '第二十一届全国中高能核物理大会暨第十五届全国中高能核物理专题研讨会',
    type: 'conference', region: 'mainland', city: '中国武汉', start: '2027-04-23', end: '2027-04-27',
    topics: ['中高能核物理', '强子物理'],
    url: 'https://indico.ihep.ac.cn/event/29356/',
  },
  {
    id: 'pre-susy-2027', name: 'Pre-SUSY School 2027', type: 'school', region: 'international', city: '韩国大田',
    start: '2027-05-25', end: '2027-05-29', topics: ['SUSY', 'BSM'],
    url: 'https://indico.ibs.re.kr/event/1302/',
    format: 'onsite', localStart: '09:00', timeZone: 'Asia/Seoul',
    deadlines: [{"kind":"application","date":"2027-03-12","url":"https://indico.ibs.re.kr/event/1302/page/750-registration"}],
    fundingNote: "韩国时间 3 月 12 日 23:59 学生申请截止，3 月 19 日 23:59 推荐截止。学校免费；申请时可申请住宿，获录取且申请住宿者在学校期间可免费合住双人间。",
    checkedOn: '2026-12-17',
  },
  {
    id: 'susy-2027', name: 'SUSY 2027', type: 'conference', region: 'international', city: '韩国大田',
    start: '2027-05-31', end: '2027-06-04', topics: ['唯象学', 'SUSY', 'BSM'],
    url: 'https://indico.ibs.re.kr/event/1301/',
    format: 'onsite', localStart: '09:00', timeZone: 'Asia/Seoul',
    deadlines: [{"kind":"abstract","date":"2027-03-12","url":"https://indico.ibs.re.kr/event/1301/page/755-abstracts"}],
    fundingNote: "摘要于 1 月 11 日开放，3 月 12 日韩国时间 23:59 截止。会议注册与学校申请分开。",
    checkedOn: '2026-12-17',
  },
  {
    id: 'phystev-2027', name: 'PhysTeV 2027: High-Energy Physics Whispers at Low Energies',
    type: 'workshop', region: 'international', city: '法国莱苏什', start: '2027-06-14', end: '2027-07-02',
    topics: ['唯象学', '对撞机', '味物理', '暗物质', 'BSM'],
    url: 'https://www.houches-school-physics.com/program/program-2027/physics-of-the-tev-scale-and-beyond-the-standard-model-phystev-high-energy-physics-whispers-at-low-energies--1782599.kjsp',
  },
  {
    id: 'mcnet-2027', name: 'MCnet Summer School 2027', type: 'school', region: 'international', city: '意大利佛罗伦萨',
    start: '2027-07-04', end: '2027-07-09', topics: ['唯象学', '对撞机', '蒙特卡洛'],
    url: 'https://indico.cern.ch/event/1711979/overview',
  },
  {
    id: 'undark-2027', name: '3rd UNDARK School: Galactic probes of dark matter and fundamental physics',
    type: 'school', region: 'international', city: '德国汉堡（DESY）', start: '2027-03-15', end: '2027-03-19',
    topics: ['唯象学', '暗物质', '粒子天体物理'],
    url: 'https://indico.cern.ch/event/1731798/',
    fundingNote: '主办方公布免学费；差旅资助视经费而定。',
  },
].map(event => ({ checkedOn: firstEditionVerifiedOn, ...event }))

export const hepEventTypes = { conference: '会议', workshop: '研讨会', talk: '学术报告 / 讲座', school: '学校 / 暑期学校' }
export const hepEventRegions = { mainland: '中国内地', hmt: '港澳台', international: '国外' }
export const hepEventFormats = { onsite: '有线下场地', online: '线上', hybrid: '线上和线下' }
export const hepDeadlineTypes = { registration: '注册', application: '申请', abstract: '摘要' }

export function selectHepEvents(events, { today, region = '', type = '', format = '', search = '' }) {
  const query = search.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return events.filter(event => {
    const regionMatches = !region || (region === 'beijing' ? event.venueCity === 'beijing' : event.region === region)
    if (event.end < today || !regionMatches || (type && event.type !== type)) return false
    if (format === 'online' && !['online', 'hybrid'].includes(event.format)) return false
    const searchable = [event.name, event.city, event.speaker, event.platform, hepEventFormats[event.format], hepEventTypes[event.type], hepEventRegions[event.region], ...event.topics].join(' ').toLowerCase()
    return query.every(token => searchable.includes(token))
  }).sort((a, b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name))
}
