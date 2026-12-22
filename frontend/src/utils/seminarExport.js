import { statusLabel, weekScheduleIcs } from './schedule'
import { extractAllArxivIds } from './papers'

const CSV_FORMULA_PREFIX_RE = /^[=+\-@\t\r]/

export function csvCell(value) {
  let str = String(value ?? '').replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  if (CSV_FORMULA_PREFIX_RE.test(str)) {
    str = `'${str}`
  }
  return `"${str.replace(/"/g, '""')}"`
}

export function collectSeminarArxivIds(item) {
  const ids = []
  const seen = new Set()
  const pushId = (raw) => {
    const clean = String(raw || '').trim()
    if (clean && !seen.has(clean)) {
      seen.add(clean)
      ids.push(clean)
    }
  }
  if (item?.paper?.arxiv_id) pushId(item.paper.arxiv_id)
  if (Array.isArray(item?.presentations)) {
    for (const p of item.presentations) {
      for (const id of extractAllArxivIds(p?.arxiv_id)) pushId(id)
    }
  }
  return ids
}

export function seminarsCsv(seminars = []) {
  const header = ['date', 'time', 'status', 'presenter', 'topic', 'location', 'arxiv_ids', 'abstract', 'notes']
  const rows = [header.join(',')]
  for (const item of seminars || []) {
    if (!item) continue
    const arxivIds = collectSeminarArxivIds(item).join('; ')
    rows.push([
      item.date || '',
      item.time || '',
      statusLabel(item),
      item.presenter_name || '',
      item.topic || '',
      item.location || '',
      arxivIds,
      item.abstract || '',
      item.notes || '',
    ].map(csvCell).join(','))
  }
  return `\uFEFF${rows.join('\r\n')}\r\n`
}

