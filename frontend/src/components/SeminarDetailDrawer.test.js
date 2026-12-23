import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('SeminarDetailDrawer SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'SeminarDetailDrawer.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'SeminarDetailDrawer.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-seminardetaildrawer-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.item).toBeDefined()
    expect(bindings.canManageSeminars).toBeDefined()
    expect(bindings.canEditTopic).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'SeminarDetailDrawer.vue',
        id: 'test-seminardetaildrawer-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)

  })
})
