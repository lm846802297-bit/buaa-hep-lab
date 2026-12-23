import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('PublicLocaleToggle SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'PublicLocaleToggle.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'PublicLocaleToggle.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-publiclocaletoggle-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.variant).toBeDefined()
    expect(bindings.usePublicHomeLocale).toBeDefined()
    expect(bindings.props).toBeDefined()
    expect(bindings.locale).toBeDefined()
    expect(bindings.toggleLocale).toBeDefined()
    expect(bindings.t).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'PublicLocaleToggle.vue',
        id: 'test-publiclocaletoggle-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
