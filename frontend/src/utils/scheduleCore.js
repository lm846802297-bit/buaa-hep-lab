import { isDemoMode } from '../mock/isDemoFlag'
import { DEMO_BASE_DATE_STR } from '../mock/demoConstants.js'

export const DEMO_FROZEN_DATE_STR = DEMO_BASE_DATE_STR
export const DEMO_FROZEN_TIME_MS = Date.parse(`${DEMO_BASE_DATE_STR}T12:00:00+08:00`)

// Calendar arithmetic uses UTC only as a timezone-free carrier for YYYY-MM-DD.
// Actual seminar times always refer to the research group's Asia/Shanghai zone.
export function parseDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [y, m, d] = value.split('-').map(Number)
  const result = new Date(0)
  result.setUTCFullYear(y, m - 1, d)
  result.setUTCHours(0, 0, 0, 0)
  return result.getUTCFullYear() === y && result.getUTCMonth() === m - 1 && result.getUTCDate() === d ? result : null
}

export const dateString = date => date.toISOString().slice(0, 10)

export function addDays(value, count) {
  const date = parseDate(value)
  if (!date || !Number.isFinite(count)) throw new Error('无效日期')
  date.setUTCDate(date.getUTCDate() + Math.trunc(count))
  return dateString(date)
}

export function monday(value) {
  const date = parseDate(value)
  if (!date) throw new Error('无效日期')
  return addDays(value, -((date.getUTCDay() + 6) % 7))
}

export function shanghaiToday(now) {
  if (now === undefined) {
    if (isDemoMode()) return DEMO_FROZEN_DATE_STR
    now = new Date()
  }
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now).map(p => [p.type, p.value]))
  return `${p.year}-${p.month}-${p.day}`
}

export function timeString(value) {
  if (typeof value !== 'string') return null
  const match = /^(\d{1,2})[:：](\d{2})$/.exec(value.trim())
  if (!match || +match[1] > 23 || +match[2] > 59) return null
  return `${match[1].padStart(2, '0')}:${match[2]}`
}

export function seminarTime(item) {
  if (!item || typeof item !== 'object') return NaN
  const time = timeString(item.time)
  return parseDate(item.date) && time ? Date.parse(`${item.date}T${time}:00+08:00`) : NaN
}

export function eventTime(item, defaultTime = '14:30') {
  if (!item || typeof item !== 'object') return NaN
  const time = timeString(item.time) || defaultTime
  return parseDate(item.date) ? Date.parse(`${item.date}T${time}:00+08:00`) : NaN
}

export function isSeminarCompleted(item, now) {
  if (!item || typeof item !== 'object') return false
  if (item.status === 'completed') return true
  if (item.status === 'cancelled') return false
  const effectiveNow = (now === undefined && isDemoMode()) ? DEMO_FROZEN_TIME_MS : (now ?? Date.now())
  const today = shanghaiToday(new Date(effectiveNow))
  return Boolean(item.date && item.date < today)
}

export function effectiveSeminarStatus(item, now) {
  if (!item || typeof item !== 'object') return 'upcoming'
  if (item.status === 'cancelled') return 'cancelled'
  if (isSeminarCompleted(item, now)) return 'completed'
  return 'upcoming'
}

export const sortSeminars = items => (Array.isArray(items) ? [...items].filter(x => x && typeof x === 'object') : [])
  .sort((a, b) => `${a.date || ''} ${timeString(a.time) || a.time || ''}`.localeCompare(`${b.date || ''} ${timeString(b.time) || b.time || ''}`) || (Number(a.id) || 0) - (Number(b.id) || 0))

export function nextSeminar(items, now) {
  const effectiveNow = (now === undefined && isDemoMode()) ? DEMO_FROZEN_TIME_MS : (now ?? Date.now())
  return sortSeminars(items).find(item => effectiveSeminarStatus(item, effectiveNow) === 'upcoming' && seminarTime(item) >= effectiveNow) || null
}
