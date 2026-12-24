import { describe, expect, it } from 'vitest'
import { formatPhysicsTitleTokens } from './physicsTypography'

describe('physicsTypography.formatPhysicsTitleTokens', () => {
  it('formats braced and single-character physics subscripts and superscripts', () => {
    expect(formatPhysicsTitleTokens('An Axial U_A(1)_{Lμ−Lτ}: UV Completion')).toEqual([
      { tag: 'span', text: 'An Axial U' },
      { tag: 'sub', text: 'A' },
      { tag: 'span', text: '(1)' },
      { tag: 'sub', text: 'Lμ−Lτ' },
      { tag: 'span', text: ': UV Completion' },
    ])
    expect(formatPhysicsTitleTokens('m_h^2 and χ^±')).toEqual([
      { tag: 'span', text: 'm' },
      { tag: 'sub', text: 'h' },
      { tag: 'sup', text: '2' },
      { tag: 'span', text: ' and χ' },
      { tag: 'sup', text: '±' },
    ])
  })

  it('formats mixed Latin-Greek flavor pairs without corrupting snake_case words', () => {
    expect(formatPhysicsTitleTokens('Revisiting Z′_eμ and (g-2)_μ bounds')).toEqual([
      { tag: 'span', text: 'Revisiting Z′' },
      { tag: 'sub', text: 'eμ' },
      { tag: 'span', text: ' and (g-2)' },
      { tag: 'sub', text: 'μ' },
      { tag: 'span', text: ' bounds' },
    ])
    expect(formatPhysicsTitleTokens('snake_case_identifier remains plain')).toEqual([
      { tag: 'span', text: 'snake_case_identifier remains plain' },
    ])
  })

  it('handles empty or nullish input gracefully', () => {
    expect(formatPhysicsTitleTokens('')).toEqual([{ tag: 'span', text: '' }])
    expect(formatPhysicsTitleTokens(null)).toEqual([{ tag: 'span', text: '' }])
  })
})
