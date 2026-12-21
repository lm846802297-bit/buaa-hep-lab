import { ref, computed } from 'vue'
import { accountApi } from '../api/client'

export const HOME_CUSTOM_LAYOUT_ACTIVE_KEY = 'laborbit_home_custom_layout_active_v3'
export const HOME_GRID_STORAGE_KEY = 'laborbit_home_grid_layout_v3'
export const HOME_EDIT_MODE_STORAGE_KEY = 'laborbit_home_edit_mode_v3'
export const HOME_GRID_CHANGED_EVENT = 'home-grid-layout-changed-v3'
export const HOME_EDIT_MODE_EVENT = 'home-edit-mode-changed-v3'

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

export function computeTotalGridRows(gridItems) {
  let maxR = MIN_GRID_ROWS
  for (const item of gridItems) {
    const bottom = item.row + item.rowSpan - 1
    if (bottom > maxR) maxR = bottom
  }
  return maxR
}

export function isUserLoggedIn() {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return false
  return !!(localStorage.getItem('labhub_token') || localStorage.getItem('laborbit_token'))
}

export function applyParsedLayout(parsed) {
  if (!parsed || typeof parsed !== 'object') {
    slot1Config.value = JSON.parse(JSON.stringify(DEFAULT_SLOT1_LAYOUT))
    rightGridConfig.value = JSON.parse(JSON.stringify(DEFAULT_RIGHT_GRID_LAYOUT))
    return { slot1: slot1Config.value, rightGrid: rightGridConfig.value }
  }

  if (parsed.slot1 && (parsed.slot1.type === 'wide' || parsed.slot1.type === 'medium-wide' || parsed.slot1.type === 'empty')) {
    const items = Array.isArray(parsed.slot1.items) ? parsed.slot1.items.filter(it => VALID_HOME_WIDGET_IDS.has(it?.widgetId)) : []
    if (parsed.slot1.type === 'medium-wide') {
      items.forEach((it, idx) => {
        if (typeof it.slot1Index !== 'number') {
          it.slot1Index = idx
        }
      })
    }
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
      if (!it?.widgetId || !VALID_HOME_WIDGET_IDS.has(it.widgetId)) continue
      const spans = SIZE_SPANS[it.size] || SIZE_SPANS.small
      const col = Number(it.col) || 1
      const row = Number(it.row) || 1
      validItems.push({
        id: it.id || `grid-${it.widgetId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        widgetId: it.widgetId,
        size: it.size in SIZE_SPANS && !SIZE_SPANS[it.size].isSlot1 ? it.size : 'small',
        col: Math.min(Math.max(col, 1), 2),
        row: Math.max(row, 1),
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

  try {
    const res = await accountApi.getHomeLayout()
    if (res && res.has_custom_layout && res.layout) {
      hasCustomLayout.value = true
      applyParsedLayout(res.layout)
      try {
        localStorage.setItem(HOME_CUSTOM_LAYOUT_ACTIVE_KEY, 'true')
        localStorage.setItem(HOME_GRID_STORAGE_KEY, JSON.stringify(res.layout))
        window.dispatchEvent(new CustomEvent(HOME_GRID_CHANGED_EVENT, { detail: res.layout }))
      } catch {}
      return { slot1: slot1Config.value, rightGrid: rightGridConfig.value }
    } else if (res && !res.has_custom_layout) {
      if (uploadLocalIfCloudEmpty && hasCustomLayout.value) {
        await accountApi.saveHomeLayout({
          slot1: slot1Config.value,
          rightGrid: rightGridConfig.value,
          updatedAt: Date.now(),
        })
      } else if (!uploadLocalIfCloudEmpty && hasCustomLayout.value) {
        hasCustomLayout.value = false
        slot1Config.value = JSON.parse(JSON.stringify(DEFAULT_SLOT1_LAYOUT))
        rightGridConfig.value = JSON.parse(JSON.stringify(DEFAULT_RIGHT_GRID_LAYOUT))
        try {
          localStorage.removeItem(HOME_CUSTOM_LAYOUT_ACTIVE_KEY)
          localStorage.removeItem(HOME_GRID_STORAGE_KEY)
          window.dispatchEvent(new CustomEvent(HOME_GRID_CHANGED_EVENT, {
            detail: { slot1: slot1Config.value, rightGrid: rightGridConfig.value },
          }))
        } catch {}
      }
    }
  } catch {
    // 静默降级：网络故障或离线环境不阻断页面渲染
  }
  return null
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
    if (e.detail?.slot1) slot1Config.value = e.detail.slot1
    if (e.detail?.rightGrid) rightGridConfig.value = e.detail.rightGrid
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
