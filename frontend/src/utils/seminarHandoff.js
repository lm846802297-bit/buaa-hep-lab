// Pure helpers for handing off papers from /arxiv, /library, and /favorites into /seminars.

const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/
const SCRUB_CONTROL_RE = /[\u0000-\u001f\u007f]+/g
const STRICT_NEW_ARXIV_RE = /^(\d{4}\.\d{4,5})(?:v\d+)?$/i
const STRICT_OLD_ARXIV_RE = /^((?:hep-(?:ph|th|ex|lat)|astro-ph|gr-qc|nucl-(?:th|ex)|quant-ph|cond-mat|math-ph|physics|math|cs|stat|q-bio|q-fin|nlin)(?:\.[A-Z]{2})?\/\d{7})(?:v\d+)?$/i

export function normalizeArxivIdForSeminar(value) {
  const rawStr = String(value ?? '')
  if (CONTROL_CHAR_RE.test(rawStr)) return ''
  const raw = rawStr.trim()
  if (!raw) return ''
  const stripped = raw
    .replace(/^https?:\/\/(?:export\.|www\.)?(?:arxiv|alphaxiv)\.org\/(?:abs|pdf|html|overview)\//i, '')
    .replace(/^arXiv:\s*/i, '')
    .replace(/[?#].*$/, '')
    .replace(/\.pdf$/i, '')
    .trim()
  const newMatch = stripped.match(STRICT_NEW_ARXIV_RE)
  if (newMatch) return newMatch[1]
  const oldMatch = stripped.match(STRICT_OLD_ARXIV_RE)
  if (oldMatch) return oldMatch[1].toLowerCase()
  return ''
}

function cleanScheduleTitle(raw) {
  return String(raw || '').replace(SCRUB_CONTROL_RE, ' ').replace(/\s+/g, ' ').trim().slice(0, 140)
}

export function buildSeminarScheduleQuery(paper) {
  if (!paper) return null
  const arxivId = normalizeArxivIdForSeminar(paper.arxiv_id || paper.target || paper.source_url || '')
  if (!arxivId) return null
  const cleanTitle = cleanScheduleTitle(paper.title)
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
  const title = cleanScheduleTitle(query.schedule_title)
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
