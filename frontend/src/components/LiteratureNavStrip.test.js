import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('LiteratureNavStrip SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'LiteratureNavStrip.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'LiteratureNavStrip.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-literaturenavstrip-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.computed).toBeDefined()
    expect(bindings.useRoute).toBeDefined()
    expect(bindings.AppIcon).toBeDefined()
    expect(bindings.route).toBeDefined()
    expect(bindings.tabs).toBeDefined()
    expect(bindings.currentPath).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'LiteratureNavStrip.vue',
        id: 'test-literaturenavstrip-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
