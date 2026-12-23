import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = dirname(fileURLToPath(import.meta.url))
const scriptPath = resolve(dir, 'build-og-card.mjs')
const brandPath = resolve(dir, '../src/content/brandIdentity.js')

describe('frontend/scripts/build-og-card.mjs', () => {
  it('passes node --check syntax validation', () => {
    expect(() => execFileSync(process.execPath, ['--check', scriptPath], { stdio: 'pipe' })).not.toThrow()
  })

  it('extracts deterministic brand identity fields and renders a 1200x630 OG share card', () => {
    const src = readFileSync(scriptPath, 'utf8')
    const brandSource = readFileSync(brandPath, 'utf8')
    expect(src).toContain('const W = 1200')
    expect(src).toContain('const H = 630')
    for (const key of ['name', 'academicFocus', 'englishDescriptor', 'chineseDescriptor', 'fractionMark']) {
      expect(src).toContain(`pick('${key}')`)
      expect(brandSource.match(new RegExp(`${key}:\\s*'([^']+)'`))?.[1]).toBeTruthy()
    }
  })
})
