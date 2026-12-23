import { describe, expect, it } from 'vitest'
import {
  parseDate,
  dateString,
  addDays,
  monday,
  shanghaiToday,
  timeString,
  seminarTime,
  eventTime,
  isSeminarCompleted,
  effectiveSeminarStatus,
  sortSeminars,
  nextSeminar,
} from './scheduleCore.js'

describe('scheduleCore', () => {
  it('parses valid calendar dates, rejects invalid calendar dates, and guards non-finite addDays', () => {
    const d = parseDate('2026-05-01')
    expect(d).not.toBeNull()
    expect(dateString(d)).toBe('2026-05-01')
    expect(parseDate('2026-02-30')).toBeNull()
    expect(parseDate('bad')).toBeNull()

    expect(addDays('2026-05-01', 3)).toBe('2026-05-04')
    expect(() => addDays('2026-05-01', Number.NaN)).toThrow('无效日期')
    expect(() => addDays('2026-05-01', Number.POSITIVE_INFINITY)).toThrow('无效日期')
    expect(monday('2026-05-03')).toBe('2026-04-27')
    expect(shanghaiToday(new Date('2026-05-01T18:00:00Z'))).toBe('2026-05-02')
  })

  it('normalizes time strings, evaluates seminar status, sorts, and finds nextSeminar safely', () => {
    expect(timeString('9：30')).toBe('09:30')
    expect(timeString('24:00')).toBeNull()
    expect(seminarTime(null)).toBeNaN()
    expect(eventTime(null)).toBeNaN()
    expect(eventTime({ date: '2026-05-05' })).toBe(Date.parse('2026-05-05T14:30:00+08:00'))

    const now = Date.parse('2026-05-05T10:00:00+08:00')
    const past = { id: 1, date: '2026-05-04', time: '14:00', status: 'upcoming' }
    const cancelled = { id: 2, date: '2026-05-06', time: '14:00', status: 'cancelled' }
    const soon = { id: 3, date: '2026-05-05', time: '15:00', status: 'upcoming' }
    const later = { id: 4, date: '2026-05-08', time: '09:00', status: 'upcoming' }

    expect(isSeminarCompleted(past, now)).toBe(true)
    expect(effectiveSeminarStatus(cancelled, now)).toBe('cancelled')
    expect(effectiveSeminarStatus(null, now)).toBe('upcoming')

    const sorted = sortSeminars([later, null, soon, past])
    expect(sorted.map((s) => s.id)).toEqual([1, 3, 4])

    const next = nextSeminar([past, cancelled, later, soon], now)
    expect(next?.id).toBe(3)
  })
})
