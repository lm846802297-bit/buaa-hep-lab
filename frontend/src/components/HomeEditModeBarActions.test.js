import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('HomeEditModeBarActions SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'HomeEditModeBarActions.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'HomeEditModeBarActions.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-homeeditmodebaractions-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.AppIcon).toBeDefined()
    expect(bindings.emit).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'HomeEditModeBarActions.vue',
        id: 'test-homeeditmodebaractions-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
