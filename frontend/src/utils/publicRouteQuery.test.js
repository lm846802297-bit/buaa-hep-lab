import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  hasQueryKeys,
  isSafeRelativeAppUrl,
  readQueryParam,
  replaceUrlPreservingState,
  useOptionalRoute,
} from './publicRouteQuery'

describe('utils/publicRouteQuery', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('validates relative app URLs and rejects cross-origin, protocol-relative, backslash, and control-char URLs', () => {
    expect(isSafeRelativeAppUrl('/publications?category=dark#list')).toBe(true)
    expect(isSafeRelativeAppUrl('//evil.example/path')).toBe(false)
    expect(isSafeRelativeAppUrl('https://evil.example/path')).toBe(false)
    expect(isSafeRelativeAppUrl('/\\evil.example')).toBe(false)
    expect(isSafeRelativeAppUrl('/tools\r\n?tab=axion')).toBe(false)
    expect(isSafeRelativeAppUrl('')).toBe(false)
    expect(isSafeRelativeAppUrl(null)).toBe(false)
  })

  it('reads query params safely from URLSearchParams and Vue Router query objects', () => {
    expect(readQueryParam(new URLSearchParams('q=higgs'), 'q')).toBe('higgs')
    expect(readQueryParam({ q: ['first', 'second'] }, 'q')).toBe('first')
    expect(readQueryParam({ q: null }, 'q')).toBe('')
    expect(readQueryParam(null, 'q')).toBe('')
    expect(hasQueryKeys({ a: '1' })).toBe(true)
    expect(hasQueryKeys({})).toBe(false)
    expect(hasQueryKeys(null)).toBe(false)
    expect(useOptionalRoute()).toBeNull()
  })

  it('preserves history state on safe updates, blocks unsafe URLs, and survives replaceState SecurityErrors', () => {
    const replaceSpy = vi.fn()
    vi.stubGlobal('window', {
      location: { pathname: '/events', search: '', hash: '' },
      history: { state: { pos: 1 }, replaceState: replaceSpy },
    })

    expect(replaceUrlPreservingState('//evil.example/p')).toBe(false)
    expect(replaceUrlPreservingState('/events\n')).toBe(false)
    expect(replaceSpy).not.toHaveBeenCalled()

    expect(replaceUrlPreservingState('/events?q=ICHEP')).toBe(true)
    expect(replaceSpy).toHaveBeenCalledWith({ pos: 1 }, '', '/events?q=ICHEP')

    vi.stubGlobal('window', {
      location: { pathname: '/events', search: '', hash: '' },
      history: {
        state: null,
        replaceState: () => { throw new Error('SecurityError') },
      },
    })
    expect(replaceUrlPreservingState('/events?q=LHC')).toBe(false)
  })
})
