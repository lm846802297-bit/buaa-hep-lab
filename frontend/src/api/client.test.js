import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import api, {
  arxivApi,
  buildRequestUrl,
  fileApi,
  mailboxApi,
  personalApi,
  shouldAttachAuthHeader,
} from './client'

function makeStorage(initial = {}) {
  const store = { ...initial }
  return {
    store,
    getItem: vi.fn((k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null)),
    setItem: vi.fn((k, v) => { store[k] = String(v) }),
    removeItem: vi.fn((k) => { delete store[k] }),
    clear: vi.fn(() => { for (const k of Object.keys(store)) delete store[k] }),
  }
}

describe('api/client — transport security, auth scoping, URL encoding, timeout & error handling', () => {
  const originalFetch = globalThis.fetch
  const originalLocalStorage = globalThis.localStorage
  const originalWindow = globalThis.window

  beforeEach(() => {
    vi.restoreAllMocks()
    const storage = makeStorage({ labhub_token: 'secret-jwt-token' })
    Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true, writable: true })
    Object.defineProperty(globalThis, 'window', {
      value: {
        location: {
          origin: 'https://buaa-hep-hub.pages.dev',
          pathname: '/login',
          href: 'https://buaa-hep-hub.pages.dev/login',
        },
      },
      configurable: true,
      writable: true,
    })
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    Object.defineProperty(globalThis, 'localStorage', { value: originalLocalStorage, configurable: true, writable: true })
    Object.defineProperty(globalThis, 'window', { value: originalWindow, configurable: true, writable: true })
    vi.useRealTimers()
  })

  it('builds safe URLs with query arrays while rejecting protocol-relative, non-HTTP schemes, and control chars', () => {
    expect(buildRequestUrl('https://api.example.org/', '/api/items', { q: 'higgs', tag: ['hep-ph', 'lhc'], skip: null })).toBe(
      'https://api.example.org/api/items?q=higgs&tag=hep-ph&tag=lhc'
    )
    expect(buildRequestUrl('', '/api/items?page=1', { limit: 20 })).toBe('/api/items?page=1&limit=20')
    expect(() => buildRequestUrl('', '//evil.example/steal')).toThrow('不允许的请求协议')
    expect(() => buildRequestUrl('', 'javascript:alert(1)')).toThrow('不允许的请求协议')
    expect(() => buildRequestUrl('', 'file:///etc/passwd')).toThrow('不允许的请求协议')
    expect(() => buildRequestUrl('', '/api/items\r\nX-Injected: 1')).toThrow('无效的请求地址')
    expect(() => buildRequestUrl('javascript:alert(1)', '/api/items')).toThrow('不允许的请求协议')
  })

  it('scopes Authorization header strictly to relative or same-origin URLs and prevents cross-origin Bearer leaks', async () => {
    expect(shouldAttachAuthHeader('', '/api/files/123')).toBe(true)
    expect(shouldAttachAuthHeader('', 'https://buaa-hep-hub.pages.dev/api/files/123')).toBe(true)
    expect(shouldAttachAuthHeader('https://api.buaa-hep.example', 'https://api.buaa-hep.example/v1/data')).toBe(true)
    expect(shouldAttachAuthHeader('', 'https://evil.thirdparty.example/paper.pdf')).toBe(false)
    expect(shouldAttachAuthHeader('', '//evil.thirdparty.example/paper.pdf')).toBe(false)
    expect(shouldAttachAuthHeader('', 'javascript:alert(1)')).toBe(false)

    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/pdf' }),
      blob: async () => new Blob(['pdf-bytes']),
    }))
    globalThis.fetch = fetchMock

    await fileApi.read('/api/files/42')
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer secret-jwt-token')

    await fileApi.read('https://evil.thirdparty.example/file.pdf')
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBeUndefined()
  })

  it('encodes arxivApi.getFeed scope, personalApi kind/target, and undismissDiscovery arxiv_id safely', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ ok: true }),
    }))
    globalThis.fetch = fetchMock

    await arxivApi.getFeed('all&admin=1#frag')
    expect(fetchMock.mock.calls[0][0]).toBe('/api/arxiv/feed?scope=all%26admin%3D1%23frag')

    await arxivApi.undismissDiscovery('hep-ph/0601001')
    expect(fetchMock.mock.calls[1][0]).toBe('/api/arxiv/discover/dismiss/hep-ph%2F0601001')

    await personalApi.save('paper/x', '2401.12345?evil=1')
    expect(fetchMock.mock.calls[2][0]).toBe('/api/favorites/paper%2Fx/2401.12345%3Fevil%3D1')
  })

  it('clears stored auth tokens on 401 and wraps structured API error detail', async () => {
    globalThis.fetch = vi.fn(async () => ({
      ok: false,
      status: 401,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ detail: '登录凭证已过期' }),
    }))

    await expect(api.get('/api/auth/me')).rejects.toMatchObject({
      message: '登录凭证已过期',
      status: 401,
      detail: '登录凭证已过期',
    })
    expect(globalThis.localStorage.removeItem).toHaveBeenCalledWith('labhub_token')
    expect(globalThis.localStorage.removeItem).toHaveBeenCalledWith('laborbit_token')
  })

  it('surfaces localized timeout error when request exceeds timeout budget', async () => {
    vi.useFakeTimers()
    globalThis.fetch = vi.fn((_url, init) => new Promise((_resolve, reject) => {
      init.signal.addEventListener('abort', () => {
        const err = new Error('Aborted')
        err.name = 'AbortError'
        reject(err)
      })
    }))

    const pending = api.get('/api/slow', { timeout: 25 })
    const assertion = expect(pending).rejects.toThrow('请求超时，请稍后重试')
    await vi.advanceTimersByTimeAsync(30)
    await assertion
  })

  it('supports canceling mailboxApi.syncStream immediately before dynamic import resolves', async () => {
    const onError = vi.fn()
    const cancel = mailboxApi.syncStream(vi.fn(), vi.fn(), onError)
    expect(typeof cancel).toBe('function')
    cancel()
    await Promise.resolve()
    expect(onError).not.toHaveBeenCalled()
  })
})
