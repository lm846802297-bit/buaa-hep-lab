import { ref, computed } from 'vue'

export const HOME_CUSTOM_LAYOUT_ACTIVE_KEY = 'laborbit_home_custom_layout_active_v3'
export const HOME_GRID_STORAGE_KEY = 'laborbit_home_grid_layout_v3'
export const HOME_EDIT_MODE_STORAGE_KEY = 'laborbit_home_edit_mode_v3'
export const HOME_GRID_CHANGED_EVENT = 'home-grid-layout-changed-v3'
export const HOME_EDIT_MODE_EVENT = 'home-edit-mode-changed-v3'
export const MAX_GRID_ROW = 100
const MAX_SLOT1_ITEMS = 2

export const VALID_HOME_WIDGET_IDS = new Set([
  'conferences',
  'next-seminar',
  'weather',
  'library',
  'resources',
  'arxiv',
  'mailbox',
])

export const SIZE_SPANS = {
  minimal: { colSpan: 1, rowSpan: 1, label: '最小尺寸', desc: '单栏 1×1 方格' },
  small: { colSpan: 2, rowSpan: 1, label: '小尺寸', desc: '横跨双栏 2×1 条幅' },
  medium: { colSpan: 2, rowSpan: 2, label: '中尺寸', desc: '双栏 2×2 标准卡' },
  large: { colSpan: 2, rowSpan: 4, label: '大尺寸', desc: '双栏 2×4 大画幅展示卡' },
  'medium-wide': { colSpan: 1, rowSpan: 1, label: '中宽尺寸', desc: '左栏下方半宽卡片（可左右并排）', isSlot1: true },
  wide: { colSpan: 2, rowSpan: 1, label: '宽尺寸', desc: '左栏下方全宽长横幅', isSlot1: true },
}

export const DEFAULT_SLOT1_LAYOUT = {
  type: 'wide',
  items: [
    { id: 'slot1-conferences', widgetId: 'conferences', size: 'wide' },
  ],
}

export const DEFAULT_RIGHT_GRID_LAYOUT = [
  { id: 'grid-next-seminar', widgetId: 'next-seminar', size: 'large', col: 1, row: 1, colSpan: 2, rowSpan: 4 },
  { id: 'grid-weather', widgetId: 'weather', size: 'medium', col: 1, row: 5, colSpan: 2, rowSpan: 2 },
  { id: 'grid-library', widgetId: 'library', size: 'small', col: 1, row: 7, colSpan: 2, rowSpan: 1 },
  { id: 'grid-resources', widgetId: 'resources', size: 'small', col: 1, row: 8, colSpan: 2, rowSpan: 1 },
  { id: 'grid-arxiv', widgetId: 'arxiv', size: 'minimal', col: 1, row: 9, colSpan: 1, rowSpan: 1 },
  { id: 'grid-mailbox', widgetId: 'mailbox', size: 'minimal', col: 2, row: 9, colSpan: 1, rowSpan: 1 },
]

export const MIN_GRID_ROWS = 9
export const TOTAL_GRID_COLS = 2

export const isHomeEditMode = ref(false)
export const hasCustomLayout = ref(false)
export const slot1Config = ref(JSON.parse(JSON.stringify(DEFAULT_SLOT1_LAYOUT)))
export const rightGridConfig = ref(JSON.parse(JSON.stringify(DEFAULT_RIGHT_GRID_LAYOUT)))

function hasOwn(obj, prop) {
  return Object.prototype.hasOwnProperty.call(obj, prop)
}

export function computeTotalGridRows(gridItems) {
  let maxR = MIN_GRID_ROWS
  if (!Array.isArray(gridItems)) return maxR
  for (const item of gridItems) {
    if (!item || typeof item !== 'object') continue
    const row = Number(item.row)
    const rowSpan = Number(item.rowSpan)
    if (!Number.isFinite(row) || !Number.isFinite(rowSpan)) continue
    const bottom = Math.min(Math.floor(row), MAX_GRID_ROW) + Math.max(1, Math.floor(rowSpan)) - 1
    if (bottom > maxR) maxR = bottom
  }
  return maxR
}

