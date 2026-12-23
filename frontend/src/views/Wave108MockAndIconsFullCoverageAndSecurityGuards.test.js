import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const mockDir = path.resolve(__dirname, '../mock')
const iconsDir = path.resolve(__dirname, '../components/icons')

describe('Wave 108 — 100% src/mock/ & src/components/icons/ Direct Coverage & Security Guards', () => {
  it('maintains 100% (8/8) direct .test.{js,ts} coverage across frontend/src/mock/', () => {
    const modules = fs
      .readdirSync(mockDir)
      .filter((f) => /\.(?:js|ts)$/.test(f) && !/\.test\.(?:js|ts)$/.test(f))
      .sort()

    expect(modules.length).toBe(8)
    for (const mod of modules) {
      const stem = mod.replace(/\.(?:js|ts)$/, '')
      const hasDirectTest =
        fs.existsSync(path.join(mockDir, `${stem}.test.js`)) ||
        fs.existsSync(path.join(mockDir, `${stem}.test.ts`))
      expect(hasDirectTest, `Missing direct unit test for mock/${mod}`).toBe(true)
    }
  })

  it('maintains 100% (4/4) direct .test.{js,ts} coverage across frontend/src/components/icons/', () => {
    const modules = fs
      .readdirSync(iconsDir)
      .filter((f) => /\.(?:js|ts)$/.test(f) && !/\.test\.(?:js|ts)$/.test(f))
      .sort()

    expect(modules.length).toBe(4)
    for (const mod of modules) {
      const stem = mod.replace(/\.(?:js|ts)$/, '')
      const hasDirectTest =
        fs.existsSync(path.join(iconsDir, `${stem}.test.js`)) ||
        fs.existsSync(path.join(iconsDir, `${stem}.test.ts`))
      expect(hasDirectTest, `Missing direct unit test for components/icons/${mod}`).toBe(true)
    }
  })

  it('enforces Wave 108 security invariants across mock runtime modules', () => {
    const flagSrc = fs.readFileSync(path.join(mockDir, 'isDemoFlag.js'), 'utf8')
    expect(flagSrc).toContain('export function isGitHubPagesHost(')
    expect(flagSrc).not.toContain("host.includes('github.io')")

    const adapterSrc = fs.readFileSync(path.join(mockDir, 'demoAdapter.js'), 'utf8')
    expect(adapterSrc).toContain('分类名称编码无效')

    const extSrc = fs.readFileSync(path.join(mockDir, 'demoExtendedHandlers.js'), 'utf8')
    expect(extSrc).toContain('export function sanitizeDemoHttpUrl(')
    expect(extSrc).toContain('SAFE_PROFILE_FIELDS')
    expect(extSrc).toContain('IMMUTABLE_BOOK_FIELDS')
    expect(extSrc).toContain('收藏目标编码无效')
    expect(extSrc).not.toContain('Object.assign(cur, body)')
    expect(extSrc).not.toContain('Object.assign(target, body)')
  })
})
