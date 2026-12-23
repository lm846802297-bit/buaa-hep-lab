import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('SeminarReminders SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'SeminarReminders.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'SeminarReminders.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-seminarreminders-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.onMounted).toBeDefined()
    expect(bindings.onBeforeUnmount).toBeDefined()
    expect(bindings.ref).toBeDefined()
    expect(bindings.seminarApi).toBeDefined()
    expect(bindings.AppIcon).toBeDefined()
    expect(bindings.BaseDialog).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'SeminarReminders.vue',
        id: 'test-seminarreminders-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
