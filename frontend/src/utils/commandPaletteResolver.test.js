import { describe, expect, it } from 'vitest'
import {
  buildDynamicPaletteCommands,
  extractCommandArxivId,
  extractCommandDoi,
} from './commandPaletteResolver'

describe('utils/commandPaletteResolver', () => {
  it('extracts new and legacy arXiv IDs and rejects inputs containing control characters', () => {
    expect(extractCommandArxivId('2405.12345v2')).toBe('2405.12345')
    expect(extractCommandArxivId('https://arxiv.org/abs/hep-ph/0601234v1')).toBe('hep-ph/0601234')
    expect(extractCommandArxivId('2405.12345\r\n')).toBe('')
  })

  it('preserves slash separators in legacy arXiv PDF/abs/alphaXiv URLs', () => {
    const cmds = buildDynamicPaletteCommands('hep-ph/0601234', 0)
    expect(cmds).toHaveLength(5)
    expect(cmds[0].to).toEqual({
      path: '/seminars',
      query: { view: 'timeline', schedule_arxiv: 'hep-ph/0601234' },
    })
    expect(cmds[1].href).toBe('https://arxiv.org/abs/hep-ph/0601234')
    expect(cmds[2].href).toBe('https://www.alphaxiv.org/abs/hep-ph/0601234')
    expect(cmds[4].href).toBe('https://arxiv.org/pdf/hep-ph/0601234.pdf')
  })

  it('preserves balanced parentheses inside DOIs while trimming unmatched trailing punctuation', () => {
    expect(extractCommandDoi('(10.1103/PhysRevD.109.015001).')).toBe('10.1103/PhysRevD.109.015001')
    expect(extractCommandDoi('10.1002/(SICI)1097-0258(19980515)')).toBe('10.1002/(SICI)1097-0258(19980515)')
    expect(extractCommandDoi('10.1103/PhysRevD.109.015001\n')).toBe('')

    const cmds = buildDynamicPaletteCommands('10.1002/(SICI)1097-0258(19980515)', 0)
    expect(cmds).toHaveLength(2)
    expect(cmds[0].href).toBe('https://doi.org/10.1002/(SICI)1097-0258(19980515)')
  })

  it('scrubs control characters in fallback INSPIRE/arXiv search queries', () => {
    const cmds = buildDynamicPaletteCommands('axion\r\ndark matter', 0)
    expect(cmds).toHaveLength(2)
    expect(cmds[0].title).toContain('axion dark matter')
    expect(cmds[0].href).toBe('https://inspirehep.net/literature?q=axion%20dark%20matter')
    expect(buildDynamicPaletteCommands('   ', 0)).toEqual([])
  })
})
