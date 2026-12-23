import { afterEach, describe, expect, it, vi } from 'vitest'
import { initDemoAuth, switchDemoRole } from './isDemo.js'

function createMemStorage(initial = {}) {
  const map = new Map(Object.entries(initial))
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  }
}

describe('isDemo', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('initializes demo credentials only in demo mode and switches roles safely', () => {
    const store = createMemStorage({ labhub_force_demo: '1' })
    vi.stubGlobal('localStorage', store)
    vi.stubGlobal('window', { location: { hostname: 'buaa-hep-hub.pages.dev', search: '', hash: '' } })

    initDemoAuth()
    expect(store.getItem('labhub_token')).toBe('demo_jwt_token_laborbit_experience')
    expect(JSON.parse(store.getItem('labhub_user')).role).toBe('admin')

    const member = switchDemoRole('member')
    expect(member.role).toBe('member')
    expect(JSON.parse(store.getItem('labhub_user')).role).toBe('member')

    const admin = switchDemoRole('admin')
    expect(admin.role).toBe('admin')
  })

  it('survives throwing localStorage in initDemoAuth and switchDemoRole', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('SecurityError') },
      setItem: () => { throw new Error('SecurityError') },
      removeItem: () => { throw new Error('SecurityError') },
    })
    vi.stubGlobal('window', { location: { hostname: 'lab.github.io', search: '', hash: '' } })
    expect(() => initDemoAuth()).not.toThrow()
    expect(switchDemoRole('member').role).toBe('member')
  })
})
