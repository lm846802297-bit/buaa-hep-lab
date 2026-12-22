import { csvCell } from './seminarExport'

const STRAY_CTRL_RE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g
const ALL_CTRL_RE = /[\u0000-\u001f\u007f]+/g
const URL_UNSAFE_RE = /[\u0000-\u001f\u007f\s]/

function cleanSingleLine(value) {
  return String(value ?? '').replace(ALL_CTRL_RE, ' ').replace(/\s+/g, ' ').trim()
}

function sanitizeHttpUrl(value) {
  const raw = String(value ?? '').trim()
  if (!raw || URL_UNSAFE_RE.test(raw) || !/^https?:\/\/[^/\s?#]+/i.test(raw)) return ''
  return raw
}

function markdownSafeUrl(url) {
  return String(url || '').replace(/\(/g, '%28').replace(/\)/g, '%29')
}

function sanitizeIcsUidPart(value, fallback) {
  const clean = String(value ?? '').replace(/[^A-Za-z0-9._-]/g, '')
  return clean || String(fallback)
}

function escapeIcsText(value) {
  return String(value ?? '')
    .replace(STRAY_CTRL_RE, '')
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
      sanitizeHttpUrl(conf.website_url),
      sanitizeHttpUrl(conf.registration_url),
      conf.notes || '',
    ].map(csvCell).join(','))
  }
  return `\uFEFF${rows.join('\r\n')}\r\n`
}

export function conferencesMarkdown(conferences = [], options = {}) {
  const list = Array.isArray(conferences) ? conferences.filter(Boolean) : []
  const title = cleanSingleLine(options.title) || '学术会议追踪清单'
  const lines = [`# ${title}`, '', `导出会议：${list.length} 场`, '']
  if (!list.length) {
    lines.push('暂无可导出的学术会议。')
    return lines.join('\n')
  }
  list.forEach((conf, idx) => {
    const name = cleanSingleLine(conf.title) || '未命名学术会议'
    const startDate = cleanSingleLine(conf.date)
    const endDate = cleanSingleLine(conf.end_date)
    const subType = cleanSingleLine(conf.sub_type)
    const dateRange = startDate
      ? (endDate && endDate !== startDate ? `${startDate} ~ ${endDate}` : startDate)
      : '日期待定'
    lines.push(`## ${idx + 1}. ${name}`)
    lines.push(`- 会议日期：${dateRange}${subType ? `（${subType}）` : ''}`)
    const place = [cleanSingleLine(conf.city), cleanSingleLine(conf.location)].filter(Boolean).join(' · ')
    if (place) lines.push(`- 地点：${place}`)
    const organizer = cleanSingleLine(conf.organizer)
    if (organizer) lines.push(`- 主办单位：${organizer}`)
    const deadlines = []
    const absDl = cleanSingleLine(conf.abstract_deadline)
    const ebDl = cleanSingleLine(conf.early_bird_deadline)
    const regDl = cleanSingleLine(conf.registration_deadline)
    if (absDl) deadlines.push(`摘要截止 ${absDl}`)
    if (ebDl) deadlines.push(`早鸟截止 ${ebDl}`)
    if (regDl) deadlines.push(`注册截止 ${regDl}`)
    if (deadlines.length) lines.push(`- 关键截止：${deadlines.join('；')}`)
    const links = []
    const websiteUrl = sanitizeHttpUrl(conf.website_url)
    const registrationUrl = sanitizeHttpUrl(conf.registration_url)
    if (websiteUrl) links.push(`[会议官网](${markdownSafeUrl(websiteUrl)})`)
    if (registrationUrl) links.push(`[注册入口](${markdownSafeUrl(registrationUrl)})`)
    if (links.length) lines.push(`- 链接：${links.join(' · ')}`)
    const notes = cleanSingleLine(conf.notes)
    if (notes) lines.push(`- 备注：${notes}`)
    lines.push('')
  })
  return lines.join('\n').trimEnd() + '\n'
}

export function conferencesIcs(conferences = [], options = {}) {
  const list = Array.isArray(conferences) ? conferences.filter(Boolean) : []
  const calendarName = cleanSingleLine(options.calendarName) || '高能物理学术会议日程'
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
    const uidPart = sanitizeIcsUidPart(conf.id, idx + 1)
    const uid = `conf-${uidPart}-${startCompact}@laborbit.buaa-hep`
    const websiteUrl = sanitizeHttpUrl(conf.website_url)
    const descParts = []
    if (conf.organizer) descParts.push(`主办：${conf.organizer}`)
    if (conf.abstract_deadline) descParts.push(`摘要截止：${conf.abstract_deadline}`)
    if (conf.early_bird_deadline) descParts.push(`早鸟截止：${conf.early_bird_deadline}`)
    if (conf.registration_deadline) descParts.push(`注册截止：${conf.registration_deadline}`)
    if (websiteUrl) descParts.push(`官网：${websiteUrl}`)
    if (conf.notes) descParts.push(String(conf.notes).trim())
    const loc = [conf.city, conf.location].filter(Boolean).join(' · ')

    lines.push('BEGIN:VEVENT')
    lines.push(foldIcsLine(`UID:${uid}`))
    lines.push(`DTSTAMP:${dtstamp}`)
    lines.push(`DTSTART;VALUE=DATE:${startCompact}`)
    if (endExclusive) lines.push(`DTEND;VALUE=DATE:${endExclusive}`)
    lines.push(foldIcsLine(`SUMMARY:${escapeIcsText(conf.title || '学术会议')}`))
    if (loc) lines.push(foldIcsLine(`LOCATION:${escapeIcsText(loc)}`))
    if (websiteUrl) lines.push(foldIcsLine(`URL:${websiteUrl}`))
    if (descParts.length) lines.push(foldIcsLine(`DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`))
    lines.push('END:VEVENT')
  })

  lines.push('END:VCALENDAR')
  return `${lines.join('\r\n')}\r\n`
}
