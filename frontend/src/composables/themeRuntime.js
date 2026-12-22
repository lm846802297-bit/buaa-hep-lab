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
const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/
const SAFE_CSS_COLOR_RE = /^(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?)\([0-9.,%\s/+-]+\)|transparent)$/i
const CUSTOM_PALETTE_COLOR_KEYS = [
  'primaryColor',
  'baseColor',
  'panelHex',
  'panelColor',
  'surfaceColor',
  'accentInk',
  'accentStrong',
  'soft',
  'muted',
  'lineColor',
  'raised',
  'glass',
]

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

export function isSafeCssColorValue(value) {
  if (typeof value !== 'string' || CONTROL_CHAR_RE.test(value)) return false
  const trimmed = value.trim()
  if (!trimmed || trimmed.length > 64) return false
  return SAFE_CSS_COLOR_RE.test(trimmed)
}

export function sanitizeCustomPalette(raw) {
  const safe = { ...DEFAULT_CUSTOM_COLOR_SCHEME }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return safe
  for (const key of CUSTOM_PALETTE_COLOR_KEYS) {
    if (Object.prototype.hasOwnProperty.call(raw, key) && isSafeCssColorValue(raw[key])) {
      safe[key] = raw[key].trim()
    }
  }
  if (typeof raw.name === 'string' && !CONTROL_CHAR_RE.test(raw.name) && raw.name.trim()) {
    safe.name = raw.name.trim().slice(0, 64)
  }
  if (typeof raw.autoDerive === 'boolean') {
    safe.autoDerive = raw.autoDerive
  }
  safe.id = 'custom'
  return safe
}

const hasStorage = () => typeof window !== 'undefined' && typeof localStorage !== 'undefined'

function safeGetStorage(key) {
  if (!hasStorage()) return null
  try { return localStorage.getItem(key) } catch { return null }
}

function getInitialPublicColorScheme() {
  const saved = safeGetStorage(PUBLIC_COLOR_SCHEME_KEY)
  if (saved && !PUBLIC_COLOR_SCHEME_IDS.has(saved)) {
    try {
      localStorage.removeItem?.(PUBLIC_COLOR_SCHEME_KEY)
    } catch {}
  }
  return DEFAULT_PUBLIC_COLOR_SCHEME
}

// Older first-paint code used labhub_* while the live theme module persists
// laborbit_*. Copy only missing values; never overwrite a current preference.
export function migrateLegacyStorageNamespace() {
  if (!hasStorage()) return
  try {
    if (localStorage.getItem(LEGACY_STORAGE_NAMESPACE_MIGRATION_KEY)) return
    for (const suffix of ['color_scheme', 'bg_type', 'theme_style', 'custom_color_scheme', 'glass_style', 'bg_dim_percent_v2', 'bg_video_paused']) {
      const currentKey = `laborbit_${suffix}`
      if (localStorage.getItem(currentKey) !== null) continue
      const legacyValue = localStorage.getItem(`labhub_${suffix}`)
      if (legacyValue !== null) localStorage.setItem(currentKey, legacyValue)
    }
    localStorage.setItem(LEGACY_STORAGE_NAMESPACE_MIGRATION_KEY, '1')
  } catch {}
}

migrateLegacyStorageNamespace()

export function migratePreviousDefaultUsers() {
  if (!hasStorage()) return
  try {
    if (localStorage.getItem(DEFAULT_MIGRATION_KEY)) return
    localStorage.setItem(DEFAULT_MIGRATION_KEY, '1')
  } catch {}
}

migratePreviousDefaultUsers()

const VALID_BG_TYPES = new Set(['paper', 'galaxy', 'vanta-fog', 'clouds-static', 'custom-local'])

function getInitialBgDim() {
  const saved = safeGetStorage(BG_DIM_KEY)
  if (saved !== null) {
    const num = parseInt(saved, 10)
    if (!isNaN(num) && num >= 0 && num <= 100) return num
  }
  return DEFAULT_BG_DIM
}

