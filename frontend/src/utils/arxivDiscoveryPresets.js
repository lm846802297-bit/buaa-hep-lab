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
export function buildInspireSearchUrl(arxivId) {
  const raw = String(arxivId || '').trim()
  if (!raw || /^(?:doi|url):/i.test(raw)) return ''
  const baseId = raw.replace(/^arxiv:/i, '').replace(/v\d+$/i, '').trim()
  if (!baseId) return ''
  return `https://inspirehep.net/literature?q=${encodeURIComponent(`eprint:${baseId}`)}`
}

export function buildArxivMarkdownDigest(papers) {
  if (!Array.isArray(papers) || !papers.length) return ''
  const valid = papers.filter((p) => p && (p.arxiv_id || p.title))
  if (!valid.length) return ''
  const lines = [`# arXiv 推荐文献清单（${valid.length} 篇）`, '']
  valid.forEach((paper, idx) => {
    const baseId = String(paper.arxiv_id || '').trim().replace(/^arxiv:/i, '').replace(/v\d+$/i, '')
    const title = escapeBibtexValue(paper.title || `arXiv:${baseId}`)
    const absUrl = escapeBibtexValue(paper.source_url || (baseId ? `https://arxiv.org/abs/${baseId}` : ''))
    const pdfUrl = escapeBibtexValue(paper.pdf_url || (baseId ? `https://arxiv.org/pdf/${baseId}.pdf` : ''))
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
