import { publicationReviewStatus } from './publicationReview'

function parseEventDate(value) {
  if (typeof value !== 'string' || !value.trim()) return null
  const time = Date.parse(value)
  return Number.isFinite(time) ? time : null
}

function isPublicEventRecord(event) {
  return !!event && event.visibility === 'public' &&
    typeof event.id === 'string' && event.id.trim() !== '' &&
    typeof event.title === 'string' && event.title.trim() !== '' &&
    parseEventDate(event.start_at) !== null &&
    parseEventDate(event.end_at) !== null &&
    parseEventDate(event.end_at) > parseEventDate(event.start_at)
}

export function listPublicUpcomingEvents(events, now = new Date()) {
  const nowMs = now.getTime()
  return (Array.isArray(events) ? events : [])
    .filter(event => isPublicEventRecord(event) &&
      event.status === 'scheduled' &&
      parseEventDate(event.end_at) >= nowMs &&
      publicationReviewStatus(event.last_verified_at, now).status === 'current')
    .sort((a, b) => parseEventDate(a.start_at) - parseEventDate(b.start_at))
}

export function listPublicArchivedEvents(events, now = new Date()) {
  const nowMs = now.getTime()
  return (Array.isArray(events) ? events : [])
    .filter(event => isPublicEventRecord(event) && (
      event.status === 'completed' ||
      event.status === 'cancelled' ||
      parseEventDate(event.end_at) < nowMs
    ))
    .sort((a, b) => parseEventDate(b.start_at) - parseEventDate(a.start_at))
}

function escapeIcsText(value = '') {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
}

function foldIcsLine(line) {
  const encoder = new TextEncoder()
  const output = []
  let current = ''
  let octets = 0
  for (const character of line) {
    const characterOctets = encoder.encode(character).length
    if (octets + characterOctets > 75) {
      output.push(current)
      current = ` ${character}`
      octets = 1 + characterOctets
    } else {
      current += character
      octets += characterOctets
    }
  }
  output.push(current)
  return output.join('\r\n')
}

function formatIcsDate(value) {
  const date = new Date(value)
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

export function buildPublicIcsCalendar(events, now = new Date()) {
  const items = listPublicUpcomingEvents(events, now)
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BUAA HEP Hub//Public Academic Events//ZH',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:BUAA HEP Hub - Public Academic Events',
  ]

  for (const event of items) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${encodeURIComponent(event.id)}@buaa-hep-hub.pages.dev`,
      `DTSTAMP:${formatIcsDate(now.toISOString())}`,
      `DTSTART:${formatIcsDate(event.start_at)}`,
      `DTEND:${formatIcsDate(event.end_at)}`,
      `SUMMARY:${escapeIcsText(event.title)}`,
      ...(event.speaker ? [`X-SPEAKER:${escapeIcsText(event.speaker)}`] : []),
      ...(event.location ? [`LOCATION:${escapeIcsText(event.location)}`] : []),
      ...(event.abstract ? [`DESCRIPTION:${escapeIcsText(event.abstract)}`] : []),
      ...(event.source_url ? [`URL:${escapeIcsText(event.source_url)}`] : []),
      'STATUS:CONFIRMED',
      'END:VEVENT',
    )
  }

  lines.push('END:VCALENDAR')
  return lines.map(foldIcsLine).join('\r\n') + '\r\n'
}

function formatIcsAllDay(dateStr) {
  return String(dateStr || '').replace(/-/g, '')
}

function nextIsoDay(dateStr) {
  const parsed = new Date(`${dateStr}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime())) return dateStr
  parsed.setUTCDate(parsed.getUTCDate() + 1)
  return parsed.toISOString().slice(0, 10)
}

export function buildCuratedHepIcsCalendar(events, now = new Date()) {
  const items = (Array.isArray(events) ? events : []).filter(ev =>
    ev && typeof ev.id === 'string' && typeof ev.name === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(ev.start || '')
  )
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BUAA HEP Hub//Curated HEP Community Events//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:BUAA HEP Hub - Curated HEP Events',
  ]

  for (const ev of items) {
    const endDate = /^\d{4}-\d{2}-\d{2}$/.test(ev.end || '') ? ev.end : ev.start
    const descParts = [
      ev.speaker ? `Speaker: ${ev.speaker}` : '',
      ev.topics?.length ? `Topics: ${ev.topics.join(', ')}` : '',
      ev.platform ? `Notes: ${ev.platform}` : '',
      ev.fundingNote ? `Registration/Funding: ${ev.fundingNote}` : '',
      ev.checkedOn ? `Verified on: ${ev.checkedOn}` : '',
    ].filter(Boolean)

    lines.push(
      'BEGIN:VEVENT',
      `UID:hep-${encodeURIComponent(ev.id)}@buaa-hep-hub.pages.dev`,
      `DTSTAMP:${formatIcsDate(now.toISOString())}`,
      `DTSTART;VALUE=DATE:${formatIcsAllDay(ev.start)}`,
      `DTEND;VALUE=DATE:${formatIcsAllDay(nextIsoDay(endDate))}`,
      `SUMMARY:${escapeIcsText(ev.name)}`,
      ...(ev.city ? [`LOCATION:${escapeIcsText(ev.city)}`] : []),
      ...(descParts.length ? [`DESCRIPTION:${escapeIcsText(descParts.join(' | '))}`] : []),
      ...(ev.url ? [`URL:${escapeIcsText(ev.url)}`] : []),
      'STATUS:CONFIRMED',
      'END:VEVENT',
    )
  }

  lines.push('END:VCALENDAR')
  return lines.map(foldIcsLine).join('\r\n') + '\r\n'
}


