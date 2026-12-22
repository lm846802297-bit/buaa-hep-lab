import { D1Database } from '@cloudflare/workers-types';
import { fetchWithTimeout } from './params';
import { decodeHtmlEntities, extractArxivId } from './papers';

export interface ArxivDirectionPreset {
  id: string;
  label: string;
  label_en: string;
  description: string;
  categories: string[];
  keywords: string[];
}

export interface UserArxivInterests {
  directions: string[];
  categories: string[];
  keywords: string[];
  exclude_keywords: string[];
  max_results: number;
  configured: boolean;
  updated_at: string | null;
}

export interface ArxivCandidatePaper {
  arxiv_id: string;
  title: string;
  authors: string[];
  abstract: string;
  primary_category: string;
  categories: string[];
  published_date: string;
  updated_date: string;
  pdf_url: string;
  source_url: string;
}

export interface ScoredArxivRecommendation extends ArxivCandidatePaper {
  match_score: number;
  matched_directions: string[];
  matched_keywords: string[];
  matched_categories: string[];
  already_in_feed: boolean;
}

export const ARXIV_DIRECTION_PRESETS: ArxivDirectionPreset[] = [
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
];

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
] as const;

const PRESET_MAP = new Map<string, ArxivDirectionPreset>(
  ARXIV_DIRECTION_PRESETS.map((p) => [p.id, p])
);

const ARXIV_CATEGORY_RE = /^[a-zA-Z-]+(?:\.[a-zA-Z-]+)?$/;
const DISCOVERY_CACHE_TTL_MS = 30 * 60 * 1000;
const DISCOVERY_CACHE_RETENTION_MS = 24 * 60 * 60 * 1000;
const DISCOVERY_REFRESH_COOLDOWN_MS = 60 * 1000;
const DISCOVERY_FETCH_TIMEOUT_MS = 12000;

const ensuredDiscoveryDbs = new WeakSet<D1Database>();

export async function ensureArxivDiscoveryTables(db: D1Database): Promise<void> {
  if (ensuredDiscoveryDbs.has(db)) return;
  await db.batch([
    db.prepare(`
      CREATE TABLE IF NOT EXISTS user_arxiv_interests (
        user_id INTEGER PRIMARY KEY,
        directions_json TEXT NOT NULL DEFAULT '[]',
        categories_json TEXT NOT NULL DEFAULT '[]',
        keywords_json TEXT NOT NULL DEFAULT '[]',
        exclude_keywords_json TEXT NOT NULL DEFAULT '[]',
        max_results INTEGER NOT NULL DEFAULT 15,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS user_arxiv_discovery_dismissals (
        user_id INTEGER NOT NULL,
        arxiv_id TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (user_id, arxiv_id)
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS arxiv_discovery_cache (
        cache_key TEXT PRIMARY KEY,
        payload_json TEXT NOT NULL,
        fetched_at INTEGER NOT NULL
      )
    `),
  ]);
  ensuredDiscoveryDbs.add(db);
}

export function extractStrictBaseArxivId(raw: string): string | null {
  const extracted = extractArxivId(String(raw || '').trim());
  if (!extracted) return null;
  const clean = extracted.replace(/^arXiv:/i, '').replace(/v\d+$/i, '').trim();
  return /^(?:\d{4}\.\d{4,5}|[a-zA-Z-]+(?:\.[a-zA-Z]+)?\/\d{7})$/.test(clean) ? clean : null;
}

export function normalizeBaseArxivId(raw: string): string {
  const strict = extractStrictBaseArxivId(raw);
  if (strict) return strict;
  return String(raw || '').trim().replace(/^arXiv:/i, '').replace(/v\d+$/i, '').trim();
}

export function isValidArxivCategory(cat: string): boolean {
  return ARXIV_CATEGORY_RE.test(cat) && cat.length >= 2 && cat.length <= 24;
}

function sanitizeStringList(raw: unknown, maxItems: number, maxLen: number, validator?: (v: string) => boolean): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const cleaned = item.replace(/[\x00-\x1f\x7f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen);
    if (!cleaned) continue;
    if (validator && !validator(cleaned)) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
    if (out.length >= maxItems) break;
  }
  return out;
}

