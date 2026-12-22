import { libraryPaperBibtex, libraryPaperLatexEu, libraryPaperRis } from './libraryExport.js'
import { paperSource } from './papers.js'

const FORMULA_PREFIX_RE = /^(?:[=+\-@\t\r]|[ \u00a0]+[=+\-@\t\r])/
const STRAY_CTRL_RE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g
const ALL_CTRL_RE = /[\u0000-\u001f\u007f]+/g
const URL_UNSAFE_RE = /[\u0000-\u001f\u007f\s]/
const BARE_HOST_RE = /^[a-z0-9-]+(?:\.[a-z0-9-]+)+(?::\d{1,5})?(?:[/?#].*)?$/i

function cleanSingleLine(value) {
  return String(value ?? '').replace(ALL_CTRL_RE, ' ').replace(/\s+/g, ' ').trim()
}

function neutralizeCsvCell(value) {
  const cleaned = String(value ?? '')
    .replace(/\r\n|\r|\n/g, ' ')
    .replace(STRAY_CTRL_RE, '')
  const hasLeadingTab = cleaned.startsWith('\t')
  const str = hasLeadingTab ? cleaned.trimEnd() : cleaned.trim()
  if (!str) return ''
  const guarded = FORMULA_PREFIX_RE.test(str) ? `'${str}` : str
  if (/[",]/.test(guarded)) {
    return `"${guarded.replace(/"/g, '""')}"`
  }
  return guarded
}

function formatAuthors(item) {
  if (!item) return ''
  if (Array.isArray(item.authors)) return item.authors.map(cleanSingleLine).filter(Boolean).join(', ')
  if (typeof item.authors === 'string' && item.authors.trim()) {
    try {
      const parsed = JSON.parse(item.authors)
      if (Array.isArray(parsed)) return parsed.map(cleanSingleLine).filter(Boolean).join(', ')
    } catch {}
    return cleanSingleLine(item.authors)
  }
  return ''
}

function sanitizeSafeExportUrl(rawUrl, { allowBareHost = false } = {}) {
  const raw = String(rawUrl || '').trim()
  if (!raw || raw === '#' || URL_UNSAFE_RE.test(raw)) return ''
  if (/^\/\/|^\/\\/.test(raw)) return ''
  if (raw.startsWith('/')) return raw
  if (/^https?:\/\/[^/\s?#]+/i.test(raw)) return raw
  if (allowBareHost && BARE_HOST_RE.test(raw)) return `https://${raw}`
  return ''
}

function markdownSafeUrl(url) {
  return String(url || '').replace(/\(/g, '%28').replace(/\)/g, '%29')
}

function normalizeResourceUrl(item) {
  if (!item) return ''
  const raw = item.download_url || item.tutorial_url || item.github_url || item.exercise_url || ''
  return sanitizeSafeExportUrl(raw, { allowBareHost: true })
}

function normalizePaperLink(item) {
  return sanitizeSafeExportUrl(paperSource(item), { allowBareHost: false })
}

export function favoritesPaperItems(entries = []) {
  return (Array.isArray(entries) ? entries : [])
    .filter((entry) => entry && entry.kind === 'paper' && entry.item)
    .map((entry) => entry.item)
}

export function favoritesBibtex(entries = []) {
  return favoritesPaperItems(entries)
    .map((paper) => libraryPaperBibtex(paper))
    .filter(Boolean)
    .join('\n\n')
}

export function favoritesRis(entries = []) {
  return favoritesPaperItems(entries)
    .map((paper) => libraryPaperRis(paper))
    .filter(Boolean)
    .join('\n\n')
}

export function favoritesLatexEu(entries = []) {
  return favoritesPaperItems(entries)
    .map((paper) => libraryPaperLatexEu(paper))
    .filter(Boolean)
    .join('\n\n')
}

export function favoritesMarkdown(entries = []) {
  const list = Array.isArray(entries) ? entries.filter((e) => e && e.item) : []
  const lines = [`# 个人收藏清单 (${list.length} 项)`, '']
  list.forEach((entry, idx) => {
    const item = entry.item || {}
    const isPaper = entry.kind === 'paper'
    const tag = isPaper ? '文献' : (cleanSingleLine(item.category) || '资料')
    const title = cleanSingleLine(item.title || 'Untitled') || 'Untitled'
    const authors = formatAuthors(item)
    const link = isPaper ? normalizePaperLink(item) : normalizeResourceUrl(item)
    const idLabel = cleanSingleLine(isPaper ? (item.arxiv_id || item.primary_category || '') : (item.category || ''))
    const savedAt = entry.saved_at ? cleanSingleLine(String(entry.saved_at).slice(0, 10)) : ''
    const head = link ? `${idx + 1}. **[${tag}] [${title}](${markdownSafeUrl(link)})**` : `${idx + 1}. **[${tag}] ${title}**`
    lines.push(head)
    const meta = [authors, idLabel, savedAt ? `收藏于 ${savedAt}` : ''].filter(Boolean).join(' · ')
    if (meta) lines.push(`   - ${meta}`)
  })
  return lines.join('\n')
}

export function favoritesCsv(entries = []) {
  const list = Array.isArray(entries) ? entries.filter((e) => e && e.item) : []
  const header = ['type', 'category', 'title', 'authors', 'identifier', 'url', 'saved_at'].join(',')
  const rows = list.map((entry) => {
    const item = entry.item || {}
    const isPaper = entry.kind === 'paper'
    const typeLabel = isPaper ? 'paper' : 'resource'
    const category = isPaper ? (item.primary_category || 'arXiv') : (item.category || '资料')
    const identifier = isPaper ? (item.arxiv_id || String(entry.target || '')) : String(entry.target || '')
    const url = isPaper ? normalizePaperLink(item) : normalizeResourceUrl(item)
    const savedAt = entry.saved_at ? String(entry.saved_at).slice(0, 10) : ''
    return [
      typeLabel,
      category,
      item.title || '',
      formatAuthors(item),
      identifier,
      url,
      savedAt,
    ].map(neutralizeCsvCell).join(',')
  })
  return [header, ...rows].join('\n')
}
