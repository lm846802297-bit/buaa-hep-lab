import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('PublicPageChrome SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'PublicPageChrome.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'PublicPageChrome.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-publicpagechrome-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.active).toBeDefined()
    expect(bindings.PublicBrand).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'PublicPageChrome.vue',
        id: 'test-publicpagechrome-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)

  })
})
