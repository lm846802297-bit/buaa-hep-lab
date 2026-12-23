import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('StyleCustomThemeDialog SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'StyleCustomThemeDialog.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'StyleCustomThemeDialog.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-stylecustomthemedialog-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.open).toBeDefined()
    expect(bindings.reactive).toBeDefined()
    expect(bindings.computed).toBeDefined()
    expect(bindings.watch).toBeDefined()
    expect(bindings.onBeforeUnmount).toBeDefined()
    expect(bindings.BaseDialog).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'StyleCustomThemeDialog.vue',
        id: 'test-stylecustomthemedialog-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
