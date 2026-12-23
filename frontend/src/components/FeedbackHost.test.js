import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('FeedbackHost SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'FeedbackHost.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'FeedbackHost.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-feedbackhost-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.feedback).toBeDefined()
    expect(bindings.dismissToast).toBeDefined()
    expect(bindings.answerConfirmation).toBeDefined()
    expect(bindings.BaseDialog).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'FeedbackHost.vue',
        id: 'test-feedbackhost-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)

  })
})
