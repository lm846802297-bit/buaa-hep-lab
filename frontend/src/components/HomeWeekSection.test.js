import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('HomeWeekSection SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'HomeWeekSection.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'HomeWeekSection.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-homeweeksection-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.today).toBeDefined()
    expect(bindings.focus).toBeDefined()
    expect(bindings.week).toBeDefined()
    expect(bindings.weekReady).toBeDefined()
    expect(bindings.weekUnavailable).toBeDefined()
    expect(bindings.weekEvents).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'HomeWeekSection.vue',
        id: 'test-homeweeksection-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
