import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('ResourceHubEditorDialog SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'ResourceHubEditorDialog.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'ResourceHubEditorDialog.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-resourcehubeditordialog-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.showModal).toBeDefined()
    expect(bindings.editingBook).toBeDefined()
    expect(bindings.defaultCategory).toBeDefined()
    expect(bindings.categoryList).toBeDefined()
    expect(bindings.showAddCategoryDialog).toBeDefined()
    expect(bindings.ref).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'ResourceHubEditorDialog.vue',
        id: 'test-resourcehubeditordialog-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
