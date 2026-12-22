import { describe, expect, it } from 'vitest'
import {
  cleanHtmlText,
  decodeHtmlEntities,
  extractJsonLdEvent,
  extractMainContent,
  parsePageHtml,
  resolveAbsoluteUrl,
} from './webScraper.js'

describe('utils/webScraper', () => {
  it('decodes astral Unicode entities safely while blocking surrogates, out-of-range, and NUL/C0 control points', () => {
    expect(decodeHtmlEntities('A &amp; B &#128640; &#x1F52C;')).toBe('A & B 🚀 🔬')
    // Out-of-range (> 0x10FFFF), UTF-16 surrogates, and NUL/C0 must not wrap around or smuggle control bytes
    expect(decodeHtmlEntities('&#0;&#7;&#127;&#55296;&#99999999;&#x110000;safe')).toBe('safe')
    expect(decodeHtmlEntities(null)).toBe('')
  })

  it('restricts resolveAbsoluteUrl to credential-free HTTP(S) URLs without control characters', () => {
    expect(resolveAbsoluteUrl('/event/42/dates', 'https://indico.cern.ch/event/42/')).toBe(
      'https://indico.cern.ch/event/42/dates',
    )
    expect(resolveAbsoluteUrl('javascript:alert(1)', 'https://indico.cern.ch/')).toBe('')
    expect(resolveAbsoluteUrl('java\tscript:alert(1)', 'https://indico.cern.ch/')).toBe('')
    expect(resolveAbsoluteUrl('data:text/html,xss', 'https://indico.cern.ch/')).toBe('')
    expect(resolveAbsoluteUrl('file:///etc/passwd', 'https://indico.cern.ch/')).toBe('')
    expect(resolveAbsoluteUrl('https://user:pass@indico.cern.ch/event/1')).toBe('')
    expect(resolveAbsoluteUrl('https://indico.cern.ch/event/1\r\nX: 1')).toBe('')
  })

  it('sanitizes unsafe JSON-LD Event URLs and handles non-string inputs safely', () => {
    const evilHtml = `
      <script type="application/ld+json">
      {"@type":"Event","name":"Bad Event","startDate":"2027-06-01","url":"javascript:alert(1)"}
      </script>
    `
    const evt = extractJsonLdEvent(evilHtml)
    expect(evt).not.toBeNull()
    expect(evt.title).toBe('Bad Event')
    expect(evt.url).toBe('')
    expect(extractJsonLdEvent(null)).toBeNull()
    expect(cleanHtmlText(undefined)).toBe('')
    expect(extractMainContent(123)).toBe('')
  })

  it('filters unsafe links and images out of parsePageHtml results', () => {
    const html = `
      <html><head><title>HEP Workshop 2027</title></head><body>
        <div class="conf_leftMenu">
          <a href="javascript:alert(1)">Key dates</a>
          <a href="/event/9/page/dates">Key dates</a>
        </div>
        <img src="javascript:alert(1)" class="poster" />
        <img src="/event/9/poster.jpg" class="poster" />
        <a href="javascript:alert(2)">Register now</a>
        <a href="https://forms.gle/abc123">Register here</a>
      </body></html>
    `
    const parsed = parsePageHtml(html, 'https://indico.example.org/event/9/')
    expect(parsed.title).toBe('HEP Workshop 2027')
    expect(parsed.candidateLinks.map((l) => l.url)).toEqual(['https://indico.example.org/event/9/page/dates'])
    expect(parsed.images.map((i) => i.url)).toEqual(['https://indico.example.org/event/9/poster.jpg'])
    expect(parsed.registrationUrl).toBe('https://forms.gle/abc123')
  })
})
