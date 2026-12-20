import { ref } from 'vue'

export const DEFAULT_COLOR_SCHEME = 'quiet-research'
// Public-site default is the reference-matched Worldline blueprint; workspace remains independent.
export const DEFAULT_PUBLIC_COLOR_SCHEME = 'worldline-console'
export const DEFAULT_BG_TYPE = 'paper'
export const DEFAULT_GLASS_STYLE = 'solid'

export const SUPPORTED_COLOR_SCHEME_IDS = new Set([
  'quiet-research',
  'classic-cyan',
  'obsidian-gray',
  'nebula-purple',
  'worldline-console',
  'custom'
])

export const COLOR_SCHEME_KEY = 'laborbit_color_scheme'
export const BG_TYPE_KEY = 'laborbit_bg_type'
export const PUBLIC_COLOR_SCHEME_KEY = 'labhub_public_color_scheme'
// The public website uses the single Worldline Blueprint theme; workspace themes remain independent.
export const PUBLIC_COLOR_SCHEME_IDS = new Set([DEFAULT_PUBLIC_COLOR_SCHEME])

export const LEGACY_STORAGE_KEY = 'laborbit_theme_style'
export const DEFAULT_MIGRATION_KEY = 'laborbit_default_v20261021_quiet_research'
export const CUSTOM_COLOR_SCHEME_KEY = 'laborbit_custom_color_scheme'
export const GLASS_STYLE_KEY = 'laborbit_glass_style'
export const BG_DIM_KEY = 'laborbit_bg_dim_percent_v2'
export const DEFAULT_BG_DIM = 35
export const BG_VIDEO_PAUSED_KEY = 'laborbit_bg_video_paused'
export const BG_VIDEO_PAUSED_EVENT = 'bg-video-paused-changed'

const LEGACY_STORAGE_NAMESPACE_MIGRATION_KEY = 'laborbit_storage_namespace_v20261021'

export const DEFAULT_CUSTOM_COLOR_SCHEME = {
  id: 'custom',
  name: '自定义配色',
  primaryColor: '#38bdf8',
  baseColor: '#071326',
  panelHex: '#0d203d',
  panelColor: 'rgba(13, 32, 61, 0.82)',
  surfaceColor: 'rgba(8, 22, 42, 0.75)',
  accentInk: '#041019',
  accentStrong: '#7dd3fc',
  soft: '#c9dce4',
  muted: '#8ba6b2',
  lineColor: 'rgba(56, 189, 248, 0.20)',
  raised: 'rgba(56, 189, 248, 0.12)',
  glass: 'rgba(13, 32, 61, 0.50)',
  autoDerive: true
}

function getInitialPublicColorScheme() {
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      const saved = localStorage.getItem(PUBLIC_COLOR_SCHEME_KEY)
      if (saved && !PUBLIC_COLOR_SCHEME_IDS.has(saved) && typeof localStorage.removeItem === 'function') {
        localStorage.removeItem(PUBLIC_COLOR_SCHEME_KEY)
      }
    } catch (e) {
      console.warn('Failed to normalize public color scheme in localStorage:', e)
    }
  }
  return DEFAULT_PUBLIC_COLOR_SCHEME
}

// Older first-paint code used labhub_* while the live theme module persists
// laborbit_*. Copy only missing values; never overwrite a current preference.
export function migrateLegacyStorageNamespace() {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return
  try {
    if (localStorage.getItem(LEGACY_STORAGE_NAMESPACE_MIGRATION_KEY)) return
    const keyPairs = [
      [COLOR_SCHEME_KEY, 'labhub_color_scheme'],
      [BG_TYPE_KEY, 'labhub_bg_type'],
      [LEGACY_STORAGE_KEY, 'labhub_theme_style'],
      [CUSTOM_COLOR_SCHEME_KEY, 'labhub_custom_color_scheme'],
      [GLASS_STYLE_KEY, 'labhub_glass_style'],
      [BG_DIM_KEY, 'labhub_bg_dim_percent_v2'],
      [BG_VIDEO_PAUSED_KEY, 'labhub_bg_video_paused']
    ]
    for (const [currentKey, legacyKey] of keyPairs) {
      if (localStorage.getItem(currentKey) !== null) continue
      const legacyValue = localStorage.getItem(legacyKey)
      if (legacyValue !== null) localStorage.setItem(currentKey, legacyValue)
    }
    localStorage.setItem(LEGACY_STORAGE_NAMESPACE_MIGRATION_KEY, '1')
  } catch (e) {
    console.warn('Failed to migrate legacy appearance preferences:', e)
  }
}

