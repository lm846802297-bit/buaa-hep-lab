import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import { parse } from '@vue/compiler-sfc'

describe('AssistantView arXiv Context Handoff (Minimalist alphaXiv & ChatGPT)', () => {
  const filePath = path.resolve(__dirname, 'AssistantView.vue')
  const content = fs.readFileSync(filePath, 'utf8')
  const parsed = parse(content)

  it('reads paperId or discussArxiv query via cleanArxivId without hardcoded paper fallback', () => {
    const script = parsed.descriptor.scriptSetup?.content || ''
    expect(script).toContain("cleanArxivId(route.query.paperId || route.query.discussArxiv) || ''")
    expect(script).toContain('labhub_pending_discuss_paper')
    expect(script).toContain('https://www.alphaxiv.org/abs/${queryPaperId}')
  })

  it('uses accent token cleanly for toolbar badge and focus rings', () => {
    const style = parsed.descriptor.styles[0]?.content || ''
    expect(style).toContain('color: var(--accent')
    expect(style).toContain('outline: 2px solid var(--accent')
  })
})