export function seminarsMarkdown(seminars = [], options = {}) {
  const list = Array.isArray(seminars) ? seminars.filter(Boolean) : []
  const title = options.title || '学术组会排期清单'
  const lines = [`# ${title}`, '', `导出日程：${list.length} 场`, '']
  if (!list.length) {
    lines.push('暂无可导出的组会日程。')
    return lines.join('\n')
  }
  list.forEach((item, index) => {
    const topic = String(item.topic || '工作汇报（待定）').trim()
    const dateStr = [item.date, item.time].filter(Boolean).join(' ') || '日期待定'
    const presenter = item.presenter_name || '无主讲人（仅 arXiv 文献分享）'
    const status = statusLabel(item)
    lines.push(`## ${index + 1}. ${topic}`)
    lines.push(`- 时间：${dateStr}（${status}）`)
    lines.push(`- 主讲人：${presenter}`)
    if (item.location) lines.push(`- 地点：${item.location}`)
    const arxivIds = collectSeminarArxivIds(item)
    if (arxivIds.length) {
      lines.push(`- 关联文献：${arxivIds.map(id => `[arXiv:${id}](https://arxiv.org/abs/${id})`).join('、')}`)
    }
    if (Array.isArray(item.presentations) && item.presentations.length) {
      const shareSummary = item.presentations
        .map(p => `${p.presenter_name || '成员'}${p.arxiv_id ? ` (${p.arxiv_id})` : ''}`)
        .join('；')
      lines.push(`- arXiv 文献分享：${shareSummary}`)
    }
    if (item.abstract) lines.push(`- 摘要：${String(item.abstract).trim()}`)
    if (item.notes) lines.push(`- 备注：${String(item.notes).trim()}`)
    lines.push('')
  })
  return lines.join('\n').trimEnd() + '\n'
}

export function seminarsIcs(seminars = [], options = {}) {
  const list = Array.isArray(seminars) ? seminars.filter(Boolean) : []
  const includeCancelled = Boolean(options.includeCancelled)
  const calendarName = options.calendarName || '课题组学术组会排期'
  const now = options.now instanceof Date ? options.now : new Date()
  const events = list
    .filter(item => includeCancelled || item.status !== 'cancelled')
    .map(item => ({ ...item, type: 'seminar' }))
  return weekScheduleIcs(events, calendarName, now)
}

function normalizeBaseArxivId(raw) {
  return String(raw || '')
    .trim()
    .replace(/^https?:\/\/(?:arxiv\.org|alphaxiv\.org)\/(?:abs|pdf)\//i, '')
    .replace(/^arXiv:/i, '')
    .replace(/\.pdf$/i, '')
    .replace(/v\d+$/i, '')
    .trim()
}

function makeSeminarBibKey(arxivId, presenterName) {
  const cleanId = normalizeBaseArxivId(arxivId).replace(/[^A-Za-z0-9]/g, '')
  const asciiName = String(presenterName || '')
    .replace(/[^A-Za-z]/g, '')
    .slice(0, 14)
  return asciiName ? `${asciiName}_${cleanId || 'ref'}` : `arXiv_${cleanId || 'ref'}`
}

function collectSeminarArxivEntries(seminar) {
  if (!seminar) return []
  const entries = []
  const seen = new Set()

  const addEntry = (rawId, meta = {}) => {
    const cleanId = normalizeBaseArxivId(rawId)
    if (!cleanId || seen.has(cleanId)) return
    seen.add(cleanId)
    entries.push({
      id: cleanId,
      title: String(meta.title || '').trim(),
      presenter: String(meta.presenter || '').trim(),
      category: String(meta.category || '').trim(),
    })
  }

  if (seminar.paper?.arxiv_id) {
    addEntry(seminar.paper.arxiv_id, {
      title: seminar.paper.title,
      presenter: seminar.presenter_name,
      category: seminar.paper.primary_category,
    })
  }
  if (Array.isArray(seminar.presentations)) {
    for (const p of seminar.presentations) {
      for (const id of extractAllArxivIds(p?.arxiv_id)) {
        addEntry(id, { presenter: p?.presenter_name })
      }
    }
  }
  return entries
}

/**
 * Generates standard INSPIRE-HEP LaTeX (EU) \bibitem entries for all unique arXiv papers
 * associated with a single seminar (main linked paper + all member arXiv presentations).
 */
export function seminarArxivLatexEu(seminar) {
  const entries = collectSeminarArxivEntries(seminar)
  if (!entries.length) return ''

  const talkDate = String(seminar.date || '').trim()
  const talkTopic = String(seminar.topic || '').trim()
  const header = `% BUAA HEP Seminar arXiv References${talkDate ? ` (${talkDate})` : ''}${talkTopic ? ` — ${talkTopic.replace(/\r?\n/g, ' ')}` : ''}`

  const blocks = entries.map((entry) => {
    const key = makeSeminarBibKey(entry.id, entry.presenter)
    const catPart = entry.category ? ` [${entry.category}]` : ''
    const titleLine = entry.title ? `% \`\`${entry.title.replace(/\r?\n/g, ' ')},''\n` : ''
    const presenterNote = entry.presenter ? ` % shared by ${entry.presenter}` : ''
    return `%\\cite{${key}}\n\\bibitem{${key}}\n${titleLine}[arXiv:${entry.id}${catPart}].${presenterNote}`
  })

  return `${header}\n\n${blocks.join('\n\n')}\n`
}

function sanitizeBibtexValue(value) {
  return String(value || '')
    .replace(/\r?\n/g, ' ')
    .replace(/[{}]/g, '')
    .trim()
}

/**
 * Generates clean BibTeX @misc entries for all unique arXiv papers associated with a seminar
 * (main linked paper + all member arXiv presentations).
 */
export function seminarArxivBibtex(seminar) {
  const entries = collectSeminarArxivEntries(seminar)
  if (!entries.length) return ''

  const talkDate = String(seminar.date || '').trim()
  const talkTopic = sanitizeBibtexValue(seminar.topic)
  const header = `% BUAA HEP Seminar BibTeX References${talkDate ? ` (${talkDate})` : ''}${talkTopic ? ` — ${talkTopic}` : ''}`

  const blocks = entries.map((entry) => {
    const key = makeSeminarBibKey(entry.id, entry.presenter)
    const fields = []
    if (entry.title) fields.push(`  title         = {${sanitizeBibtexValue(entry.title)}}`)
    fields.push(`  eprint        = {${entry.id}}`)
    fields.push('  archivePrefix = {arXiv}')
    if (entry.category) fields.push(`  primaryClass  = {${sanitizeBibtexValue(entry.category)}}`)
    fields.push(`  url           = {https://arxiv.org/abs/${entry.id}}`)
    if (entry.presenter) {
      fields.push(`  note          = {Shared by ${sanitizeBibtexValue(entry.presenter)}${talkDate ? ` (${talkDate})` : ''}}`)
    }
    return `@misc{${key},\n${fields.join(',\n')}\n}`
  })

  return `${header}\n\n${blocks.join('\n\n')}\n`
}
