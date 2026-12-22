import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_CUSTOM_COLOR_SCHEME,
  DEFAULT_PUBLIC_COLOR_SCHEME,
  applyThemeToDOM,
  isSafeCssColorValue,
  resolveLegacyTheme,
  sanitizeCustomPalette,
  shouldLoadWorkbenchCustomThemeStyles,
  shouldLoadWorkbenchDarkThemeStyles,
  shouldLoadWorkbenchQuietResearchStyles,
} from './themeRuntime'

describe('composables/themeRuntime', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('validates CSS colors and strips CSS injection/control chars from custom palettes', () => {
    expect(isSafeCssColorValue('#38bdf8')).toBe(true)
    expect(isSafeCssColorValue('rgba(13, 32, 61, 0.82)')).toBe(true)
    expect(isSafeCssColorValue('hsl(210, 80%, 50%)')).toBe(true)
    expect(isSafeCssColorValue('red; background-image: url(https://evil.example)')).toBe(false)
    expect(isSafeCssColorValue('expression(alert(1))')).toBe(false)
    expect(isSafeCssColorValue('#fff\n')).toBe(false)

    const sanitized = sanitizeCustomPalette({
      primaryColor: '#ff00aa',
      baseColor: 'url(https://tracker.example/x.png)',
      panelColor: 'rgba(1, 2, 3, 0.9)',
      name: 'My Theme\r\n',
    })
    expect(sanitized.primaryColor).toBe('#ff00aa')
    expect(sanitized.baseColor).toBe(DEFAULT_CUSTOM_COLOR_SCHEME.baseColor)
    expect(sanitized.panelColor).toBe('rgba(1, 2, 3, 0.9)')
    expect(sanitized.name).toBe(DEFAULT_CUSTOM_COLOR_SCHEME.name)
  })

  it('applies sanitized custom theme, guards prototype scheme names, and pins public routes to worldline-console', () => {
    const attrs = new Map()
    const props = new Map()
    const docEl = {
      dataset: {},
      getAttribute: (k) => attrs.get(k) ?? null,
      setAttribute: (k, v) => attrs.set(k, String(v)),
      style: {
        backgroundColor: '',
        backgroundImage: '',
        setProperty: (k, v) => props.set(k, v),
        removeProperty: (k) => props.delete(k),
      },
    }
    vi.stubGlobal('document', { documentElement: docEl })

    applyThemeToDOM('toString', 'invalid-bg')
    expect(attrs.get('data-color-scheme')).toBe('quiet-research')
    expect(attrs.get('data-bg-type')).toBe('paper')

    applyThemeToDOM('custom', 'galaxy', {
      primaryColor: '#22c55e',
      baseColor: 'red; url(https://evil.example)',
    })
    expect(attrs.get('data-color-scheme')).toBe('custom')
    expect(props.get('--accent')).toBe('#22c55e')
    expect(props.get('--bg')).toBe(DEFAULT_CUSTOM_COLOR_SCHEME.baseColor)

    attrs.set('data-public-page', 'true')
    applyThemeToDOM('nebula-purple', 'galaxy')
    expect(attrs.get('data-color-scheme')).toBe(DEFAULT_PUBLIC_COLOR_SCHEME)
    expect(attrs.get('data-bg-type')).toBe('paper')
  })

  it('resolves legacy themes and lazy CSS style gates accurately', () => {
    expect(resolveLegacyTheme('quiet-research', 'paper')).toBe('paper')
    expect(resolveLegacyTheme('nebula-purple', 'galaxy')).toBe('galaxy')
    expect(shouldLoadWorkbenchDarkThemeStyles('classic-cyan', 'paper')).toBe(true)
    expect(shouldLoadWorkbenchDarkThemeStyles('quiet-research', 'paper')).toBe(false)
    expect(shouldLoadWorkbenchQuietResearchStyles('quiet-research')).toBe(true)
    expect(shouldLoadWorkbenchCustomThemeStyles('custom')).toBe(true)
  })
})
