import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('App SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'App.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'App.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-app-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.computed).toBeDefined()
    expect(bindings.onBeforeUnmount).toBeDefined()
    expect(bindings.onMounted).toBeDefined()
    expect(bindings.ref).toBeDefined()
    expect(bindings.watch).toBeDefined()
    expect(bindings.defineAsyncComponent).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'App.vue',
        id: 'test-app-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
    expect(content).toContain('function safeGetStorage(')
    expect(content).toContain('function safeSetStorage(')
    expect(content).not.toMatch(/\blocalStorage\.(getItem|setItem)\(['"]sidebar_pinned/)
  })
})
