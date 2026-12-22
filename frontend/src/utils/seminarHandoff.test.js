import { describe, expect, it } from 'vitest'
import {
  appendArxivIdList,
  buildSeminarScheduleQuery,
  normalizeArxivIdForSeminar,
  parseSeminarScheduleQuery,
} from './seminarHandoff'

describe('utils/seminarHandoff', () => {
  it('enforces strict arXiv identifier boundaries and rejects control chars or bogus prefixes', () => {
    expect(normalizeArxivIdForSeminar('https://arxiv.org/pdf/2405.00123v2.pdf?download=1')).toBe('2405.00123')
    expect(normalizeArxivIdForSeminar('arXiv:hep-ph/0501234v1')).toBe('hep-ph/0501234')
    expect(normalizeArxivIdForSeminar('12345.678901')).toBe('')
    expect(normalizeArxivIdForSeminar('evil-prefix/1234567')).toBe('')
    expect(normalizeArxivIdForSeminar('2405.00123\r\n')).toBe('')
    expect(normalizeArxivIdForSeminar('javascript:alert(1)')).toBe('')
  })

  it('scrubs control characters from schedule handoff titles and deduplicates arXiv lists case-insensitively', () => {
    const q = buildSeminarScheduleQuery({
      arxiv_id: '2405.00123v3',
      title: 'Higgs\u0000\u0007\nCouplings\tStudy',
    })
    expect(q).toEqual({
      view: 'timeline',
      schedule_arxiv: '2405.00123',
      schedule_title: 'Higgs Couplings Study',
    })
    expect(parseSeminarScheduleQuery(q)).toEqual({
      arxivId: '2405.00123',
      title: 'Higgs Couplings Study',
    })
    expect(appendArxivIdList('HEP-PH/0501234, invalid/9999999', 'hep-ph/0501234v2')).toBe('hep-ph/0501234')
    expect(appendArxivIdList('2405.00123', '2501.00421v1')).toBe('2405.00123, 2501.00421')
  })
})
