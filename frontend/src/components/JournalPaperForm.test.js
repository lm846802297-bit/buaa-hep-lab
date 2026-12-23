import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('JournalPaperForm SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'JournalPaperForm.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'JournalPaperForm.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-journalpaperform-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.ref).toBeDefined()
    expect(bindings.emit).toBeDefined()
    expect(bindings.expanded).toBeDefined()
    expect(bindings.doi).toBeDefined()
    expect(bindings.url).toBeDefined()
    expect(bindings.title).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'JournalPaperForm.vue',
        id: 'test-journalpaperform-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
