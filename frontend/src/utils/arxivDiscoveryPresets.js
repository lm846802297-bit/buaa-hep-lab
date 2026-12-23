import { libraryLatexEu, libraryPaperLatexEu } from './libraryExport.js'
export const ARXIV_DIRECTION_PRESETS = [
  {
    id: 'dark_matter',
    label: '暗物质物理',
    label_en: 'Dark Matter',
    description: 'WIMP、轴子/类轴子、暗光子、直接/间接探测与冻结机制',
    categories: ['hep-ph', 'astro-ph.CO', 'astro-ph.HE'],
    keywords: ['dark matter', 'wimp', 'axion', 'dark photon', 'direct detection', 'relic density', 'freeze-in', 'ultralight dark'],
  },
  {
    id: 'neutrino',
    label: '中微子物理',
    label_en: 'Neutrino Physics',
    description: '跷跷板机制、中微子振荡、轻子生成、无中微子双贝塔衰变与惰性中微子',
    categories: ['hep-ph', 'hep-ex', 'nucl-th'],
    keywords: ['neutrino', 'seesaw', 'leptogenesis', 'majorana', 'sterile neutrino', 'oscillation', 'double beta'],
  },
  {
    id: 'collider_higgs',
    label: '对撞机与希格斯',
    label_en: 'Collider & Higgs',
    description: 'LHC/未来对撞机、希格斯自耦合、喷注物理、顶夸克与超标准模型搜寻',
    categories: ['hep-ph', 'hep-ex'],
    keywords: ['higgs', 'lhc', 'collider', 'jet', 'top quark', 'diboson', 'bsm', 'long-lived particle'],
  },
  {
    id: 'phase_transition_gw',
    label: '宇宙相变与引力波',
    label_en: 'Phase Transitions & GW',
    description: '电弱相变、随机引力波背景、重子生成、拓扑缺陷与宇宙弦',
    categories: ['hep-ph', 'astro-ph.CO', 'gr-qc'],
    keywords: ['phase transition', 'gravitational wave', 'baryogenesis', 'bubble nucleation', 'cosmic string', 'domain wall', 'lisa'],
  },
  {
    id: 'precision_flavor',
    label: '精密检验与味物理',
    label_en: 'Precision & Flavor',
    description: 'SMEFT 有效场论、B 介子反常、μ子 g-2、电偶极矩与轻子味破坏',
    categories: ['hep-ph', 'hep-ex'],
    keywords: ['smeft', 'effective field theory', 'flavor', 'muon g-2', 'b meson', 'electric dipole', 'lepton flavor'],
  },
  {
    id: 'quantum_gravity_theory',
    label: '场论与量子引力',
    label_en: 'QFT & Quantum Gravity',
    description: '散射振幅、黑洞物理、全息对偶、共形场论与沼泽地猜想',
    categories: ['hep-th', 'gr-qc'],
    keywords: ['amplitude', 'black hole', 'holography', 'ads/cft', 'conformal', 'swampland', 'quantum gravity'],
  },
  {
    id: 'cosmology_inflation',
    label: '早期宇宙与暴胀',
    label_en: 'Early Universe & Inflation',
    description: '暴胀模型、原初黑洞、CMB 观测、再加热与暗能量动力学',
    categories: ['astro-ph.CO', 'hep-th', 'gr-qc'],
    keywords: ['inflation', 'primordial black hole', 'cmb', 'reheating', 'dark energy', 'hubble tension'],
  },
  {
    id: 'ml_hep',
    label: 'AI4Physics 与机器学习',
    label_en: 'ML for Physics',
    description: '物理启发神经网络、喷注标记、异常检测、扩散生成与符号回归',
    categories: ['hep-ph', 'hep-ex', 'cs.LG'],
    keywords: ['machine learning', 'neural network', 'transformer', 'diffusion', 'anomaly detection', 'jet tagging', 'normalizing flow'],
  },
]

export const ARXIV_COMMON_CATEGORIES = [
  'hep-ph',
  'hep-ex',
  'hep-th',
  'hep-lat',
  'astro-ph.CO',
  'astro-ph.HE',
  'gr-qc',
  'nucl-th',
  'nucl-ex',
  'quant-ph',
  'cs.LG',
]

const PRESET_MAP = new Map(ARXIV_DIRECTION_PRESETS.map((p) => [p.id, p]))

function textMatchesTerm(haystackLower, term) {
  const needle = String(term || '').toLowerCase().trim()
  if (!needle) return false
  if (needle.length <= 3 && /^[a-z0-9]+$/i.test(needle)) {
    const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i').test(haystackLower)
  }
  return haystackLower.includes(needle)
}

export function resolveEffectiveCategories(prefs = {}) {
  const set = new Set()
  for (const cat of prefs.categories || []) {
    if (typeof cat === 'string' && cat.trim()) set.add(cat.trim())
  }
  for (const dirId of prefs.directions || []) {
    const preset = PRESET_MAP.get(dirId)
    if (!preset) continue
    for (const cat of preset.categories) set.add(cat)
  }
  if (!set.size) {
    set.add('hep-ph')
    set.add('hep-ex')
  }
  return Array.from(set).slice(0, 10)
}

