import { ref } from 'vue'
import {
  DEFAULT_COLOR_SCHEME,
  DEFAULT_PUBLIC_COLOR_SCHEME,
  DEFAULT_BG_TYPE,
  DEFAULT_GLASS_STYLE,
  SUPPORTED_COLOR_SCHEME_IDS,
  COLOR_SCHEME_KEY,
  BG_TYPE_KEY,
  PUBLIC_COLOR_SCHEME_IDS,
  LEGACY_STORAGE_KEY,
  DEFAULT_MIGRATION_KEY,
  CUSTOM_COLOR_SCHEME_KEY,
  GLASS_STYLE_KEY,
  BG_DIM_KEY,
  DEFAULT_BG_DIM,
  BG_VIDEO_PAUSED_KEY,
  BG_VIDEO_PAUSED_EVENT,
  DEFAULT_CUSTOM_COLOR_SCHEME,
  migrateLegacyStorageNamespace,
  migratePreviousDefaultUsers,
  currentBgDim,
  isBgVideoPaused,
  currentGlassStyle,
  currentColorScheme,
  currentBgType,
  publicColorScheme,
  resolveLegacyTheme,
  currentThemeStyle,
  applyThemeToDOM as applyThemeToDOMRuntime
} from './themeRuntime'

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

export function setGlassStyle(styleId) {
  const actualStyle = ['solid', 'frosted', 'liquid'].includes(styleId) ? styleId : DEFAULT_GLASS_STYLE
  currentGlassStyle.value = actualStyle
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(GLASS_STYLE_KEY, actualStyle)
    } catch {}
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

export {
  DEFAULT_COLOR_SCHEME,
  DEFAULT_PUBLIC_COLOR_SCHEME,
  DEFAULT_BG_TYPE,
  DEFAULT_GLASS_STYLE,
  DEFAULT_MIGRATION_KEY,
  CUSTOM_COLOR_SCHEME_KEY,
  GLASS_STYLE_KEY,
  BG_DIM_KEY,
  DEFAULT_BG_DIM,
  BG_VIDEO_PAUSED_KEY,
  BG_VIDEO_PAUSED_EVENT,
  DEFAULT_CUSTOM_COLOR_SCHEME,
  migrateLegacyStorageNamespace,
  migratePreviousDefaultUsers,
  currentBgDim,
  isBgVideoPaused,
  currentGlassStyle,
  currentColorScheme,
  currentBgType,
  publicColorScheme,
  currentThemeStyle
}

export const PUBLIC_COLOR_SCHEME_KEY = 'labhub_public_color_scheme'

export const COLOR_SCHEMES = [
  {
    id: 'quiet-research',
    name: 'Quiet Research（Claude 风格）',
    subtitle: '温暖纸白 · 墨色文字 · 陶土橙 · 编辑式衬线标题',
    description: '温暖纸白与陶土橙，优先突出长文本、论文与公式阅读。',
    colors: ['#F7F5F0', '#B85E3F', '#FFFEFA'],
    primaryColor: '#B85E3F',
    baseColor: '#F7F5F0',
    surfaceColor: '#FFFEFA'
  },
  {
    id: 'classic-cyan',
    name: '经典冷青与玄青',
    subtitle: '静谧冷青高光 · 经典玄青基底',
    description: '冷青强调色与深青底色，适合长时间阅读与低干扰工作。',
    colors: ['#081f28', '#c5e6df', '#102f33'], // Base, Primary Accent, Secondary Surface
    primaryColor: '#c5e6df',
    baseColor: '#081f28',
    surfaceColor: '#102f33'
  },
  {
    id: 'obsidian-gray',
    name: '曜石碳灰',
    subtitle: '高级冷灰高光 · 纯粹石墨基底',
    description: '石墨黑底与冷灰高光，减少视觉干扰并保持清晰层次。',
    colors: ['#090d16', '#94a3b8', '#161e2e'], // Base, Primary Accent, Secondary Surface
    primaryColor: '#94a3b8',
    baseColor: '#090d16',
    surfaceColor: '#161e2e'
  },
  {
    id: 'nebula-purple',
    name: '星云紫与深曜黑',
    subtitle: '深空星云紫高光 · 曜黑深邃基底',
    description: '深空紫高光与近黑底色，保留现有星云视觉风格。',
    colors: ['#03020a', '#b89bf8', '#16122e'], // Base, Primary Accent, Secondary Surface
    primaryColor: '#b89bf8',
    baseColor: '#03020a',
    surfaceColor: '#16122e'
  },
  {
    id: 'worldline-console',
    name: '世界线蓝图',
    subtitle: '命运石之门终端逻辑 · 暖白科学蓝图 · 深蓝线稿',
    description: '命运石之门主题系统下的官网蓝图模式：保留暖白工程纸、深蓝线稿与物理公式，并提供可切换的复古终端主视觉。',
    colors: ['#F4F1E9', '#29415D', '#FFFEFA'],
    primaryColor: '#29415D',
    baseColor: '#F4F1E9',
    surfaceColor: '#FFFEFA'
  }
]

