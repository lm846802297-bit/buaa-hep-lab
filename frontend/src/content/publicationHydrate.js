// Compact hydration helper for curated public publications.
// Preserves exact canonical object shape while eliminating repeated default fields in bundles.
export function hydratePublicPublication(raw, d) {
  const tags = raw.tags || []
  return {
    id: raw.id,
    year: raw.year,
    category: raw.category,
    categories: raw.categories ?? [raw.category],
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
    source_url: raw.source_url ?? `https://arxiv.org/abs/${raw.id}`,
    inspire_url: raw.inspire_url ?? (raw.inspire ? `https://inspirehep.net/literature/${raw.inspire}` : undefined),
    last_verified_at: raw.last_verified_at ?? d?.last_verified_at ?? '2026-10-20',
    citation_title: raw.citation_title ?? raw.title,
    featured: raw.featured ?? d?.featured ?? true,
    primary_class: raw.primary_class ?? 'hep-ph',
    ...(raw.code_url ? { code_url: raw.code_url } : {}),
    ...(raw.hepdata_url ? { hepdata_url: raw.hepdata_url } : {}),
    ...(raw.slides_url ? { slides_url: raw.slides_url } : {}),
    ...(raw.model_url ? { model_url: raw.model_url } : {}),
  }
}

export function hydratePublicPublications(items, d) {
  return items.map(item => (item && item.source_url ? item : hydratePublicPublication(item, d)))
}
