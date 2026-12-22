import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const composablesDir = path.resolve(__dirname, '../composables')

describe('Wave 106 — 100% src/composables/ Direct Coverage & Security Invariant Guards', () => {
  it('maintains 100% (25/25) direct .test.{js,ts} unit coverage across frontend/src/composables/', () => {
    const modules = fs
      .readdirSync(composablesDir)
      .filter((f) => /\.(?:js|ts)$/.test(f) && !/\.test\.(?:js|ts)$/.test(f))
      .sort()

    expect(modules.length).toBe(25)
    for (const mod of modules) {
      const stem = mod.replace(/\.(?:js|ts)$/, '')
      const hasDirectTest =
        fs.existsSync(path.join(composablesDir, `${stem}.test.js`)) ||
        fs.existsSync(path.join(composablesDir, `${stem}.test.ts`))
      expect(hasDirectTest, `Missing direct unit test for composables/${mod}`).toBe(true)
    }
  })

  it('enforces Wave 106 CSS palette sanitization, prototype-traversal guards, layout bounds, and blob cleanup', () => {
    const themeSrc = fs.readFileSync(path.join(composablesDir, 'themeRuntime.js'), 'utf8')
    expect(themeSrc).toContain('export function isSafeCssColorValue(')
    expect(themeSrc).toContain('export function sanitizeCustomPalette(')

    const localeHomeSrc = fs.readFileSync(path.join(composablesDir, 'usePublicHomeLocale.js'), 'utf8')
    expect(localeHomeSrc).toContain('FORBIDDEN_PATH_SEGMENTS')
    expect(localeHomeSrc).toContain('hasOwnProperty.call')

    const gridSrc = fs.readFileSync(path.join(composablesDir, 'homeGridState.js'), 'utf8')
    expect(gridSrc).toContain('MAX_GRID_ROW')
    expect(gridSrc).toContain('applyParsedLayout(')

    const syncSrc = fs.readFileSync(path.join(composablesDir, 'homeGridCloudSync.js'), 'utf8')
    expect(syncSrc).toContain('const sanitized = applyParsedLayout(res.layout)')

    const unreadSrc = fs.readFileSync(path.join(composablesDir, 'resourceUnread.js'), 'utf8')
    expect(unreadSrc).toContain('FORBIDDEN_RECORD_KEYS')
    expect(unreadSrc).toContain('countDistinctUnread')

    const fontSrc = fs.readFileSync(path.join(composablesDir, 'useCustomFont.js'), 'utf8')
    expect(fontSrc).toContain('export function sanitizeFontDisplayName(')
    expect(fontSrc).toContain('unmountFace(slot)')

    const fbSrc = fs.readFileSync(path.join(composablesDir, 'feedback.js'), 'utf8')
    expect(fbSrc).toContain('MAX_FEEDBACK_TOASTS')
    expect(fbSrc).toContain('clearTimeout')
  })
})
