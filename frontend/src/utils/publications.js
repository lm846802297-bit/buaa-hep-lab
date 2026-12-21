import { featuredPublicationCitationTitles } from '../content/publicHomeEnContent.js'
export { matchesAuthorFilter, filterPublications } from './publicationFilter'

function resolveCitationTitle(paper) {
  if (paper?.citation_title && paper.citation_title !== paper.title) return paper.citation_title
  return featuredPublicationCitationTitles[paper?.id] || paper?.citation_title || paper?.title || ''
}

export function citationText(paper, locale = 'zh') {
  const preprintLabel = locale === 'en' ? 'Preprint' : '预印本'
  return `${paper.authors.join(', ')}. ${paper.title}. ${paper.journal || `arXiv:${paper.id} (${preprintLabel})`}${paper.doi ? `. https://doi.org/${paper.doi}` : ''}.`
}

export function singlePublicationBibtex(paper) {
  const fields = {
    title: resolveCitationTitle(paper),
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
    `TI  - ${resolveCitationTitle(paper)}`,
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

const CSV_FORMULA_PREFIX_RE = /^[=+\-@\t\r]/

function escapeCsvCell(value) {
  let str = String(value ?? '')
  if (CSV_FORMULA_PREFIX_RE.test(str)) {
    str = `'${str}`
  }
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

export function publicationArxivIds(papers) {
  const seen = new Set()
  const ids = []
  for (const paper of papers || []) {
    const id = String(paper?.id || '').trim()
    if (!id || seen.has(id)) continue
    seen.add(id)
    ids.push(`arXiv:${id}`)
  }
  return ids.join('\n')
}

export function publicationMarkdown(papers, locale = 'zh') {
  const list = Array.isArray(papers) ? papers : []
  if (!list.length) return ''
  const isEn = locale === 'en'
  const heading = isEn
    ? `## Publications List (${list.length} papers)`
    : `## 论文成果清单（共 ${list.length} 篇）`
  const lines = [heading, '']
  list.forEach((paper, index) => {
    const authors = Array.isArray(paper.authors) ? paper.authors.join(', ') : ''
    const venue = paper.journal || (isEn ? `arXiv:${paper.id} (Preprint)` : `arXiv:${paper.id}（预印本）`)
    const links = []
    if (paper.id) {
      links.push(`[arXiv:${paper.id}](${paper.source_url || `https://arxiv.org/abs/${paper.id}`})`)
    }
    if (paper.doi) {
      links.push(`[DOI](https://doi.org/${paper.doi})`)
    }
    if (paper.inspire_url) {
      links.push(`[INSPIRE](${paper.inspire_url})`)
    }
    const linkSuffix = links.length ? ` — ${links.join(' · ')}` : ''
    lines.push(`${index + 1}. **${paper.title}** — ${authors}. *${venue}* (${paper.year}).${linkSuffix}`)
  })
  return lines.join('\n')
}
