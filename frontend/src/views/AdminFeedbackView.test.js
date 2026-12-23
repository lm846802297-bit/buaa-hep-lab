import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('AdminFeedbackView SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'AdminFeedbackView.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'AdminFeedbackView.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-adminfeedbackview' })
    const bindings = compiled.bindings || {}
    expect(bindings.FeedbackView).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'AdminFeedbackView.vue',
        id: 'test-adminfeedbackview',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds view security and external-link invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).toContain('<FeedbackView')
    expect(content).toContain('admin')
  })
})
