import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('SeminarAdminDialogs SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'SeminarAdminDialogs.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'SeminarAdminDialogs.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-seminaradmindialogs-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.associationOpen).toBeDefined()
    expect(bindings.batchLocationOpen).toBeDefined()
    expect(bindings.postponeOpen).toBeDefined()
    expect(bindings.postponeTarget).toBeDefined()
    expect(bindings.seminars).toBeDefined()
    expect(bindings.computed).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'SeminarAdminDialogs.vue',
        id: 'test-seminaradmindialogs-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
