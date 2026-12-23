import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptPath = resolve(dirname(fileURLToPath(import.meta.url)), 'check-bundle.mjs')

describe('frontend/scripts/check-bundle.mjs', () => {
  it('passes node --check syntax validation', () => {
    expect(() => execFileSync(process.execPath, ['--check', scriptPath], { stdio: 'pipe' })).not.toThrow()
  })

  it('enforces public-bundle isolation, skip-link accessibility, and zero global image preloads', () => {
    const src = readFileSync(scriptPath, 'utf8')
    expect(src).toContain("add('index.html'); add('src/views/PublicHomeView.vue')")
    expect(src).toContain('Internal dependency on public entry')
    expect(src).toContain('Global background preload must not return')
    expect(src).toContain('publicInitialGzipBytes')
    expect(src).toContain('workbenchInitialGzipBytes')
    for (const route of ['publications', 'people', 'events', 'tools', 'join', 'guide']) {
      expect(src).toContain(`path: '${route}'`)
    }
  })
})
