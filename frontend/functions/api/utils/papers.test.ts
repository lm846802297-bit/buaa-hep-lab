import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  decodeHtmlEntities,
  extractAllArxivIds,
  extractArxivId,
  extractDoi,
  fetchArxivMetadata,
  fetchDoiMetadata,
  parseArxivAbsHtml,
} from './papers';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('utils/papers pure extractors & HTML parser (Wave 102)', () => {
  it('extracts modern, versioned, legacy arXiv IDs and DOIs cleanly', () => {
    expect(extractArxivId('https://arxiv.org/abs/2501.12345v2')).toBe('2501.12345v2');
    expect(extractArxivId('arXiv:hep-ph/0101001')).toBe('hep-ph/0101001');
    expect(extractArxivId('no id here')).toBeNull();

    expect(extractAllArxivIds('See 2501.12345v1, https://arxiv.org/pdf/2501.12345v2.pdf and hep-th/9711200.')).toEqual([
      '2501.12345v1',
      'hep-th/9711200',
    ]);

    expect(extractDoi('DOI: 10.1103/PhysRevD.110.015001.')).toBe('10.1103/PhysRevD.110.015001');
    expect(extractDoi('not a doi')).toBeNull();
  });

  it('decodes named, hex, decimal, and double-encoded HTML entities', () => {
    expect(decodeHtmlEntities('Higgs &amp; Dark Matter &#x2192; &lt;2&gt; &#65;')).toBe('Higgs & Dark Matter → <2> A');
    expect(decodeHtmlEntities('&amp;quot;quoted&amp;quot;')).toBe('"quoted"');
  });

  it('parses arXiv abstract HTML pages into structured paper metadata', () => {
    const html = `
      <html><head>
        <meta name="citation_date" content="2026/03/15" />
      </head><body>
        <h1 class="title mathjax"><span class="descriptor">Title:</span>Probing Electroweak Phase Transition &amp; GWs</h1>
        <div class="authors"><span class="descriptor">Authors:</span><a href="/a/1">Alice Zhang</a>, <a href="/a/2">Bob Li</a></div>
        <blockquote class="abstract mathjax"><span class="descriptor">Abstract:</span>We study gravitational waves from first-order transitions.</blockquote>
        <span class="primary-subject">High Energy Physics - Phenomenology (hep-ph)</span>
      </body></html>
    `;
    const meta = parseArxivAbsHtml(html, '2603.01234');
    expect(meta.title).toBe('Probing Electroweak Phase Transition & GWs');
    expect(meta.authors).toEqual(['Alice Zhang', 'Bob Li']);
    expect(meta.abstract).toContain('gravitational waves');
    expect(meta.primary_category).toBe('hep-ph');
    expect(meta.published_date).toBe('2026-03-15');
    expect(meta.pdf_url).toBe('https://arxiv.org/pdf/2603.01234.pdf');
  });
});

describe('utils/papers fetchArxivMetadata & fetchDoiMetadata hardening (Wave 102)', () => {
  it('rejects path-traversal or malformed arXiv IDs before making any outbound fetch', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    await expect(fetchArxivMetadata('../../etc/passwd')).rejects.toThrow('无效的 arXiv 编号格式');
    await expect(fetchArxivMetadata('hep-ph/0101001?inject=1')).rejects.toThrow('无效的 arXiv 编号格式');
    await expect(fetchArxivMetadata('2501.12345\r\n')).rejects.toThrow('无效的 arXiv 编号格式');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('falls back to arXiv export API and decodes HTML entities in title, abstract, and authors', async () => {
    const atomXml = `<?xml version="1.0" encoding="UTF-8"?>
      <feed xmlns="http://www.w3.org/2005/Atom" xmlns:arxiv="http://arxiv.org/schemas/atom">
        <entry>
          <title>Axion &amp; Neutrino Bounds &lt; 1 eV</title>
          <summary>Bounds on axion &amp; neutrino mass &lt; 1 eV.</summary>
          <published>2026-04-01T00:00:00Z</published>
          <arxiv:primary_category term="hep-ph" />
          <author><name>A. O&apos;Connor</name></author>
        </entry>
      </feed>`;
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('Not Found', { status: 404 }))
      .mockResolvedValueOnce(new Response(atomXml, { status: 200 }));

    const meta = await fetchArxivMetadata('2604.00001');
    expect(meta.title).toBe('Axion & Neutrino Bounds < 1 eV');
    expect(meta.abstract).toBe('Bounds on axion & neutrino mass < 1 eV.');
    expect(meta.authors).toEqual(["A. O'Connor"]);
    expect(meta.primary_category).toBe('hep-ph');
  });

  it('rejects malformed DOIs and sanitizes unsafe Crossref pdf_url schemes', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    await expect(fetchDoiMetadata('not-a-doi')).rejects.toThrow('无效的 DOI 格式');
    await expect(fetchDoiMetadata('10.1103/PhysRevD.110\r\n')).rejects.toThrow('无效的 DOI 格式');
    expect(fetchSpy).not.toHaveBeenCalled();

    fetchSpy
      .mockResolvedValueOnce(new Response('<feed></feed>', { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        message: {
          title: ['Collider Bounds &amp; EFT'],
          author: [{ given: 'Jane', family: 'Doe' }],
          'container-title': ['JHEP'],
          published: { 'date-parts': [[2026, 5, 10]] },
          abstract: '<jats:p>Effective field theory analysis.</jats:p>',
          link: [{ URL: 'javascript:alert(1)' }],
        },
      }), { status: 200, headers: { 'Content-Type': 'application/json' } }));

    const meta = await fetchDoiMetadata('10.1007/JHEP05(2026)001');
    expect(meta.title).toBe('Collider Bounds & EFT');
    expect(meta.pdf_url).toBe('');
    expect(meta.source_url).toBe('https://doi.org/10.1007/JHEP05(2026)001');
    expect(meta.journal).toBe('JHEP');
  });
});
