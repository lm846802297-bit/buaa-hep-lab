import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('AppIcon SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'AppIcon.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'AppIcon.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-appicon-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.name).toBeDefined()
    expect(bindings.size).toBeDefined()
    expect(bindings.weight).toBeDefined()
    expect(bindings.PHOSPHOR_CORE_PATHS).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'AppIcon.vue',
        id: 'test-appicon-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)

  })
})
