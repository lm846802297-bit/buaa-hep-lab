// Compact hydration helper for curated public publications.
// Preserves exact canonical object shape while eliminating repeated default fields in bundles.
const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/

function safePublicHttpUrl(raw) {
  if (typeof raw !== 'string' || CONTROL_CHAR_RE.test(raw)) return undefined
  const trimmed = raw.trim()
  if (!trimmed) return undefined
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? trimmed : undefined
  } catch {
    return undefined
  }
}

export function hydratePublicPublication(raw, d) {
  if (!raw || typeof raw !== 'object') return null
  const tags = Array.isArray(raw.tags) ? raw.tags : []
  const safeId = typeof raw.id === 'string' && !CONTROL_CHAR_RE.test(raw.id) ? raw.id.trim() : ''
  const defaultSourceUrl = safeId ? `https://arxiv.org/abs/${safeId}` : ''
  const defaultInspireUrl = raw.inspire && !CONTROL_CHAR_RE.test(String(raw.inspire))
    ? `https://inspirehep.net/literature/${String(raw.inspire).trim()}`
    : undefined
  const codeUrl = safePublicHttpUrl(raw.code_url)
  const hepdataUrl = safePublicHttpUrl(raw.hepdata_url)
  const slidesUrl = safePublicHttpUrl(raw.slides_url)
  const modelUrl = safePublicHttpUrl(raw.model_url)

  return {
    id: raw.id,
    year: raw.year,
    category: raw.category,
    categories: Array.isArray(raw.categories) ? raw.categories : [raw.category],
    tags,
    tag: raw.tag ?? tags.join(' · '),
    title: raw.title,
    authors: raw.authors,
    journal: raw.journal ?? '',
    doi: raw.doi ?? '',
    summary: raw.summary,
    summaryEn: raw.summaryEn,
    arxivSubmitted: raw.arxivSubmitted,
    status: raw.status ?? 'published',
    source_url: safePublicHttpUrl(raw.source_url) ?? defaultSourceUrl,
    inspire_url: safePublicHttpUrl(raw.inspire_url) ?? defaultInspireUrl,
    last_verified_at: raw.last_verified_at ?? d?.last_verified_at ?? '2026-10-20',
    citation_title: raw.citation_title ?? raw.title,
    featured: raw.featured ?? d?.featured ?? true,
    primary_class: raw.primary_class ?? 'hep-ph',
    ...(codeUrl ? { code_url: codeUrl } : {}),
    ...(hepdataUrl ? { hepdata_url: hepdataUrl } : {}),
    ...(slidesUrl ? { slides_url: slidesUrl } : {}),
    ...(modelUrl ? { model_url: modelUrl } : {}),
  }
}

export function hydratePublicPublications(items, d) {
  if (!Array.isArray(items)) return []
  return items
    .map(item => (item && typeof item === 'object' && item.source_url && safePublicHttpUrl(item.source_url) ? item : hydratePublicPublication(item, d)))
    .filter(Boolean)
}
