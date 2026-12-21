// Pure helpers for handing off papers from /arxiv, /library, and /favorites into /seminars.

export function normalizeArxivIdForSeminar(value) {
  const raw = String(value ?? '').trim()
  if (!raw) return ''
  const stripped = raw
    .replace(/^https?:\/\/(?:export\.)?arxiv\.org\/(?:abs|pdf|html)\//i, '')
    .replace(/^arXiv:/i, '')
    .replace(/\.pdf$/i, '')
    .trim()
  const match = stripped.match(/(\d{4}\.\d{4,5}|[a-z-]+(?:\.[A-Z]{2})?\/\d{7})/i)
  return match ? match[1] : ''
}

export function buildSeminarScheduleQuery(paper) {
  if (!paper) return null
  const arxivId = normalizeArxivIdForSeminar(paper.arxiv_id || paper.target || paper.source_url || '')
  if (!arxivId) return null
  const cleanTitle = String(paper.title || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140)
  const query = {
    view: 'timeline',
    schedule_arxiv: arxivId,
  }
  if (cleanTitle) {
    query.schedule_title = cleanTitle
  }
  return query
}

export function parseSeminarScheduleQuery(query) {
  if (!query || typeof query !== 'object') return null
  const arxivId = normalizeArxivIdForSeminar(query.schedule_arxiv)
  if (!arxivId) return null
  const title = String(query.schedule_title || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140)
  return { arxivId, title }
}

export function appendArxivIdList(existingValue, newArxivId) {
  const incoming = normalizeArxivIdForSeminar(newArxivId)
  const rawTokens = String(existingValue || '')
    .split(/[\s,;，；]+/)
    .map((token) => normalizeArxivIdForSeminar(token))
    .filter(Boolean)
  const seen = new Set(rawTokens.map((id) => id.toLowerCase()))
  if (incoming && !seen.has(incoming.toLowerCase())) {
    rawTokens.push(incoming)
  }
  return rawTokens.join(', ')
}
