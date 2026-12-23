import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('BaseDialog SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'BaseDialog.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'BaseDialog.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-basedialog-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.open).toBeDefined()
    expect(bindings.title).toBeDefined()
    expect(bindings.drawer).toBeDefined()
    expect(bindings.busy).toBeDefined()
    expect(bindings.titleHtml).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'BaseDialog.vue',
        id: 'test-basedialog-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)

  })
})
