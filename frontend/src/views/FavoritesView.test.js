import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('FavoritesView SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'FavoritesView.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'FavoritesView.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-favoritesview' })
    const bindings = compiled.bindings || {}
    expect(bindings.paperLabel).toBeDefined()
    expect(bindings.paperSource).toBeDefined()
    expect(bindings.paperRead).toBeDefined()
    expect(bindings.paperReadLabel).toBeDefined()
    expect(bindings.paperAlphaXivUrl).toBeDefined()
    expect(bindings.renderLatex).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'FavoritesView.vue',
        id: 'test-favoritesview',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds view security and external-link invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
