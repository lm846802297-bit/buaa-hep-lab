import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('MightyWarthogBookmark SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'MightyWarthogBookmark.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'MightyWarthogBookmark.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-mightywarthogbookmark-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.checked).toBeDefined()
    expect(bindings.count).toBeDefined()
    expect(bindings.label).toBeDefined()
    expect(bindings.disabled).toBeDefined()
    expect(bindings.props).toBeDefined()
    expect(bindings.emit).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'MightyWarthogBookmark.vue',
        id: 'test-mightywarthogbookmark-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
