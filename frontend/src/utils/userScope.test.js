import { afterEach, describe, expect, it, vi } from 'vitest'
import { MAX_USER_SCOPE_LENGTH, resolveUserScope } from './userScope.js'

describe('utils/userScope', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('resolves valid explicit string, finite number, and plain object scopes', () => {
    expect(resolveUserScope('alice')).toBe('alice')
    expect(resolveUserScope(42)).toBe('42')
    expect(resolveUserScope({ id: 7, username: 'bob' })).toBe('7')
    expect(resolveUserScope({ username: 'carol' })).toBe('carol')
    expect(resolveUserScope({ email: 'dave@buaa.edu.cn' })).toBe('dave@buaa.edu.cn')
  })

  it('rejects NaN, Infinity, arrays, control chars, oversized strings, and prototype-polluting keys', () => {
    expect(resolveUserScope(Number.NaN)).toBe('')
    expect(resolveUserScope(Number.POSITIVE_INFINITY)).toBe('')
    expect(resolveUserScope(Number.NEGATIVE_INFINITY)).toBe('')
    expect(resolveUserScope(['evil'])).toBe('')
    expect(resolveUserScope('alice\r\n')).toBe('')
    expect(resolveUserScope('__proto__')).toBe('')
    expect(resolveUserScope('constructor')).toBe('')
    expect(resolveUserScope('prototype')).toBe('')
    expect(resolveUserScope('x'.repeat(MAX_USER_SCOPE_LENGTH + 1))).toBe('')
    expect(resolveUserScope({ username: '__proto__' })).toBe('')
  })

  it('falls back safely to localStorage while rejecting corrupted JSON, arrays, and storage exceptions', () => {
    vi.stubGlobal('localStorage', {
      getItem: vi.fn((k) => (k === 'laborbit_user' ? JSON.stringify({ id: 99 }) : null)),
    })
    expect(resolveUserScope()).toBe('99')

    vi.stubGlobal('localStorage', {
      getItem: vi.fn(() => JSON.stringify(['not-an-object'])),
    })
    expect(resolveUserScope()).toBe('')

    vi.stubGlobal('localStorage', {
      getItem: vi.fn(() => { throw new Error('SecurityError') }),
    })
    expect(resolveUserScope()).toBe('')
  })
})