migrateLegacyStorageNamespace()

export function migratePreviousDefaultUsers() {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return
  try {
    if (localStorage.getItem(DEFAULT_MIGRATION_KEY)) return
    localStorage.setItem(DEFAULT_MIGRATION_KEY, '1')
  } catch (e) {
    console.warn('Failed to record appearance migration state:', e)
  }
}

migratePreviousDefaultUsers()

function getInitialBgDim() {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return DEFAULT_BG_DIM
  try {
    const saved = localStorage.getItem(BG_DIM_KEY)
    if (saved !== null) {
      const num = parseInt(saved, 10)
      if (!isNaN(num) && num >= 0 && num <= 100) {
        return num
      }
    }
  } catch (e) {
    console.warn('Failed to read bg dim from localStorage:', e)
  }
  return DEFAULT_BG_DIM
}

export const currentBgDim = ref(getInitialBgDim())

function getInitialBgVideoPaused() {
  if (typeof window === 'undefined') return false
  try {
    return localStorage.getItem(BG_VIDEO_PAUSED_KEY) === 'true'
  } catch (e) {
    return false
  }
}

export const isBgVideoPaused = ref(getInitialBgVideoPaused())

export function setBgVideoPaused(val) {
  const bool = Boolean(val)
  isBgVideoPaused.value = bool
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(BG_VIDEO_PAUSED_KEY, String(bool))
    } catch (e) {}
  }
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      const evt = typeof CustomEvent === 'function'
        ? new CustomEvent(BG_VIDEO_PAUSED_EVENT, { detail: { paused: bool } })
        : { type: BG_VIDEO_PAUSED_EVENT, detail: { paused: bool } }
      window.dispatchEvent(evt)
    } catch (e) {}
  }
  return bool
}

export function toggleBgVideoPaused() {
  return setBgVideoPaused(!isBgVideoPaused.value)
}

export function setBgDim(val) {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(val) || 0)))
  currentBgDim.value = clamped
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(BG_DIM_KEY, String(clamped))
    } catch (e) {}
  }
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.style.setProperty('--bg-dim', (clamped / 100).toFixed(2))
  }
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      const evt = typeof CustomEvent === 'function'
        ? new CustomEvent('bg-dim-changed', { detail: { percent: clamped, factor: clamped / 100 } })
        : { type: 'bg-dim-changed', detail: { percent: clamped, factor: clamped / 100 } }
      window.dispatchEvent(evt)
    } catch (e) {}
  }
  return clamped
}

function getInitialGlassStyle() {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return DEFAULT_GLASS_STYLE
  try {
    const saved = localStorage.getItem(GLASS_STYLE_KEY)
    if (saved === 'liquid' || saved === 'frosted' || saved === 'solid') {
      return saved
    }
  } catch (e) {
    console.warn('Failed to read glass style from localStorage:', e)
  }
  return DEFAULT_GLASS_STYLE
}

export const currentGlassStyle = ref(getInitialGlassStyle())

export function setGlassStyle(styleId) {
  const actualStyle = ['solid', 'frosted', 'liquid'].includes(styleId) ? styleId : DEFAULT_GLASS_STYLE
  currentGlassStyle.value = actualStyle
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(GLASS_STYLE_KEY, actualStyle)
  }
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.setAttribute('data-glass-style', actualStyle)
  }
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      const evt = typeof CustomEvent === 'function'
        ? new CustomEvent('glass-style-changed', { detail: { style: actualStyle } })
        : { type: 'glass-style-changed', detail: { style: actualStyle } }
      window.dispatchEvent(evt)
    } catch (e) {
      console.warn('Failed to dispatch glass-style-changed event:', e)
    }
  }
}

