import { describe, expect, it } from 'vitest'
import { sanitizeAuthRedirect } from './authRedirect'

describe('router/authRedirect', () => {
  it('preserves safe internal paths, queries, and hash fragments', () => {
    expect(sanitizeAuthRedirect('/hub')).toBe('/hub')
    expect(sanitizeAuthRedirect('/seminars?view=timeline&schedule_arxiv=2405.00123#top')).toBe(
      '/seminars?view=timeline&schedule_arxiv=2405.00123#top',
    )
    expect(sanitizeAuthRedirect(['/library?tag=hep', '/ignored'])).toBe('/library?tag=hep')
    expect(sanitizeAuthRedirect('  /mailbox  ')).toBe('/mailbox')
  })

  it('blocks external URLs, protocol-relative paths, backslashes, control chars, and auth loops', () => {
    const blocked = [
      '',
      '   ',
      null,
      undefined,
      42,
      'https://evil.example/phish',
      'http://evil.example',
      '//evil.example/phish',
      '/\\evil.example/phish',
      '\\evil.example',
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'seminars',
      '/hub\r\nLocation: https://evil.example',
      '/hub\u0000',
      '/login',
      '/login?redirect=/hub',
      '/LOGIN#form',
      '/setup',
      '/setup?step=2',
    ]
    for (const candidate of blocked) {
      expect(sanitizeAuthRedirect(candidate), `Expected fallback for ${String(candidate)}`).toBe('/hub')
    }
    expect(sanitizeAuthRedirect('//evil.example', '/arxiv')).toBe('/arxiv')
  })
})
