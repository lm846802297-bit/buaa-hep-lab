// Batch citation, spreadsheet, and Markdown export helpers for the /arxiv recommendation feed.
import { libraryBibtex, libraryLatexEu, libraryRis } from './libraryExport.js'

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/

export function csvCell(value = '') {
  const raw = String(value ?? '').replace(/\r\n|\r|\n/g, ' ')
  const safe = FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw
  return `"${safe.replace(/"/g, '""')}"`
}

function cleanText(value = '') {
  return String(value ?? '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim()
}

function normalizeAuthors(authors) {
  if (Array.isArray(authors)) {
    return authors.map((a) => String(a || '').trim()).filter(Boolean)
  }
  if (typeof authors === 'string' && authors.trim()) {
    try {
      const parsed = JSON.parse(authors)
      if (Array.isArray(parsed)) return parsed.map((a) => String(a || '').trim()).filter(Boolean)
    } catch {}
    return authors.split(/[,;·]/).map((a) => a.trim()).filter(Boolean)
  }
  return []
}

function extractCleanArxivId(paper) {
  const raw = String(paper?.arxiv_id || '').trim()
  const match = raw.match(/(\d{4}\.\d{4,5}(?:v\d+)?|[a-z-]+(?:\.[A-Z]{2})?\/\d{7}(?:v\d+)?)/i)
  return match ? match[1] : raw.replace(/^arXiv:/i, '').trim()
}

function paperSourceUrl(paper) {
  if (paper?.source_url && /^https?:\/\//i.test(paper.source_url)) return paper.source_url
  const id = extractCleanArxivId(paper)
  if (id && /^(\d{4}\.\d{4,5}|[a-z-]+(?:\.[A-Z]{2})?\/\d{7})/i.test(id)) {
    return `https://arxiv.org/abs/${id}`
  }
  return paper?.pdf_url && /^https?:\/\//i.test(paper.pdf_url) ? paper.pdf_url : ''
}

function paperPdfUrl(paper) {
  if (paper?.pdf_url && /^https?:\/\//i.test(paper.pdf_url)) return paper.pdf_url
  const id = extractCleanArxivId(paper)
  if (id && /^(\d{4}\.\d{4,5}|[a-z-]+(?:\.[A-Z]{2})?\/\d{7})/i.test(id)) {
    return `https://arxiv.org/pdf/${id}.pdf`
  }
  return ''
}

function recommenderLabel(paper) {
  return cleanText(
    paper?.recommender?.real_name ||
    paper?.recommender?.name ||
    paper?.recommender_real_name ||
    paper?.recommender_name ||
    ''
  )
}

function visibilityLabel(paper) {
  return paper?.visibility === 'direct' ? '定向推荐' : '公开推荐'
}

export function arxivFeedBibtex(papers = []) {
  return libraryBibtex(papers)
}

export function arxivFeedInspireLatexEu(papers = []) {
  return libraryLatexEu(papers)
}

export function arxivFeedRis(papers = []) {
  return libraryRis(papers)
}

export function arxivFeedCsv(papers = []) {
  const header = 'arxiv_id,title,authors,published_date,category,journal,visibility,recommender,recommend_comment,source_url,pdf_url'
  const rows = (Array.isArray(papers) ? papers : []).filter(Boolean).map((paper) => [
    extractCleanArxivId(paper),
    cleanText(paper.title),
    normalizeAuthors(paper.authors).join('; '),
    cleanText(paper.published_date || paper.published),
    cleanText(paper.primary_category),
    cleanText(paper.journal),
    visibilityLabel(paper),
    recommenderLabel(paper),
    cleanText(paper.recommend_comment),
    paperSourceUrl(paper),
    paperPdfUrl(paper),
  ].map(csvCell).join(','))
  return `\uFEFF${[header, ...rows].join('\r\n')}`
}

export function arxivFeedMarkdown(papers = [], { heading = 'BUAA HEP 文献推荐摘要', scopeLabel = '' } = {}) {
  const list = (Array.isArray(papers) ? papers : []).filter(Boolean)
  if (!list.length) {
    return `# ${heading}\n\n> 暂无可导出的推荐文献。`
  }
  const lines = [
    `# ${heading}`,
    '',
    `> 导出文献：${list.length} 篇${scopeLabel ? ` · 视图：${scopeLabel}` : ''}`,
    '',
  ]
  list.forEach((paper, idx) => {
    const title = cleanText(paper.title || 'Untitled')
    const url = paperSourceUrl(paper)
    const pdf = paperPdfUrl(paper)
    const authors = normalizeAuthors(paper.authors)
    const authorText = authors.length > 4 ? `${authors.slice(0, 4).join(', ')} et al.` : authors.join(', ')
    const arxivId = extractCleanArxivId(paper)
    const recommender = recommenderLabel(paper)
    const badges = [
      visibilityLabel(paper),
      paper.is_seminar_today ? '今日组会' : (paper.is_teacher_pinned ? '导师重点' : (paper.is_pinned ? '置顶' : '')),
      cleanText(paper.journal || paper.primary_category),
      cleanText(paper.published_date || paper.published),
    ].filter(Boolean)

    lines.push(`${idx + 1}. ${url ? `[**${title}**](${url})` : `**${title}**`}`)
    if (authorText) lines.push(`   - 作者：${authorText}`)
    if (badges.length) lines.push(`   - 标签：${badges.join(' · ')}`)
    const links = [
      arxivId ? `arXiv:${arxivId}` : '',
      pdf ? `[PDF](${pdf})` : '',
    ].filter(Boolean)
    if (links.length) lines.push(`   - 链接：${links.join(' · ')}`)
    if (recommender) lines.push(`   - 推荐人：${recommender}`)
    const comment = cleanText(paper.recommend_comment)
    if (comment) lines.push(`   > ${comment}`)
    lines.push('')
  })
  return lines.join('\n').trimEnd()
}

export function triggerTextDownload(filename, content, mimeType = 'text/plain;charset=utf-8') {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return false
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return true
}