export const currentBgDim = ref(getInitialBgDim())
export const isBgVideoPaused = ref(safeGetStorage(BG_VIDEO_PAUSED_KEY) === 'true')

function getInitialGlassStyle() {
  const saved = safeGetStorage(GLASS_STYLE_KEY)
  return (saved === 'liquid' || saved === 'frosted' || saved === 'solid') ? saved : DEFAULT_GLASS_STYLE
}

export const currentGlassStyle = ref(getInitialGlassStyle())

function getInitialColorScheme() {
  const saved = safeGetStorage(COLOR_SCHEME_KEY)
  if (SUPPORTED_COLOR_SCHEME_IDS.has(saved)) return saved
  const legacy = safeGetStorage(LEGACY_STORAGE_KEY)
  if (legacy === 'custom') return 'custom'
  if (legacy === 'galaxy') return 'nebula-purple'
  if (legacy === 'earth-orbit' || legacy === 'vanta-fog' || legacy === 'clouds-static') return 'classic-cyan'
  return DEFAULT_COLOR_SCHEME
}

function getInitialBgType() {
  const saved = safeGetStorage(BG_TYPE_KEY)
  if (VALID_BG_TYPES.has(saved)) return saved
  const legacy = safeGetStorage(LEGACY_STORAGE_KEY)
  if (legacy === 'earth-orbit') return 'clouds-static'
  if (legacy && VALID_BG_TYPES.has(legacy) && legacy !== 'paper') return legacy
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

const WORKBENCH_DARK_STYLE_SCHEMES = new Set(['classic-cyan', 'obsidian-gray', 'nebula-purple'])
const WORKBENCH_DARK_STYLE_BGS = new Set(['vanta-fog', 'galaxy'])
let workbenchDarkThemeStylesLoaded = false

export function shouldLoadWorkbenchDarkThemeStyles(scheme = currentColorScheme.value, bg = currentBgType.value) {
  return WORKBENCH_DARK_STYLE_SCHEMES.has(scheme) || WORKBENCH_DARK_STYLE_BGS.has(bg)
}

function ensureWorkbenchDarkThemeStyles(scheme, bg) {
  if (workbenchDarkThemeStylesLoaded || !shouldLoadWorkbenchDarkThemeStyles(scheme, bg)) return
  workbenchDarkThemeStylesLoaded = true
  import('../styles/workbenchDarkThemes.css').catch(() => {
    workbenchDarkThemeStylesLoaded = false
  })
}

let workbenchQuietResearchStylesLoaded = false

export function shouldLoadWorkbenchQuietResearchStyles(scheme = currentColorScheme.value) {
  return scheme === 'quiet-research'
}

function ensureWorkbenchQuietResearchStyles(scheme) {
  if (workbenchQuietResearchStylesLoaded || !shouldLoadWorkbenchQuietResearchStyles(scheme)) return
  workbenchQuietResearchStylesLoaded = true
  import('../styles/workbenchQuietResearchTheme.css').catch(() => {
    workbenchQuietResearchStylesLoaded = false
  })
}

let workbenchCustomThemeStylesLoaded = false

export function shouldLoadWorkbenchCustomThemeStyles(scheme = currentColorScheme.value) {
  return scheme === 'custom'
}

function ensureWorkbenchCustomThemeStyles(scheme) {
  if (workbenchCustomThemeStylesLoaded || !shouldLoadWorkbenchCustomThemeStyles(scheme)) return
  workbenchCustomThemeStylesLoaded = true
  import('../styles/workbenchCustomTheme.css').catch(() => {
    workbenchCustomThemeStylesLoaded = false
  })
}

const CUSTOM_CSS_VARS = '--bg --panel --panel-solid --surface --raised --glass --text --soft --muted --accent --accent-strong --accent-ink --line --focus'.split(' ')

function readStoredCustomPalette() {
  if (!hasStorage()) return { ...DEFAULT_CUSTOM_COLOR_SCHEME }
  try {
    const raw = localStorage.getItem(CUSTOM_COLOR_SCHEME_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.primaryColor && parsed.baseColor) {
        return sanitizeCustomPalette(parsed)
      }
    }
  } catch {}
  return { ...DEFAULT_CUSTOM_COLOR_SCHEME }
}

