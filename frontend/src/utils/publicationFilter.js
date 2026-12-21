export function matchesAuthorFilter(paper, author = 'all') {
  if (!author || author === 'all') return true
  const names = (paper.authors || []).map(item => String(item).toLowerCase())
  const hasXpWang = names.some(name => name.includes('xiao-ping wang'))
  const hasJiaLiu = names.some(name => name.includes('jia liu'))
  if (author === 'xpwang') return hasXpWang
  if (author === 'jialiu') return hasJiaLiu
  if (author === 'both') return hasXpWang && hasJiaLiu
  const target = String(author).trim().toLowerCase()
  return names.some(name => name.includes(target))
}

export function filterPublications(papers, { category = 'all', author = 'all', query = '', year = 'all', status = 'all', featuredOnly = false, sort = 'newest' } = {}) {
  const tokens = String(query || '')
    .trim()
    .toLowerCase()
    .replace(/\barxiv:/g, '')
    .split(/\s+/)
    .filter(Boolean)
  return papers.filter(paper => {
    if (category !== 'all' && !(paper.categories || [paper.category]).includes(category)) return false
    if (!matchesAuthorFilter(paper, author)) return false
    if (year !== 'all' && String(paper.year) !== String(year)) return false
    if (status !== 'all' && paper.status !== status) return false
    if (featuredOnly && !paper.featured) return false
    if (!tokens.length) return true
    const haystack = [
      paper.title,
      ...(paper.authors || []),
      paper.id,
      paper.year,
      paper.primary_class,
      paper.journal,
      paper.doi,
      paper.summary,
      paper.summaryEn,
      ...(paper.tags || []),
    ].filter(Boolean).join(' ').toLowerCase()
    return tokens.every(tok => haystack.includes(tok))
  }).sort((a, b) => {
    if (sort === 'title') {
      return String(a.title || '').localeCompare(String(b.title || ''))
    }
    return (sort === 'oldest' ? 1 : -1) * (Number(a.year) - Number(b.year) || String(a.arxivSubmitted || '').localeCompare(String(b.arxivSubmitted || '')))
  })
}
