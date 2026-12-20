import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parse } from '@vue/compiler-sfc'
import { describe, expect, it } from 'vitest'
import {
  buildArxivSearchQuery,
  extractStrictBaseArxivId,
  normalizeInterestPreferences,
  parseArxivAtomFeed,
  parseArxivRssFeed,
  rankRecommendedPapers,
} from '../../functions/api/utils/arxivDiscovery'
import { DEMO_DISCOVERY_CANDIDATES, scoreDiscoveryPaper } from '../utils/arxivDiscoveryPresets'

const ROOT = resolve(process.cwd(), '..')
const read = (rel) => readFileSync(resolve(ROOT, rel), 'utf8')

describe('Wave 46 personalized arXiv discovery engine and UI guards', () => {
  it('parses and deduplicates arXiv Atom XML and RSS fallback feeds accurately', () => {
    const atomXml = `<?xml version="1.0" encoding="UTF-8"?>
      <feed xmlns="http://www.w3.org/2005/Atom" xmlns:arxiv="http://arxiv.org/schemas/atom">
        <entry>
          <id>http://arxiv.org/abs/2602.04118v2</id>
          <published>2026-09-19T14:00:00Z</published>
          <updated>2026-09-19T16:00:00Z</updated>
          <title>Axion &amp; Dark Photon Search at $m_a$</title>
          <summary>We probe ultralight dark matter with cryogenic haloscopes.</summary>
          <author><name>Jiahao Chen</name></author>
          <author><name>Lin Wei</name></author>
          <arxiv:primary_category term="hep-ph" />
          <category term="hep-ph" />
          <category term="astro-ph.CO" />
        </entry>
        <entry>
          <id>http://arxiv.org/abs/2602.04118v1</id>
          <published>2026-09-18T14:00:00Z</published>
          <title>Duplicate older version</title>
          <summary>Duplicate</summary>
          <arxiv:primary_category term="hep-ph" />
        </entry>
      </feed>`

    const atomPapers = parseArxivAtomFeed(atomXml)
    expect(atomPapers).toHaveLength(1)
    expect(atomPapers[0].arxiv_id).toBe('2602.04118')
    expect(atomPapers[0].title).toBe('Axion & Dark Photon Search at $m_a$')
    expect(atomPapers[0].authors).toEqual(['Jiahao Chen', 'Lin Wei'])
    expect(atomPapers[0].categories).toEqual(['hep-ph', 'astro-ph.CO'])

    const rssXml = `<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">
      <channel>
        <item>
          <title>Electroweak Phase Transition Waves (arXiv:2602.04082v1 [hep-ph])</title>
          <link>https://arxiv.org/abs/2602.04082</link>
          <description><![CDATA[arXiv:2602.04082v1 Announce Type: new Abstract: Gravitational wave spectra from bubble nucleation.]]></description>
          <dc:creator>Yue Zhang, Hao Sun</dc:creator>
          <category>hep-ph</category>
          <pubDate>Fri, 18 Sep 2026 04:00:00 GMT</pubDate>
        </item>
      </channel>
    </rss>`

    const rssPapers = parseArxivRssFeed(rssXml, 'hep-ph')
    expect(rssPapers).toHaveLength(1)
    expect(rssPapers[0].arxiv_id).toBe('2602.04082')
    expect(rssPapers[0].title).toBe('Electroweak Phase Transition Waves')
    expect(rssPapers[0].abstract).toBe('Gravitational wave spectra from bubble nucleation.')
    expect(rssPapers[0].authors).toEqual(['Yue Zhang', 'Hao Sun'])
  })

  it('normalizes interest preferences, validates strict arXiv IDs, and ranks/filters candidates cleanly', () => {
    const prefs = normalizeInterestPreferences({
      directions: ['dark_matter', 'invalid_dir', 'phase_transition_gw'],
      categories: ['hep-ph', 'bad category!!', 'astro-ph.CO'],
      keywords: ['axion', 'AXION', 'LISA'],
      exclude_keywords: ['swampland'],
      max_results: 99,
    })
    expect(prefs.directions).toEqual(['dark_matter', 'phase_transition_gw'])
    expect(prefs.categories).toEqual(['hep-ph', 'astro-ph.CO'])
    expect(prefs.keywords).toEqual(['axion', 'LISA'])
    expect(prefs.max_results).toBe(30)

    const q = buildArxivSearchQuery(prefs)
    expect(q).toContain('cat:hep-ph')
    expect(q).toContain('cat:astro-ph.CO')

    expect(extractStrictBaseArxivId('https://arxiv.org/abs/2602.04118v3')).toBe('2602.04118')
    expect(extractStrictBaseArxivId('hep-ph/0601001')).toBe('hep-ph/0601001')
    expect(extractStrictBaseArxivId('not-an-arxiv-id')).toBeNull()

    const ranked = rankRecommendedPapers(
      DEMO_DISCOVERY_CANDIDATES,
      prefs,
      new Set(['2602.03945']),
      new Set(['2602.04118']),
      Date.parse('2026-09-20T00:00:00Z')
    )

    // Dismissed and excluded papers must be absent
    expect(ranked.some((p) => p.arxiv_id === '2602.03945')).toBe(false)
    expect(ranked.some((p) => p.arxiv_id === '2602.03312')).toBe(false)
    // Top results should match dark_matter / phase_transition_gw and preserve already_in_feed flag
    expect(ranked[0].match_score).toBeGreaterThanOrEqual(ranked[ranked.length - 1].match_score)
    const dmPaper = ranked.find((p) => p.arxiv_id === '2602.04118')
    expect(dmPaper?.already_in_feed).toBe(true)
    expect(dmPaper?.matched_directions).toContain('暗物质物理')
    expect(dmPaper?.matched_keywords).toContain('axion')

    // Frontend scorer matches parity for Demo Mode
    const demoScored = scoreDiscoveryPaper(DEMO_DISCOVERY_CANDIDATES[0], prefs, new Set(['2602.04118']))
    expect(demoScored?.matched_directions).toContain('暗物质物理')
    expect(demoScored?.already_in_feed).toBe(true)
  })

  it('registers discovery routes before parameterized /:id routes and caches D1 DDL per database instance', () => {
    const arxivSrc = read('frontend/functions/api/routes/arxiv.ts')
    const interestsIdx = arxivSrc.indexOf("app.get('/interests'")
    const discoverIdx = arxivSrc.indexOf("app.get('/discover'")
    const dismissIdx = arxivSrc.indexOf("app.post('/discover/dismiss'")
    const paramPutIdx = arxivSrc.indexOf("app.put('/:id'")
    expect(interestsIdx).toBeGreaterThan(-1)
    expect(discoverIdx).toBeGreaterThan(interestsIdx)
    expect(dismissIdx).toBeGreaterThan(discoverIdx)
    expect(paramPutIdx).toBeGreaterThan(dismissIdx)
    expect(arxivSrc).toContain('extractStrictBaseArxivId(')

    const discoveryUtilSrc = read('frontend/functions/api/utils/arxivDiscovery.ts')
    expect(discoveryUtilSrc).toContain('const ensuredDiscoveryDbs = new WeakSet<D1Database>()')
    expect(discoveryUtilSrc).toContain('DELETE FROM arxiv_discovery_cache WHERE fetched_at < ?')

    const papersUtilSrc = read('frontend/functions/api/utils/papers.ts')
    expect(papersUtilSrc).toContain('const ensuredArxivFeedViewsDbs = new WeakSet<D1Database>()')
    expect(papersUtilSrc).toContain('const ensuredArxivTranslationDbs = new WeakSet<D1Database>()')

    const authSrc = read('frontend/functions/api/routes/auth.ts')
    expect(authSrc).toContain('DELETE FROM user_arxiv_interests WHERE user_id = ?')
    expect(authSrc).toContain('DELETE FROM user_arxiv_discovery_dismissals WHERE user_id = ?')
  })

  it('compiles ArxivDiscoveryPanel and ArxivFeedView cleanly with lazy split and demo mode isolation', () => {
    const panelSrc = read('frontend/src/components/ArxivDiscoveryPanel.vue')
    const feedSrc = read('frontend/src/views/ArxivFeedView.vue')
    const demoSrc = read('frontend/src/mock/demoAdapter.js')

    expect(parse(panelSrc).errors).toHaveLength(0)
    expect(parse(feedSrc).errors).toHaveLength(0)
    expect(feedSrc).toContain("defineAsyncComponent(() => import('../components/ArxivDiscoveryPanel.vue'))")
    expect(feedSrc).toContain("{ id: 'discover', label: '为你推荐' }")
    expect(feedSrc).toContain("if (requestedScope === 'discover') return")
    expect(feedSrc).toContain('handlePrefillFromDiscovery')

    // Demo adapter must dynamically import presets so initial workbench bundle is unaffected
    expect(demoSrc).not.toMatch(/^import .*arxivDiscoveryPresets/m)
    expect(demoSrc).toContain("await import('../utils/arxivDiscoveryPresets')")
    expect(demoSrc).toContain("localStorage.removeItem('demo_arxiv_interests')")
  })
})
