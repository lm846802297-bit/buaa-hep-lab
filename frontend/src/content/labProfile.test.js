import { describe, expect, it } from 'vitest'
import { lab } from './labProfile.js'

describe('labProfile', () => {
  it('exports valid group profile metadata with HTTPS institutional source URL', () => {
    expect(lab.name.length).toBeGreaterThan(0)
    expect(lab.shortName).toBe('BUAA · HEP')
    expect(lab.source.startsWith('https://')).toBe(true)
    expect(lab.english.length).toBeGreaterThan(5)
  })
})
