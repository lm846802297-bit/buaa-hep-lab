import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let mockHubEnabled = true
let mockDemoMode = false
let mockInitDemoAuth = vi.fn()
let mockSiteConfig = { initialized: true }
let mockFetchSiteStatus = vi.fn(async () => {})
let capturedBeforeEach = null
let capturedAfterEach = null
let capturedRouterOptions = null

vi.mock('vue-router', () => ({
  createWebHistory: vi.fn((base) => ({ base })),
  createRouter: vi.fn((options) => {
    capturedRouterOptions = options
    return {
      options,
      beforeEach: (fn) => { capturedBeforeEach = fn },
      afterEach: (fn) => { capturedAfterEach = fn },
    }
  }),
}))

vi.mock('../utils/siteMode', () => ({
  isHubEnabled: () => mockHubEnabled,
}))

vi.mock('../mock/isDemoFlag', () => ({
  isDemoMode: () => mockDemoMode,
}))

vi.mock('../mock/isDemo', () => ({
  initDemoAuth: (...args) => mockInitDemoAuth(...args),
}))

vi.mock('../composables/useSiteConfig', () => ({
  useSiteConfig: () => ({
    siteConfig: mockSiteConfig,
    fetchSiteStatus: mockFetchSiteStatus,
  }),
}))

vi.mock('../utils/publicHeadMeta', () => ({
  syncPublicHeadMeta: vi.fn(),
}))

function createMockStorage(initial = {}) {
  const store = { ...initial }
  return {
    store,
    getItem: vi.fn((k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null)),
    setItem: vi.fn((k, v) => { store[k] = String(v) }),
    removeItem: vi.fn((k) => { delete store[k] }),
  }
}

describe('router/index', () => {
  beforeEach(async () => {
    mockHubEnabled = true
    mockDemoMode = false
    mockInitDemoAuth = vi.fn()
    mockSiteConfig = { initialized: true }
    mockFetchSiteStatus = vi.fn(async () => { mockSiteConfig.initialized = true })
    vi.stubGlobal('localStorage', createMockStorage())
    vi.resetModules()
    await import('./index.js')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('bypasses auth on public routes and redirects internal routes to / when hub is disabled', async () => {
    const nextPublic = vi.fn()
    await capturedBeforeEach({ path: '/publications', fullPath: '/publications', meta: { public: true }, query: {} }, {}, nextPublic)
    expect(nextPublic).toHaveBeenCalledWith()

    mockHubEnabled = false
    const nextDisabled = vi.fn()
    await capturedBeforeEach({ path: '/hub', fullPath: '/hub', meta: { requiresAuth: true }, query: {} }, {}, nextDisabled)
    expect(nextDisabled).toHaveBeenCalledWith({ path: '/' })
  })

  it('enforces setup initialization flow and sanitizes login redirect targets', async () => {
    mockSiteConfig.initialized = false
    const nextSetup = vi.fn()
    await capturedBeforeEach({ path: '/hub', fullPath: '/hub', meta: { requiresAuth: true }, query: {} }, {}, nextSetup)
    expect(nextSetup).toHaveBeenCalledWith({ path: '/setup' })

    mockSiteConfig.initialized = true
    const nextBlockedSetup = vi.fn()
    await capturedBeforeEach({ path: '/setup', fullPath: '/setup', meta: {}, query: {} }, {}, nextBlockedSetup)
    expect(nextBlockedSetup).toHaveBeenCalledWith({ path: '/' })

    const nextAuth = vi.fn()
    await capturedBeforeEach({ path: '/seminars', fullPath: '//evil.example/steal', meta: { requiresAuth: true }, query: {} }, {}, nextAuth)
    expect(nextAuth).toHaveBeenCalledWith({ path: '/login', query: { redirect: '/hub' } })

    const nextValidAuth = vi.fn()
    await capturedBeforeEach({ path: '/seminars', fullPath: '/seminars?view=timeline', meta: { requiresAuth: true }, query: {} }, {}, nextValidAuth)
    expect(nextValidAuth).toHaveBeenCalledWith({ path: '/login', query: { redirect: '/seminars?view=timeline' } })
  })

  it('survives restricted localStorage errors during demo toggle and token checks', async () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('SecurityError') },
      setItem: () => { throw new Error('SecurityError') },
      removeItem: () => { throw new Error('SecurityError') },
    })

    const next = vi.fn()
    await capturedBeforeEach(
      { path: '/hub', fullPath: '/hub?demo=1', meta: { requiresAuth: true }, query: { demo: '1' } },
      {},
      next,
    )
    expect(next).toHaveBeenCalledWith({ path: '/login', query: { redirect: '/hub?demo=1' } })
  })

  it('clears demo tokens when ?demo=0 is passed and initializes demo auth when demo mode is active', async () => {
    const storage = createMockStorage({
      labhub_force_demo: '1',
      labhub_token: 'demo_tok_123',
      labhub_user: '{"id":1}',
      laborbit_token: 'real_tok_456',
      laborbit_user: '{"id":2}',
    })
    vi.stubGlobal('localStorage', storage)

    const next = vi.fn()
    await capturedBeforeEach(
      { path: '/hub', fullPath: '/hub?demo=0', meta: { requiresAuth: true }, query: { demo: '0' } },
      {},
      next,
    )
    expect(storage.store.labhub_force_demo).toBeUndefined()
    expect(storage.store.labhub_token).toBeUndefined()
    expect(storage.store.laborbit_token).toBe('real_tok_456')
    expect(next).toHaveBeenCalledWith()

    mockDemoMode = true
    const nextDemo = vi.fn()
    await capturedBeforeEach({ path: '/hub', fullPath: '/hub', meta: { requiresAuth: true }, query: {} }, {}, nextDemo)
    expect(mockInitDemoAuth).toHaveBeenCalledTimes(1)
  })

  it('validates hash selectors in scrollBehavior and safely updates robots/title in afterEach', () => {
    const { scrollBehavior } = capturedRouterOptions
    expect(scrollBehavior({ hash: '#research' }, {}, { left: 0, top: 120 })).toEqual({ left: 0, top: 120 })
    expect(scrollBehavior({ hash: '#bad[selector]' }, {}, null)).toEqual({ left: 0, top: 0 })
    expect(scrollBehavior({ hash: '#hep-calculator' }, {}, null)).toEqual({
      el: '#hep-calculator',
      top: 96,
      behavior: 'smooth',
    })

    vi.stubGlobal('window', {
      matchMedia: () => ({ matches: true }),
    })
    expect(scrollBehavior({ hash: '#hep-calculator' }, {}, null)).toEqual({
      el: '#hep-calculator',
      top: 96,
      behavior: 'auto',
    })

    // SSR safe when document is absent
    expect(() => capturedAfterEach({ path: '/hub', meta: {} })).not.toThrow()

    const robotsEl = { name: 'robots', content: '' }
    const mockDoc = {
      title: '',
      documentElement: { dataset: { publicLocale: 'zh' } },
      head: { append: vi.fn() },
      querySelector: vi.fn(() => robotsEl),
      createElement: vi.fn(() => robotsEl),
    }
    vi.stubGlobal('document', mockDoc)
    capturedAfterEach({ path: '/hub', meta: { requiresAuth: true } })
    expect(robotsEl.content).toBe('noindex,nofollow')
    expect(mockDoc.title).toBe('组内科研协作 | BUAA HEP Hub')

    capturedAfterEach({ path: '/publications', meta: { public: true } })
    expect(robotsEl.content).toBe('index,follow')
  })
})
