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

function normalizeLink(url) {
  const raw = String(url || '').trim()
  if (!raw || raw === '#' || URL_UNSAFE_RE.test(raw)) return ''
  if (/^\/\/|^\/\\/.test(raw)) return ''
  if (raw.startsWith('/')) return raw
  if (/^https?:\/\/[^/\s?#]+/i.test(raw)) return raw
  if (BARE_HOST_RE.test(raw)) return `https://${raw}`
  return ''
}

function markdownSafeUrl(url) {
  return String(url || '').replace(/\(/g, '%28').replace(/\)/g, '%29')
}

export function resourcesMarkdown(books = [], categoryLabel = '全部') {
  const list = Array.isArray(books) ? books.filter(Boolean) : []
  const scope = cleanSingleLine(categoryLabel) || '全部'
  const lines = [`# 资料整合清单 · ${scope} (${list.length} 项)`, '']
  list.forEach((book, idx) => {
    const category = cleanSingleLine(book.category) || '教材'
    const title = cleanSingleLine(book.title) || 'Untitled'
    const orig = cleanSingleLine(book.original_title)
    const authors = cleanSingleLine(book.authors)
    const desc = cleanSingleLine(book.description)
    const links = [
      ['讲义', normalizeLink(book.tutorial_url)],
      ['习题', normalizeLink(book.exercise_url)],
      ['代码', normalizeLink(book.github_url)],
      ['下载', normalizeLink(book.download_url)],
    ].filter(([, url]) => Boolean(url))

    const titleDisplay = orig && orig !== title ? `${title} (${orig})` : title
    lines.push(`${idx + 1}. **[${category}] ${titleDisplay}**`)
    if (authors) lines.push(`   - 作者 / 来源：${authors}`)
    if (desc) lines.push(`   - 说明：${desc}`)
    if (links.length) {
      lines.push(`   - 链接：${links.map(([label, url]) => `[${label}](${markdownSafeUrl(url)})`).join(' · ')}`)
    }
  })
  return lines.join('\n')
}

export function resourcesCsv(books = []) {
  const list = Array.isArray(books) ? books.filter(Boolean) : []
  const header = [
    'category',
    'title',
    'original_title',
    'authors',
    'tutorial_url',
    'exercise_url',
    'github_url',
    'download_url',
    'description',
  ].join(',')
  const rows = list.map((book) => [
    book.category || '教材',
    book.title || '',
    book.original_title || '',
    book.authors || '',
    normalizeLink(book.tutorial_url),
    normalizeLink(book.exercise_url),
    normalizeLink(book.github_url),
    normalizeLink(book.download_url),
    book.description || '',
  ].map(neutralizeCsvCell).join(','))
  return [header, ...rows].join('\n')
}
