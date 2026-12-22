import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  shouldLoadWorkbenchCustomThemeStyles,
  shouldLoadWorkbenchQuietResearchStyles,
} from '../composables/themeRuntime'

const read = (rel) => readFileSync(resolve(process.cwd(), rel), 'utf8')

describe('Wave 90: Lazy quiet-research & custom workbench theme CSS split + dead scoped CSS cleanup', () => {
  it('loads quiet-research and custom theme override stylesheets strictly for their respective workbench schemes and never on public worldline-console', () => {
    expect(shouldLoadWorkbenchQuietResearchStyles('quiet-research')).toBe(true)
    expect(shouldLoadWorkbenchQuietResearchStyles('worldline-console')).toBe(false)
    expect(shouldLoadWorkbenchQuietResearchStyles('classic-cyan')).toBe(false)
    expect(shouldLoadWorkbenchQuietResearchStyles('custom')).toBe(false)

    expect(shouldLoadWorkbenchCustomThemeStyles('custom')).toBe(true)
    expect(shouldLoadWorkbenchCustomThemeStyles('worldline-console')).toBe(false)
    expect(shouldLoadWorkbenchCustomThemeStyles('quiet-research')).toBe(false)
    expect(shouldLoadWorkbenchCustomThemeStyles('obsidian-gray')).toBe(false)
  })

  it('moves non-guarded quiet-research and custom component overrides out of index.css into lazy stylesheets while keeping base variables and dynamic imports', () => {
    const indexCss = read('src/index.css')
    const qrCss = read('src/styles/workbenchQuietResearchTheme.css')
    const customCss = read('src/styles/workbenchCustomTheme.css')
    const themeRuntime = read('src/composables/themeRuntime.js')

    // Base variables stay in index.css for zero-FOUC first paint
    expect(indexCss).toContain(':root[data-color-scheme="quiet-research"]')
    expect(indexCss).toContain('[data-color-scheme="custom"] .forecast-sidebar {')

    // Bulk workbench overrides live in lazy chunks
    expect(qrCss.length).toBeGreaterThan(10000)
    expect(qrCss).toContain(':root[data-color-scheme="quiet-research"] .sidebar-brand-logo')
    expect(indexCss).not.toContain(':root[data-color-scheme="quiet-research"] .sidebar-brand-logo')

    expect(customCss.length).toBeGreaterThan(3500)
    expect(customCss).toContain('[data-color-scheme="custom"] .iso-layer')
    expect(indexCss).not.toContain('[data-color-scheme="custom"] .iso-layer')

    // Dynamic imports wired in themeRuntime
    expect(themeRuntime).toContain("import('../styles/workbenchQuietResearchTheme.css')")
    expect(themeRuntime).toContain("import('../styles/workbenchCustomTheme.css')")
  })

  it('keeps verified zero-reference dead scoped selectors removed from PublicHomeView, ResearchTopicView, ArxivFeedView, StyleView, and MailboxView', () => {
    expect(read('src/views/PublicHomeView.vue')).not.toContain('.paper-link')
    expect(read('src/views/ResearchTopicView.vue')).not.toContain('.topic-en-note')
    expect(read('src/views/ArxivFeedView.vue')).not.toContain('.styled-select')
    expect(read('src/views/StyleView.vue')).not.toContain('.custom-dialog-actions')
    expect(read('src/views/MailboxView.vue')).not.toContain('.email-poster-banner')
  })
})
