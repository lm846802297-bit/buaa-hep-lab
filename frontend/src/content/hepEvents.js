// Dates are local to each host. Only add facts confirmed on the organizer's page.
const firstEditionVerifiedOn = '2026-11-30'

export const hepEventSources = [
  { label: '中科院高能所 Indico 会议区', url: 'https://indico.ihep.ac.cn/category/208/' },
  { label: '中科院高能所夏令营与暑期学校', url: 'https://www.ihep.cas.cn/edu/bks/xly/' },
  { label: 'CERN 学术活动', url: 'https://home.cern/upcoming-events/' },
  { label: 'CERN 粒子物理培训学校一览', url: 'https://training-panel.web.cern.ch/upcoming-schools/' },
  { label: 'Les Houches 学校和研讨会', url: 'https://www.houches-school-physics.com/program/program-2027/' },
]

export const hepEvents = [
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
    deadlines: [{ kind: 'registration', date: '2026-12-31', url: 'https://indico.global/event/18670/registrations/4509/' }],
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
  },
  {
    id: 'susy-2027', name: 'SUSY 2027', type: 'conference', region: 'international', city: '韩国大田',
    start: '2027-05-31', end: '2027-06-04', topics: ['唯象学', 'SUSY', 'BSM'],
    url: 'https://indico.ibs.re.kr/event/1301/',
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

export const hepEventTypes = { conference: '会议', workshop: '研讨会', school: '学校 / 暑期学校' }
export const hepEventRegions = { mainland: '中国内地', hmt: '港澳台', international: '国外' }
export const hepDeadlineTypes = { registration: '注册', application: '申请', abstract: '摘要' }

export function selectHepEvents(events, { today, region = '', type = '', search = '' }) {
  const query = search.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return events.filter(event => {
    if (event.end < today || (region && event.region !== region) || (type && event.type !== type)) return false
    const searchable = [event.name, event.city, hepEventTypes[event.type], hepEventRegions[event.region], ...event.topics].join(' ').toLowerCase()
    return query.every(token => searchable.includes(token))
  }).sort((a, b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name))
}
