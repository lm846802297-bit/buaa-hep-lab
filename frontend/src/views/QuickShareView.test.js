import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('QuickShareView SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'QuickShareView.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'QuickShareView.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-quickshareview' })
    const bindings = compiled.bindings || {}
    expect(bindings.paperLabel).toBeDefined()
    expect(bindings.renderLatex).toBeDefined()
    expect(bindings.renderMarkdown).toBeDefined()
    expect(bindings.arxivApi).toBeDefined()
    expect(bindings.authApi).toBeDefined()
    expect(bindings.RecommendationAudience).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'QuickShareView.vue',
        id: 'test-quickshareview',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds view security and external-link invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).toContain('RecommendationAudience')
  })
})
