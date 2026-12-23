import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('HomeView SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'HomeView.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'HomeView.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-homeview' })
    const bindings = compiled.bindings || {}
    expect(bindings.addDays).toBeDefined()
    expect(bindings.monday).toBeDefined()
    expect(bindings.useRouter).toBeDefined()
    expect(bindings.AppIcon).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'HomeView.vue',
        id: 'test-homeview',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds view security and external-link invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
