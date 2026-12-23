import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptPath = resolve(dirname(fileURLToPath(import.meta.url)), 'build-demo.mjs')

describe('frontend/scripts/build-demo.mjs', () => {
  it('passes node --check syntax validation', () => {
    expect(() => execFileSync(process.execPath, ['--check', scriptPath], { stdio: 'pipe' })).not.toThrow()
  })

  it('builds isolated GitHub Pages demo into dist-demo and propagates failures', () => {
    const src = readFileSync(scriptPath, 'utf8')
    expect(src).toContain("GITHUB_PAGES: 'true'")
    expect(src).toContain("VITE_DEMO_MODE: 'true'")
    expect(src).toContain("'--outDir', 'dist-demo'")
    expect(src).toContain("'scripts/prerender-public.mjs', 'dist-demo'")
    expect(src).toContain('if (result.status !== 0) process.exit(result.status || 1)')
  })
})
