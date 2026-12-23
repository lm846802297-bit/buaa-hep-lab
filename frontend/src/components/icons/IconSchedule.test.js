import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('IconSchedule SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'IconSchedule.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'IconSchedule.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-icons-iconschedule-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.size).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'IconSchedule.vue',
        id: 'test-icons-iconschedule-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
    expect(content).toContain('<svg')
  })
})