// Runtime supported IDs live in ./themeRuntime and mirror COLOR_SCHEMES + 'custom'.

export const BG_OPTIONS = [
  {
    id: 'paper',
    name: '纸白（推荐）',
    subtitle: '纯色背景 · 无动态特效 · 专注科研内容',
    description: '使用纯色纸白背景，不启动动态背景组件。',
    type: 'static'
  },
  {
    id: 'clouds-static',
    name: '云山日光（静态）',
    subtitle: '静态日光云海 · 静谧清晰',
    description: '使用本地静态云海壁纸，不需要 WebGL。',
    type: 'static'
  },
  {
    id: 'galaxy',
    name: '星际穿越（动态）',
    subtitle: '动态宇宙星空 · WebGL 粒子与引力交互',
    description: '启用动态星空背景；在浅色和深色配色下均可使用。',
    type: 'dynamic'
  },
  {
    id: 'vanta-fog',
    name: '水波云雾（动态）',
    subtitle: '动态流体水雾 · WebGL 实时着色器',
    description: '启用 Vanta FOG 动态背景；在浅色和深色配色下均可使用。',
    type: 'dynamic'
  },
  {
    id: 'custom-local',
    name: '自定义本地背景',
    subtitle: '支持本地高清图片与静音视频 · 纯本地加载不上云',
    description: '只从当前浏览器本地加载图片或视频，不会上传到服务器。',
    type: 'custom'
  }
]

// 兼容旧版 THEME_STYLES 导出
export const THEME_STYLES = [
  {
    id: 'paper',
    name: '纸白（安静研究）',
    subtitle: '温暖纸白 · 无背景图',
    colors: ['#F7F5F0', '#B85E3F', '#FFFEFA'],
    primaryColor: '#B85E3F',
    bgPreview: '#F7F5F0'
  },
  {
    id: 'clouds-static',
    name: '云山日光（静态）',
    subtitle: '云山日光 · 经典冷青与玄青',
    colors: ['#081f28', '#c5e6df', '#102f33'],
    primaryColor: '#c5e6df',
    bgPreview: '#081f28'
  },
  {
    id: 'galaxy',
    name: '星际穿越（动态）',
    subtitle: '星云紫与深曜黑',
    colors: ['#03020a', '#b89bf8', '#16122e'],
    primaryColor: '#b89bf8',
    bgPreview: '#03020a'
  },
  {
    id: 'vanta-fog',
    name: '水波云雾（动态）',
    subtitle: '动态水雾 · 经典冷青与玄青',
    colors: ['#081f28', '#c5e6df', '#102f33'],
    primaryColor: '#c5e6df',
    bgPreview: '#081f28'
  }
]

export const GLASS_OPTIONS = [
  {
    id: 'solid',
    name: '纯色研究界面（推荐）',
    subtitle: '不使用毛玻璃或 WebGL 折射',
    description: '使用实色表面、细边框和轻阴影，优先保证论文、公式与长文本的可读性。',
    tag: '默认推荐'
  },
  {
    id: 'liquid',
    name: '液态玻璃设计',
    subtitle: '原版晶莹 · WebGL 拟真光感折射与液态质感',
    description: '原封还原基于 ybouane/liquidglass 调试完美的 WebGL 实时光学折射、菲涅尔高光与微光质感，晶莹通透，极具未来感。',
    tag: '默认推荐'
  },
  {
    id: 'frosted',
    name: '经典毛玻璃',
    subtitle: '清透半透明 · CSS 晶莹微光面板',
    description: '采用轻量清透的 CSS 半透明面板与微光边框，不启用实时 WebGL 光学运算，沉稳通透，兼顾发热与续航。',
    tag: '轻量清透'
  }
]