function getInitialColorScheme() {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return DEFAULT_COLOR_SCHEME
  try {
    const saved = localStorage.getItem(COLOR_SCHEME_KEY)
    if (SUPPORTED_COLOR_SCHEME_IDS.has(saved)) {
      return saved
    }
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY)
    if (legacy === 'earth-orbit') return 'classic-cyan'
    if (legacy === 'custom') return 'custom'
    if (legacy === 'galaxy') return 'nebula-purple'
    if (legacy === 'vanta-fog' || legacy === 'clouds-static') return 'classic-cyan'
  } catch (e) {
    console.warn('Failed to read color scheme from localStorage:', e)
  }
  return DEFAULT_COLOR_SCHEME
}

function getInitialBgType() {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return DEFAULT_BG_TYPE
  try {
    const saved = localStorage.getItem(BG_TYPE_KEY)
    if (saved === 'paper' || saved === 'galaxy' || saved === 'vanta-fog' || saved === 'clouds-static' || saved === 'custom-local') {
      return saved
    }
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY)
    if (legacy === 'galaxy' || legacy === 'vanta-fog' || legacy === 'clouds-static') {
      return legacy
    }
    if (legacy === 'earth-orbit') return 'clouds-static'
    if (legacy === 'custom-local') return 'custom-local'
  } catch (e) {
    console.warn('Failed to read bg type from localStorage:', e)
  }
  return DEFAULT_BG_TYPE
}

export const currentColorScheme = ref(getInitialColorScheme())
export const currentBgType = ref(getInitialBgType())
// Public-site appearance is persisted separately and never overwrites workspace preferences.
export const publicColorScheme = ref(getInitialPublicColorScheme())

export function resolveLegacyTheme(scheme, bg) {
  if (scheme === 'worldline-console') return 'worldline-console'
  if (scheme === 'quiet-research') return bg === 'paper' ? 'paper' : bg
  if (scheme === 'obsidian-gray') return 'clouds-static'
  if (scheme === 'nebula-purple') return 'galaxy'
  if (scheme === 'custom') return 'custom'
  if (bg === 'vanta-fog') return 'vanta-fog'
  if (bg === 'galaxy') return 'galaxy'
  return 'clouds-static'
}

export const currentThemeStyle = ref(resolveLegacyTheme(currentColorScheme.value, currentBgType.value))

const CUSTOM_CSS_VARS = [
  '--bg',
  '--panel',
  '--panel-solid',
  '--surface',
  '--raised',
  '--glass',
  '--text',
  '--soft',
  '--muted',
  '--accent',
  '--accent-strong',
  '--accent-ink',
  '--line',
  '--focus'
]

function readStoredCustomPalette() {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return { ...DEFAULT_CUSTOM_COLOR_SCHEME }
  }
  try {
    const raw = localStorage.getItem(CUSTOM_COLOR_SCHEME_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && parsed.primaryColor && parsed.baseColor) {
        return {
          ...DEFAULT_CUSTOM_COLOR_SCHEME,
          ...parsed,
          id: 'custom'
        }
      }
    }
  } catch (e) {
    console.warn('Failed to parse custom color scheme from localStorage:', e)
  }
  return { ...DEFAULT_CUSTOM_COLOR_SCHEME }
}

