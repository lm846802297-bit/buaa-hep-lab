export function matchesAuthorFilter(paper, author = 'all') {
  if (!author || author === 'all') return true
  const names = (paper.authors || []).map(item => String(item).toLowerCase())
  const hasXpWang = names.some(name => name.includes('xiao-ping wang'))
  const hasJiaLiu = names.some(name => name.includes('jia liu'))
  if (author === 'xpwang') return hasXpWang
  if (author === 'jialiu') return hasJiaLiu
  if (author === 'both') return hasXpWang && hasJiaLiu
  const target = String(author).trim().toLowerCase()
  return names.some(name => name.includes(target))
}

export function filterPublications(papers, { category = 'all', author = 'all', query = '', year = 'all', status = 'all', featuredOnly = false, sort = 'newest' } = {}) {
  const tokens = String(query || '')
    .trim()
    .toLowerCase()
    .replace(/\barxiv:/g, '')
    .split(/\s+/)
    .filter(Boolean)
  return papers.filter(paper => {
    if (category !== 'all' && !(paper.categories || [paper.category]).includes(category)) return false
    if (!matchesAuthorFilter(paper, author)) return false
    if (year !== 'all' && String(paper.year) !== String(year)) return false
    if (status !== 'all' && paper.status !== status) return false
    if (featuredOnly && !paper.featured) return false
    if (!tokens.length) return true
    const haystack = [
      paper.title,
      ...(paper.authors || []),
      paper.id,
      paper.year,
      paper.primary_class,
      paper.journal,
      paper.doi,
      paper.summary,
      paper.summaryEn,
      ...(paper.tags || []),
    ].filter(Boolean).join(' ').toLowerCase()
    return tokens.every(tok => haystack.includes(tok))
  }).sort((a, b) => {
    if (sort === 'title') {
      return String(a.title || '').localeCompare(String(b.title || ''))
    }
    return (sort === 'oldest' ? 1 : -1) * (Number(a.year) - Number(b.year) || String(a.arxivSubmitted || '').localeCompare(String(b.arxivSubmitted || '')))
  })
}

export function citationText(paper, locale = 'zh') {
  const preprintLabel = locale === 'en' ? 'Preprint' : '预印本'
  return `${paper.authors.join(', ')}. ${paper.title}. ${paper.journal || `arXiv:${paper.id} (${preprintLabel})`}${paper.doi ? `. https://doi.org/${paper.doi}` : ''}.`
}

export function singlePublicationBibtex(paper) {
  const fields = {
    title: paper.citation_title || paper.title,
    author: paper.authors.join(' and '),
    year: paper.year,
    ...(paper.journal ? { journal: paper.journal } : {}),
    eprint: paper.id,
    archivePrefix: 'arXiv',
    ...(paper.primary_class ? { primaryClass: paper.primary_class } : {}),
    ...(paper.doi ? { doi: paper.doi } : {}),
    url: paper.source_url,
    ...(paper.status === 'preprint' ? { note: 'Preprint' } : {}),
  }
  return `@${paper.status === 'preprint' ? 'misc' : 'article'}{arXiv${paper.id.replace('.', '')},\n${Object.entries(fields).map(([key, value]) => `  ${key} = {${value}}`).join(',\n')}\n}`
}

export function publicationBibtex(papers) {
  return papers.map(singlePublicationBibtex).join('\n\n')
}

export function singlePublicationRis(paper) {
  const lines = [
    `TY  - ${paper.status === 'preprint' ? 'UNPB' : 'JOUR'}`,
    `TI  - ${paper.citation_title || paper.title}`,
    ...(paper.authors || []).map(author => `AU  - ${author}`),
    `PY  - ${paper.year}`,
  ]
  if (paper.journal) lines.push(`JO  - ${paper.journal}`)
  if (paper.doi) lines.push(`DO  - ${paper.doi}`)
  if (paper.source_url) lines.push(`UR  - ${paper.source_url}`)
  lines.push(`N1  - arXiv:${paper.id}${paper.primary_class ? ` [${paper.primary_class}]` : ''}`)
  if (paper.summaryEn || paper.summary) lines.push(`AB  - ${paper.summaryEn || paper.summary}`)
  lines.push('ER  -')
  return lines.join('\r\n')
}

export function publicationRis(papers) {
  return papers.map(singlePublicationRis).join('\r\n\r\n') + (papers.length ? '\r\n' : '')
}

function escapeCsvCell(value) {
  const str = String(value ?? '')
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function publicationCsv(papers) {
  const header = [
    'arxiv_id',
    'year',
    'status',
    'title',
    'authors',
    'venue',
    'doi',
    'category',
    'featured',
    'arxiv_url',
    'inspire_url',
    'pdf_url',
  ]
  const rows = (papers || []).map(paper => [
    paper.id || '',
    paper.year || '',
    paper.status || '',
    paper.title || '',
    Array.isArray(paper.authors) ? paper.authors.join('; ') : '',
    paper.journal || paper.venue || '',
    paper.doi || '',
    Array.isArray(paper.categories) && paper.categories.length ? paper.categories.join('; ') : (paper.category || ''),
    paper.featured ? 'true' : 'false',
    paper.source_url || (paper.id ? `https://arxiv.org/abs/${paper.id}` : ''),
    paper.inspire_url || '',
    paper.id ? `https://arxiv.org/pdf/${paper.id}` : '',
  ].map(escapeCsvCell).join(','))
  return `\uFEFF${header.join(',')}\n${rows.join('\n')}${rows.length ? '\n' : ''}`
}

/**
 * Extract normalized top journal counts from published records (e.g. "Phys.Rev.D", "JHEP").
 */
export function extractJournalCounts(papers, limit = 8) {
  const counts = new Map()
  for (const paper of papers || []) {
    const raw = String(paper.journal || '').trim()
    if (!raw || paper.status !== 'published') continue
    const match = raw.match(/^([A-Za-z][A-Za-z.\s-]*?)(?:\s+\d|\s+\(|$)/)
    const name = (match ? match[1] : raw).trim().replace(/,$/, '')
    if (!name) continue
    counts.set(name, (counts.get(name) || 0) + 1)
  }
  return [...counts.entries()]
    .map(([journal, count]) => ({ journal, count }))
    .sort((a, b) => b.count - a.count || a.journal.localeCompare(b.journal))
    .slice(0, limit)
}
