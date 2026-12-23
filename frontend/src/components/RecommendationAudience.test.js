import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('RecommendationAudience SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'RecommendationAudience.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'RecommendationAudience.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-recommendationaudience-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.modelValue).toBeDefined()
    expect(bindings.computed).toBeDefined()
    expect(bindings.onMounted).toBeDefined()
    expect(bindings.ref).toBeDefined()
    expect(bindings.authApi).toBeDefined()
    expect(bindings.ThinHoundCheckbox).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'RecommendationAudience.vue',
        id: 'test-recommendationaudience-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
    expect(content).toContain('?.id')
    expect(content).toContain('try {')
  })
})
