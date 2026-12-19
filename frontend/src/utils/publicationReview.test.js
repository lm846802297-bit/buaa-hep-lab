import { describe, expect, it } from 'vitest'
import { publicationReviewStatus, PUBLICATION_REVIEW_INTERVAL_DAYS } from './publicationReview'

const today = new Date('2026-10-21T12:00:00.000Z')

describe('publication review freshness', () => {
  it('keeps recently checked records current', () => {
    expect(publicationReviewStatus('2026-10-20', today).status).toBe('current')
  })

  it('marks metadata stale only after the review interval', () => {
    expect(PUBLICATION_REVIEW_INTERVAL_DAYS).toBe(180)
    expect(publicationReviewStatus('2026-04-24', today).status).toBe('current')
    expect(publicationReviewStatus('2026-04-23', today).status).toBe('stale')
  })

  it('never treats missing, malformed, impossible or future dates as verified', () => {
    expect(publicationReviewStatus('', today).status).toBe('unverified')
    expect(publicationReviewStatus('2026-13-40', today).status).toBe('invalid')
    expect(publicationReviewStatus('2026-10-22', today).status).toBe('current')
    expect(publicationReviewStatus('2026-10-22', today).label).toContain('时区边界')
    expect(publicationReviewStatus('2026-10-23', today).status).toBe('invalid')
  })
})

describe('publication review localization', () => {
  it('returns English labels when locale is en', () => {
    const today = new Date('2026-10-21T00:00:00Z')
    expect(publicationReviewStatus('2026-10-20', today, PUBLICATION_REVIEW_INTERVAL_DAYS, 'en').label).toBe('Verified 2026-10-20')
    expect(publicationReviewStatus('2026-04-23', today, PUBLICATION_REVIEW_INTERVAL_DAYS, 'en').label).toContain('Review due')
    expect(publicationReviewStatus('', today, PUBLICATION_REVIEW_INTERVAL_DAYS, 'en').label).toContain('Not yet verified')
    expect(publicationReviewStatus('2026-10-22', today, PUBLICATION_REVIEW_INTERVAL_DAYS, 'en').label).toContain('Timezone boundary')
    expect(publicationReviewStatus('2026-10-23', today, PUBLICATION_REVIEW_INTERVAL_DAYS, 'en').label).toContain('future')
  })
})
