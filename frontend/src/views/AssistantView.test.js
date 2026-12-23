import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('AssistantView SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'AssistantView.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'AssistantView.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-assistantview' })
    const bindings = compiled.bindings || {}
    expect(bindings.cleanArxivId).toBeDefined()
    expect(bindings.CHATGPT_WEB_URL).toBeDefined()
    expect(bindings.ALPHAXIV_WEB_URL).toBeDefined()
    expect(bindings.safeExternalHttpsUrl).toBeDefined()
    expect(bindings.loadAlphaxivInWorkbench).toBeDefined()
    expect(bindings.openAlphaxivCompanionWindow).toBeDefined()
    expect(bindings.openChatGptCompanionWindow).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'AssistantView.vue',
        id: 'test-assistantview',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds view security and external-link invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).toContain("parsed.protocol === 'https:'")
    expect(content).toContain('noopener,noreferrer')
  })
})
