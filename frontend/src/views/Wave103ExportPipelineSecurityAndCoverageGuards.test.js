import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const utilsDir = path.resolve(__dirname, '../utils')

describe('Wave 103 — 100% (8/8) Export Pipeline Coverage & Injection Hardening Guards', () => {
  it('maintains 100% direct .test.{js,ts} coverage across all src/utils/*Export.{js,ts} modules', () => {
    const exportModules = fs
      .readdirSync(utilsDir)
      .filter((f) => /Export\.(?:js|ts)$/.test(f) && !/\.test\.(?:js|ts)$/.test(f))
      .sort()

    expect(exportModules).toEqual([
      'arxivExport.js',
      'conferenceExport.js',
      'favoritesExport.js',
      'libraryExport.js',
      'noticeExport.js',
      'resourceExport.js',
      'risExport.ts',
      'seminarExport.js',
    ])

    for (const mod of exportModules) {
      const testFile = mod.replace(/\.(js|ts)$/, '.test.$1')
      const testPath = path.join(utilsDir, testFile)
      expect(fs.existsSync(testPath), `Missing direct unit test for ${mod}: ${testFile}`).toBe(true)
    }
  })

  it('enforces leading-whitespace/control-char CSV formula guards and URL/control-char sanitization across all 8 exporters', () => {
    for (const csvMod of [
      'arxivExport.js',
      'favoritesExport.js',
      'libraryExport.js',
      'noticeExport.js',
      'resourceExport.js',
      'seminarExport.js',
    ]) {
      const src = fs.readFileSync(path.join(utilsDir, csvMod), 'utf8')
      expect(src, `${csvMod} must guard leading-space formula prefixes`).toContain('[ \\u00a0]+[=+\\-@\\t\\r]')
      expect(src, `${csvMod} must strip stray C0/DEL control chars`).toContain('STRAY_CTRL_RE')
    }

    const confSrc = fs.readFileSync(path.join(utilsDir, 'conferenceExport.js'), 'utf8')
    expect(confSrc).toContain('function sanitizeHttpUrl(')
    expect(confSrc).toContain('function sanitizeIcsUidPart(')
    expect(confSrc).not.toContain('URL:${conf.website_url}')

    const risSrc = fs.readFileSync(path.join(utilsDir, 'risExport.ts'), 'utf8')
    expect(risSrc).toContain('function cleanRisLine(')
    expect(risSrc).toContain('function sanitizeRisHttpUrl(')
    expect(risSrc).toContain('function sanitizeRisFilenamePart(')
    expect(risSrc).toContain('JSON.parse(authors)')

    for (const relUrlMod of ['favoritesExport.js', 'resourceExport.js']) {
      const src = fs.readFileSync(path.join(utilsDir, relUrlMod), 'utf8')
      expect(src, `${relUrlMod} must reject protocol-relative // URLs`).toContain('/^\\/\\/|^\\/\\\\/')
      expect(src, `${relUrlMod} must validate bare hosts before auto-https`).toContain('BARE_HOST_RE')
    }
  })
})