export function scoreDiscoveryPaper(paper, prefs = {}, existingArxivIds = new Set()) {
  const titleLower = String(paper.title || '').toLowerCase()
  const abstractLower = String(paper.abstract || '').toLowerCase()
  const fullLower = `${titleLower} ${abstractLower}`

  for (const excluded of prefs.exclude_keywords || []) {
    if (textMatchesTerm(fullLower, excluded)) return null
  }

  let rawScore = 0
  const matchedDirections = []
  const matchedKeywords = []
  const kwSeen = new Set()
  const matchedCategories = []

  const targetCats = resolveEffectiveCategories(prefs)
  const paperCats = new Set((paper.categories || [paper.primary_category]).filter(Boolean).map((c) => c.toLowerCase()))
  const primaryLower = String(paper.primary_category || '').toLowerCase()

  for (const cat of targetCats) {
    const lower = cat.toLowerCase()
    if (primaryLower === lower) {
      rawScore += 20
      matchedCategories.push(cat)
    } else if (paperCats.has(lower)) {
      rawScore += 10
      matchedCategories.push(cat)
    }
  }

  for (const dirId of prefs.directions || []) {
    const preset = PRESET_MAP.get(dirId)
    if (!preset) continue
    let hits = 0
    for (const kw of preset.keywords) {
      const inTitle = textMatchesTerm(titleLower, kw)
      const inAbs = !inTitle && textMatchesTerm(abstractLower, kw)
      if (inTitle || inAbs) {
        hits += 1
        rawScore += inTitle ? 22 : 10
        const k = kw.toLowerCase()
        if (!kwSeen.has(k)) {
          kwSeen.add(k)
          matchedKeywords.push(kw)
        }
      }
    }
    const catOverlap = preset.categories.some((c) => paperCats.has(c.toLowerCase()))
    if (hits > 0) {
      matchedDirections.push(preset.label)
    } else if (catOverlap && primaryLower === preset.categories[0]?.toLowerCase() && matchedDirections.length < 2) {
      matchedDirections.push(preset.label)
      rawScore += 4
    }
  }

  for (const kw of prefs.keywords || []) {
    const inTitle = textMatchesTerm(titleLower, kw)
    const inAbs = !inTitle && textMatchesTerm(abstractLower, kw)
    if (inTitle || inAbs) {
      rawScore += inTitle ? 32 : 16
      const k = kw.toLowerCase()
      if (!kwSeen.has(k)) {
        kwSeen.add(k)
        matchedKeywords.push(kw)
      }
    }
  }

  const normalizedScore = Math.max(15, Math.min(99, Math.round(20 + (1 - Math.exp(-rawScore / 55)) * 79)))
  const baseKey = String(paper.arxiv_id || '').replace(/^arXiv:/i, '').replace(/v\d+$/i, '').toLowerCase()

  return {
    ...paper,
    match_score: normalizedScore,
    matched_directions: matchedDirections.slice(0, 4),
    matched_keywords: matchedKeywords.slice(0, 6),
    matched_categories: Array.from(new Set(matchedCategories)).slice(0, 4),
    already_in_feed: existingArxivIds.has(baseKey),
  }
}