export function isUserLoggedIn() {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return false
  try {
    return !!(localStorage.getItem('labhub_token') || localStorage.getItem('laborbit_token'))
  } catch {
    return false
  }
}

export function applyParsedLayout(parsed) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    slot1Config.value = JSON.parse(JSON.stringify(DEFAULT_SLOT1_LAYOUT))
    rightGridConfig.value = JSON.parse(JSON.stringify(DEFAULT_RIGHT_GRID_LAYOUT))
    return { slot1: slot1Config.value, rightGrid: rightGridConfig.value }
  }

  if (parsed.slot1 && typeof parsed.slot1 === 'object' && (parsed.slot1.type === 'wide' || parsed.slot1.type === 'medium-wide' || parsed.slot1.type === 'empty')) {
    const rawItems = Array.isArray(parsed.slot1.items)
      ? parsed.slot1.items.filter(it => it && typeof it === 'object' && VALID_HOME_WIDGET_IDS.has(it.widgetId)).slice(0, MAX_SLOT1_ITEMS)
      : []
    const items = rawItems.map((it, idx) => {
      const normalized = {
        id: typeof it.id === 'string' && it.id.trim() ? it.id.trim().slice(0, 80) : `slot1-${it.widgetId}-${idx}`,
        widgetId: it.widgetId,
        size: parsed.slot1.type === 'medium-wide' ? 'medium-wide' : 'wide',
      }
      if (parsed.slot1.type === 'medium-wide') {
        const rawIdx = Number(it.slot1Index)
        normalized.slot1Index = Number.isFinite(rawIdx) ? Math.min(Math.max(Math.floor(rawIdx), 0), 1) : idx
      }
      return normalized
    })
    slot1Config.value = {
      type: parsed.slot1.type,
      items,
    }
  } else {
    slot1Config.value = JSON.parse(JSON.stringify(DEFAULT_SLOT1_LAYOUT))
  }

  if (Array.isArray(parsed.rightGrid) && parsed.rightGrid.length > 0) {
    const validItems = []
    for (const it of parsed.rightGrid) {
      if (!it || typeof it !== 'object' || !VALID_HOME_WIDGET_IDS.has(it.widgetId)) continue
      const safeSize = typeof it.size === 'string' && hasOwn(SIZE_SPANS, it.size) && !SIZE_SPANS[it.size].isSlot1
        ? it.size
        : 'small'
      const spans = SIZE_SPANS[safeSize]
      const rawCol = Number(it.col)
      const rawRow = Number(it.row)
      const col = Number.isFinite(rawCol) ? Math.min(Math.max(Math.floor(rawCol), 1), TOTAL_GRID_COLS) : 1
      const row = Number.isFinite(rawRow) ? Math.min(Math.max(Math.floor(rawRow), 1), MAX_GRID_ROW) : 1
      validItems.push({
        id: typeof it.id === 'string' && it.id.trim() ? it.id.trim().slice(0, 80) : `grid-${it.widgetId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        widgetId: it.widgetId,
        size: safeSize,
        col,
        row,
        colSpan: spans.colSpan,
        rowSpan: spans.rowSpan,
      })
    }
    rightGridConfig.value = validItems.length > 0 ? validItems : JSON.parse(JSON.stringify(DEFAULT_RIGHT_GRID_LAYOUT))
  } else {
    rightGridConfig.value = JSON.parse(JSON.stringify(DEFAULT_RIGHT_GRID_LAYOUT))
  }

  return { slot1: slot1Config.value, rightGrid: rightGridConfig.value }
}

export function loadHomeGridLayout() {
  try {
    const raw = localStorage.getItem(HOME_GRID_STORAGE_KEY)
    if (!raw) {
      slot1Config.value = JSON.parse(JSON.stringify(DEFAULT_SLOT1_LAYOUT))
      rightGridConfig.value = JSON.parse(JSON.stringify(DEFAULT_RIGHT_GRID_LAYOUT))
      return { slot1: slot1Config.value, rightGrid: rightGridConfig.value }
    }
    const parsed = JSON.parse(raw)
    return applyParsedLayout(parsed)
  } catch {
    slot1Config.value = JSON.parse(JSON.stringify(DEFAULT_SLOT1_LAYOUT))
    rightGridConfig.value = JSON.parse(JSON.stringify(DEFAULT_RIGHT_GRID_LAYOUT))
  }
  return { slot1: slot1Config.value, rightGrid: rightGridConfig.value }
}

export function initCustomEngine() {
  if (typeof window === 'undefined') return
  try {
    const editModeVal = localStorage.getItem(HOME_EDIT_MODE_STORAGE_KEY)
    isHomeEditMode.value = editModeVal === 'true'

    const activeVal = localStorage.getItem(HOME_CUSTOM_LAYOUT_ACTIVE_KEY)
    hasCustomLayout.value = activeVal === 'true'

    if (hasCustomLayout.value) {
      loadHomeGridLayout()
    } else {
      slot1Config.value = JSON.parse(JSON.stringify(DEFAULT_SLOT1_LAYOUT))
      rightGridConfig.value = JSON.parse(JSON.stringify(DEFAULT_RIGHT_GRID_LAYOUT))
    }
  } catch {
    isHomeEditMode.value = false
    hasCustomLayout.value = false
    slot1Config.value = JSON.parse(JSON.stringify(DEFAULT_SLOT1_LAYOUT))
    rightGridConfig.value = JSON.parse(JSON.stringify(DEFAULT_RIGHT_GRID_LAYOUT))
  }
}

export function setHomeEditMode(val) {
  isHomeEditMode.value = !!val
  try {
    localStorage.setItem(HOME_EDIT_MODE_STORAGE_KEY, String(isHomeEditMode.value))
    window.dispatchEvent(new CustomEvent(HOME_EDIT_MODE_EVENT, { detail: { isEditMode: isHomeEditMode.value } }))
  } catch {}
}

export function toggleHomeEditMode() {
  setHomeEditMode(!isHomeEditMode.value)
}

export async function syncHomeGridLayoutFromCloud(options = {}) {
  const { uploadLocalIfCloudEmpty = false } = options
  if (!isUserLoggedIn()) return null
  const { runHomeGridCloudSync } = await import('./homeGridCloudSync')
  return runHomeGridCloudSync({
    uploadLocalIfCloudEmpty,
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
}

let hasBoundGridWindowListeners = false

export function bindGridWindowListenersOnce() {
  if (hasBoundGridWindowListeners || typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
    return
  }
  hasBoundGridWindowListeners = true
  window.addEventListener(HOME_EDIT_MODE_EVENT, (e) => {
    if (typeof e.detail?.isEditMode === 'boolean') {
      isHomeEditMode.value = e.detail.isEditMode
    }
  })
  window.addEventListener(HOME_GRID_CHANGED_EVENT, (e) => {
    if (e.detail && typeof e.detail === 'object') {
      applyParsedLayout({
        slot1: e.detail.slot1 ?? slot1Config.value,
        rightGrid: e.detail.rightGrid ?? rightGridConfig.value,
      })
    }
  })
}

export function useHomeGridState() {
  initCustomEngine()
  bindGridWindowListenersOnce()
  const isCustomLayoutActive = computed(() => isHomeEditMode.value || hasCustomLayout.value)
  const totalGridRows = computed(() => computeTotalGridRows(rightGridConfig.value))
  return {
    isHomeEditMode,
    hasCustomLayout,
    isCustomLayoutActive,
    slot1Config,
    rightGridConfig,
    totalGridRows,
    SIZE_SPANS,
    setHomeEditMode,
    toggleHomeEditMode,
    loadHomeGridLayout,
    syncHomeGridLayoutFromCloud,
    isUserLoggedIn,
  }
}