export const CUSTOM_PRESET_TEMPLATES = [
  {
    id: 'aurora-blue',
    name: '极光深蓝',
    subtitle: '清澈天蓝高光 · 深海沉静基底',
    primaryColor: '#38bdf8',
    baseColor: '#071326',
    panelHex: '#0d203d',
    panelColor: 'rgba(13, 32, 61, 0.82)'
  },
  {
    id: 'emerald-jade',
    name: '翡翠墨玉',
    subtitle: '青翠竹影高光 · 玄墨幽林基底',
    primaryColor: '#34d399',
    baseColor: '#051812',
    panelHex: '#0c2d24',
    panelColor: 'rgba(12, 45, 36, 0.82)'
  },
  {
    id: 'amber-gold',
    name: '琥珀炽金',
    subtitle: '辉煌暖金高光 · 沉稳玄棕基底',
    primaryColor: '#fbbf24',
    baseColor: '#181206',
    panelHex: '#2b200b',
    panelColor: 'rgba(43, 32, 11, 0.82)'
  },
  {
    id: 'crimson-rose',
    name: '绯红极夜',
    subtitle: '蔷薇绯红高光 · 极夜深暗基底',
    primaryColor: '#fb7185',
    baseColor: '#1a080f',
    panelHex: '#2e101c',
    panelColor: 'rgba(46, 16, 28, 0.82)'
  },
  {
    id: 'cyber-neon',
    name: '赛博霓虹',
    subtitle: '荧光玫红高光 · 幻彩暗紫基底',
    primaryColor: '#f43f5e',
    baseColor: '#0d0b1a',
    panelHex: '#1a1633',
    panelColor: 'rgba(26, 22, 51, 0.82)'
  },
  {
    id: 'obsidian-slate',
    name: '曜石碳灰',
    subtitle: '高级冷灰高光 · 纯粹石墨基底',
    primaryColor: '#94a3b8',
    baseColor: '#090d16',
    panelHex: '#161e2e',
    panelColor: 'rgba(22, 30, 46, 0.82)'
  }
]

export function hexToRgb(hex) {
  if (!hex || typeof hex !== 'string') return { r: 56, g: 189, b: 248 }
  const trimmed = hex.trim()
  const rgbMatch = trimmed.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/i)
  if (rgbMatch) {
    return {
      r: Math.max(0, Math.min(255, parseInt(rgbMatch[1], 10))),
      g: Math.max(0, Math.min(255, parseInt(rgbMatch[2], 10))),
      b: Math.max(0, Math.min(255, parseInt(rgbMatch[3], 10)))
    }
  }
  let clean = trimmed.replace(/^#/, '')
  if (clean.length === 3) {
    clean = clean.split('').map(c => c + c).join('')
  }
  const num = parseInt(clean, 16)
  if (isNaN(num) || clean.length !== 6) {
    return { r: 56, g: 189, b: 248 }
  }
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  }
}

export function rgbToHex(r, g, b) {
  const clamp = v => Math.max(0, Math.min(255, Math.round(v)))
  return '#' + [clamp(r), clamp(g), clamp(b)].map(x => x.toString(16).padStart(2, '0')).join('')
}

export function calculateLuminance(r, g, b) {
  return 0.299 * r + 0.587 * g + 0.114 * b
}