export const DEMO_DISCOVERY_CANDIDATES = [
  {
    arxiv_id: '2602.04118',
    title: 'Sub-GeV Dark Photon Dark Matter Searches with Quantum-Limited Cryogenic Haloscopes',
    authors: ['Jiahao Chen', 'Lin Wei', 'Marcus Lindner', 'Elena Rossi'],
    abstract: 'We analyze sensitivity projections for ultralight dark photon and axion dark matter direct detection using next-generation cryogenic microwave cavities and quantum-limited amplifiers across the 1–40 GHz band.',
    primary_category: 'hep-ph',
    categories: ['hep-ph', 'astro-ph.CO', 'quant-ph'],
    published_date: '2026-09-19',
    updated_date: '2026-09-19',
    pdf_url: 'https://arxiv.org/pdf/2602.04118.pdf',
    source_url: 'https://arxiv.org/abs/2602.04118',
  },
  {
    arxiv_id: '2602.04082',
    title: 'Stochastic Gravitational Wave Signatures from Strong First-Order Electroweak Phase Transitions',
    authors: ['Yue Zhang', 'Sven Heinemeyer', 'Hao Sun'],
    abstract: 'We perform a two-loop thermal effective potential analysis of singlet-extended Higgs models and compute bubble nucleation rates and stochastic gravitational wave spectra observable at LISA and TianQin.',
    primary_category: 'hep-ph',
    categories: ['hep-ph', 'astro-ph.CO', 'gr-qc'],
    published_date: '2026-09-18',
    updated_date: '2026-09-18',
    pdf_url: 'https://arxiv.org/pdf/2602.04082.pdf',
    source_url: 'https://arxiv.org/abs/2602.04082',
  },
  {
    arxiv_id: '2602.03945',
    title: 'Low-Scale Seesaw Leptogenesis and Neutrinoless Double Beta Decay Correlations',
    authors: ['Mingxuan Liu', 'Takashi Yanagida', 'Sofia Alvarez'],
    abstract: 'We study resonant leptogenesis in minimal type-I seesaw frameworks with GeV-scale Majorana sterile neutrinos, highlighting testable predictions for neutrino oscillation experiments and neutrinoless double beta decay.',
    primary_category: 'hep-ph',
    categories: ['hep-ph', 'hep-ex', 'nucl-th'],
    published_date: '2026-09-18',
    updated_date: '2026-09-18',
    pdf_url: 'https://arxiv.org/pdf/2602.03945.pdf',
    source_url: 'https://arxiv.org/abs/2602.03945',
  },
  {
    arxiv_id: '2602.03810',
    title: 'Probing Higgs Self-Coupling and Top Quark Yukawa Interactions in Di-Higgs Production at the HL-LHC',
    authors: ['Rui Wang', 'Claire Dubois', 'Kenji Sato'],
    abstract: 'Using boosted jet substructure and graph neural network jet tagging, we evaluate the HL-LHC collider sensitivity to anomalous Higgs trilinear couplings and SMEFT dimension-six operators in di-Higgs final states.',
    primary_category: 'hep-ex',
    categories: ['hep-ex', 'hep-ph', 'cs.LG'],
    published_date: '2026-09-17',
    updated_date: '2026-09-17',
    pdf_url: 'https://arxiv.org/pdf/2602.03810.pdf',
    source_url: 'https://arxiv.org/abs/2602.03810',
  },
  {
    arxiv_id: '2602.03704',
    title: 'Global SMEFT Fit to B Meson Anomalies, Muon g-2, and Electric Dipole Moments',
    authors: ['Daniel Weber', 'Qian Li', 'Antonio Pich'],
    abstract: 'We present an updated global effective field theory analysis combining precision electroweak observables, rare B meson flavor transitions, lepton flavor violation bounds, and hadronic electric dipole moments.',
    primary_category: 'hep-ph',
    categories: ['hep-ph', 'hep-ex'],
    published_date: '2026-09-17',
    updated_date: '2026-09-17',
    pdf_url: 'https://arxiv.org/pdf/2602.03704.pdf',
    source_url: 'https://arxiv.org/abs/2602.03704',
  },
  {
    arxiv_id: '2602.03591',
    title: 'Equivariant Transformer Architectures for Unsupervised Anomaly Detection in LHC Jets',
    authors: ['Zihan Zhao', 'Gregor Kasieczka', 'Benjamin Nachman'],
    abstract: 'We introduce a Lorentz-equivariant transformer and diffusion-based anomaly detection framework for model-independent BSM collider searches, achieving substantial improvements in background rejection for fat jets.',
    primary_category: 'cs.LG',
    categories: ['cs.LG', 'hep-ph', 'hep-ex'],
    published_date: '2026-09-16',
    updated_date: '2026-09-16',
    pdf_url: 'https://arxiv.org/pdf/2602.03591.pdf',
    source_url: 'https://arxiv.org/abs/2602.03591',
  },
  {
    arxiv_id: '2602.03420',
    title: 'Primordial Black Hole Dark Matter from Ultra-Slow-Roll Inflation and CMB Constraints',
    authors: ['Kenta Takahashi', 'Hannah Miller', 'Bowen Xu'],
    abstract: 'We investigate scalar-induced gravitational waves and primordial black hole formation in multi-field inflation scenarios, confronting relic density and reheating dynamics against latest CMB and pulsar timing observations.',
    primary_category: 'astro-ph.CO',
    categories: ['astro-ph.CO', 'gr-qc', 'hep-th'],
    published_date: '2026-09-15',
    updated_date: '2026-09-15',
    pdf_url: 'https://arxiv.org/pdf/2602.03420.pdf',
    source_url: 'https://arxiv.org/abs/2602.03420',
  },
  {
    arxiv_id: '2602.03312',
    title: 'On-Shell Scattering Amplitudes, Holography, and Swampland Bounds on Higher-Derivative Gravity',
    authors: ['Nima Farhad', 'Yuki Tanaka', 'Lukas Meyer'],
    abstract: 'We derive positivity and swampland bounds on Wilson coefficients in effective quantum gravity using dispersion relations for four-point scattering amplitudes and AdS/CFT holographic black hole thermodynamics.',
    primary_category: 'hep-th',
    categories: ['hep-th', 'gr-qc'],
    published_date: '2026-09-14',
    updated_date: '2026-09-14',
    pdf_url: 'https://arxiv.org/pdf/2602.03312.pdf',
    source_url: 'https://arxiv.org/abs/2602.03312',
  },
]

