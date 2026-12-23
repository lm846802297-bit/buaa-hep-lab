import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('HomeWidgetAddDrawer SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'HomeWidgetAddDrawer.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'HomeWidgetAddDrawer.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-homewidgetadddrawer-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.open).toBeDefined()
    expect(bindings.initialWidgetId).toBeDefined()
    expect(bindings.initialSize).toBeDefined()
    expect(bindings.ref).toBeDefined()
    expect(bindings.computed).toBeDefined()
    expect(bindings.watch).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'HomeWidgetAddDrawer.vue',
        id: 'test-homewidgetadddrawer-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