export function deriveThemePalette(primaryHex, baseHex, customPanelHex = null) {
  const p = hexToRgb(primaryHex)
  const b = hexToRgb(baseHex)

  // 计算强调色背景文字对比反色
  const lum = calculateLuminance(p.r, p.g, p.b)
  const accentInk = lum > 140 ? '#041019' : '#ffffff'

  // 计算悬停高亮色 (偏亮)
  const strongR = Math.min(255, Math.round(p.r * 1.15 + 15))
  const strongG = Math.min(255, Math.round(p.g * 1.15 + 15))
  const strongB = Math.min(255, Math.round(p.b * 1.15 + 15))
  const accentStrong = rgbToHex(strongR, strongG, strongB)

  // 面板色：如果未手动指定，则按底色 85% + 主色 15% 进行融合，并施加 0.82 不透明度
  let panelColor = ''
  let surfaceColor = ''
  let panelHex = ''
  if (customPanelHex) {
    const cp = hexToRgb(customPanelHex)
    panelHex = rgbToHex(cp.r, cp.g, cp.b)
    panelColor = `rgba(${cp.r}, ${cp.g}, ${cp.b}, 0.82)`
    const sR = Math.max(0, Math.round(cp.r * 0.75))
    const sG = Math.max(0, Math.round(cp.g * 0.75))
    const sB = Math.max(0, Math.round(cp.b * 0.75))
    surfaceColor = `rgba(${sR}, ${sG}, ${sB}, 0.75)`
  } else {
    const panR = Math.round(b.r * 0.85 + p.r * 0.15)
    const panG = Math.round(b.g * 0.85 + p.g * 0.15)
    const panB = Math.round(b.b * 0.85 + p.b * 0.15)
    panelHex = rgbToHex(panR, panG, panB)
    panelColor = `rgba(${panR}, ${panG}, ${panB}, 0.82)`

    const surR = Math.round(b.r * 0.92 + p.r * 0.08)
    const surG = Math.round(b.g * 0.92 + p.g * 0.08)
    const surB = Math.round(b.b * 0.92 + p.b * 0.08)
    surfaceColor = `rgba(${surR}, ${surG}, ${surB}, 0.75)`
  }

  const lineColor = `rgba(${p.r}, ${p.g}, ${p.b}, 0.20)`
  const raisedColor = `rgba(${p.r}, ${p.g}, ${p.b}, 0.12)`
  const glassColor = `rgba(${p.r}, ${p.g}, ${p.b}, 0.25)`

  // 智能计算与主色调谐的 soft (次级文本) 与 muted (弱化文本/占位色)，彻底杜绝冷调紫/蓝灰突兀
  const softR = Math.round(225 * 0.86 + p.r * 0.14)
  const softG = Math.round(225 * 0.86 + p.g * 0.14)
  const softB = Math.round(225 * 0.86 + p.b * 0.14)
  const soft = rgbToHex(softR, softG, softB)

  const mutedR = Math.round(160 * 0.80 + p.r * 0.20)
  const mutedG = Math.round(160 * 0.80 + p.g * 0.20)
  const mutedB = Math.round(160 * 0.80 + p.b * 0.20)
  const muted = rgbToHex(mutedR, mutedG, mutedB)

  return {
    id: 'custom',
    name: '自定义配色',
    primaryColor: primaryHex,
    baseColor: baseHex,
    panelHex,
    panelColor,
    surfaceColor,
    accentInk,
    accentStrong,
    soft,
    muted,
    lineColor,
    raised: raisedColor,
    glass: glassColor
  }
}

export function getSavedCustomColorScheme() {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return { ...DEFAULT_CUSTOM_COLOR_SCHEME }
  try {
    const raw = localStorage.getItem(CUSTOM_COLOR_SCHEME_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && parsed.primaryColor && parsed.baseColor) {
        const derived = deriveThemePalette(
          parsed.primaryColor,
          parsed.baseColor,
          parsed.autoDerive === false ? (parsed.panelHex || parsed.panelColor) : (parsed.panelHex || null)
        )
        return {
          ...DEFAULT_CUSTOM_COLOR_SCHEME,
          ...parsed,
          ...derived,
          panelHex: (parsed.autoDerive === false && parsed.panelHex) ? parsed.panelHex : derived.panelHex,
          name: parsed.name || derived.name,
          autoDerive: parsed.autoDerive !== false,
          id: 'custom'
        }
      }
    }
  } catch (e) {
    console.warn('Failed to parse custom color scheme from localStorage:', e)
  }
  return { ...DEFAULT_CUSTOM_COLOR_SCHEME }
}

export const customColorScheme = ref(getSavedCustomColorScheme())

export function saveCustomColorScheme(palette) {
  try {
    const derived = deriveThemePalette(
      palette.primaryColor,
      palette.baseColor,
      palette.autoDerive ? null : (palette.panelColor || palette.panelHex)
    )
    const merged = {
      ...DEFAULT_CUSTOM_COLOR_SCHEME,
      ...palette,
      ...derived,
      panelHex: (palette.autoDerive === false && palette.panelHex) ? palette.panelHex : derived.panelHex,
      name: palette.name || derived.name,
      autoDerive: palette.autoDerive !== false,
      id: 'custom'
    }
    customColorScheme.value = merged
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CUSTOM_COLOR_SCHEME_KEY, JSON.stringify(merged))
    }
    if (currentColorScheme.value === 'custom') {
      applyThemeToDOM('custom', currentBgType.value)
    }
    return true
  } catch (e) {
    console.error('Failed to save custom color scheme:', e)
    return false
  }
}

export function applyThemeToDOM(scheme = currentColorScheme.value, bg = currentBgType.value) {
  if (typeof document === 'undefined' || !document.documentElement) return
  const doc = document.documentElement
  let actualScheme = scheme
  let actualBg = bg
  if (doc.getAttribute?.('data-public-page') === 'true' || doc.dataset?.publicPage === 'true') {
    actualScheme = DEFAULT_PUBLIC_COLOR_SCHEME
    actualBg = 'paper'
  }
  const customPalette = actualScheme === 'custom' ? getSavedCustomColorScheme() : null
  applyThemeToDOMRuntime(actualScheme, actualBg, customPalette)
}

