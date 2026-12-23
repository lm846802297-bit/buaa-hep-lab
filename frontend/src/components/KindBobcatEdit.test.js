import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('KindBobcatEdit SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'KindBobcatEdit.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'KindBobcatEdit.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-kindbobcatedit-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.title).toBeDefined()
    expect(bindings.text).toBeDefined()
    expect(bindings.size).toBeDefined()
    expect(bindings.disabled).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'KindBobcatEdit.vue',
        id: 'test-kindbobcatedit-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
