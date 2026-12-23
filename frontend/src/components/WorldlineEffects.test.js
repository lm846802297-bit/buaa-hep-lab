import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('WorldlineEffects SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'WorldlineEffects.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'WorldlineEffects.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-worldlineeffects-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.particleCanvas).toBeDefined()
    expect(bindings.reducedMotion).toBeDefined()
    expect(bindings.isWorldlineActive).toBeDefined()
    expect(bindings.showCanvas).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'WorldlineEffects.vue',
        id: 'test-worldlineeffects-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)

  })
})
