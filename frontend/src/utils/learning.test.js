import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  sanitizeLearningFilename,
  searchLearning,
  sourceById,
  topicMarkdown,
  reproductionTemplate,
  downloadText,
} from './learning.js'

describe('learning', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('sanitizes download filenames against path traversal and control characters', () => {
    expect(sanitizeLearningFilename('../../etc/passwd\r\n.md')).toBe('____etc_passwd.md')
    expect(sanitizeLearningFilename('   \u0000\u0007  ')).toBe('learning-notes.md')
    expect(sanitizeLearningFilename('topic-1.md')).toBe('topic-1.md')
  })

  it('searches learning items safely and formats topic markdown with missing sources filtered', () => {
    expect(searchLearning(null, 'qft')).toEqual([])
    const items = [
      null,
      { category: 'qft', title: 'Feynman Rules', summary: 'Perturbative expansion' },
      { category: 'collider', title: 'MadGraph', summary: 'Parton level' },
    ]
    expect(searchLearning(items, 'feynman', 'qft')).toHaveLength(1)
    expect(searchLearning(items, 'parton', 'all')).toHaveLength(1)

    expect(topicMarkdown(null)).toBe('')
    const md = topicMarkdown({
      title: 'Loop Integrals',
      summary: 'Dimensional regularization notes',
      prerequisites: 'QFT I',
      goals: ['Compute one-loop tadpole'],
      sections: [
        {
          title: 'Setup',
          paragraphs: ['Work in d = 4 - 2 epsilon'],
          formulas: [{ label: 'Measure', latex: '\\int d^d k' }],
          code: 'Integrate[1/(k^2 - m^2), k]',
          sources: ['non-existent-source-id'],
        },
      ],
      assumptions: ['Euclidean Wick rotation'],
      exercise: 'Check UV pole',
    })
    expect(md).toContain('# Loop Integrals')
    expect(md).toContain('```wolfram')
    expect(md).not.toContain('undefined')
    expect(reproductionTemplate()).toContain('# 研究计算复现记录')
    expect(sourceById('definitely-not-a-source')).toBeUndefined()
  })

  it('triggers sanitized blob download and revokes object URL', () => {
    vi.useFakeTimers()
    const click = vi.fn()
    const remove = vi.fn()
    const link = { href: '', download: '', click, remove }
    const revokeObjectURL = vi.fn()

    vi.stubGlobal('document', {
      createElement: vi.fn(() => link),
      body: { append: vi.fn() },
    })
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:mock-url'),
      revokeObjectURL,
    })

    downloadText('# Notes', '../evil/path\n.md')
    expect(link.download).toBe('__evil_path.md')
    expect(click).toHaveBeenCalledTimes(1)
    expect(remove).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(1000)
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url')
    vi.useRealTimers()
  })
})
