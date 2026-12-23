import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('StyleView SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'StyleView.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'StyleView.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-styleview' })
    const bindings = compiled.bindings || {}
    expect(bindings.useThemeStyle).toBeDefined()
    expect(bindings.useCustomFont).toBeDefined()
    expect(bindings.notify).toBeDefined()
    expect(bindings.confirmAction).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'StyleView.vue',
        id: 'test-styleview',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds view security and external-link invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).toContain('useThemeStyle')
  })
})
