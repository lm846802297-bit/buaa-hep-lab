import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('SeminarUtilityDialogs SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'SeminarUtilityDialogs.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'SeminarUtilityDialogs.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-seminarutilitydialogs-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.topicItem).toBeDefined()
    expect(bindings.abstractItem).toBeDefined()
    expect(bindings.showSettings).toBeDefined()
    expect(bindings.conflicts).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'SeminarUtilityDialogs.vue',
        id: 'test-seminarutilitydialogs-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)

  })
})
