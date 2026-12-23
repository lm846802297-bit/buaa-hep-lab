import { describe, expect, it } from 'vitest'
import {
  deduplicateTalks,
  getConferencePriorityInfo,
  computeUpcomingConferences,
  formatHomeConfDateValue,
  getHomeConfDeadlineBadgeValue,
} from './homeConferences.js'

describe('homeConferences', () => {
  it('deduplicates talks and conferences cleanly and ignores null/non-array inputs', () => {
    expect(deduplicateTalks(null)).toEqual([])
    const deduped = deduplicateTalks([
      null,
      { id: 1, date: '2026-05-10', title: '【学术报告】Dark Matter Axions', speaker: 'Alice Wang' },
      { id: 2, date: '2026-05-10', title: 'Dark Matter Axions', speaker: 'Alice Wang' },
      { id: 3, date: '2026-05-10', end_date: '2026-05-14', title: 'Dark Matter Axions', speaker: 'Alice Wang' },
    ])
    expect(deduped).toHaveLength(2)
    expect(deduped[0].type).toBe('talk')
    expect(deduped[1].type).toBe('conference')
  })

  it('computes priority info, sorts upcoming conferences, and rejects malformed dates', () => {
    expect(getConferencePriorityInfo(null, '2026-05-01')).toBeNull()
    expect(getConferencePriorityInfo({ date: '2026-05-10' }, 'bad-date')).toBeNull()

    const confA = {
      id: 1,
      event_type: 'conference',
      date: '2026-06-01',
      end_date: '2026-06-05',
      abstract_deadline: '2026-05-03',
      registration_deadline: '2026-05-20',
    }
    const confB = {
      id: 2,
      event_type: 'conference',
      date: '2026-04-29',
      end_date: '2026-05-02',
    }
    const upcoming = computeUpcomingConferences([null, confA, confB, { id: 3, date: '2026-05-05' }], '2026-05-01')
    expect(upcoming.map((c) => c.id)).toEqual([2, 1])
    expect(upcoming[0]._priority.priorityType).toBe('ongoing')
    expect(upcoming[1]._priority.priorityType).toBe('abstract')
  })

  it('formats dates and deadline badges safely', () => {
    expect(formatHomeConfDateValue({ date: 'bad' }, '2026-05-01')).toBe('')
    expect(formatHomeConfDateValue({ date: '2026-05-10' }, '2026-05-01')).toBe('05.10')
    expect(formatHomeConfDateValue({ date: '2026-05-10', end_date: '2026-05-14' }, '2026-05-01')).toBe('05.10 - 14')
    expect(formatHomeConfDateValue({ date: '2027-01-29', end_date: '2027-02-02' }, '2026-05-01')).toBe("'27.01.29 - 02.02")

    expect(getHomeConfDeadlineBadgeValue(null, '2026-05-01')).toBeNull()
    expect(getHomeConfDeadlineBadgeValue({ date: '2026-05-02', abstract_deadline: '2026-05-01' }, '2026-05-01')).toEqual({
      text: '摘要今天截止',
      isUrgent: true,
    })
    expect(getHomeConfDeadlineBadgeValue({ date: '2026-06-15', registration_deadline: '2026-05-20' }, '2026-05-01')).toEqual({
      text: '报名 05.20 截止',
      isUrgent: false,
    })
    expect(getHomeConfDeadlineBadgeValue({ date: '2026-04-28', end_date: '2026-05-03' }, '2026-05-01')).toEqual({
      text: '正在举行',
      isUrgent: true,
    })
  })
})
