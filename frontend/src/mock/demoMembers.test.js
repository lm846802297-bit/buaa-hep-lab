import { describe, expect, it } from 'vitest'
import { DEMO_MEMBERS } from './demoMembers.js'

describe('demoMembers', () => {
  it('exports fictional sandbox members with RFC 2606 .invalid emails and unique IDs', () => {
    expect(DEMO_MEMBERS.length).toBeGreaterThanOrEqual(4)
    const ids = new Set()
    for (const m of DEMO_MEMBERS) {
      expect(ids.has(m.id)).toBe(false)
      ids.add(m.id)
      expect(m.email.endsWith('@example.invalid')).toBe(true)
      expect(typeof m.role).toBe('string')
    }
    expect(DEMO_MEMBERS.some((m) => m.role === 'admin')).toBe(true)
    expect(DEMO_MEMBERS.some((m) => m.role === 'member')).toBe(true)
  })
})
