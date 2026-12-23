import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('PaperAuthors SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'PaperAuthors.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'PaperAuthors.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-paperauthors-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.authors).toBeDefined()
    expect(bindings.expanded).toBeDefined()
    expect(bindings.computed).toBeDefined()
    expect(bindings.nextTick).toBeDefined()
    expect(bindings.onBeforeUnmount).toBeDefined()
    expect(bindings.onMounted).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'PaperAuthors.vue',
        id: 'test-paperauthors-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
