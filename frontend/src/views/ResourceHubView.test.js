import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('ResourceHubView SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'ResourceHubView.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'ResourceHubView.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-resourcehubview' })
    const bindings = compiled.bindings || {}
    expect(bindings.resourceApi).toBeDefined()
    expect(bindings.authApi).toBeDefined()
    expect(bindings.normalizeUrl).toBeDefined()
    expect(bindings.getWebsiteUrl).toBeDefined()
    expect(bindings.getFirstLink).toBeDefined()
    expect(bindings.handleCardHover).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'ResourceHubView.vue',
        id: 'test-resourcehubview',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds view security and external-link invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).toContain('noopener,noreferrer')
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