export function applyThemeToDOM(scheme = currentColorScheme.value, bg = currentBgType.value, customPaletteOverride = null) {
  if (typeof document === 'undefined' || !document.documentElement) return
  const doc = document.documentElement

  let actualScheme = scheme
  let actualBg = bg
  const legacySchemeMap = {
    'earth-orbit': ['classic-cyan', 'clouds-static', true],
    galaxy: ['nebula-purple', 'galaxy', false],
    'vanta-fog': ['classic-cyan', 'vanta-fog', false],
    'clouds-static': ['classic-cyan', 'clouds-static', false],
  }
  const mappedLegacy = typeof scheme === 'string' && Object.prototype.hasOwnProperty.call(legacySchemeMap, scheme)
    ? legacySchemeMap[scheme]
    : null
  if (mappedLegacy) {
    actualScheme = mappedLegacy[0]
    if (mappedLegacy[2] || !bg || bg === scheme || bg === 'earth-orbit') actualBg = mappedLegacy[1]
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

  actualBg = VALID_BG_TYPES.has(actualBg) ? actualBg : DEFAULT_BG_TYPE

  const legacyTheme = resolveLegacyTheme(actualScheme, actualBg)

  doc.setAttribute('data-color-scheme', actualScheme)
  doc.setAttribute('data-bg-type', actualBg)
  doc.setAttribute('data-glass-style', currentGlassStyle.value)

  doc.setAttribute('data-theme-style', legacyTheme)
  doc.setAttribute('data-bg-style', actualBg)
  ensureWorkbenchDarkThemeStyles(actualScheme, actualBg)
  ensureWorkbenchQuietResearchStyles(actualScheme)
  ensureWorkbenchCustomThemeStyles(actualScheme)

  if (doc.style) {
    if (actualScheme === 'custom') {
      const p = customPaletteOverride ? sanitizeCustomPalette(customPaletteOverride) : readStoredCustomPalette()
      const vals = [
        p.baseColor, p.panelColor, p.panelHex || '#0d203d', p.surfaceColor,
        p.raised || 'rgba(255, 255, 255, 0.1)', p.glass || 'rgba(0, 0, 0, 0.3)',
        '#f8fafc', p.soft || '#cbd5e1', p.muted || '#94a3b8', p.primaryColor,
        p.accentStrong || p.primaryColor, p.accentInk || '#000000', p.lineColor, p.primaryColor,
      ]
      CUSTOM_CSS_VARS.forEach((v, idx) => doc.style.setProperty(v, vals[idx]))
      doc.style.backgroundColor = p.baseColor
    } else {
      if (typeof doc.style.removeProperty === 'function') {
        CUSTOM_CSS_VARS.forEach(v => doc.style.removeProperty(v))
      }
      const baseBgMap = {
        'quiet-research': '#F7F5F0',
        'worldline-console': actualBg === 'paper' ? '#F4F1E9' : '#07111d',
        'obsidian-gray': '#090d16',
        'nebula-purple': '#03020a',
      }
      doc.style.backgroundColor = Object.prototype.hasOwnProperty.call(baseBgMap, actualScheme)
        ? baseBgMap[actualScheme]
        : '#081f28'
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
    const clampedDim = Number.isFinite(currentBgDim.value) ? Math.min(Math.max(currentBgDim.value, 0), 100) : DEFAULT_BG_DIM
    doc.style.setProperty('--bg-dim', (clampedDim / 100).toFixed(2))
  }
}

// 确保首次加载时 DOM 属性与状态同步
applyThemeToDOM(currentColorScheme.value, currentBgType.value)
