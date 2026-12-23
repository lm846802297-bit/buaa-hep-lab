import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('SmartMothButton SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'SmartMothButton.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'SmartMothButton.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-smartmothbutton-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.disabled).toBeDefined()
    expect(bindings.loading).toBeDefined()
    expect(bindings.label).toBeDefined()
    expect(bindings.type).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'SmartMothButton.vue',
        id: 'test-smartmothbutton-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
