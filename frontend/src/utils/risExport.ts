import { decodeHtmlEntities } from './latex'

export interface PaperForRis {
  id?: number | string
  arxiv_id?: string
  title?: string
  authors?: string[] | string
  abstract?: string
  published_date?: string
  published?: string
  journal?: string
  doi?: string
  source_url?: string
  pdf_url?: string
  recommend_comment?: string
  recommender?: {
    name?: string
    real_name?: string
    identity?: string
  }
}

export interface PaperTranslationForRis {
  title?: string
  abstract?: string
}

const RIS_CTRL_RE = /[\u0000-\u001f\u007f]+/g
const URL_UNSAFE_RE = /[\u0000-\u001f\u007f\s]/
const SAFE_ARXIV_ID_RE = /^(\d{4}\.\d{4,5}|[a-z-]+(?:\.[A-Z]{2})?\/\d{7})$/i

function cleanRisLine(value: unknown, decodeEntities = false): string {
  const raw = String(value ?? '')
  const text = decodeEntities ? decodeHtmlEntities(raw) : raw
  return text.replace(RIS_CTRL_RE, ' ').replace(/\s+/g, ' ').trim()
}

function sanitizeRisHttpUrl(value: unknown): string {
  const raw = String(value ?? '').trim()
  if (!raw || URL_UNSAFE_RE.test(raw) || !/^https?:\/\/[^/\s?#]+/i.test(raw)) return ''
  return raw
}

function normalizeRisAuthors(authors: PaperForRis['authors']): string[] {
  if (Array.isArray(authors)) {
    return authors.map((a) => cleanRisLine(a)).filter(Boolean)
  }
  if (typeof authors === 'string' && authors.trim()) {
    try {
      const parsed = JSON.parse(authors)
      if (Array.isArray(parsed)) {
        return parsed.map((a) => cleanRisLine(a)).filter(Boolean)
      }
    } catch {}
    return authors.split(/[,;]/).map((s) => cleanRisLine(s)).filter(Boolean)
  }
  return []
}

function sanitizeRisFilenamePart(value: string): string {
  const clean = value
    .replace(RIS_CTRL_RE, '')
    .replace(/[^A-Za-z0-9._-]+/g, '_')
    .replace(/\.\.+/g, '.')
    .replace(/^[_.-]+|[_.-]+$/g, '')
  return clean || 'paper'
}

/**
 * 将论文对象转为标准 RIS (Research Information Systems) 学术格式文本
 */
export function generatePaperRis(
  paper: PaperForRis,
  translation?: PaperTranslationForRis | null
): string {
  if (!paper) return ''

  const rawArxiv = cleanRisLine(paper.arxiv_id)
  const cleanId = rawArxiv.replace(/^arXiv:/i, '').replace(/v\d+$/, '').trim()
  const title = cleanRisLine(paper.title || cleanId, true)
  const abstract = cleanRisLine(paper.abstract, true)
  const publishedDate = cleanRisLine(paper.published_date || paper.published)
  const journal = cleanRisLine(paper.journal)
  const doi = cleanRisLine(paper.doi)

  const lines: string[] = []

  // Document Type: PREP (Preprint) or JOUR (Journal Article)
  lines.push('TY  - PREP')
  lines.push(`TI  - ${title}`)

  // Authors
  const authorsList = normalizeRisAuthors(paper.authors)
  for (const cleanAuthor of authorsList) {
    lines.push(`AU  - ${cleanAuthor}`)
  }

  // Publication date
  if (publishedDate) {
    lines.push(`DA  - ${publishedDate}`)
    const yearMatch = publishedDate.match(/\b(19\d{2}|20\d{2})\b/)
    if (yearMatch) {
      lines.push(`PY  - ${yearMatch[1]}`)
    }
  }

  // Journal or publication venue
  if (journal) {
    lines.push(`JF  - ${journal}`)
  }

  // DOI
  if (doi) {
    lines.push(`DO  - ${doi}`)
  }

  // URLs
  const safeSourceUrl = sanitizeRisHttpUrl(paper.source_url)
  if (cleanId && SAFE_ARXIV_ID_RE.test(cleanId)) {
    lines.push(`UR  - https://arxiv.org/abs/${cleanId}`)
    lines.push(`L1  - https://arxiv.org/pdf/${cleanId}.pdf`)
    lines.push(`M3  - arXiv:${cleanId}`)
  } else if (safeSourceUrl) {
    lines.push(`UR  - ${safeSourceUrl}`)
  }

  // Abstract
  if (abstract) {
    lines.push(`AB  - ${abstract}`)
  }

  // Notes: Recommender & Recommendation Comment
  const recommenderName = cleanRisLine(paper.recommender?.real_name || paper.recommender?.name)
  if (recommenderName) {
    const roleTag = paper.recommender?.identity === 'teacher' ? ' (导师)' : ''
    lines.push(`N1  - 推荐人: ${recommenderName}${roleTag}`)
  }

  const cleanComment = cleanRisLine(paper.recommend_comment, true)
  if (cleanComment) {
    lines.push(`N1  - 推荐理由: ${cleanComment}`)
  }

  // Notes: Chinese Academic Translation
  const cleanTransTitle = cleanRisLine(translation?.title, true)
  if (cleanTransTitle) {
    lines.push(`N1  - 【学术中文标题】: ${cleanTransTitle}`)
  }
  const cleanTransAbstract = cleanRisLine(translation?.abstract, true)
  if (cleanTransAbstract) {
    lines.push(`N1  - 【学术中文摘要】: ${cleanTransAbstract}`)
  }

  lines.push('DB  - LabOrbit')
  lines.push('ER  - ')
  lines.push('') // Trailing newline

  return lines.join('\n')
}

/**
 * 触发 RIS 文件浏览器下载，MIME 类型指定为 application/x-research-info-systems 以唤起本地 Zotero
 */
export function downloadRisFile(
  paper: PaperForRis,
  translation?: PaperTranslationForRis | null
): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false

  const content = generatePaperRis(paper, translation)
  if (!content) return false

  const rawArxiv = cleanRisLine(paper.arxiv_id)
  const cleanId = rawArxiv.replace(/^arXiv:/i, '').replace(/v\d+$/, '').trim()
  const baseName = sanitizeRisFilenamePart(cleanId)
  const filename = `${baseName}_zotero.ris`

  const blob = new Blob([content], { type: 'application/x-research-info-systems;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1500)

  return true
}
