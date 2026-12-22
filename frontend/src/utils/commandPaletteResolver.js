import { buildSeminarScheduleQuery } from './seminarHandoff'

const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/
const NEW_ARXIV_RE = /(?:(?:arxiv|alphaxiv)\.org\/(?:abs|pdf|html|overview)\/|arxiv:\s*)?(\d{4}\.\d{4,5})(?:v\d+)?(?:\.pdf)?\b/i
const OLD_ARXIV_RE = /(?:(?:arxiv|alphaxiv)\.org\/(?:abs|pdf|overview)\/|arxiv:\s*)?((?:hep-(?:ph|th|ex|lat)|astro-ph|gr-qc|nucl-(?:th|ex)|quant-ph|cond-mat|math-ph)\/\d{7})(?:v\d+)?(?:\.pdf)?\b/i
const DOI_RE = /(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)?(10\.\d{4,9}\/[-._;()/:A-Z0-9]+)/i

function encodePathSegments(value) {
  return value.split('/').map(encodeURIComponent).join('/')
}

function trimTrailingDoiPunctuation(doi) {
  let clean = doi
  while (clean.length > 0) {
    const last = clean[clean.length - 1]
    if (last === '.' || last === ',' || last === ';') {
      clean = clean.slice(0, -1)
    } else if (last === ')') {
      const opens = (clean.match(/\(/g) || []).length
      const closes = (clean.match(/\)/g) || []).length
      if (closes > opens) {
        clean = clean.slice(0, -1)
      } else {
        break
      }
    } else {
      break
    }
  }
  return clean
}

/**
 * Extracts a normalized arXiv identifier (without version suffix) from user input.
 */
export function extractCommandArxivId(raw) {
  const rawStr = String(raw || '')
  if (CONTROL_CHAR_RE.test(rawStr)) return ''
  const text = rawStr.trim()
  if (!text) return ''
  const newMatch = text.match(NEW_ARXIV_RE)
  if (newMatch) return newMatch[1]
  const oldMatch = text.match(OLD_ARXIV_RE)
  if (oldMatch) return oldMatch[1].toLowerCase()
  return ''
}

/**
 * Extracts a normalized DOI string (10.xxxx/...) from user input.
 */
export function extractCommandDoi(raw) {
  const rawStr = String(raw || '')
  if (CONTROL_CHAR_RE.test(rawStr)) return ''
  const text = rawStr.trim()
  if (!text) return ''
  const match = text.match(DOI_RE)
  if (!match) return ''
  return trimTrailingDoiPunctuation(match[1])
}

/**
 * Builds dynamic HEP literature & scheduling quick commands for WorkspaceCommandPalette.
 * Returns arXiv/DOI resolver actions when a paper identifier is detected, or external
 * INSPIRE-HEP / arXiv fallback search actions when static commands yield zero matches.
 */
export function buildDynamicPaletteCommands(rawQuery, staticMatchCount = 0) {
  const trimmed = String(rawQuery || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim()
  if (!trimmed) return []

  const arxivId = extractCommandArxivId(trimmed)
  if (arxivId) {
    const encodedPathId = encodePathSegments(arxivId)
    return [
      {
        id: `dyn-arxiv-seminar-${arxivId}`,
        group: 'arXiv / INSPIRE 速查',
        title: `安排 arXiv:${arxivId} 到组会 / 文献分享`,
        subtitle: `/seminars · 一键携带 arXiv:${arxivId} 打开组会排期窗口`,
        to: { path: '/seminars', query: buildSeminarScheduleQuery({ arxiv_id: arxivId }) }
      },
      {
        id: `dyn-arxiv-abs-${arxivId}`,
        group: 'arXiv / INSPIRE 速查',
        title: `在 arXiv.org 打开摘要页 (arXiv:${arxivId})`,
        subtitle: `https://arxiv.org/abs/${arxivId} · 新标签页打开`,
        href: `https://arxiv.org/abs/${encodedPathId}`
      },
      {
        id: `dyn-arxiv-alphaxiv-${arxivId}`,
        group: 'arXiv / INSPIRE 速查',
        title: `在 alphaXiv 精读与讨论 (arXiv:${arxivId})`,
        subtitle: `https://www.alphaxiv.org/abs/${arxivId} · AI 辅助阅读与社区批注`,
        href: `https://www.alphaxiv.org/abs/${encodedPathId}`
      },
      {
        id: `dyn-arxiv-inspire-${arxivId}`,
        group: 'arXiv / INSPIRE 速查',
        title: `在 INSPIRE-HEP 检索引用与 BibTeX`,
        subtitle: `eprint:${arxivId} · 查看引文网络、LaTeX (EU/US) 与 BibTeX`,
        href: `https://inspirehep.net/literature?q=${encodeURIComponent(`eprint:${arxivId}`)}`
      },
      {
        id: `dyn-arxiv-pdf-${arxivId}`,
        group: 'arXiv / INSPIRE 速查',
        title: `直接打开 arXiv PDF 全文 (${arxivId}.pdf)`,
        subtitle: `https://arxiv.org/pdf/${arxivId}.pdf · 新标签页打开`,
        href: `https://arxiv.org/pdf/${encodedPathId}.pdf`
      }
    ]
  }

  const doi = extractCommandDoi(trimmed)
  if (doi) {
    const encodedDoi = encodePathSegments(doi)
    return [
      {
        id: `dyn-doi-open-${doi}`,
        group: 'DOI / INSPIRE 速查',
        title: `在 doi.org 打开期刊论文 (${doi})`,
        subtitle: `https://doi.org/${doi} · 新标签页打开`,
        href: `https://doi.org/${encodedDoi}`
      },
      {
        id: `dyn-doi-inspire-${doi}`,
        group: 'DOI / INSPIRE 速查',
        title: `在 INSPIRE-HEP 检索该 DOI`,
        subtitle: `doi:${doi} · 查看引文统计与标准 BibTeX`,
        href: `https://inspirehep.net/literature?q=${encodeURIComponent(`doi:${doi}`)}`
      }
    ]
  }

  if (staticMatchCount === 0 && trimmed.length >= 2) {
    const encoded = encodeURIComponent(trimmed)
    return [
      {
        id: 'dyn-fallback-inspire',
        group: '外部高能物理检索',
        title: `在 INSPIRE-HEP 文献库检索 “${trimmed}”`,
        subtitle: '跳转 INSPIRE-HEP 搜索高能物理论文、作者与引用',
        href: `https://inspirehep.net/literature?q=${encoded}`
      },
      {
        id: 'dyn-fallback-arxiv',
        group: '外部高能物理检索',
        title: `在 arXiv 预印本库检索 “${trimmed}”`,
        subtitle: '跳转 arXiv.org 全库检索相关预印本',
        href: `https://arxiv.org/search/?query=${encoded}&searchtype=all`
      }
    ]
  }

  return []
}
