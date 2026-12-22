// Citation and table export helpers for the internal shared literature library.

const FORMULA_PREFIX_RE = /^(?:[=+\-@\t\r]|[ \u00a0]+[=+\-@\t\r])/
const STRAY_CTRL_RE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g
const ALL_CTRL_RE = /[\u0000-\u001f\u007f]+/g
const URL_UNSAFE_RE = /[\u0000-\u001f\u007f\s]/

function cleanField(value) {
  return String(value ?? '').replace(ALL_CTRL_RE, ' ').replace(/\s+/g, ' ').trim()
}

function sanitizeHttpUrl(value) {
  const raw = String(value ?? '').trim()
  if (!raw || URL_UNSAFE_RE.test(raw) || !/^https?:\/\/[^/\s?#]+/i.test(raw)) return ''
  return raw
}

function markdownSafeUrl(url) {
  return String(url || '').replace(/\(/g, '%28').replace(/\)/g, '%29')
}

function normalizeAuthors(authors) {
  if (Array.isArray(authors)) {
    return authors.map(a => cleanField(a)).filter(Boolean)
  }
  if (typeof authors === 'string' && authors.trim()) {
    try {
      const parsed = JSON.parse(authors)
      if (Array.isArray(parsed)) return parsed.map(a => cleanField(a)).filter(Boolean)
    } catch {}
    return authors.split(/[,;·]/).map(a => cleanField(a)).filter(Boolean)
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
  const raw = cleanField(paper?.arxiv_id || '')
  const m = raw.match(/(\d{4}\.\d{4,5}(?:v\d+)?|[a-z-]+(?:\.[A-Z]{2})?\/\d{7}(?:v\d+)?)/i)
  return m ? m[1] : ''
}

function paperCanonicalUrl(paper) {
  const direct = sanitizeHttpUrl(paper?.source_url)
  if (direct) return direct
  const arxiv = paperCleanArxiv(paper)
  if (arxiv) return `https://arxiv.org/abs/${arxiv}`
  return sanitizeHttpUrl(paper?.pdf_url)
}

function bibtexKey(paper) {
  const authors = normalizeAuthors(paper?.authors)
  const firstLast = (authors[0] || 'paper').split(/\s+/).pop()?.replace(/[^A-Za-z0-9]/g, '') || 'paper'
  const year = paperYear(paper) || 'nd'
  const suffix = String(paperCleanArxiv(paper) || paper?.id || 'item').replace(/[^A-Za-z0-9]/g, '')
  return `${firstLast}${year}_${suffix}`
}

export function libraryPaperBibtex(paper) {
  if (!paper) return ''
  const authors = normalizeAuthors(paper.authors)
  const year = paperYear(paper)
  const arxiv = paperCleanArxiv(paper)
  const url = paperCanonicalUrl(paper)
  const journal = cleanField(paper.journal)
  const primaryClass = cleanField(paper.primary_category)
  const entryType = journal ? 'article' : 'misc'
  const fields = [
    ['title', `{${cleanField(paper.title || 'Untitled')}}`],
    authors.length ? ['author', authors.join(' and ')] : null,
    year ? ['year', year] : null,
    journal ? ['journal', journal] : null,
    arxiv ? ['eprint', arxiv] : null,
    arxiv ? ['archivePrefix', 'arXiv'] : null,
    primaryClass ? ['primaryClass', primaryClass] : null,
    url ? ['url', url] : null,
  ].filter(Boolean)
  const lines = fields.map(([k, v]) => `  ${k} = {${v}},`)
  return `@${entryType}{${bibtexKey(paper)},\n${lines.join('\n')}\n}`
}

export function libraryBibtex(papers) {
  return (Array.isArray(papers) ? papers : []).map(libraryPaperBibtex).filter(Boolean).join('\n\n')
}

function formatInspireAuthorShort(name) {
  const parts = cleanField(name).split(/\s+/).filter(Boolean)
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
  const journal = cleanField(paper.journal)
  const primaryCat = cleanField(paper.primary_category)
  const abstract = cleanField(paper.abstract)
  const lines = [
    `TY  - ${journal ? 'JOUR' : 'GEN'}`,
    `TI  - ${cleanField(paper.title || 'Untitled')}`,
    ...authors.map(a => `AU  - ${a}`),
    ...(year ? [`PY  - ${year}`] : []),
    ...(journal ? [`JO  - ${journal}`] : []),
    ...(primaryCat ? [`KW  - ${primaryCat}`] : []),
    ...(arxiv ? [`N1  - arXiv:${arxiv}`] : []),
    ...(url ? [`UR  - ${url}`] : []),
    ...(abstract ? [`AB  - ${abstract}`] : []),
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
    const heading = url ? `[**${title}**](${markdownSafeUrl(url)})` : `**${title}**`
    const note = cleanField(paper.recommend_comment)
    return `${idx + 1}. ${heading}${meta.length ? ` — ${meta.join(' | ')}` : ''}${note ? `\n   > ${note}` : ''}`
  }).join('\n')
}

function escapeCsvCell(value = '') {
  const raw = String(value ?? '')
    .replace(/\r\n|\r|\n/g, ' ')
    .replace(STRAY_CTRL_RE, '')
  const safe = FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw
  return `"${safe.replace(/"/g, '""')}"`
}

export function libraryCsv(papers) {
  const header = 'arxiv_id,title,authors,published_date,primary_category,journal,source_url,recommend_comment'
  const rows = (Array.isArray(papers) ? papers : []).filter(Boolean).map(paper => [
    paperCleanArxiv(paper) || cleanField(paper.arxiv_id),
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
