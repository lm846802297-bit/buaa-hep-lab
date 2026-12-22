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

function formatInspireAuthorInitials(name) {
  const clean = String(name || '').trim()
  if (!clean) return ''
  const parts = clean.split(/\s+/)
  if (parts.length === 1) return parts[0]
  const last = parts[parts.length - 1]
  const initials = parts
    .slice(0, -1)
    .map(part => part.split('-').filter(Boolean).map(seg => `${seg[0]}.`).join('-'))
    .join('~')
  return `${initials}~${last}`
}

function formatInspireAuthorList(authors) {
  const list = Array.isArray(authors) ? authors.filter(Boolean) : []
  if (!list.length) return ''
  const formatted = list.map(formatInspireAuthorInitials)
  if (formatted.length === 1) return formatted[0]
  if (formatted.length === 2) return `${formatted[0]} and ${formatted[1]}`
  if (formatted.length > 4) return `${formatted[0]} \\textit{et al.}`
  return `${formatted.slice(0, -1).join(', ')} and ${formatted[formatted.length - 1]}`
}

function buildInspireTexKey(paper) {
  const firstAuthor = Array.isArray(paper?.authors) && paper.authors.length ? String(paper.authors[0]) : 'Author'
  const last = firstAuthor.trim().split(/\s+/).pop().replace(/[^A-Za-z]/g, '') || 'Author'
  const year = String(paper?.year || '').replace(/[^0-9]/g, '') || '0000'
  const idSlug = String(paper?.id || '').replace(/[^0-9A-Za-z]/g, '')
  return `${last}:${year}${idSlug ? `_${idSlug}` : ''}`
}

function formatInspireJournalLine(journal, style) {
  const raw = String(journal || '').trim()
  if (!raw) return ''
  // Match common HEP format like "Phys.Rev.D 112 (2025) 115014" or "JHEP 05 (2024) 123"
  const m = raw.match(/^(.+?)\s+(\S+)\s+\((\d{4})\)\s+(.+)$/)
  if (!m) return raw
  const [, venue, vol, yr, page] = m
  if (style === 'us') {
    return `${venue} \\textbf{${vol}}, ${page} (${yr})`
  }
  return `${venue} \\textbf{${vol}} (${yr}) ${page}`
}

function buildInspireLatexEntry(paper, style = 'eu') {
  const key = buildInspireTexKey(paper)
  const authors = formatInspireAuthorList(paper?.authors)
  const title = resolveCitationTitle(paper)
  const journalLine = formatInspireJournalLine(paper?.journal, style)
  const primaryClass = paper?.primary_class || 'hep-ph'
  const lines = [
    `%\\cite{${key}}`,
    `\\bibitem{${key}}`,
    `${authors},`,
    `%\`\`${title},''`,
  ]
  if (journalLine) {
    lines.push(`${journalLine}${paper?.doi ? '' : (paper?.id ? '' : '.')}`)
  }
  if (paper?.doi) {
    lines.push(`doi:${paper.doi}`)
  }
  if (paper?.id) {
    lines.push(`[arXiv:${paper.id} [${primaryClass}]].`)
  } else if (!journalLine) {
    lines.push(`(${paper?.year || ''}).`)
  }
  return lines.join('\n')
}

export function singlePublicationLatexEu(paper) {
  return buildInspireLatexEntry(paper, 'eu')
}

export function singlePublicationLatexUs(paper) {
  return buildInspireLatexEntry(paper, 'us')
}

export function publicationLatexEu(papers) {
  return (papers || []).map(singlePublicationLatexEu).join('\n\n')
}

export function publicationLatexUs(papers) {
  return (papers || []).map(singlePublicationLatexUs).join('\n\n')
}

function parseCslAuthor(name) {
  const clean = String(name || '').trim()
  if (!clean) return null
  if (/\b(Collaboration|Group|Team|Consortium)\b/i.test(clean)) {
    return { literal: clean }
  }
  const parts = clean.split(/\s+/)
  if (parts.length === 1) {
    return { literal: clean }
  }
  return {
    family: parts[parts.length - 1],
    given: parts.slice(0, -1).join(' '),
  }
}

function parseCslJournalMeta(journal) {
  const raw = String(journal || '').trim()
  if (!raw) return {}
  const match = raw.match(/^(.+?)\s+(\S+)\s+\((\d{4})\)\s+(.+)$/)
  if (!match) {
    return { 'container-title': raw }
  }
  const [, venue, volume, , page] = match
  return {
    'container-title': venue.trim(),
    volume: volume.trim(),
    page: page.trim(),
  }
}

export function singlePublicationCslItem(paper) {
  const idSlug = String(paper?.id || '').replace(/[^0-9A-Za-z]/g, '')
  const yearNum = Number.parseInt(String(paper?.year || ''), 10)
  const isPreprint = paper?.status === 'preprint'
  const item = {
    id: `arXiv${idSlug || 'unknown'}`,
    type: isPreprint ? 'article' : 'article-journal',
    title: resolveCitationTitle(paper),
    author: (Array.isArray(paper?.authors) ? paper.authors : []).map(parseCslAuthor).filter(Boolean),
  }
  if (Number.isFinite(yearNum) && yearNum > 0) {
    item.issued = { 'date-parts': [[yearNum]] }
  }
  if (paper?.journal) {
    Object.assign(item, parseCslJournalMeta(paper.journal))
  }
  if (paper?.doi) {
    item.DOI = paper.doi
  }
  const url = paper?.source_url || (paper?.id ? `https://arxiv.org/abs/${paper.id}` : '')
  if (url) {
    item.URL = url
  }
  if (paper?.id) {
    item.number = `arXiv:${paper.id}`
    item.note = `arXiv:${paper.id}${paper.primary_class ? ` [${paper.primary_class}]` : ''}`
  }
  if (isPreprint) {
    item.genre = 'Preprint'
  }
  if (paper?.summaryEn || paper?.summary) {
    item.abstract = paper.summaryEn || paper.summary
  }
  return item
}

export function singlePublicationCslJson(paper) {
  return JSON.stringify(singlePublicationCslItem(paper), null, 2)
}

export function publicationCslJson(papers) {
  return `${JSON.stringify((papers || []).map(singlePublicationCslItem), null, 2)}\n`
}
