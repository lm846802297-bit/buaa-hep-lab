// Citation and table export helpers for the internal shared literature library.

function normalizeAuthors(authors) {
  if (Array.isArray(authors)) {
    return authors.map(a => String(a || '').trim()).filter(Boolean)
  }
  if (typeof authors === 'string' && authors.trim()) {
    try {
      const parsed = JSON.parse(authors)
      if (Array.isArray(parsed)) return parsed.map(a => String(a || '').trim()).filter(Boolean)
    } catch {}
    return authors.split(/[,;·]/).map(a => a.trim()).filter(Boolean)
  }
  return []
}

function paperYear(paper) {
  const m = String(paper?.published_date || '').match(/\d{4}/)
  if (m) return m[0]
  const idMatch = String(paper?.arxiv_id || '').match(/^(\d{2})\d{2}\.\d{4,5}/)
  if (idMatch) return `20${idMatch[1]}`
  return ''
}

function paperCleanArxiv(paper) {
  const raw = String(paper?.arxiv_id || '').trim()
  const m = raw.match(/(\d{4}\.\d{4,5}(?:v\d+)?|[a-z-]+(?:\.[A-Z]{2})?\/\d{7}(?:v\d+)?)/i)
  return m ? m[1] : ''
}

function paperCanonicalUrl(paper) {
  if (paper?.source_url && /^https?:\/\//i.test(paper.source_url)) return paper.source_url
  const arxiv = paperCleanArxiv(paper)
  if (arxiv) return `https://arxiv.org/abs/${arxiv}`
  if (paper?.pdf_url && /^https?:\/\//i.test(paper.pdf_url)) return paper.pdf_url
  return ''
}

function bibtexKey(paper) {
  const authors = normalizeAuthors(paper?.authors)
  const firstLast = (authors[0] || 'paper').split(/\s+/).pop()?.replace(/[^A-Za-z0-9]/g, '') || 'paper'
  const year = paperYear(paper) || 'nd'
  const suffix = String(paperCleanArxiv(paper) || paper?.id || 'item').replace(/[^A-Za-z0-9]/g, '')
  return `${firstLast}${year}_${suffix}`
}

function cleanField(value) {
  return String(value ?? '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim()
}

export function libraryPaperBibtex(paper) {
  if (!paper) return ''
  const authors = normalizeAuthors(paper.authors)
  const year = paperYear(paper)
  const arxiv = paperCleanArxiv(paper)
  const url = paperCanonicalUrl(paper)
  const entryType = paper.journal ? 'article' : 'misc'
  const fields = [
    ['title', `{${cleanField(paper.title || 'Untitled')}}`],
    authors.length ? ['author', authors.join(' and ')] : null,
    year ? ['year', year] : null,
    paper.journal ? ['journal', cleanField(paper.journal)] : null,
    arxiv ? ['eprint', arxiv] : null,
    arxiv ? ['archivePrefix', 'arXiv'] : null,
    paper.primary_category ? ['primaryClass', cleanField(paper.primary_category)] : null,
    url ? ['url', url] : null,
  ].filter(Boolean)
  const lines = fields.map(([k, v]) => `  ${k} = {${v}},`)
  return `@${entryType}{${bibtexKey(paper)},\n${lines.join('\n')}\n}`
}

export function libraryBibtex(papers) {
  return (Array.isArray(papers) ? papers : []).map(libraryPaperBibtex).filter(Boolean).join('\n\n')
}

function formatInspireAuthorShort(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return ''
  if (parts.length === 1) return parts[0]
  const last = parts[parts.length - 1]
  const initials = parts.slice(0, -1).map((p) => `${p[0].toUpperCase()}.`).join('~')
  return `${initials}~${last}`
}

export function libraryPaperLatexEu(paper) {
  if (!paper) return ''
  const key = bibtexKey(paper)
  const authors = normalizeAuthors(paper.authors)
  const authorStr = authors.length > 4
    ? `${formatInspireAuthorShort(authors[0])} \\textit{et al.}`
    : (authors.length ? authors.map(formatInspireAuthorShort).join(', ') : 'Unknown Author')
  const title = cleanField(paper.title || 'Untitled')
  const journal = cleanField(paper.journal)
  const year = paperYear(paper)
  const arxiv = paperCleanArxiv(paper)
  const cat = cleanField(paper.primary_category)
  const parts = [`${authorStr},`, '%``' + title + ",''"]
  if (journal) {
    parts.push(`${journal}${year ? ` (${year})` : ''}`)
  } else if (year) {
    parts.push(`(${year})`)
  }
  if (arxiv) {
    parts.push(`[arXiv:${arxiv}${cat ? ` [${cat}]` : ''}].`)
  } else {
    parts[parts.length - 1] = `${parts[parts.length - 1]}.`
  }
  return `%\\cite{${key}}\n\\bibitem{${key}}\n${parts.join('\n')}`
}

export function libraryLatexEu(papers) {
  return (Array.isArray(papers) ? papers : []).map(libraryPaperLatexEu).filter(Boolean).join('\n\n')
}

export function libraryPaperRis(paper) {
  if (!paper) return ''
  const authors = normalizeAuthors(paper.authors)
  const year = paperYear(paper)
  const arxiv = paperCleanArxiv(paper)
  const url = paperCanonicalUrl(paper)
  const lines = [
    `TY  - ${paper.journal ? 'JOUR' : 'GEN'}`,
    `TI  - ${cleanField(paper.title || 'Untitled')}`,
    ...authors.map(a => `AU  - ${cleanField(a)}`),
    ...(year ? [`PY  - ${year}`] : []),
    ...(paper.journal ? [`JO  - ${cleanField(paper.journal)}`] : []),
    ...(paper.primary_category ? [`KW  - ${cleanField(paper.primary_category)}`] : []),
    ...(arxiv ? [`N1  - arXiv:${arxiv}`] : []),
    ...(url ? [`UR  - ${url}`] : []),
    ...(paper.abstract ? [`AB  - ${cleanField(paper.abstract)}`] : []),
    'ER  - ',
  ]
  return lines.join('\r\n')
}

export function libraryRis(papers) {
  return (Array.isArray(papers) ? papers : []).map(libraryPaperRis).filter(Boolean).join('\r\n\r\n')
}

export function libraryMarkdown(papers) {
  return (Array.isArray(papers) ? papers : []).filter(Boolean).map((paper, idx) => {
    const title = cleanField(paper.title || 'Untitled')
    const url = paperCanonicalUrl(paper)
    const authors = normalizeAuthors(paper.authors)
    const authorText = authors.length > 3 ? `${authors.slice(0, 3).join(', ')} et al.` : authors.join(', ')
    const arxiv = paperCleanArxiv(paper)
    const meta = [
      authorText,
      arxiv ? `arXiv:${arxiv}` : '',
      cleanField(paper.journal),
      cleanField(paper.published_date),
    ].filter(Boolean)
    const heading = url ? `[**${title}**](${url})` : `**${title}**`
    const note = cleanField(paper.recommend_comment)
    return `${idx + 1}. ${heading}${meta.length ? ` — ${meta.join(' | ')}` : ''}${note ? `\n   > ${note}` : ''}`
  }).join('\n')
}

function escapeCsvCell(value = '') {
  const raw = String(value ?? '')
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw
  return `"${safe.replace(/"/g, '""')}"`
}

export function libraryCsv(papers) {
  const header = 'arxiv_id,title,authors,published_date,primary_category,journal,source_url,recommend_comment'
  const rows = (Array.isArray(papers) ? papers : []).filter(Boolean).map(paper => [
    paperCleanArxiv(paper) || paper.arxiv_id || '',
    cleanField(paper.title),
    normalizeAuthors(paper.authors).join('; '),
    cleanField(paper.published_date),
    cleanField(paper.primary_category),
    cleanField(paper.journal),
    paperCanonicalUrl(paper),
    cleanField(paper.recommend_comment),
  ].map(escapeCsvCell).join(','))
  return [header, ...rows].join('\n')
}