export const DEFAULT_ARXIV_INTERESTS = Object.freeze({
  directions: ['dark_matter', 'collider_higgs'],
  categories: ['hep-ph', 'hep-ex', 'astro-ph.CO'],
  keywords: [],
  exclude_keywords: [],
  max_results: 15,
})

function escapeBibtexValue(str) {
  return String(str || '')
    .replace(/\r?\n+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function buildArxivBibtex(paper) {
  const baseId = String(paper?.arxiv_id || '').trim().replace(/^arxiv:/i, '').replace(/v\d+$/i, '')
  const year = String(paper?.published_date || '').slice(0, 4) || String(new Date().getFullYear())
  const authorsList = Array.isArray(paper?.authors) && paper.authors.length
    ? paper.authors.map((a) => escapeBibtexValue(a)).filter(Boolean)
    : ['Unknown Author']
  const firstAuthorLast = (authorsList[0].split(/\s+/).pop() || 'arxiv').replace(/[^a-zA-Z0-9]/g, '') || 'arxiv'
  const idToken = baseId.replace(/[^a-zA-Z0-9]/g, '_') || 'paper'
  const citeKey = `${firstAuthorLast}:${year}_${idToken}`
  const title = escapeBibtexValue(paper?.title || `arXiv:${baseId}`)
  const primaryClass = escapeBibtexValue(paper?.primary_category || 'hep-ph')
  const url = escapeBibtexValue(paper?.source_url || (baseId ? `https://arxiv.org/abs/${baseId}` : ''))

  return [
    `@article{${citeKey},`,
    `  author        = {${authorsList.join(' and ')}},`,
    `  title         = {{${title}}},`,
    `  year          = {${year}},`,
    `  eprint        = {${baseId}},`,
    `  archivePrefix = {arXiv},`,
    `  primaryClass  = {${primaryClass}},`,
    `  url           = {${url}}`,
    `}`,
  ].join('\n')
}

export function buildArxivBibtexCollection(papers) {
  if (!Array.isArray(papers) || !papers.length) return ''
  const entries = papers.filter((p) => p && (p.arxiv_id || p.title)).map((p) => buildArxivBibtex(p))
  if (!entries.length) return ''
  return `% Exported from LabOrbit Personalized arXiv Recommendations (${entries.length} entries)\n\n${entries.join('\n\n')}\n`
}
export function matchesDiscoveryTagFilter(paper, tag) {
  if (!tag || !tag.kind || !tag.value) return true
  if (!paper) return false
  const val = String(tag.value).trim()
  if (!val) return true
  const valLower = val.toLowerCase()

  if (tag.kind === 'direction') {
    const dirs = Array.isArray(paper.matched_directions) ? paper.matched_directions : []
    return dirs.some((d) => String(d).trim().toLowerCase() === valLower)
  }

  if (tag.kind === 'category') {
    const cats = [
      paper.primary_category,
      ...(Array.isArray(paper.categories) ? paper.categories : []),
      ...(Array.isArray(paper.matched_categories) ? paper.matched_categories : []),
    ].filter(Boolean)
    return cats.some((c) => String(c).trim().toLowerCase() === valLower)
  }

  if (tag.kind === 'keyword') {
    const matchedKws = Array.isArray(paper.matched_keywords) ? paper.matched_keywords : []
    if (matchedKws.some((k) => String(k).trim().toLowerCase() === valLower)) return true
    const fullLower = `${paper.title || ''} ${paper.abstract || ''}`.toLowerCase()
    return textMatchesTerm(fullLower, valLower)
  }

  return true
}

export function isWithinRecencyWindow(publishedDate, windowDays, referenceDateMs = Date.now()) {
  const days = Number(windowDays) || 0
  if (days <= 0) return true
  const raw = String(publishedDate || '').trim()
  if (!raw) return false

  let publishedMs = Number.NaN
  const ymd = raw.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (ymd) {
    publishedMs = Date.UTC(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]))
  } else {
    publishedMs = Date.parse(raw)
  }
  if (!Number.isFinite(publishedMs)) return false

  const refMs = Number.isFinite(referenceDateMs) ? referenceDateMs : Date.now()
  // Allow +1 day slack across UTC/EST/UTC+8 arXiv announcement boundaries.
  return (refMs - publishedMs) <= (days * 86400000) && (publishedMs - refMs) <= 86400000
}
const DISCOVERY_CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/
const DISCOVERY_CONTROL_CHAR_GLOBAL_RE = /[\u0000-\u001f\u007f]+/g

function sanitizeDiscoveryHttpUrl(raw) {
  if (typeof raw !== 'string' || DISCOVERY_CONTROL_CHAR_RE.test(raw)) return ''
  const trimmed = raw.trim()
  if (!trimmed) return ''
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : ''
  } catch {
    return ''
  }
}

