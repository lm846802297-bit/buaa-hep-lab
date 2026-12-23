import { afterEach, describe, expect, it, vi } from 'vitest'
import { isDemoMode, isGitHubPagesHost } from './isDemoFlag.js'

function createMemStorage(initial = {}) {
  const map = new Map(Object.entries(initial))
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  }
}

describe('isDemoFlag', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('matches only exact github.io or .github.io suffix hosts and blocks spoofed domains', () => {
    expect(isGitHubPagesHost('user.github.io')).toBe(true)
    expect(isGitHubPagesHost('USER.GITHUB.IO.')).toBe(true)
    expect(isGitHubPagesHost('github.io')).toBe(true)
    expect(isGitHubPagesHost('evilgithub.io')).toBe(false)
    expect(isGitHubPagesHost('github.io.attacker.com')).toBe(false)
    expect(isGitHubPagesHost('buaa-hep-hub.pages.dev')).toBe(false)
  })

  it('honors query overrides, persisted flags, clears legacy demo tokens, and survives restricted localStorage', () => {
    const store = createMemStorage({ labhub_token: 'demo_old', labhub_user: '{}' })
    vi.stubGlobal('localStorage', store)
    vi.stubGlobal('window', { location: { hostname: 'buaa-hep-hub.pages.dev', search: '?demo=0', hash: '' } })
    expect(isDemoMode()).toBe(false)
    expect(store.getItem('labhub_force_demo')).toBe('0')
    expect(store.getItem('labhub_token')).toBeNull()

    vi.stubGlobal('window', { location: { hostname: 'buaa-hep-hub.pages.dev', search: '', hash: '#/hub?demo=1' } })
    expect(isDemoMode()).toBe(true)
    expect(store.getItem('labhub_force_demo')).toBe('1')

    // Restricted localStorage throwing SecurityError must not crash
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('SecurityError') },
      setItem: () => { throw new Error('SecurityError') },
      removeItem: () => { throw new Error('SecurityError') },
    })
    vi.stubGlobal('window', { location: { hostname: 'github.io.evil.com', search: '', hash: '' } })
    expect(isDemoMode()).toBe(false)

    vi.stubGlobal('window', { location: { hostname: 'buaa-hep.github.io', search: '', hash: '' } })
    expect(isDemoMode()).toBe(true)
  })
})
