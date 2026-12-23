import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptPath = resolve(dirname(fileURLToPath(import.meta.url)), 'prerender-public.mjs')

describe('frontend/scripts/prerender-public.mjs', () => {
  it('passes node --check syntax validation', () => {
    expect(() => execFileSync(process.execPath, ['--check', scriptPath], { stdio: 'pipe' })).not.toThrow()
  })

  it('escapes HTML metadata and JSON-LD script breakouts while keeping prerendering strictly public-allowlist', () => {
    const src = readFileSync(scriptPath, 'utf8')
    expect(src).toContain("function escapeHtml(value = '')")
    expect(src).toContain(".replace(/</g, '\\\\u003c')")
    expect(src).toContain("isDemo ? 'noindex,nofollow' : 'index,follow'")
    expect(src).not.toMatch(/\/api\/|D1Database|localStorage/)
    for (const route of ["'/'", "'/publications'", "'/people'", "'/events'", "'/tools'", "'/join'", "'/guide'"]) {
      expect(src).toContain(route)
    }
  })
})
