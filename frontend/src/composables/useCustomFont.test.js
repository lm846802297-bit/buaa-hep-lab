import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { getLocalFontMock, getFontModeMock } = vi.hoisted(() => ({
  getLocalFontMock: vi.fn(),
  getFontModeMock: vi.fn(),
}))

vi.mock('../utils/localFontStorage', () => ({
  getLocalFont: getLocalFontMock,
  getFontMode: getFontModeMock,
  setFontMode: vi.fn(),
  removeLocalFont: vi.fn(),
  removeAllLocalFonts: vi.fn(),
}))

import {
  CUSTOM_EN_FAMILY,
  CUSTOM_UNIFIED_FAMILY,
  CUSTOM_ZH_FAMILY,
  clearCustomFont,
  currentFontInfo,
  fontConfig,
  refreshFontConfig,
  sanitizeFontDisplayName,
} from './useCustomFont'

describe('composables/useCustomFont', () => {
  let store = {}
  let props = new Map()
  let attrs = new Map()
  let addedFaces = new Set()
  let revoked = []

  beforeEach(() => {
    store = {}
    props = new Map()
    attrs = new Map()
    addedFaces = new Set()
    revoked = []
    getLocalFontMock.mockReset()
    getFontModeMock.mockReset()
    vi.stubGlobal('localStorage', {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v) },
      removeItem: (k) => { delete store[k] },
    })
    vi.stubGlobal('document', {
      fonts: {
        add: (f) => addedFaces.add(f),
        delete: (f) => addedFaces.delete(f),
      },
      documentElement: {
        style: {
          setProperty: (k, v) => props.set(k, v),
          removeProperty: (k) => props.delete(k),
        },
        setAttribute: (k, v) => attrs.set(k, v),
        removeAttribute: (k) => attrs.delete(k),
      },
    })
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:mock-font'),
      revokeObjectURL: vi.fn((u) => revoked.push(u)),
    })
    vi.stubGlobal('FontFace', class {
      constructor(family, source, desc) {
        this.family = family
        this.source = source
        this.desc = desc
      }
      async load() { return this }
    })
  })

  afterEach(() => {
    clearCustomFont()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('sanitizes control characters from font display names', () => {
    expect(sanitizeFontDisplayName('Noto\r\nSerif')).toBe('NotoSerif')
    expect(sanitizeFontDisplayName(null)).toBe('Custom Font')
    expect(sanitizeFontDisplayName('   ')).toBe('Custom Font')
  })

  it('mounts unified and split fonts and revokes blob URLs cleanly on load error or clear', async () => {
    getFontModeMock.mockReturnValue('unified')
    getLocalFontMock.mockResolvedValueOnce({ name: 'Inter\nCustom', format: 'woff2', size: 1234, blob: {} })

    await refreshFontConfig()
    expect(attrs.get('data-custom-font')).toBe('unified')
    expect(props.get('--font')).toContain(CUSTOM_UNIFIED_FAMILY)
    expect(currentFontInfo.value.name).toBe('InterCustom')
    expect(fontConfig.value.hasCustom).toBe(true)

    getFontModeMock.mockReturnValue('split')
    getLocalFontMock
      .mockResolvedValueOnce({ name: 'LatinSans', format: 'woff2', size: 500, blob: {} })
      .mockResolvedValueOnce({ name: 'SongSC', format: 'woff2', size: 800, blob: {} })
    await refreshFontConfig()
    expect(attrs.get('data-custom-font')).toBe('split')
    expect(props.get('--font')).toContain(CUSTOM_EN_FAMILY)
    expect(props.get('--font')).toContain(CUSTOM_ZH_FAMILY)

    // Simulate corrupt FontFace load failure -> must revoke blob URL and clear custom font
    vi.stubGlobal('FontFace', class {
      async load() { throw new Error('corrupt font') }
    })
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    getFontModeMock.mockReturnValue('unified')
    getLocalFontMock.mockResolvedValueOnce({ name: 'Broken', format: 'woff2', size: 10, blob: {} })
    await refreshFontConfig()
    expect(warnSpy).toHaveBeenCalled()
    expect(revoked).toContain('blob:mock-font')
    expect(fontConfig.value.hasCustom).toBe(false)
    expect(attrs.has('data-custom-font')).toBe(false)
  })
})