export function buildInspireSearchUrl(arxivId) {
  if (typeof arxivId !== 'string' && typeof arxivId !== 'number') return ''
  const rawInput = String(arxivId)
  if (DISCOVERY_CONTROL_CHAR_RE.test(rawInput)) return ''
  const raw = rawInput.trim()
  if (!raw || /^(?:doi|url):/i.test(raw)) return ''
  const baseId = raw.replace(/^arxiv:/i, '').replace(/v\d+$/i, '').trim()
  if (!baseId) return ''
  return `https://inspirehep.net/literature?q=${encodeURIComponent(`eprint:${baseId}`)}`
}

const CANONICAL_ARXIV_ID_RE = /^(?:\d{4}\.\d{4,5}|[a-z-]+(?:\.[A-Z]{2})?\/\d{7})$/i

export function buildArxivHtmlUrl(arxivId) {
  if (typeof arxivId !== 'string' && typeof arxivId !== 'number') return ''
  const rawInput = String(arxivId)
  if (DISCOVERY_CONTROL_CHAR_RE.test(rawInput)) return ''
  const raw = rawInput.trim()
  if (!raw || /^(?:doi|url):/i.test(raw)) return ''
  const baseId = raw.replace(/^arxiv:/i, '').replace(/v\d+$/i, '').trim()
  if (!baseId || !CANONICAL_ARXIV_ID_RE.test(baseId)) return ''
  return `https://arxiv.org/html/${baseId}`
}

export function buildAlphaXivUrl(arxivId) {
  if (typeof arxivId !== 'string' && typeof arxivId !== 'number') return ''
  const rawInput = String(arxivId)
  if (DISCOVERY_CONTROL_CHAR_RE.test(rawInput)) return ''
  const raw = rawInput.trim()
  if (!raw || /^(?:doi|url):/i.test(raw)) return ''
  const baseId = raw.replace(/^arxiv:/i, '').replace(/v\d+$/i, '').trim()
  if (!baseId || !CANONICAL_ARXIV_ID_RE.test(baseId)) return ''
  return `https://www.alphaxiv.org/abs/${baseId}`
}

function cleanRisValue(str) {
  return String(str || '').replace(DISCOVERY_CONTROL_CHAR_GLOBAL_RE, ' ').replace(/\s+/g, ' ').trim()
}

export function buildArxivRis(paper) {
  const baseId = String(paper?.arxiv_id || '').trim().replace(/^arxiv:/i, '').replace(/v\d+$/i, '')
  const title = cleanRisValue(paper?.title || (baseId ? `arXiv:${baseId}` : 'Untitled'))
  const authors = Array.isArray(paper?.authors) && paper.authors.length
    ? paper.authors.map((a) => cleanRisValue(a)).filter(Boolean)
    : ['Unknown Author']
  const pubDate = cleanRisValue(paper?.published_date || '')
  const year = pubDate.slice(0, 4) || String(new Date().getFullYear())
  const risDate = /^\d{4}-\d{2}-\d{2}$/.test(pubDate) ? pubDate.replace(/-/g, '/') : year
  const absUrl = sanitizeDiscoveryHttpUrl(paper?.source_url) || (CANONICAL_ARXIV_ID_RE.test(baseId) ? `https://arxiv.org/abs/${baseId}` : '')
  const pdfUrl = sanitizeDiscoveryHttpUrl(paper?.pdf_url) || (CANONICAL_ARXIV_ID_RE.test(baseId) ? `https://arxiv.org/pdf/${baseId}.pdf` : '')
  const abstract = cleanRisValue(paper?.abstract || '')
  const keywords = Array.from(new Set([
    paper?.primary_category,
    ...(Array.isArray(paper?.categories) ? paper.categories : []),
    ...(Array.isArray(paper?.matched_directions) ? paper.matched_directions : []),
    ...(Array.isArray(paper?.matched_keywords) ? paper.matched_keywords : []),
  ].map((k) => cleanRisValue(k)).filter(Boolean)))

  const lines = ['TY  - JOUR', `TI  - ${title}`]
  for (const author of authors) lines.push(`AU  - ${author}`)
  lines.push(`PY  - ${year}`)
  lines.push(`DA  - ${risDate}`)
  lines.push('JO  - arXiv preprint')
  if (baseId) lines.push(`N1  - arXiv:${baseId}`)
  if (abstract) lines.push(`AB  - ${abstract}`)
  if (absUrl) lines.push(`UR  - ${absUrl}`)
  if (pdfUrl) lines.push(`L1  - ${pdfUrl}`)
  for (const kw of keywords) lines.push(`KW  - ${kw}`)
  lines.push('ER  - ')
  return lines.join('\n')
}

export function buildArxivRisCollection(papers) {
  if (!Array.isArray(papers) || !papers.length) return ''
  const entries = papers.filter((p) => p && (p.arxiv_id || p.title)).map((p) => buildArxivRis(p))
  if (!entries.length) return ''
  return `${entries.join('\n\n')}\n`
}

