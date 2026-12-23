import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('SmartPasteImportModal SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'SmartPasteImportModal.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'SmartPasteImportModal.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-smartpasteimportmodal-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.open).toBeDefined()
    expect(bindings.currentUser).toBeDefined()
    expect(bindings.computed).toBeDefined()
    expect(bindings.ref).toBeDefined()
    expect(bindings.watch).toBeDefined()
    expect(bindings.BaseDialog).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'SmartPasteImportModal.vue',
        id: 'test-smartpasteimportmodal-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
    expect(content).toContain('function safePreviewImageUrl(')
    expect(content).toContain(':src="safePreviewImageUrl(imgUrl)"')
  })
})
