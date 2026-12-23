import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('FeedbackView SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'FeedbackView.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'FeedbackView.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-feedbackview' })
    const bindings = compiled.bindings || {}
    expect(bindings.personalApi).toBeDefined()
    expect(bindings.LoadingState).toBeDefined()
    expect(bindings.IssueFeedbackDialog).toBeDefined()
    expect(bindings.SlidingSegmented).toBeDefined()
    expect(bindings.notify).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'FeedbackView.vue',
        id: 'test-feedbackview',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds view security and external-link invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).toContain('IssueFeedbackDialog')
  })
})