export function applyThemeToDOM(scheme = currentColorScheme.value, bg = currentBgType.value, customPaletteOverride = null) {
  if (typeof document === 'undefined' || !document.documentElement) return
  const doc = document.documentElement

  let actualScheme = scheme
  let actualBg = bg
  if (scheme === 'earth-orbit') {
    actualScheme = 'classic-cyan'
    actualBg = 'clouds-static'
  } else if (scheme === 'galaxy') {
    actualScheme = 'nebula-purple'
    if (!bg || bg === 'galaxy' || bg === 'earth-orbit') actualBg = 'galaxy'
  } else if (scheme === 'vanta-fog') {
    actualScheme = 'classic-cyan'
    if (!bg || bg === 'vanta-fog' || bg === 'earth-orbit') actualBg = 'vanta-fog'
  } else if (scheme === 'clouds-static') {
    actualScheme = 'classic-cyan'
    if (!bg || bg === 'clouds-static' || bg === 'earth-orbit') actualBg = 'clouds-static'
  }

  // Public routes always use the Worldline Blueprint theme on warm paper,
  // independent from the signed-in workspace preference.
  if (doc.getAttribute?.('data-public-page') === 'true' || doc.dataset?.publicPage === 'true') {
    actualScheme = DEFAULT_PUBLIC_COLOR_SCHEME
    actualBg = 'paper'
  }

  if (!SUPPORTED_COLOR_SCHEME_IDS.has(actualScheme)) {
    actualScheme = DEFAULT_COLOR_SCHEME
  }

  actualBg = (actualBg === 'paper' || actualBg === 'galaxy' || actualBg === 'vanta-fog' || actualBg === 'clouds-static' || actualBg === 'custom-local')
    ? actualBg
    : DEFAULT_BG_TYPE

  const legacyTheme = actualScheme === 'worldline-console' ? 'worldline-console' : (actualScheme === 'quiet-research' && actualBg === 'paper' ? 'paper' : (actualScheme === 'nebula-purple' ? 'galaxy' : (actualScheme === 'custom' ? 'custom' : (actualBg === 'vanta-fog' ? 'vanta-fog' : 'clouds-static'))))

  doc.setAttribute('data-color-scheme', actualScheme)
  doc.setAttribute('data-bg-type', actualBg)
  doc.setAttribute('data-glass-style', currentGlassStyle.value)

  doc.setAttribute('data-theme-style', legacyTheme)
  doc.setAttribute('data-bg-style', actualBg)

  if (doc.style) {
    if (actualScheme === 'custom') {
      const palette = customPaletteOverride || readStoredCustomPalette()
      doc.style.setProperty('--bg', palette.baseColor)
      doc.style.setProperty('--panel', palette.panelColor)
      doc.style.setProperty('--panel-solid', palette.panelHex || '#0d203d')
      doc.style.setProperty('--surface', palette.surfaceColor)
      doc.style.setProperty('--raised', palette.raised || 'rgba(255, 255, 255, 0.1)')
      doc.style.setProperty('--glass', palette.glass || 'rgba(0, 0, 0, 0.3)')
      doc.style.setProperty('--text', '#f8fafc')
      doc.style.setProperty('--soft', palette.soft || '#cbd5e1')
      doc.style.setProperty('--muted', palette.muted || '#94a3b8')
      doc.style.setProperty('--accent', palette.primaryColor)
      doc.style.setProperty('--accent-strong', palette.accentStrong || palette.primaryColor)
      doc.style.setProperty('--accent-ink', palette.accentInk || '#000000')
      doc.style.setProperty('--line', palette.lineColor)
      doc.style.setProperty('--focus', palette.primaryColor)
      doc.style.backgroundColor = palette.baseColor
    } else {
      CUSTOM_CSS_VARS.forEach(v => {
        if (typeof doc.style.removeProperty === 'function') {
          doc.style.removeProperty(v)
        }
      })
      const baseBg = actualScheme === 'quiet-research' ? '#F7F5F0' : (actualScheme === 'worldline-console' ? (actualBg === 'paper' ? '#F4F1E9' : '#07111d') : (actualScheme === 'obsidian-gray' ? '#090d16' : (actualScheme === 'nebula-purple' ? '#03020a' : '#081f28')))
      doc.style.backgroundColor = baseBg
    }

    if (actualBg === 'clouds-static') {
      const basePrefix = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/'
      const formattedBase = basePrefix.endsWith('/') ? basePrefix : (basePrefix + '/')
      doc.style.backgroundImage = `url('${formattedBase}assets/forecast/forecast-clouds-drift-seamless.jpg')`
      doc.style.backgroundPosition = 'center center'
      doc.style.backgroundSize = 'cover'
      doc.style.backgroundRepeat = 'no-repeat'
    } else {
      doc.style.backgroundImage = 'none'
    }
    doc.style.setProperty('--bg-dim', (currentBgDim.value / 100).toFixed(2))
  }
}

// 确保首次加载时 DOM 属性与状态同步
applyThemeToDOM(currentColorScheme.value, currentBgType.value)
