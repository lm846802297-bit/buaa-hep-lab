import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('FileField SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'FileField.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'FileField.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-filefield-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.modelValue).toBeDefined()
    expect(bindings.label).toBeDefined()
    expect(bindings.poster).toBeDefined()
    expect(bindings.pdfOnly).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'FileField.vue',
        id: 'test-filefield-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)

  })
})
