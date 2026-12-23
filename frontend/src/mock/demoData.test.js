import { describe, expect, it } from 'vitest'
import {
  DEMO_BASE_DATE_STR,
  DEMO_MEMBERS,
  DEMO_SITE_CONFIG,
  DEMO_SEMINARS,
  DEMO_ARXIV_PAPERS,
  DEMO_NOTICES,
  DEMO_RESOURCES_CATEGORIES,
  DEMO_BOOKS,
  DEMO_LIBRARY_PAPERS,
  DEMO_EMAILS,
  DEMO_FEEDBACK_ITEMS,
  DEMO_FAVORITES,
} from './demoData.js'

describe('demoData', () => {
  it('exports coherent fictional sandbox datasets with valid HTTPS URLs and .invalid sender emails', () => {
    expect(DEMO_BASE_DATE_STR).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(DEMO_SITE_CONFIG.initialized).toBe(true)
    expect(DEMO_SEMINARS.length).toBe(5)
    expect(DEMO_ARXIV_PAPERS.length).toBeGreaterThan(0)
    expect(DEMO_LIBRARY_PAPERS.length).toBe(DEMO_ARXIV_PAPERS.length)
    expect(DEMO_NOTICES.length).toBeGreaterThan(0)
    expect(DEMO_RESOURCES_CATEGORIES.every((c) => c.is_default)).toBe(true)
    expect(DEMO_BOOKS.every((b) => b.url.startsWith('https://'))).toBe(true)
    expect(DEMO_EMAILS.every((e) => e.sender_email.endsWith('@example.invalid'))).toBe(true)
    expect(DEMO_FEEDBACK_ITEMS.length).toBe(2)
    expect(DEMO_FAVORITES.length).toBeGreaterThanOrEqual(2)
    expect(DEMO_MEMBERS.length).toBeGreaterThanOrEqual(4)
  })
})