export function buildGoogleCalendarUrl(ev) {
  if (!ev || typeof ev.name !== 'string' || !ev.name.trim()) return ''
  const start = String(ev.start || '').slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return ''
  const rawEnd = String(ev.end || '').slice(0, 10)
  const endDate = /^\d{4}-\d{2}-\d{2}$/.test(rawEnd) && rawEnd >= start ? rawEnd : start
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: ev.name.trim(),
    dates: `${formatIcsAllDay(start)}/${formatIcsAllDay(nextIsoDay(endDate))}`,
  })
  if (ev.city && String(ev.city).trim()) {
    params.set('location', String(ev.city).trim())
  }
  const details = [
    ev.speaker ? `Speaker: ${ev.speaker}` : '',
    ev.topics?.length ? `Topics: ${ev.topics.join(', ')}` : '',
    ev.platform ? `Notes: ${ev.platform}` : '',
    ev.fundingNote ? `Registration/Funding: ${ev.fundingNote}` : '',
    ev.url ? `Official URL: ${ev.url}` : '',
  ].filter(Boolean).join('\n')
  if (details) {
    params.set('details', details)
  }
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

export function hepEventCountdown(ev, todayIso) {
  const start = String(ev?.start || '').slice(0, 10)
  const end = String(ev?.end || start).slice(0, 10)
  const ref = String(todayIso || new Date().toISOString().slice(0, 10)).slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(ref)) return null
  if (end < ref) return { state: 'past', days: 0 }
  if (start <= ref && end >= ref) return { state: 'ongoing', days: 0 }
  const startMs = Date.parse(`${start}T00:00:00Z`)
  const refMs = Date.parse(`${ref}T00:00:00Z`)
  const days = Math.max(0, Math.round((startMs - refMs) / 86400000))
  if (days === 0) return { state: 'today', days: 0 }
  return { state: 'upcoming', days }
}
function escapeCsvCell(value = '') {
  const raw = String(value ?? '')
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw
  return `"${safe.replace(/"/g, '""')}"`
}

export function curatedHepEventsCsv(events) {
  const items = (Array.isArray(events) ? events : []).filter(ev =>
    ev && typeof ev.name === 'string' && ev.name.trim() !== ''
  )
  const header = 'name,start,end,region,type,format,city,speaker,topics,deadline,deadline_kind,funding_note,url,checked_on'
  const rows = items.map(ev => [
    ev.name,
    ev.start || '',
    ev.end || ev.start || '',
    ev.region || '',
    ev.type || '',
    ev.format || '',
    ev.city || '',
    ev.speaker || '',
    Array.isArray(ev.topics) ? ev.topics.join('; ') : '',
    ev.deadline || '',
    ev.deadlineKind || '',
    ev.fundingNote || '',
    ev.url || '',
    ev.checkedOn || '',
  ].map(escapeCsvCell).join(','))
  return [header, ...rows].join('\n')
}

export function curatedHepEventsMarkdown(events, locale = 'zh') {
  const isEn = locale === 'en'
  const items = (Array.isArray(events) ? events : []).filter(ev =>
    ev && typeof ev.name === 'string' && ev.name.trim() !== ''
  )
  return items.map((ev, index) => {
    const start = String(ev.start || '').trim()
    const end = String(ev.end || '').trim()
    const dateRange = start && end && end !== start ? `${start} – ${end}` : (start || end)
    const titlePart = ev.url ? `[**${ev.name.trim()}**](${ev.url})` : `**${ev.name.trim()}**`
    const meta = [
      dateRange,
      ev.city ? String(ev.city).trim() : '',
      ev.speaker ? `${isEn ? 'Speaker' : '报告人'}: ${String(ev.speaker).trim()}` : '',
      ev.deadline ? `${isEn ? 'Deadline' : '截止'}: ${ev.deadline}` : '',
      Array.isArray(ev.topics) && ev.topics.length ? ev.topics.join(' · ') : '',
    ].filter(Boolean)
    return `${index + 1}. ${titlePart}${meta.length ? ` — ${meta.join(' | ')}` : ''}`
  }).join('\n')
}
