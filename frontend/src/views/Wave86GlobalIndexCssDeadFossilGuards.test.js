import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const indexCss = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf-8')
const shiftOverlayCss = readFileSync(resolve(__dirname, '../styles/worldlineShiftOverlay.css'), 'utf-8')

describe('Wave 86: Global index.css dead fossil purge & syntax integrity', () => {
  it('parses cleanly with PostCSS without syntax errors', () => {
    const ast = postcss.parse(indexCss)
    expect(ast.nodes.length).toBeGreaterThan(100)
  })

  it('prunes legacy public hero SVG, removed worldline HUD/meter, and obsolete shell fossils from index.css', () => {
    for (const deadToken of [
      '.collision-figure',
      '.collision-tracks',
      '.collision-annotations',
      '.public-header',
      '.hero-eyebrow',
      '.worldline-shift-overlay__hud',
      '.worldline-shift-overlay__meter',
      '.timeline-slot',
      '.user-menu',
      '.sidebar-label',
      '.sidebar-avatar',
      '.login-card',
      '.app-footer',
      '.forecast-wordmark',
      '.week-detail-link',
      '.mobile-header-bar',
      '.mobile-bottom-bar',
      '@keyframes worldline-track-flow',
      '@keyframes worldline-hit-pulse',
      '@keyframes worldline-hud-decay',
      '@keyframes worldline-hud-fade',
      '@keyframes worldline-meter-fill',
    ]) {
      expect(indexCss).not.toContain(deadToken)
    }
  })

  it('preserves live Worldline Blueprint public skin, shift wave/dial animations, and Quiet Research workbench rules', () => {
    expect(indexCss).toContain(':root[data-color-scheme="worldline-console"][data-bg-style="paper"]')
    expect(indexCss).toContain('.worldline-technical-backdrop')
    expect(shiftOverlayCss).toContain('.worldline-shift-overlay__dial')
    expect(indexCss).toContain('@keyframes worldline-card-signal')
    expect(indexCss).toContain(':root[data-color-scheme="quiet-research"]')
    expect(indexCss).toContain('.toast-enter-active')
  })
})
