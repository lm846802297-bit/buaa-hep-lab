import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const srcDir = path.resolve(__dirname, '..')

describe('Wave 91 workbench-only global CSS split guards', () => {
  const indexCss = fs.readFileSync(path.join(srcDir, 'index.css'), 'utf8')
  const wbCss = fs.readFileSync(path.join(srcDir, 'styles/workbenchCollections.css'), 'utf8')
  const navbarVue = fs.readFileSync(path.join(srcDir, 'components/Navbar.vue'), 'utf8')

  it('moves strictly workbench-only sidebar, dashboard, and glass-card rules out of index.css into workbenchCollections.css', () => {
    expect(navbarVue).toContain("import '../styles/workbenchCollections.css'")
    const movedSelectors = [
      '.sidebar-brand',
      '.sidebar-links',
      '.forecast-home',
      '.forecast-dashboard',
      '.forecast-main',
      '.forecast-right',
      '.home-primary-links',
      '.quick-destination',
      '.weather-card',
      '.home-section-heading',
      '.forecast-week-grid',
      '.home-primary-links .glass-card',
      '.forecast-right.liquid-glass-active .glass-card',
      '.forecast-right .liquid-glass-card',
    ]
    for (const sel of movedSelectors) {
      expect(wbCss).toContain(sel)
    }
    expect(indexCss).not.toContain('.forecast-dashboard {')
    expect(indexCss).not.toContain('.weather-card {')
    expect(indexCss).not.toContain('.home-primary-links .glass-card {')
    expect(indexCss).not.toContain('.forecast-right.liquid-glass-active .glass-card')
    expect(indexCss.length).toBeLessThan(65000)
  })

  it('preserves critical test-guarded and cross-route rules inside index.css', () => {
    expect(indexCss).toContain('.forecast-day.today {')
    expect(indexCss).toContain('[data-color-scheme="custom"] .dialog-frame {')
    expect(indexCss).toContain('.toast-enter-from,.toast-leave-to')
    expect(indexCss).toContain('.atmosphere-shade {')
    expect(indexCss).toContain('[data-bg-type="earth-orbit"] .forecast-atmosphere')
  })
})