export function normalizeInterestPreferences(raw: any): Omit<UserArxivInterests, 'configured' | 'updated_at'> {
  const directions = sanitizeStringList(raw?.directions, 8, 40, (id) => PRESET_MAP.has(id));
  const categories = sanitizeStringList(raw?.categories, 10, 24, isValidArxivCategory);
  const keywords = sanitizeStringList(raw?.keywords, 20, 60);
  const exclude_keywords = sanitizeStringList(raw?.exclude_keywords, 20, 60);
  const parsedMax = Number(raw?.max_results);
  const max_results = Number.isFinite(parsedMax)
    ? Math.max(5, Math.min(30, Math.round(parsedMax)))
    : 15;
  return { directions, categories, keywords, exclude_keywords, max_results };
}

function safeParseArray(jsonText: unknown): string[] {
  if (typeof jsonText !== 'string' || !jsonText.trim()) return [];
  try {
    const parsed = JSON.parse(jsonText);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

export function parseInterestRow(row: any): UserArxivInterests {
  if (!row) {
    return {
      directions: ['dark_matter', 'collider_higgs'],
      categories: ['hep-ph', 'hep-ex', 'astro-ph.CO'],
      keywords: [],
      exclude_keywords: [],
      max_results: 15,
      configured: false,
      updated_at: null,
    };
  }
  const normalized = normalizeInterestPreferences({
    directions: safeParseArray(row.directions_json),
    categories: safeParseArray(row.categories_json),
    keywords: safeParseArray(row.keywords_json),
    exclude_keywords: safeParseArray(row.exclude_keywords_json),
    max_results: row.max_results,
  });
  return {
    ...normalized,
    configured: true,
    updated_at: row.updated_at || null,
  };
}

export function resolveEffectiveCategories(prefs: Pick<UserArxivInterests, 'directions' | 'categories'>): string[] {
  const set = new Set<string>();
  for (const cat of prefs.categories || []) {
    if (isValidArxivCategory(cat)) set.add(cat);
  }
  for (const dirId of prefs.directions || []) {
    const preset = PRESET_MAP.get(dirId);
    if (!preset) continue;
    for (const cat of preset.categories) {
      set.add(cat);
    }
  }
  if (set.size === 0) {
    set.add('hep-ph');
    set.add('hep-ex');
  }
  return Array.from(set).slice(0, 10);
}

function escapeArxivQueryTerm(term: string): string {
  const cleaned = term.replace(/[\x00-\x1f\x7f"\\()]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  return cleaned.includes(' ') ? `"${cleaned}"` : cleaned;
}

export function buildArxivSearchQuery(prefs: Pick<UserArxivInterests, 'directions' | 'categories' | 'keywords'>): string {
  const categories = resolveEffectiveCategories(prefs);
  const catExpr = categories.map((c) => `cat:${c}`).join(' OR ');

  // Use custom keywords to narrow only when user explicitly added keywords and has no categories selected;
  // otherwise fetch recent papers in the target categories and rank by keyword + direction overlap so results stay rich.
  if ((!prefs.categories || prefs.categories.length === 0) && (!prefs.directions || prefs.directions.length === 0) && prefs.keywords.length > 0) {
    const kwExpr = prefs.keywords
      .slice(0, 5)
      .map(escapeArxivQueryTerm)
      .filter(Boolean)
      .map((t) => `all:${t}`)
      .join(' OR ');
    if (kwExpr) return `(${kwExpr})`;
  }

  return categories.length > 1 ? `(${catExpr})` : catExpr;
}

export function parseArxivAtomFeed(xml: string): ArxivCandidatePaper[] {
  if (!xml) return [];
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) || [];
  const seen = new Set<string>();
  const results: ArxivCandidatePaper[] = [];

  for (const entry of entries) {
    const idMatch = entry.match(/<id>([\s\S]*?)<\/id>/);
    const rawId = idMatch ? idMatch[1].trim() : '';
    const extracted = extractArxivId(rawId);
    if (!extracted) continue;
    const baseId = extracted.replace(/v\d+$/i, '');
    const key = baseId.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const titleMatch = entry.match(/<title>([\s\S]*?)<\/title>/);
    const summaryMatch = entry.match(/<summary>([\s\S]*?)<\/summary>/);
    const publishedMatch = entry.match(/<published>([\s\S]*?)<\/published>/);
    const updatedMatch = entry.match(/<updated>([\s\S]*?)<\/updated>/);
    const primaryCatMatch = entry.match(/<arxiv:primary_category[^>]*term="([^"]+)"/);

    const catMatches = Array.from(entry.matchAll(/<category[^>]*term="([^"]+)"/g))
      .map((m) => m[1].trim())
      .filter(isValidArxivCategory);
    const primaryCategory = primaryCatMatch?.[1]?.trim() || catMatches[0] || 'hep-ph';
    const categories = Array.from(new Set([primaryCategory, ...catMatches]));

    const authors = Array.from(entry.matchAll(/<author>\s*<name>([\s\S]*?)<\/name>/g))
      .map((m) => decodeHtmlEntities(m[1].replace(/\s+/g, ' ').trim()))
      .filter(Boolean);

    const title = titleMatch
      ? decodeHtmlEntities(titleMatch[1].replace(/\s+/g, ' ').trim())
      : `arXiv:${baseId}`;
    const abstract = summaryMatch
      ? decodeHtmlEntities(summaryMatch[1].replace(/\s+/g, ' ').trim())
      : '';
    const published_date = publishedMatch ? publishedMatch[1].trim().slice(0, 10) : '';
    const updated_date = updatedMatch ? updatedMatch[1].trim().slice(0, 10) : published_date;

    results.push({
      arxiv_id: baseId,
      title,
      authors,
      abstract,
      primary_category: primaryCategory,
      categories,
      published_date,
      updated_date,
      pdf_url: `https://arxiv.org/pdf/${baseId}.pdf`,
      source_url: `https://arxiv.org/abs/${baseId}`,
    });
  }

  return results;
}

export function parseArxivRssFeed(xml: string, fallbackCategory: string): ArxivCandidatePaper[] {
  if (!xml) return [];
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
  const seen = new Set<string>();
  const results: ArxivCandidatePaper[] = [];

  for (const item of items) {
    const linkMatch = item.match(/<link>([\s\S]*?)<\/link>/) || item.match(/<guid[^>]*>([\s\S]*?)<\/guid>/);
    const extracted = extractArxivId(linkMatch?.[1] || '');
    if (!extracted) continue;
    const baseId = extracted.replace(/v\d+$/i, '');
    const key = baseId.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const titleMatch = item.match(/<title>([\s\S]*?)<\/title>/);
    const descMatch = item.match(/<description>([\s\S]*?)<\/description>/);
    const pubDateMatch = item.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
    const creatorMatch = item.match(/<dc:creator>([\s\S]*?)<\/dc:creator>/);
    const catMatches = Array.from(item.matchAll(/<category>([\s\S]*?)<\/category>/g))
      .map((m) => m[1].trim())
      .filter(isValidArxivCategory);

    let title = titleMatch ? decodeHtmlEntities(titleMatch[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()) : `arXiv:${baseId}`;
    title = title.replace(/\s*\(arXiv:[^)]+\)\s*$/i, '').trim();

    let rawDesc = descMatch ? descMatch[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1') : '';
    const absIdx = rawDesc.search(/Abstract:\s*/i);
    if (absIdx >= 0) {
      rawDesc = rawDesc.slice(absIdx).replace(/^Abstract:\s*/i, '');
    }
    const abstract = decodeHtmlEntities(rawDesc.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());

    const authorsRaw = creatorMatch
      ? decodeHtmlEntities(
          creatorMatch[1]
            .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
        )
      : '';
    const authors = authorsRaw
      ? authorsRaw
          .split(/\s*(?:,|;|\band\b)\s*/i)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    let published_date = '';
    if (pubDateMatch) {
      const parsed = new Date(pubDateMatch[1].trim());
      if (!Number.isNaN(parsed.getTime())) {
        published_date = parsed.toISOString().slice(0, 10);
      }
    }

    const primaryCategory = catMatches[0] || fallbackCategory || 'hep-ph';
    results.push({
      arxiv_id: baseId,
      title,
      authors,
      abstract,
      primary_category: primaryCategory,
      categories: Array.from(new Set([primaryCategory, ...catMatches])),
      published_date,
      updated_date: published_date,
      pdf_url: `https://arxiv.org/pdf/${baseId}.pdf`,
      source_url: `https://arxiv.org/abs/${baseId}`,
    });
  }

  return results;
}

function textMatchesTerm(haystackLower: string, term: string): boolean {
  const needle = term.toLowerCase().trim();
  if (!needle) return false;
  if (needle.length <= 3 && /^[a-z0-9]+$/i.test(needle)) {
    const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i').test(haystackLower);
  }
  return haystackLower.includes(needle);
}

export function scoreRecommendedPaper(
  paper: ArxivCandidatePaper,
  prefs: Pick<UserArxivInterests, 'directions' | 'categories' | 'keywords' | 'exclude_keywords'>,
  existingArxivIds: Set<string>,
  nowMs: number = Date.now()
): ScoredArxivRecommendation | null {
  const titleLower = (paper.title || '').toLowerCase();
  const abstractLower = (paper.abstract || '').toLowerCase();
  const fullLower = `${titleLower} ${abstractLower}`;

  for (const excluded of prefs.exclude_keywords || []) {
    if (textMatchesTerm(fullLower, excluded)) {
      return null;
    }
  }

  let rawScore = 0;
  const matchedDirections: string[] = [];
  const matchedKeywords: string[] = [];
  const matchedKeywordSet = new Set<string>();
  const matchedCategories: string[] = [];

  const targetCategories = resolveEffectiveCategories(prefs);
  const paperCats = new Set((paper.categories || [paper.primary_category]).map((c) => c.toLowerCase()));
  const primaryCatLower = (paper.primary_category || '').toLowerCase();

  for (const cat of targetCategories) {
    const catLower = cat.toLowerCase();
    if (primaryCatLower === catLower) {
      rawScore += 20;
      matchedCategories.push(cat);
    } else if (paperCats.has(catLower)) {
      rawScore += 10;
      matchedCategories.push(cat);
    }
  }

  for (const dirId of prefs.directions || []) {
    const preset = PRESET_MAP.get(dirId);
    if (!preset) continue;
    let dirHits = 0;
    for (const kw of preset.keywords) {
      const inTitle = textMatchesTerm(titleLower, kw);
      const inAbs = !inTitle && textMatchesTerm(abstractLower, kw);
      if (inTitle || inAbs) {
        dirHits += 1;
        rawScore += inTitle ? 22 : 10;
        const kwKey = kw.toLowerCase();
        if (!matchedKeywordSet.has(kwKey)) {
          matchedKeywordSet.add(kwKey);
          matchedKeywords.push(kw);
        }
      }
    }
    const catOverlap = preset.categories.some((c) => paperCats.has(c.toLowerCase()));
    if (dirHits > 0 || (catOverlap && matchedDirections.length < 2)) {
      if (dirHits > 0) {
        matchedDirections.push(preset.label);
      } else if (catOverlap && primaryCatLower === preset.categories[0]?.toLowerCase()) {
        matchedDirections.push(preset.label);
        rawScore += 4;
      }
    }
  }

  for (const kw of prefs.keywords || []) {
    const inTitle = textMatchesTerm(titleLower, kw);
    const inAbs = !inTitle && textMatchesTerm(abstractLower, kw);
    if (inTitle || inAbs) {
      rawScore += inTitle ? 32 : 16;
      const kwKey = kw.toLowerCase();
      if (!matchedKeywordSet.has(kwKey)) {
        matchedKeywordSet.add(kwKey);
        matchedKeywords.push(kw);
      }
    }
  }

  if (paper.published_date) {
    const pubMs = Date.parse(`${paper.published_date}T00:00:00Z`);
    if (!Number.isNaN(pubMs)) {
      const ageDays = Math.max(0, (nowMs - pubMs) / (24 * 3600 * 1000));
      if (ageDays <= 3) rawScore += 12;
      else if (ageDays <= 7) rawScore += 8;
      else if (ageDays <= 14) rawScore += 4;
    }
  }

  const normalizedScore = Math.max(15, Math.min(99, Math.round(20 + (1 - Math.exp(-rawScore / 55)) * 79)));
  const baseKey = normalizeBaseArxivId(paper.arxiv_id).toLowerCase();

  return {
    ...paper,
    match_score: normalizedScore,
    matched_directions: matchedDirections.slice(0, 4),
    matched_keywords: matchedKeywords.slice(0, 6),
    matched_categories: Array.from(new Set(matchedCategories)).slice(0, 4),
    already_in_feed: existingArxivIds.has(baseKey),
  };
}

export function rankRecommendedPapers(
  candidates: ArxivCandidatePaper[],
  prefs: Pick<UserArxivInterests, 'directions' | 'categories' | 'keywords' | 'exclude_keywords' | 'max_results'>,
  dismissedIds: Set<string>,
  existingArxivIds: Set<string>,
  nowMs: number = Date.now()
): ScoredArxivRecommendation[] {
  const scored: ScoredArxivRecommendation[] = [];
  const seen = new Set<string>();

  for (const paper of candidates) {
    const baseKey = normalizeBaseArxivId(paper.arxiv_id).toLowerCase();
    if (!baseKey || seen.has(baseKey) || dismissedIds.has(baseKey)) continue;
    seen.add(baseKey);
    const item = scoreRecommendedPaper(paper, prefs, existingArxivIds, nowMs);
    if (item) scored.push(item);
  }

  scored.sort((a, b) => {
    if (b.match_score !== a.match_score) return b.match_score - a.match_score;
    return (b.published_date || '').localeCompare(a.published_date || '');
  });

  return scored.slice(0, prefs.max_results || 15);
}

export async function fetchArxivDiscoveryCandidates(
  db: D1Database,
  prefs: Pick<UserArxivInterests, 'directions' | 'categories' | 'keywords'>,
  options: { forceRefresh?: boolean } = {}
): Promise<{
  candidates: ArxivCandidatePaper[];
  source: 'arxiv-api' | 'arxiv-rss' | 'cache';
  cached: boolean;
  fetched_at: string;
  notice: string;
}> {
  await ensureArxivDiscoveryTables(db);
  const query = buildArxivSearchQuery(prefs);
  const categories = resolveEffectiveCategories(prefs);
  const cacheKey = `q:${query.toLowerCase()}`;
  const now = Date.now();

  const cachedRow = await db.prepare(
    'SELECT payload_json, fetched_at FROM arxiv_discovery_cache WHERE cache_key = ?'
  ).bind(cacheKey).first<{ payload_json: string; fetched_at: number }>();

  let cachedCandidates: ArxivCandidatePaper[] = [];
  if (cachedRow?.payload_json) {
    try {
      const parsed = JSON.parse(cachedRow.payload_json);
      if (Array.isArray(parsed)) cachedCandidates = parsed;
    } catch {
      cachedCandidates = [];
    }
  }

  const cacheAgeMs = cachedRow ? Math.max(0, now - Number(cachedRow.fetched_at || 0)) : Infinity;
  const withinTtl = cachedCandidates.length > 0 && cacheAgeMs < DISCOVERY_CACHE_TTL_MS;
  const withinCooldown = cachedCandidates.length > 0 && cacheAgeMs < DISCOVERY_REFRESH_COOLDOWN_MS;

  if ((withinTtl && !options.forceRefresh) || (options.forceRefresh && withinCooldown)) {
    return {
      candidates: cachedCandidates,
      source: 'cache',
      cached: true,
      fetched_at: new Date(Number(cachedRow!.fetched_at)).toISOString(),
      notice: options.forceRefresh && withinCooldown ? '距上次抓取不足 1 分钟，已返回最新缓存结果。' : '',
    };
  }

  const isKeywordOnlyQuery =
    (!prefs.categories || prefs.categories.length === 0) &&
    (!prefs.directions || prefs.directions.length === 0) &&
    (prefs.keywords || []).length > 0;

  // Primary: arXiv Atom API (fetch 60 candidates so max_results=30 with dismissals/excludes retains headroom)
  try {
    const apiUrl = `https://export.arxiv.org/api/query?search_query=${encodeURIComponent(query)}&sortBy=submittedDate&sortOrder=descending&start=0&max_results=60`;
    const res = await fetchWithTimeout(apiUrl, {
      headers: {
        'User-Agent': 'LabOrbit/1.0 (BUAA HEP Research Group; mailto:admin@example.org)',
        Accept: 'application/atom+xml,application/xml,text/xml',
      },
    }, DISCOVERY_FETCH_TIMEOUT_MS);

    if (res.ok) {
      const xml = await res.text();
      const parsed = parseArxivAtomFeed(xml);
      if (parsed.length > 0) {
        await db.batch([
          db.prepare(
            `INSERT INTO arxiv_discovery_cache (cache_key, payload_json, fetched_at)
             VALUES (?, ?, ?)
             ON CONFLICT(cache_key) DO UPDATE SET payload_json = excluded.payload_json, fetched_at = excluded.fetched_at`
          ).bind(cacheKey, JSON.stringify(parsed), now),
          db.prepare('DELETE FROM arxiv_discovery_cache WHERE fetched_at < ?').bind(now - DISCOVERY_CACHE_RETENTION_MS),
        ]).catch(() => {});
        return {
          candidates: parsed,
          source: 'arxiv-api',
          cached: false,
          fetched_at: new Date(now).toISOString(),
          notice: '',
        };
      }
      if (isKeywordOnlyQuery && /<feed[\s>]/i.test(xml)) {
        return {
          candidates: [],
          source: 'arxiv-api',
          cached: false,
          fetched_at: new Date(now).toISOString(),
          notice: '当前自定义关键词在 arXiv 近期文献中暂无匹配结果，可尝试放宽关键词或勾选研究方向。',
        };
      }
    }
  } catch (err) {
    console.warn('arXiv Atom API discovery fetch failed, attempting RSS fallback:', err);
  }

  // Fallback 1: arXiv daily RSS feeds for top 2 categories
  try {
    const rssCategories = categories.slice(0, 2);
    const rssLists = await Promise.all(
      rssCategories.map(async (cat) => {
        try {
          const r = await fetchWithTimeout(`https://rss.arxiv.org/rss/${encodeURIComponent(cat)}`, {
            headers: {
              'User-Agent': 'LabOrbit/1.0 (BUAA HEP Research Group)',
              Accept: 'application/rss+xml,application/xml,text/xml',
            },
          }, DISCOVERY_FETCH_TIMEOUT_MS);
          if (!r.ok) return [];
          return parseArxivRssFeed(await r.text(), cat);
        } catch {
          return [];
        }
      })
    );
    const seenRss = new Set<string>();
    const merged: ArxivCandidatePaper[] = [];
    for (const item of rssLists.flat()) {
      const dedupKey = normalizeBaseArxivId(item.arxiv_id).toLowerCase();
      if (seenRss.has(dedupKey)) continue;
      seenRss.add(dedupKey);
      merged.push(item);
    }
    if (merged.length > 0) {
      await db.batch([
        db.prepare(
          `INSERT INTO arxiv_discovery_cache (cache_key, payload_json, fetched_at)
           VALUES (?, ?, ?)
           ON CONFLICT(cache_key) DO UPDATE SET payload_json = excluded.payload_json, fetched_at = excluded.fetched_at`
        ).bind(cacheKey, JSON.stringify(merged), now),
        db.prepare('DELETE FROM arxiv_discovery_cache WHERE fetched_at < ?').bind(now - DISCOVERY_CACHE_RETENTION_MS),
      ]).catch(() => {});
      return {
        candidates: merged,
        source: 'arxiv-rss',
        cached: false,
        fetched_at: new Date(now).toISOString(),
        notice: 'arXiv 查询接口限流，已自动切换至 arXiv 每日 RSS 源为您推荐。',
      };
    }
  } catch (err) {
    console.warn('arXiv RSS fallback failed:', err);
  }

  // Fallback 2: Stale cache if available
  if (cachedCandidates.length > 0) {
    return {
      candidates: cachedCandidates,
      source: 'cache',
      cached: true,
      fetched_at: new Date(Number(cachedRow!.fetched_at)).toISOString(),
      notice: 'arXiv 官方接口暂时不可用，已为您展示最近一次缓存的推荐结果。',
    };
  }

  throw new Error('arXiv 官方服务暂时繁忙或限流，请稍候片刻重试');
}
