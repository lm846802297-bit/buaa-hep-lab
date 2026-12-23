import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('HomeBentoSlot1 SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'HomeBentoSlot1.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'HomeBentoSlot1.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-homebentoslot1-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.slot1Config).toBeDefined()
    expect(bindings.isHomeEditMode).toBeDefined()
    expect(bindings.isPointerDragging).toBeDefined()
    expect(bindings.dragItemId).toBeDefined()
    expect(bindings.widgetCommonProps).toBeDefined()
    expect(bindings.computed).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'HomeBentoSlot1.vue',
        id: 'test-homebentoslot1-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
