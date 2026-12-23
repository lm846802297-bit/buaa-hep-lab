import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('HomeBentoDragOverlay SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'HomeBentoDragOverlay.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'HomeBentoDragOverlay.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-homebentodragoverlay-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.isPointerDragging).toBeDefined()
    expect(bindings.dragItem).toBeDefined()
    expect(bindings.dragPointerPos).toBeDefined()
    expect(bindings.dragCardRect).toBeDefined()
    expect(bindings.isOverDeleteZone).toBeDefined()
    expect(bindings.widgetCommonProps).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'HomeBentoDragOverlay.vue',
        id: 'test-homebentodragoverlay-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
