import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('HomeClassicRightCards SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'HomeClassicRightCards.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'HomeClassicRightCards.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-homeclassicrightcards-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.next).toBeDefined()
    expect(bindings.seminarsState).toBeDefined()
    expect(bindings.weekday).toBeDefined()
    expect(bindings.weather).toBeDefined()
    expect(bindings.weatherLocation).toBeDefined()
    expect(bindings.papersCount).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'HomeClassicRightCards.vue',
        id: 'test-homeclassicrightcards-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
