import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import { parse } from '@vue/compiler-sfc'

describe('AssistantView arXiv Context Handoff (Web-Only ChatGPT & alphaXiv)', () => {
  const filePath = path.resolve(__dirname, 'AssistantView.vue')
  const content = fs.readFileSync(filePath, 'utf8')
  const parsed = parse(content)

  it('reads paperId or discussArxiv query via cleanArxivId without hardcoded paper fallback', () => {
    const script = parsed.descriptor.scriptSetup?.content || ''
    expect(script).toContain("cleanArxivId(route.query.paperId || route.query.discussArxiv) || ''")
    expect(script).toContain('labhub_pending_discuss_paper')
  })

  it('offers ChatGPT and alphaXiv prompt template tabs bound to var(--accent)', () => {
    const template = parsed.descriptor.template?.content || ''
    const style = parsed.descriptor.styles[0]?.content || ''
    expect(template).toContain('ChatGPT 模板')
    expect(template).toContain('alphaXiv 模板')
    expect(style).toContain('.tab-pill.active')
    expect(style).toContain('color: var(--accent')
  })
})
