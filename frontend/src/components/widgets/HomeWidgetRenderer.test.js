import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('HomeWidgetRenderer SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'HomeWidgetRenderer.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'HomeWidgetRenderer.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-widgets-homewidgetrenderer-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.widgetId).toBeDefined()
    expect(bindings.size).toBeDefined()
    expect(bindings.isEditMode).toBeDefined()
    expect(bindings.normalizeUrl).toBeDefined()
    expect(bindings.getResourceFirstLink).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'HomeWidgetRenderer.vue',
        id: 'test-widgets-homewidgetrenderer-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
    expect(content).toContain("trimmed.startsWith('//')")
    expect(content).toContain('noopener,noreferrer')
  })
})
