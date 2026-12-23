import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('HepEventDiscovery SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'HepEventDiscovery.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'HepEventDiscovery.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-hepeventdiscovery-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.shanghaiToday).toBeDefined()
    expect(bindings.hepEvents).toBeDefined()
    expect(bindings.hepEventSources).toBeDefined()
    expect(bindings.hepEventRegions).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'HepEventDiscovery.vue',
        id: 'test-hepeventdiscovery-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)

  })
})
