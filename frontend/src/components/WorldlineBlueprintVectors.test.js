import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('WorldlineBlueprintVectors SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'WorldlineBlueprintVectors.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'WorldlineBlueprintVectors.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-worldlineblueprintvectors-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.mode).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'WorldlineBlueprintVectors.vue',
        id: 'test-worldlineblueprintvectors-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
