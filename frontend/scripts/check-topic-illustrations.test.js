import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = dirname(fileURLToPath(import.meta.url))
const scriptPath = resolve(dir, 'check-topic-illustrations.mjs')
const termsPath = resolve(dir, 'topic-illustration-terms.json')

describe('frontend/scripts/check-topic-illustrations.mjs', () => {
  it('executes cleanly against the repository research-topic illustrations', () => {
    expect(() => execFileSync(process.execPath, [scriptPath], { stdio: 'pipe' })).not.toThrow()
  })

  it('validates the v2 five-topic illustration terminology whitelist', () => {
    const terms = JSON.parse(readFileSync(termsPath, 'utf8'))
    expect(terms.version).toBe(2)
    expect(terms.topics.map(t => t.id).sort()).toEqual(['collider', 'dark', 'neutrino', 'phase', 'precision'])
  })
})
