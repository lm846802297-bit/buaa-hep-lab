import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('LibraryView SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'LibraryView.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'LibraryView.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-libraryview' })
    const bindings = compiled.bindings || {}
    expect(bindings.paperLabel).toBeDefined()
    expect(bindings.paperSource).toBeDefined()
    expect(bindings.paperRead).toBeDefined()
    expect(bindings.libraryBibtex).toBeDefined()
    expect(bindings.libraryCsv).toBeDefined()
    expect(bindings.libraryMarkdown).toBeDefined()
    expect(bindings.libraryRis).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'LibraryView.vue',
        id: 'test-libraryview',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds view security and external-link invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