export function applyPreviewPaletteToDOM(palette) {
  if (typeof document === 'undefined' || !document.documentElement || !palette) return
  const doc = document.documentElement
  doc.setAttribute('data-color-scheme', 'custom')
  doc.setAttribute('data-theme-style', 'custom')
  if (doc.style) {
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
    doc.style.setProperty('--bg-dim', (currentBgDim.value / 100).toFixed(2))
    doc.style.backgroundColor = palette.baseColor
  }
}

export function useThemeStyle() {
  function setColorScheme(scheme) {
    if (!SUPPORTED_COLOR_SCHEME_IDS.has(scheme)) return
    currentColorScheme.value = scheme
    currentThemeStyle.value = resolveLegacyTheme(scheme, currentBgType.value)
    applyThemeToDOM(scheme, currentBgType.value)
    try {
      localStorage.setItem(COLOR_SCHEME_KEY, scheme)
      localStorage.setItem(LEGACY_STORAGE_KEY, currentThemeStyle.value)
    } catch (e) {
      console.warn('Failed to save color scheme to localStorage:', e)
    }
  }

  function setPublicColorScheme(scheme) {
    const normalized = PUBLIC_COLOR_SCHEME_IDS.has(scheme) ? scheme : DEFAULT_PUBLIC_COLOR_SCHEME
    publicColorScheme.value = normalized
    try {
      localStorage.setItem(PUBLIC_COLOR_SCHEME_KEY, normalized)
    } catch (e) {
      console.warn('Failed to save public color scheme to localStorage:', e)
    }
    if (typeof document !== 'undefined' && (
      document.documentElement?.getAttribute?.('data-public-page') === 'true' ||
      document.documentElement?.dataset?.publicPage === 'true'
    )) {
      applyThemeToDOM(currentColorScheme.value, currentBgType.value)
    }
  }

  function setBgType(bgType) {
    if (bgType !== 'paper' && bgType !== 'galaxy' && bgType !== 'vanta-fog' && bgType !== 'clouds-static' && bgType !== 'custom-local') return
    currentBgType.value = bgType
    currentThemeStyle.value = resolveLegacyTheme(currentColorScheme.value, bgType)
    applyThemeToDOM(currentColorScheme.value, bgType)
    try {
      localStorage.setItem(BG_TYPE_KEY, bgType)
      localStorage.setItem(LEGACY_STORAGE_KEY, currentThemeStyle.value)
    } catch (e) {
      console.warn('Failed to save bg type to localStorage:', e)
    }
  }

  // 兼容旧版 setThemeStyle 调用
  function setThemeStyle(style) {
    if (style === 'worldline-console') {
      setColorScheme('worldline-console')
      setBgType('paper')
    } else if (style === 'paper') {
      setColorScheme('quiet-research')
      setBgType('paper')
    } else if (style === 'earth-orbit' || style === 'clouds-static') {
      setColorScheme('classic-cyan')
      setBgType('clouds-static')
    } else if (style === 'galaxy') {
      setColorScheme('nebula-purple')
      setBgType('galaxy')
    } else if (style === 'vanta-fog') {
      setColorScheme('classic-cyan')
      setBgType('vanta-fog')
    }
  }

  return {
    currentColorScheme,
    currentBgType,
    publicColorScheme,
    setPublicColorScheme,
    isBgVideoPaused,
    setBgVideoPaused,
    toggleBgVideoPaused,
    currentBgDim,
    setBgDim,
    DEFAULT_BG_DIM,
    currentThemeStyle,
    colorSchemes: COLOR_SCHEMES,
    bgOptions: BG_OPTIONS,
    glassOptions: GLASS_OPTIONS,
    currentGlassStyle,
    setGlassStyle,
    themeStyles: THEME_STYLES,
    customColorScheme,
    customPresetTemplates: CUSTOM_PRESET_TEMPLATES,
    setColorScheme,
    setBgType,
    setThemeStyle,
    saveCustomColorScheme,
    deriveThemePalette,
    applyPreviewPaletteToDOM,
    applyThemeToDOM,
    hexToRgb,
    rgbToHex
  }
}

export { COLOR_SCHEMES as colorSchemes, BG_OPTIONS as bgOptions, THEME_STYLES as themeStyles, GLASS_OPTIONS as glassOptions }

