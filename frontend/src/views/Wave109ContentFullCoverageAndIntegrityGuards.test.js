import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const srcDir = path.resolve(__dirname, '..')

const COVERED_DIRECTORIES = [
  ['api', 2],
  ['services', 4],
  ['router', 2],
  ['composables', 25],
  ['utils', 64],
  ['mock', 8],
  ['components/icons', 4],
  ['content', 20],
]

describe('Wave 109 — 100% src/content/ & All 8 Frontend Engineering Directories Direct Coverage Guards', () => {
  it('maintains 100% (129/129) direct .test.{js,ts} unit coverage across all 8 non-vendored frontend JS/TS directories', () => {
    let totalModules = 0
    for (const [relDir, expectedCount] of COVERED_DIRECTORIES) {
      const dirPath = path.join(srcDir, relDir)
      const modules = fs
        .readdirSync(dirPath)
        .filter((f) => /\.(?:js|ts)$/.test(f) && !/\.test\.(?:js|ts)$/.test(f))
        .sort()
      expect(modules.length, `Unexpected module count in src/${relDir}`).toBe(expectedCount)
      for (const mod of modules) {
        const stem = mod.replace(/\.(?:js|ts)$/, '')
        const hasDirectTest =
          fs.existsSync(path.join(dirPath, `${stem}.test.js`)) ||
          fs.existsSync(path.join(dirPath, `${stem}.test.ts`))
        expect(hasDirectTest, `Missing direct unit test for src/${relDir}/${mod}`).toBe(true)
      }
      totalModules += modules.length
    }
    expect(totalModules).toBe(129)
  })

  it('enforces Wave 109 prototype-safe lookups and publication URL protocol sanitization', () => {
    const hepSrc = fs.readFileSync(path.join(srcDir, 'content/hepEventsEn.js'), 'utf8')
    expect(hepSrc).toContain('function ownLookup(')
    expect(hepSrc).toContain('Object.prototype.hasOwnProperty.call(dict, key)')

    const hydSrc = fs.readFileSync(path.join(srcDir, 'content/publicationHydrate.js'), 'utf8')
    expect(hydSrc).toContain('function safePublicHttpUrl(')
    expect(hydSrc).toContain('CONTROL_CHAR_RE')
  })
})
