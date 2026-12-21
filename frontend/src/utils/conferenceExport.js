import { csvCell } from './seminarExport'
function escapeIcsText(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n')
}

function formatUtcStamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
}

function nextDayCompact(isoDate) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || '').trim())
  if (!match) return ''
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + 1))
  const y = dt.getUTCFullYear()
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0')
  const d = String(dt.getUTCDate()).padStart(2, '0')
  return `${y}${m}${d}`
}

function compactIsoDate(isoDate) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || '').trim())
  return match ? `${match[1]}${match[2]}${match[3]}` : ''
}

function foldIcsLine(line) {
  const str = String(line || '')
  if (str.length <= 73) return str
  const parts = [str.slice(0, 73)]
  let i = 73
  while (i < str.length) {
    parts.push(' ' + str.slice(i, i + 72))
    i += 72
  }
  return parts.join('\r\n')
}

export function conferencesCsv(conferences = []) {
  const header = [
    'date',
    'end_date',
    'title',
    'sub_type',
    'city',
    'location',
    'organizer',
    'abstract_deadline',
    'early_bird_deadline',
    'registration_deadline',
    'website_url',
    'registration_url',
    'notes',
  ]
  const rows = [header.join(',')]
  for (const conf of conferences || []) {
    if (!conf) continue
    rows.push([
      conf.date || '',
      conf.end_date || '',
      conf.title || '',
      conf.sub_type || '',
      conf.city || '',
      conf.location || '',
      conf.organizer || '',
      conf.abstract_deadline || '',
      conf.early_bird_deadline || '',
      conf.registration_deadline || '',
      conf.website_url || '',
      conf.registration_url || '',
      conf.notes || '',
    ].map(csvCell).join(','))
  }
  return `\uFEFF${rows.join('\r\n')}\r\n`
}

export function conferencesMarkdown(conferences = [], options = {}) {
  const list = Array.isArray(conferences) ? conferences.filter(Boolean) : []
  const title = options.title || '学术会议追踪清单'
  const lines = [`# ${title}`, '', `导出会议：${list.length} 场`, '']
  if (!list.length) {
    lines.push('暂无可导出的学术会议。')
    return lines.join('\n')
  }
  list.forEach((conf, idx) => {
    const name = String(conf.title || '未命名学术会议').trim()
    const dateRange = conf.date
      ? (conf.end_date && conf.end_date !== conf.date ? `${conf.date} ~ ${conf.end_date}` : conf.date)
      : '日期待定'
    lines.push(`## ${idx + 1}. ${name}`)
    lines.push(`- 会议日期：${dateRange}${conf.sub_type ? `（${conf.sub_type}）` : ''}`)
    const place = [conf.city, conf.location].filter(Boolean).join(' · ')
    if (place) lines.push(`- 地点：${place}`)
    if (conf.organizer) lines.push(`- 主办单位：${conf.organizer}`)
    const deadlines = []
    if (conf.abstract_deadline) deadlines.push(`摘要截止 ${conf.abstract_deadline}`)
    if (conf.early_bird_deadline) deadlines.push(`早鸟截止 ${conf.early_bird_deadline}`)
    if (conf.registration_deadline) deadlines.push(`注册截止 ${conf.registration_deadline}`)
    if (deadlines.length) lines.push(`- 关键截止：${deadlines.join('；')}`)
    const links = []
    if (conf.website_url) links.push(`[会议官网](${conf.website_url})`)
    if (conf.registration_url) links.push(`[注册入口](${conf.registration_url})`)
    if (links.length) lines.push(`- 链接：${links.join(' · ')}`)
    if (conf.notes) lines.push(`- 备注：${String(conf.notes).trim()}`)
    lines.push('')
  })
  return lines.join('\n').trimEnd() + '\n'
}

export function conferencesIcs(conferences = [], options = {}) {
  const list = Array.isArray(conferences) ? conferences.filter(Boolean) : []
  const calendarName = options.calendarName || '高能物理学术会议日程'
  const now = options.now instanceof Date ? options.now : new Date()
  const dtstamp = formatUtcStamp(now)
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BUAA HEP LabOrbit//Conferences Export//ZH',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    foldIcsLine(`X-WR-CALNAME:${escapeIcsText(calendarName)}`),
    'X-WR-TIMEZONE:Asia/Shanghai',
  ]

  list.forEach((conf, idx) => {
    const startCompact = compactIsoDate(conf.date)
    if (!startCompact) return
    const endSource = compactIsoDate(conf.end_date) ? conf.end_date : conf.date
    const endExclusive = nextDayCompact(endSource)
    const uid = `conf-${conf.id || idx + 1}-${startCompact}@laborbit.buaa-hep`
    const descParts = []
    if (conf.organizer) descParts.push(`主办：${conf.organizer}`)
    if (conf.abstract_deadline) descParts.push(`摘要截止：${conf.abstract_deadline}`)
    if (conf.early_bird_deadline) descParts.push(`早鸟截止：${conf.early_bird_deadline}`)
    if (conf.registration_deadline) descParts.push(`注册截止：${conf.registration_deadline}`)
    if (conf.website_url) descParts.push(`官网：${conf.website_url}`)
    if (conf.notes) descParts.push(String(conf.notes).trim())
    const loc = [conf.city, conf.location].filter(Boolean).join(' · ')

    lines.push('BEGIN:VEVENT')
    lines.push(foldIcsLine(`UID:${uid}`))
    lines.push(`DTSTAMP:${dtstamp}`)
    lines.push(`DTSTART;VALUE=DATE:${startCompact}`)
    if (endExclusive) lines.push(`DTEND;VALUE=DATE:${endExclusive}`)
    lines.push(foldIcsLine(`SUMMARY:${escapeIcsText(conf.title || '学术会议')}`))
    if (loc) lines.push(foldIcsLine(`LOCATION:${escapeIcsText(loc)}`))
    if (conf.website_url) lines.push(foldIcsLine(`URL:${conf.website_url}`))
    if (descParts.length) lines.push(foldIcsLine(`DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`))
    lines.push('END:VEVENT')
  })

  lines.push('END:VCALENDAR')
  return `${lines.join('\r\n')}\r\n`
}
