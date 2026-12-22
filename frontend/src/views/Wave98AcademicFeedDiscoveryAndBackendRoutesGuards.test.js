import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const read = (rel) => readFileSync(resolve(process.cwd(), rel), 'utf8')

describe('Wave 98: Public HTML academic feed auto-discovery & resources route hardening guards', () => {
  it('declares all 4 machine-readable academic feed alternate links in index.html matching _headers MIME types', () => {
    const html = read('index.html')
    const headers = read('public/_headers')

    const expectedFeeds = [
      { type: 'application/rss+xml', href: '/rss.xml' },
      { type: 'application/x-bibtex', href: '/publications.bib' },
      { type: 'application/vnd.citationstyles.csl+json', href: '/publications.csl.json' },
      { type: 'text/calendar', href: '/buaa-hep-events.ics' },
    ]
    for (const feed of expectedFeeds) {
      expect(html).toContain(`rel="alternate" type="${feed.type}"`)
      expect(html).toContain(`href="${feed.href}"`)
      expect(headers).toContain(feed.href)
      expect(headers).toContain(feed.type)
    }
  })

  it('hardens resources.ts against control characters and reserved category 全部', () => {
    const src = read('functions/api/routes/resources.ts')
    expect(src).toContain('CONTROL_CHAR_RE.test(rawQ)')
    expect(src).toContain('CONTROL_CHAR_RE.test(category)')
    expect(src).toContain("category === '全部'")
    expect(src).toContain("String(category) === '全部'")
  })
})
