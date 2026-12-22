import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { shouldLoadWorkbenchDarkThemeStyles } from '../composables/themeRuntime'

describe('Wave 87: lazy workbench dark-theme CSS split & SFC dead-CSS guards', () => {
  const indexCss = readFileSync(resolve(__dirname, '../index.css'), 'utf-8')
  const darkThemesCss = readFileSync(resolve(__dirname, '../styles/workbenchDarkThemes.css'), 'utf-8')
  const themeRuntime = readFileSync(resolve(__dirname, '../composables/themeRuntime.js'), 'utf-8')

  it('only loads workbench dark-theme overrides for dark workbench themes or vanta-fog/galaxy backgrounds', () => {
    expect(shouldLoadWorkbenchDarkThemeStyles('worldline-console', 'paper')).toBe(false)
    expect(shouldLoadWorkbenchDarkThemeStyles('quiet-research', 'paper')).toBe(false)
    expect(shouldLoadWorkbenchDarkThemeStyles('quiet-research', 'clouds-static')).toBe(false)
    expect(shouldLoadWorkbenchDarkThemeStyles('custom', 'paper')).toBe(false)

    expect(shouldLoadWorkbenchDarkThemeStyles('classic-cyan', 'paper')).toBe(true)
    expect(shouldLoadWorkbenchDarkThemeStyles('obsidian-gray', 'clouds-static')).toBe(true)
    expect(shouldLoadWorkbenchDarkThemeStyles('nebula-purple', 'galaxy')).toBe(true)
    expect(shouldLoadWorkbenchDarkThemeStyles('quiet-research', 'vanta-fog')).toBe(true)
    expect(shouldLoadWorkbenchDarkThemeStyles('quiet-research', 'galaxy')).toBe(true)
  })

  it('keeps dark-theme CSS custom-property palettes in index.css while moving component overrides into lazy workbenchDarkThemes.css', () => {
    // Base CSS variables stay in index.css for zero-FOUC first paint
    expect(indexCss).toContain('--panel-solid: #152f38;')
    expect(indexCss).toContain('--panel-solid: #0c0a1a;')
    expect(indexCss).toContain('[data-color-scheme="obsidian-gray"]')

    // Bulky dark-theme component overrides live in the lazy stylesheet, not index.css
    expect(darkThemesCss).toContain('[data-theme-style="vanta-fog"] .semester-pill.active')
    expect(darkThemesCss).toContain('[data-color-scheme="classic-cyan"] .badge.cyan')
    expect(darkThemesCss).toContain('[data-color-scheme="nebula-purple"] .badge.cyan')
    expect(darkThemesCss).toContain('[data-color-scheme="obsidian-gray"] .badge.cyan')
    expect(indexCss).not.toContain('[data-theme-style="vanta-fog"] .semester-pill.active')
    expect(indexCss).not.toContain('[data-color-scheme="classic-cyan"] .badge.cyan')
    expect(indexCss).not.toContain('[data-color-scheme="nebula-purple"] .badge.cyan')
    expect(indexCss).not.toContain('[data-color-scheme="obsidian-gray"] .badge.cyan')

    // themeRuntime dynamically imports workbenchDarkThemes.css
    expect(themeRuntime).toContain("import('../styles/workbenchDarkThemes.css')")
  })

  it('keeps pruned dead scoped CSS classes removed from WorldlinePublicHomeHero, HomeWidgetRenderer, and ResourceHubView', () => {
    const heroVue = readFileSync(resolve(__dirname, '../components/WorldlinePublicHomeHero.vue'), 'utf-8')
    const widgetVue = readFileSync(resolve(__dirname, '../components/widgets/HomeWidgetRenderer.vue'), 'utf-8')
    const resourceVue = readFileSync(resolve(__dirname, './ResourceHubView.vue'), 'utf-8')

    expect(heroVue).not.toContain('.worldline-brand-mark')
    expect(widgetVue).not.toContain('.next-conf-top-left')
    expect(widgetVue).not.toContain('.arxiv-s-badge-row')
    expect(resourceVue).not.toContain('.book-emoji-icon')
    expect(resourceVue).not.toContain('.resource-toolbar')
  })
})
