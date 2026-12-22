import { describe, expect, it } from 'vitest';
import {
  validatePublicHttpUrl,
  decodeHtmlEntities,
  cleanHtmlText,
  extractJsonLdEvent,
  resolveAbsoluteUrl,
  parsePageHtml,
} from './webScraper';

describe('webScraper SSRF validation & HTML extraction (Wave 101)', () => {
  it('blocks SSRF targets, non-default ports, credentials, allowlist misses, and control-char URLs', () => {
    expect(() => validatePublicHttpUrl('ftp://indico.cern.ch/event/1')).toThrow();
    expect(() => validatePublicHttpUrl('https://user:pass@indico.cern.ch/event/1')).toThrow();
    expect(() => validatePublicHttpUrl('https://indico.cern.ch:8443/event/1')).toThrow();
    expect(() => validatePublicHttpUrl('http://127.0.0.1/admin')).toThrow();
    expect(() => validatePublicHttpUrl('http://[::1]/admin')).toThrow();
    expect(() => validatePublicHttpUrl('http://localhost/test')).toThrow();
    expect(() => validatePublicHttpUrl('https://metadata.google.internal/')).toThrow();
    expect(() => validatePublicHttpUrl('https://indico.ce\rn.ch/event/1')).toThrow();
    expect(() => validatePublicHttpUrl('https://evil.example.org/event/1', ['indico.cern.ch'])).toThrow();

    const valid = validatePublicHttpUrl('https://INDICO.CERN.CH./event/123#section', ['indico.cern.ch']);
    expect(valid.hostname).toBe('indico.cern.ch');
    expect(valid.hash).toBe('');
  });

  it('decodes HTML entities, extracts JSON-LD Event metadata, and resolves safe absolute URLs', () => {
    expect(decodeHtmlEntities('Higgs &amp; Dark Matter &#x2014; 2026')).toBe('Higgs & Dark Matter — 2026');
    expect(cleanHtmlText('<p>Hello<script>evil()</script> <b>World</b></p>')).toContain('Hello');
    expect(cleanHtmlText('<p>Hello<script>evil()</script> <b>World</b></p>')).not.toContain('evil()');

    const html = `<!doctype html><html><head><title>HEP Workshop 2026</title>
      <script type="application/ld+json">{"@type":"Event","name":"BUAA HEP Workshop","startDate":"2026-10-12","endDate":"2026-10-15","location":{"name":"Beijing"},"description":"Collider phenomenology"}</script>
      </head><body><main><h1>BUAA HEP Workshop</h1><p>Key dates and registration details.</p></main></body></html>`;

    const ev = extractJsonLdEvent(html);
    expect(ev?.title).toBe('BUAA HEP Workshop');
    expect(ev?.startDate).toBe('2026-10-12');
    expect(ev?.location).toBe('Beijing');

    const parsed = parsePageHtml(html, 'https://indico.cern.ch/event/100/');
    expect(parsed.title).toBe('HEP Workshop 2026');
    expect(parsed.cleanedText).toContain('BUAA HEP Workshop');
    expect(resolveAbsoluteUrl('/poster.png', 'https://indico.cern.ch/event/100/')).toBe('https://indico.cern.ch/poster.png');
  });
});