export function buildArxivIdsList(papers) {
  if (!Array.isArray(papers) || !papers.length) return ''
  const seen = new Set()
  const lines = []
  for (const paper of papers) {
    const raw = String(paper?.arxiv_id || '').trim()
    if (!raw || /^(?:doi|url):/i.test(raw)) continue
    const baseId = raw.replace(/^arxiv:/i, '').replace(/v\d+$/i, '').trim()
    if (!baseId || seen.has(baseId.toLowerCase())) continue
    seen.add(baseId.toLowerCase())
    lines.push(`arXiv:${baseId}`)
  }
  return lines.join('\n')
}

export function buildArxivMarkdownDigest(papers, options = {}) {
  if (!Array.isArray(papers) || !papers.length) return ''
  const valid = papers.filter((p) => p && (p.arxiv_id || p.title))
  if (!valid.length) return ''
  const customHeading = typeof options?.heading === 'string' ? cleanRisValue(options.heading) : ''
  const heading = customHeading || `arXiv 推荐文献清单（${valid.length} 篇）`
  const lines = [`# ${heading}`, '']
  valid.forEach((paper, idx) => {
    const baseId = cleanRisValue(paper.arxiv_id || '').replace(/^arxiv:/i, '').replace(/v\d+$/i, '')
    const title = cleanRisValue(escapeBibtexValue(paper.title || `arXiv:${baseId}`))
    const absUrl = sanitizeDiscoveryHttpUrl(paper.source_url) || (CANONICAL_ARXIV_ID_RE.test(baseId) ? `https://arxiv.org/abs/${baseId}` : '')
    const pdfUrl = sanitizeDiscoveryHttpUrl(paper.pdf_url) || (CANONICAL_ARXIV_ID_RE.test(baseId) ? `https://arxiv.org/pdf/${baseId}.pdf` : '')
    const htmlUrl = buildArxivHtmlUrl(baseId)
    const alphaXivUrl = buildAlphaXivUrl(baseId)
    const inspireUrl = buildInspireSearchUrl(baseId)
    const authors = Array.isArray(paper.authors) && paper.authors.length
      ? (paper.authors.length <= 4 ? paper.authors.join(', ') : `${paper.authors.slice(0, 4).join(', ')} et al.`)
      : 'Unknown Author'
    const metaParts = [
      paper.match_score ? `匹配 ${paper.match_score}%` : '',
      paper.primary_category || '',
      baseId ? `arXiv:${baseId}` : '',
      paper.published_date || '',
    ].filter(Boolean)
    const tags = [
      ...(Array.isArray(paper.matched_directions) ? paper.matched_directions : []),
      ...(Array.isArray(paper.matched_keywords) ? paper.matched_keywords.map((k) => `#${k}`) : []),
    ]
    const linkParts = [
      absUrl ? `[arXiv](${absUrl})` : '',
      pdfUrl ? `[PDF](${pdfUrl})` : '',
      htmlUrl ? `[HTML](${htmlUrl})` : '',
      alphaXivUrl ? `[alphaXiv](${alphaXivUrl})` : '',
      inspireUrl ? `[INSPIRE](${inspireUrl})` : '',
    ].filter(Boolean)

    lines.push(`${idx + 1}. **${absUrl ? `[${title}](${absUrl})` : title}**`)
    lines.push(`   - 作者：${authors}`)
    if (metaParts.length) lines.push(`   - 信息：${metaParts.join(' · ')}`)
    if (tags.length) lines.push(`   - 匹配标签：${tags.join(' / ')}`)
    if (linkParts.length) lines.push(`   - 链接：${linkParts.join(' | ')}`)
    lines.push('')
  })
  return lines.join('\n')
}
function escapeRegexTerm(term) {
  return String(term || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const VOID_HTML_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'])

export function highlightMatchedTermsHtml(renderedHtml, terms) {
  const html = String(renderedHtml || '')
  if (!html || !Array.isArray(terms) || !terms.length) return html

  const seen = new Set()
  const normalized = []
  for (const raw of terms) {
    const t = String(raw || '').trim()
    if (t.length < 2) continue
    const key = t.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    normalized.push(t)
  }
  if (!normalized.length) return html

  // Sort longest-first so multi-word phrases win over substrings
  normalized.sort((a, b) => b.length - a.length)
  const patternParts = normalized.map((t) => {
    const escaped = escapeRegexTerm(t)
    const isShortAscii = /^[a-z0-9_-]{2,4}$/i.test(t)
    return isShortAscii ? `(?<![a-z0-9])${escaped}(?![a-z0-9])` : escaped
  })
  const regex = new RegExp(`(${patternParts.join('|')})`, 'gi')

  const tokens = html.split(/(<[^>]+>)/g)
  let skipDepth = 0
  const skipTagStack = []

  return tokens.map((tok) => {
    if (!tok) return ''
    if (tok.startsWith('<') && tok.endsWith('>')) {
      const closeMatch = tok.match(/^<\/([a-z0-9-]+)\b/i)
      if (closeMatch) {
        const tagName = closeMatch[1].toLowerCase()
        if (skipTagStack.length && skipTagStack[skipTagStack.length - 1] === tagName) {
          skipTagStack.pop()
          skipDepth = Math.max(0, skipDepth - 1)
        }
        return tok
      }
      const openMatch = tok.match(/^<([a-z0-9-]+)\b([^>]*)>/i)
      if (openMatch && !tok.endsWith('/>')) {
        const tagName = openMatch[1].toLowerCase()
        if (VOID_HTML_TAGS.has(tagName)) return tok
        const attrs = openMatch[2] || ''
        const isMathOrOpaque =
          tagName === 'math' ||
          tagName === 'svg' ||
          tagName === 'script' ||
          tagName === 'style' ||
          tagName === 'mark' ||
          /\bclass\s*=\s*["'][^"']*\bkatex\b/i.test(attrs)
        if (skipDepth > 0 || isMathOrOpaque) {
          skipDepth += 1
          skipTagStack.push(tagName)
        }
      }
      return tok
    }

    if (skipDepth > 0) return tok
    // Preserve HTML entities (e.g. &amp;, &lt;) while highlighting plain text segments
    return tok.split(/(&[a-z0-9#]+;)/gi).map((seg) => {
      if (!seg || (seg.startsWith('&') && seg.endsWith(';'))) return seg
      return seg.replace(regex, '<mark class="discovery-hit">$1</mark>')
    }).join('')
  }).join('')
}

export const ARXIV_INTERESTS_PROFILE_SCHEMA = 'buaa-hep-arxiv-interests-v1'
const VALID_MAX_RESULTS = [10, 15, 20, 30]

export function serializeArxivInterestsProfile(prefs) {
  const safe = prefs && typeof prefs === 'object' ? prefs : {}
  const allowedDirIds = new Set(ARXIV_DIRECTION_PRESETS.map((p) => p.id))
  const directions = Array.isArray(safe.directions)
    ? Array.from(new Set(safe.directions.map((d) => String(d || '').trim()).filter((d) => allowedDirIds.has(d)))).slice(0, 8)
    : []
  const categories = Array.isArray(safe.categories)
    ? Array.from(new Set(safe.categories.map((c) => String(c || '').trim()).filter(Boolean))).slice(0, 10)
    : []
  const keywords = Array.isArray(safe.keywords)
    ? Array.from(new Set(safe.keywords.map((k) => String(k || '').trim().slice(0, 60)).filter(Boolean))).slice(0, 20)
    : []
  const exclude_keywords = Array.isArray(safe.exclude_keywords)
    ? Array.from(new Set(safe.exclude_keywords.map((k) => String(k || '').trim().slice(0, 60)).filter(Boolean))).slice(0, 20)
    : []
  const rawMax = Number(safe.max_results) || 15
  const max_results = VALID_MAX_RESULTS.includes(rawMax) ? rawMax : 15

  return JSON.stringify(
    {
      schema: ARXIV_INTERESTS_PROFILE_SCHEMA,
      exported_at: new Date().toISOString(),
      directions,
      categories,
      keywords,
      exclude_keywords,
      max_results,
    },
    null,
    2,
  )
}

export function parseArxivInterestsProfile(rawText) {
  let parsed = null
  try {
    parsed = typeof rawText === 'string' ? JSON.parse(rawText) : rawText
  } catch {
    return { ok: false, error: '配置文件不是合法的 JSON 格式。' }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: '配置文件内容格式无效。' }
  }
  const source = parsed.preferences && typeof parsed.preferences === 'object' ? parsed.preferences : parsed
  const allowedDirIds = new Set(ARXIV_DIRECTION_PRESETS.map((p) => p.id))

  const directions = Array.isArray(source.directions)
    ? Array.from(new Set(source.directions.map((d) => String(d || '').trim()).filter((d) => allowedDirIds.has(d)))).slice(0, 8)
    : []
  const categories = Array.isArray(source.categories)
    ? Array.from(new Set(source.categories.map((c) => String(c || '').trim()).filter((c) => /^[a-z-]+(?:\.[A-Z-]+)?$/i.test(c)))).slice(0, 10)
    : []
  const keywords = Array.isArray(source.keywords)
    ? Array.from(new Set(source.keywords.map((k) => String(k || '').trim().slice(0, 60)).filter(Boolean))).slice(0, 20)
    : []
  const exclude_keywords = Array.isArray(source.exclude_keywords)
    ? Array.from(new Set(source.exclude_keywords.map((k) => String(k || '').trim().slice(0, 60)).filter(Boolean))).slice(0, 20)
    : []

  if (!directions.length && !categories.length && !keywords.length) {
    return { ok: false, error: '配置文件中未包含有效的研究方向、arXiv 分类或关注关键词。' }
  }

  const rawMax = Number(source.max_results)
  const max_results = VALID_MAX_RESULTS.includes(rawMax) ? rawMax : 15

  return {
    ok: true,
    profile: {
      directions,
      categories,
      keywords,
      exclude_keywords,
      max_results,
    },
  }
}

export const ARXIV_DISCOVERY_SAVED_KEY = 'laborbit_arxiv_discovery_saved_v1'
export const MAX_SAVED_DISCOVERY_PAPERS = 200

function resolveStorage(storage) {
  if (storage && typeof storage.getItem === 'function' && typeof storage.setItem === 'function') {
    return storage
  }
  if (typeof localStorage !== 'undefined') return localStorage
  return null
}

function normalizeDiscoverySavedId(raw) {
  if (typeof raw !== 'string' && typeof raw !== 'number') return ''
  const rawStr = String(raw)
  if (DISCOVERY_CONTROL_CHAR_RE.test(rawStr)) return ''
  const s = rawStr.trim().replace(/^arxiv:/i, '').replace(/v\d+$/i, '')
  if (!s) return ''
  if (/^\d{4}\.\d{4,5}$/.test(s) || /^[a-z-]+(?:\.[a-z-]+)?\/\d{7}$/i.test(s)) {
    return s
  }
  return ''
}

export function loadSavedDiscoveryIds(storage) {
  const store = resolveStorage(storage)
  if (!store) return []
  try {
    const raw = store.getItem(ARXIV_DISCOVERY_SAVED_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const seen = new Set()
    const out = []
    for (const item of parsed) {
      const id = normalizeDiscoverySavedId(item)
      if (!id || seen.has(id)) continue
      seen.add(id)
      out.push(id)
      if (out.length >= MAX_SAVED_DISCOVERY_PAPERS) break
    }
    return out
  } catch {
    return []
  }
}

export function saveSavedDiscoveryIds(ids, storage) {
  const seen = new Set()
  const clean = []
  for (const item of (Array.isArray(ids) ? ids : [])) {
    const id = normalizeDiscoverySavedId(item)
    if (!id || seen.has(id)) continue
    seen.add(id)
    clean.push(id)
    if (clean.length >= MAX_SAVED_DISCOVERY_PAPERS) break
  }
  const store = resolveStorage(storage)
  if (store) {
    try {
      store.setItem(ARXIV_DISCOVERY_SAVED_KEY, JSON.stringify(clean))
    } catch {}
  }
  return clean
}

export function toggleSavedDiscoveryId(ids, arxivId, storage) {
  const target = normalizeDiscoverySavedId(arxivId)
  const current = Array.isArray(ids) ? ids.map(normalizeDiscoverySavedId).filter(Boolean) : []
  if (!target) {
    return { ids: current, saved: false }
  }
  const exists = current.includes(target)
  const next = exists ? current.filter((x) => x !== target) : [target, ...current]
  const persisted = saveSavedDiscoveryIds(next, storage)
  return { ids: persisted, saved: !exists }
}

export function batchSaveDiscoveryIds(ids, toAdd, storage) {
  const current = Array.isArray(ids) ? ids.map(normalizeDiscoverySavedId).filter(Boolean) : []
  const existingSet = new Set(current)
  const additions = []
  for (const raw of (Array.isArray(toAdd) ? toAdd : [])) {
    const id = normalizeDiscoverySavedId(raw)
    if (!id || existingSet.has(id)) continue
    existingSet.add(id)
    additions.push(id)
  }
  if (!additions.length) {
    return { ids: current, addedCount: 0 }
  }
  const persisted = saveSavedDiscoveryIds([...additions, ...current], storage)
  return { ids: persisted, addedCount: additions.length }
}

export function batchRemoveSavedDiscoveryIds(ids, toRemove, storage) {
  const current = Array.isArray(ids) ? ids.map(normalizeDiscoverySavedId).filter(Boolean) : []
  const removeSet = new Set((Array.isArray(toRemove) ? toRemove : []).map(normalizeDiscoverySavedId).filter(Boolean))
  if (!removeSet.size || !current.length) {
    return { ids: current, removedCount: 0 }
  }
  const next = current.filter((id) => !removeSet.has(id))
  const removedCount = current.length - next.length
  if (!removedCount) {
    return { ids: current, removedCount: 0 }
  }
  const persisted = saveSavedDiscoveryIds(next, storage)
  return { ids: persisted, removedCount }
}

export function clearSavedDiscoveryIds(storage) {
  const store = resolveStorage(storage)
  if (store) {
    try {
      if (typeof store.removeItem === 'function') {
        store.removeItem(ARXIV_DISCOVERY_SAVED_KEY)
      } else {
        store.setItem(ARXIV_DISCOVERY_SAVED_KEY, '[]')
      }
    } catch {}
  }
  return []
}

export function buildArxivLatexEu(paper) {
  if (!paper) return ''
  return libraryPaperLatexEu(paper)
}

export function buildArxivLatexEuCollection(papers = []) {
  if (!Array.isArray(papers) || !papers.length) return ''
  return libraryLatexEu(papers)
}
