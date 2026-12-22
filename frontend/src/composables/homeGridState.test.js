import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_RIGHT_GRID_LAYOUT,
  DEFAULT_SLOT1_LAYOUT,
  HOME_GRID_STORAGE_KEY,
  MAX_GRID_ROW,
  MIN_GRID_ROWS,
  applyParsedLayout,
  computeTotalGridRows,
  isUserLoggedIn,
  loadHomeGridLayout,
  setHomeEditMode,
  toggleHomeEditMode,
  isHomeEditMode,
} from './homeGridState'

describe('composables/homeGridState', () => {
  let store = {}

  beforeEach(() => {
    store = {}
    vi.stubGlobal('localStorage', {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v) },
      removeItem: (k) => { delete store[k] },
    })
    vi.stubGlobal('window', {
      dispatchEvent: vi.fn(),
      addEventListener: vi.fn(),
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

  it('rejects prototype keys in size, bounds non-finite/huge rows, and filters unknown widgets', () => {
    const out = applyParsedLayout({
      slot1: {
        type: 'medium-wide',
        items: [
          { id: 'a', widgetId: 'conferences', slot1Index: -5 },
          { id: 'b', widgetId: 'weather', slot1Index: 99 },
          { id: 'c', widgetId: 'arxiv', slot1Index: 2 },
        ],
      },
      rightGrid: [
        { widgetId: 'unknown-widget', size: 'large', col: 1, row: 1 },
        { widgetId: 'arxiv', size: 'constructor', col: Infinity, row: Infinity },
        { widgetId: 'mailbox', size: 'wide', col: -3, row: 9999 },
      ],
    })

    expect(out.slot1.items).toHaveLength(2)
    expect(out.slot1.items[0].slot1Index).toBe(0)
    expect(out.slot1.items[1].slot1Index).toBe(1)
    expect(out.rightGrid).toHaveLength(2)
    expect(out.rightGrid[0].size).toBe('small')
    expect(out.rightGrid[0].col).toBe(1)
    expect(out.rightGrid[0].row).toBe(1)
    expect(out.rightGrid[1].size).toBe('small')
    expect(out.rightGrid[1].row).toBe(MAX_GRID_ROW)
  })

  it('handles corrupted localStorage JSON, non-finite grid rows, and restricted storage safely', () => {
    store[HOME_GRID_STORAGE_KEY] = '{not valid json'
    const loaded = loadHomeGridLayout()
    expect(loaded.slot1).toEqual(DEFAULT_SLOT1_LAYOUT)
    expect(loaded.rightGrid).toEqual(DEFAULT_RIGHT_GRID_LAYOUT)

    expect(computeTotalGridRows(null)).toBe(MIN_GRID_ROWS)
    expect(computeTotalGridRows([{ row: Infinity, rowSpan: 2 }])).toBe(MIN_GRID_ROWS)

    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('SecurityError') },
      setItem: () => { throw new Error('SecurityError') },
    })
    expect(isUserLoggedIn()).toBe(false)
    setHomeEditMode(true)
    expect(isHomeEditMode.value).toBe(true)
    toggleHomeEditMode()
    expect(isHomeEditMode.value).toBe(false)
  })
})
