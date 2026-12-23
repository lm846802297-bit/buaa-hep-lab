import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('WaveInput SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'WaveInput.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'WaveInput.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-waveinput-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.modelValue).toBeDefined()
    expect(bindings.label).toBeDefined()
    expect(bindings.placeholder).toBeDefined()
    expect(bindings.type).toBeDefined()
    expect(bindings.required).toBeDefined()
    expect(bindings.autocomplete).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'WaveInput.vue',
        id: 'test-waveinput-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
