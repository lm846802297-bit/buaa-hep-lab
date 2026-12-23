import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('AccountAiConfigSection SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'AccountAiConfigSection.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'AccountAiConfigSection.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-accountaiconfigsection-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.AppIcon).toBeDefined()
    expect(bindings.reactive).toBeDefined()
    expect(bindings.ref).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'AccountAiConfigSection.vue',
        id: 'test-accountaiconfigsection-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)

  })
})
