import { libraryPaperBibtex, libraryPaperLatexEu, libraryPaperRis } from './libraryExport.js'
import { paperSource } from './papers.js'

function neutralizeCsvCell(value) {
  const str = String(value ?? '').replace(/\r?\n/g, ' ').trim()
  if (!str) return ''
  const guarded = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str
  if (/[",]/.test(guarded)) {
    return `"${guarded.replace(/"/g, '""')}"`
  }
  return guarded
}

function formatAuthors(item) {
  if (!item) return ''
  if (Array.isArray(item.authors)) return item.authors.filter(Boolean).join(', ')
  return String(item.authors || '').trim()
}

function normalizeResourceUrl(item) {
  if (!item) return ''
  const raw = String(
    item.download_url || item.tutorial_url || item.github_url || item.exercise_url || ''
  ).trim()
  if (!raw || raw === '#') return ''
  if (raw.startsWith('/') || /^https?:\/\//i.test(raw)) return raw
  return `https://${raw}`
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
    const tag = isPaper ? '文献' : (item.category || '资料')
    const title = String(item.title || 'Untitled').replace(/\s+/g, ' ').trim()
    const authors = formatAuthors(item)
    const link = isPaper ? paperSource(item) : normalizeResourceUrl(item)
    const idLabel = isPaper ? (item.arxiv_id || item.primary_category || '') : (item.category || '')
    const savedAt = entry.saved_at ? String(entry.saved_at).slice(0, 10) : ''
    const head = link ? `${idx + 1}. **[${tag}] [${title}](${link})**` : `${idx + 1}. **[${tag}] ${title}**`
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
    const url = isPaper ? paperSource(item) : normalizeResourceUrl(item)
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
