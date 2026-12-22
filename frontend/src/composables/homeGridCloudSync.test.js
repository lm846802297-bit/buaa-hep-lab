import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'

const { getHomeLayoutMock, saveHomeLayoutMock } = vi.hoisted(() => ({
  getHomeLayoutMock: vi.fn(),
  saveHomeLayoutMock: vi.fn(),
}))

vi.mock('../api/client', () => ({
  accountApi: {
    getHomeLayout: getHomeLayoutMock,
    saveHomeLayout: saveHomeLayoutMock,
  },
}))

import { runHomeGridCloudSync } from './homeGridCloudSync'
import {
  DEFAULT_RIGHT_GRID_LAYOUT,
  DEFAULT_SLOT1_LAYOUT,
  HOME_CUSTOM_LAYOUT_ACTIVE_KEY,
  HOME_GRID_CHANGED_EVENT,
  HOME_GRID_STORAGE_KEY,
  applyParsedLayout,
  rightGridConfig,
  slot1Config,
} from './homeGridState'

describe('composables/homeGridCloudSync', () => {
  let store = {}
  let dispatched = []

  beforeEach(() => {
    store = {}
    dispatched = []
    getHomeLayoutMock.mockReset()
    saveHomeLayoutMock.mockReset()
    vi.stubGlobal('localStorage', {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v) },
      removeItem: (k) => { delete store[k] },
    })
    vi.stubGlobal('window', {
      dispatchEvent: (ev) => dispatched.push(ev),
    })
    vi.stubGlobal('CustomEvent', class {
      constructor(type, init) {
        this.type = type
        this.detail = init?.detail
      }
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('persists and dispatches the sanitized cloud layout rather than raw untrusted payload', async () => {
    const hasCustomLayout = ref(false)
    getHomeLayoutMock.mockResolvedValueOnce({
      has_custom_layout: true,
      layout: {
        slot1: { type: 'wide', items: [{ widgetId: 'conferences' }, { widgetId: 'injected-evil' }] },
        rightGrid: [{ widgetId: 'weather', size: 'toString', col: 99, row: 999999 }],
      },
    })

    const res = await runHomeGridCloudSync({
      uploadLocalIfCloudEmpty: false,
      hasCustomLayout,
      slot1Config,
      rightGridConfig,
      DEFAULT_SLOT1_LAYOUT,
      DEFAULT_RIGHT_GRID_LAYOUT,
      HOME_CUSTOM_LAYOUT_ACTIVE_KEY,
      HOME_GRID_STORAGE_KEY,
      HOME_GRID_CHANGED_EVENT,
      applyParsedLayout,
    })

    expect(hasCustomLayout.value).toBe(true)
    expect(res.slot1.items).toHaveLength(1)
    expect(res.rightGrid[0].size).toBe('small')
    expect(res.rightGrid[0].col).toBe(2)
    expect(res.rightGrid[0].row).toBe(100)

    const persisted = JSON.parse(store[HOME_GRID_STORAGE_KEY])
    expect(persisted.slot1.items).toHaveLength(1)
    expect(persisted.rightGrid[0].size).toBe('small')
    expect(dispatched[0].detail.rightGrid[0].size).toBe('small')
  })

  it('uploads local custom layout when cloud is empty and uploadLocalIfCloudEmpty is true, else resets to default', async () => {
    const hasCustomLayout = ref(true)
    getHomeLayoutMock.mockResolvedValueOnce({ has_custom_layout: false })
    saveHomeLayoutMock.mockResolvedValueOnce({ ok: true })

    await runHomeGridCloudSync({
      uploadLocalIfCloudEmpty: true,
      hasCustomLayout,
      slot1Config,
      rightGridConfig,
      DEFAULT_SLOT1_LAYOUT,
      DEFAULT_RIGHT_GRID_LAYOUT,
      HOME_CUSTOM_LAYOUT_ACTIVE_KEY,
      HOME_GRID_STORAGE_KEY,
      HOME_GRID_CHANGED_EVENT,
      applyParsedLayout,
    })
    expect(saveHomeLayoutMock).toHaveBeenCalledTimes(1)

    getHomeLayoutMock.mockResolvedValueOnce({ has_custom_layout: false })
    await runHomeGridCloudSync({
      uploadLocalIfCloudEmpty: false,
      hasCustomLayout,
      slot1Config,
      rightGridConfig,
      DEFAULT_SLOT1_LAYOUT,
      DEFAULT_RIGHT_GRID_LAYOUT,
      HOME_CUSTOM_LAYOUT_ACTIVE_KEY,
      HOME_GRID_STORAGE_KEY,
      HOME_GRID_CHANGED_EVENT,
      applyParsedLayout,
    })
    expect(hasCustomLayout.value).toBe(false)
  })
})
