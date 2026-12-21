function neutralizeCsvCell(value) {
  const str = String(value ?? '').replace(/\r?\n/g, ' ').trim()
  if (!str) return ''
  const guarded = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str
  if (/[",]/.test(guarded)) {
    return `"${guarded.replace(/"/g, '""')}"`
  }
  return guarded
}

function normalizeLink(url) {
  const raw = String(url || '').trim()
  if (!raw || raw === '#') return ''
  if (raw.startsWith('/') || /^https?:\/\//i.test(raw)) return raw
  return `https://${raw}`
}

export function resourcesMarkdown(books = [], categoryLabel = '全部') {
  const list = Array.isArray(books) ? books.filter(Boolean) : []
  const scope = String(categoryLabel || '全部').trim() || '全部'
  const lines = [`# 资料整合清单 · ${scope} (${list.length} 项)`, '']
  list.forEach((book, idx) => {
    const category = String(book.category || '教材').trim()
    const title = String(book.title || 'Untitled').replace(/\s+/g, ' ').trim()
    const orig = String(book.original_title || '').replace(/\s+/g, ' ').trim()
    const authors = String(book.authors || '').replace(/\s+/g, ' ').trim()
    const desc = String(book.description || '').replace(/\s+/g, ' ').trim()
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
      lines.push(`   - 链接：${links.map(([label, url]) => `[${label}](${url})`).join(' · ')}`)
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
