import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildArxivSearchQuery,
  extractStrictBaseArxivId,
  fetchArxivDiscoveryCandidates,
  isValidArxivCategory,
  normalizeInterestPreferences,
  parseArxivAtomFeed,
  parseArxivRssFeed,
  parseInterestRow,
  rankRecommendedPapers,
  resolveEffectiveCategories,
} from './arxivDiscovery';

afterEach(() => {
  vi.restoreAllMocks();
});

function createDiscoveryMockDb(cachedRow: { payload_json: string; fetched_at: number } | null = null) {
  const execCalls: string[] = [];
  const batchCalls: unknown[] = [];
  const stmt = {
    bind: () => stmt,
    first: async () => cachedRow,
    all: async () => ({ results: [], success: true }),
    run: async () => ({ success: true }),
  };
  return {
    execCalls,
    batchCalls,
    db: {
      prepare: (sql: string) => {
        execCalls.push(sql);
        return stmt;
      },
      batch: async (stmts: unknown[]) => {
        batchCalls.push(stmts);
        return [];
      },
    } as unknown as D1Database,
  };
}

describe('utils/arxivDiscovery normalization, query builder & parsers (Wave 102)', () => {
  it('validates arXiv IDs/categories and strips ASCII C0/DEL control characters from keywords', () => {
    expect(extractStrictBaseArxivId('arXiv:2601.12345v3')).toBe('2601.12345');
    expect(extractStrictBaseArxivId('bad/id')).toBeNull();
    expect(isValidArxivCategory('hep-ph')).toBe(true);
    expect(isValidArxivCategory('astro-ph.CO')).toBe(true);
    expect(isValidArxivCategory('hep-ph;DROP')).toBe(false);

    const prefs = normalizeInterestPreferences({
      directions: ['dark_matter', 'unknown_dir'],
      categories: ['hep-ph', 'bad cat!'],
      keywords: ['axion\x00\x07dark\r\nmatter', 'AXION DARK MATTER', 'higgs'],
      exclude_keywords: ['lattice\x1f\x7fqcd'],
      max_results: 99,
    });
    expect(prefs.directions).toEqual(['dark_matter']);
    expect(prefs.categories).toEqual(['hep-ph']);
    expect(prefs.keywords).toEqual(['axion dark matter', 'higgs']);
    expect(prefs.exclude_keywords).toEqual(['lattice qcd']);
    expect(prefs.max_results).toBe(30);

    const defaultPrefs = parseInterestRow(null);
    expect(defaultPrefs.configured).toBe(false);
    expect(resolveEffectiveCategories({ directions: [], categories: [] })).toEqual(['hep-ph', 'hep-ex']);
  });

  it('builds safe category and keyword-only arXiv search queries', () => {
    expect(buildArxivSearchQuery({ directions: [], categories: ['hep-ph'], keywords: [] })).toBe('cat:hep-ph');
    expect(
      buildArxivSearchQuery({
        directions: [],
        categories: [],
        keywords: ['"dark\x00matter" (WIMP)'],
      })
    ).toBe('(all:"dark matter WIMP")');
  });

  it('parses Atom/RSS feeds and ranks candidates while respecting dismissals and exclude_keywords', () => {
    const atomXml = `<?xml version="1.0" encoding="UTF-8"?>
      <feed xmlns="http://www.w3.org/2005/Atom" xmlns:arxiv="http://arxiv.org/schemas/atom">
        <entry>
          <id>http://arxiv.org/abs/2605.00001v1</id>
          <title>Direct Detection of Axion Dark Matter</title>
          <summary>We propose a novel cavity search for axion dark matter in the meV range.</summary>
          <published>2026-05-01T00:00:00Z</published>
          <arxiv:primary_category term="hep-ph" />
          <category term="hep-ph" />
          <author><name>Alice</name></author>
        </entry>
        <entry>
          <id>http://arxiv.org/abs/2605.00002v1</id>
          <title>Excluded Lattice Study</title>
          <summary>Pure lattice simulation.</summary>
          <published>2026-05-01T00:00:00Z</published>
          <arxiv:primary_category term="hep-lat" />
          <category term="hep-lat" />
          <author><name>Bob</name></author>
        </entry>
      </feed>`;
    const candidates = parseArxivAtomFeed(atomXml);
    expect(candidates).toHaveLength(2);

    const ranked = rankRecommendedPapers(
      candidates,
      {
        directions: ['dark_matter'],
        categories: ['hep-ph'],
        keywords: ['axion'],
        exclude_keywords: ['lattice'],
        max_results: 10,
      },
      new Set<string>(),
      new Set<string>()
    );
    expect(ranked).toHaveLength(1);
    expect(ranked[0].arxiv_id).toBe('2605.00001');
    expect(ranked[0].matched_keywords).toContain('axion');

    const rssXml = `<rss><channel>
      <item>
        <title>Gravitational Waves from Phase Transitions</title>
        <link>https://arxiv.org/abs/2605.00003</link>
        <description>arXiv:2605.00003v1 Announce Type: new Abstract: First-order electroweak transition.</description>
        <dc:creator>Carol</dc:creator>
        <pubDate>Fri, 01 May 2026 04:00:00 GMT</pubDate>
      </item>
    </channel></rss>`;
    const rssItems = parseArxivRssFeed(rssXml, 'hep-ph');
    expect(rssItems).toHaveLength(1);
    expect(rssItems[0].arxiv_id).toBe('2605.00003');
  });

  it('deduplicates cross-listed papers across multi-category RSS fallback fetches', async () => {
    const dupRss = `<rss><channel>
      <item>
        <title>Cross-Listed Higgs &amp; Dark Matter Paper</title>
        <link>https://arxiv.org/abs/2605.99999</link>
        <description>arXiv:2605.99999v1 Announce Type: cross Abstract: Joint collider and dark matter constraints.</description>
        <dc:creator>Dana</dc:creator>
      </item>
    </channel></rss>`;

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('rate limited', { status: 429 }))
      .mockResolvedValueOnce(new Response(dupRss, { status: 200 }))
      .mockResolvedValueOnce(new Response(dupRss, { status: 200 }));

    const { db, batchCalls } = createDiscoveryMockDb(null);
    const result = await fetchArxivDiscoveryCandidates(db, {
      directions: [],
      categories: ['hep-ph', 'hep-ex'],
      keywords: [],
    });
    expect(result.source).toBe('arxiv-rss');
    expect(result.candidates).toHaveLength(1);
    expect(result.candidates[0].arxiv_id).toBe('2605.99999');
    expect(batchCalls.length).toBeGreaterThan(0);
  });
});
