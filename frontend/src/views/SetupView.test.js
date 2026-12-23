import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('SetupView SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'SetupView.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'SetupView.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-setupview' })
    const bindings = compiled.bindings || {}
    expect(bindings.systemApi).toBeDefined()
    expect(bindings.useSiteConfig).toBeDefined()
    expect(bindings.useTutorialState).toBeDefined()
    expect(bindings.router).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'SetupView.vue',
        id: 'test-setupview',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds view security and external-link invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).toContain('try {')
    expect(content).toContain("localStorage.setItem('labhub_token'")
  })
})
