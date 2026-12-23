import { describe, expect, it, vi } from 'vitest'
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setGlassStyle } from './composables/useThemeStyle.js'
import { isNationalDayHoliday } from './utils/nationalDay.js'

const srcDir = dirname(fileURLToPath(import.meta.url))
const frontendDir = resolve(srcDir, '..')

describe('Wave 113 deep URL/CSS/storage hardening and frontend/scripts 100% test coverage guards', () => {
  it('achieves 100% (5/5) direct colocated unit test coverage across frontend/scripts/*.mjs', () => {
    const scriptsDir = resolve(frontendDir, 'scripts')
    const scripts = readdirSync(scriptsDir).filter(f => f.endsWith('.mjs')).sort()
    expect(scripts).toEqual([
      'build-demo.mjs',
      'build-og-card.mjs',
      'check-bundle.mjs',
      'check-topic-illustrations.mjs',
      'prerender-public.mjs',
    ])
    const missing = scripts.filter(f => !existsSync(resolve(scriptsDir, f.replace(/\.mjs$/, '.test.js'))))
    expect(missing).toEqual([])
  })

  it('hardens ResourceHubView cover_url against CSS url() injection and dangerous URL schemes', () => {
    const source = readFileSync(resolve(srcDir, 'views/ResourceHubView.vue'), 'utf8')
    expect(source).toContain(':style="coverBackdropStyle(book)"')
    expect(source).toContain(':src="safeCoverUrl(book.cover_url)"')
    expect(source).not.toContain('backgroundImage: `url(${book.cover_url})`')
    expect(source).not.toContain(':src="book.cover_url"')

    const fnMatch = source.match(/function safeCoverUrl\(url\) \{[\s\S]*?\n\}/)
    expect(fnMatch).toBeTruthy()
    const safeCoverUrl = new Function('return ' + fnMatch[0])()

    expect(safeCoverUrl('https://example.org/cover.png')).toBe('https://example.org/cover.png')
    expect(safeCoverUrl('/api/files/42/cover.webp')).toBe('/api/files/42/cover.webp')
    expect(safeCoverUrl('data:image/png;base64,iVBORw0KGgo=')).toBe('data:image/png;base64,iVBORw0KGgo=')
    expect(safeCoverUrl('javascript:alert(1)')).toBe('')
    expect(safeCoverUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBe('')
    expect(safeCoverUrl('https://example.org/a.jpg");background:url(evil)')).toBe('')
    expect(safeCoverUrl('https://example.org/a.jpg\nurl(evil)')).toBe('')
    expect(safeCoverUrl('//evil.example/cover.png')).toBe('')
    expect(safeCoverUrl('https://images.unsplash.com/photo-123')).toBe('')
  })

  it('hardens ArxivDiscoveryPanel paper source_url and pdf_url links against non-HTTP(S) schemes', () => {
    const source = readFileSync(resolve(srcDir, 'components/ArxivDiscoveryPanel.vue'), 'utf8')
    expect(source).toContain(':href="resolveDiscoverySourceUrl(paper)"')
    expect(source).toContain(':href="resolveDiscoveryPdfUrl(paper)"')
    expect(source).not.toContain(':href="paper.source_url ||')
    expect(source).not.toContain(':href="paper.pdf_url ||')

    const blockMatch = source.match(/function safeDiscoveryHttpUrl\(url\) \{[\s\S]*?function resolveDiscoveryPdfUrl\(paper\) \{[\s\S]*?\n\}/)
    expect(blockMatch).toBeTruthy()
    const helpers = new Function(`${blockMatch[0]}; return { safeDiscoveryHttpUrl, resolveDiscoverySourceUrl, resolveDiscoveryPdfUrl }`)()

    expect(helpers.resolveDiscoverySourceUrl({ arxiv_id: '2501.01234', source_url: 'javascript:alert(1)' })).toBe('https://arxiv.org/abs/2501.01234')
    expect(helpers.resolveDiscoverySourceUrl({ arxiv_id: '2501.01234', source_url: 'data:text/html,<script>' })).toBe('https://arxiv.org/abs/2501.01234')
    expect(helpers.resolveDiscoverySourceUrl({ arxiv_id: '2501.01234', source_url: 'https://inspirehep.net/literature/123' })).toBe('https://inspirehep.net/literature/123')
    expect(helpers.resolveDiscoveryPdfUrl({ arxiv_id: '2501.01234', pdf_url: 'javascript:alert(1)' })).toBe('https://arxiv.org/pdf/2501.01234.pdf')
    expect(helpers.resolveDiscoveryPdfUrl({ arxiv_id: '2501.01234', pdf_url: 'https://arxiv.org/pdf/2501.01234.pdf' })).toBe('https://arxiv.org/pdf/2501.01234.pdf')
  })

  it('guards localStorage access in LoginView, useThemeStyle, usePresence, and nationalDay under restricted storage', () => {
    const loginSrc = readFileSync(resolve(srcDir, 'views/LoginView.vue'), 'utf8')
    expect(loginSrc).toContain('const safeSetStorage = (key, value) =>')
    expect(loginSrc).toContain("safeSetStorage('laborbit_token', data.access_token)")

    const presenceSrc = readFileSync(resolve(srcDir, 'composables/usePresence.js'), 'utf8')
    expect(presenceSrc).toMatch(/try\s*\{[\s\S]{0,160}localStorage\.getItem\('labhub_token'\)/)

    const origLS = globalThis.localStorage
    const throwingStorage = {
      getItem: vi.fn(() => { throw new Error('SecurityError') }),
      setItem: vi.fn(() => { throw new Error('QuotaExceededError') }),
      removeItem: vi.fn(() => { throw new Error('SecurityError') }),
    }
    Object.defineProperty(globalThis, 'localStorage', { value: throwingStorage, configurable: true, writable: true })
    try {
      expect(() => setGlassStyle('frosted')).not.toThrow()
      expect(() => isNationalDayHoliday()).not.toThrow()
    } finally {
      Object.defineProperty(globalThis, 'localStorage', { value: origLS, configurable: true, writable: true })
    }
  })
})
