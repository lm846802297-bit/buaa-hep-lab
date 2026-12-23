import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('Navbar SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'Navbar.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'Navbar.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-navbar-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.pinned).toBeDefined()
    expect(bindings.logout).toBeDefined()
    expect(bindings.openHepTools).toBeDefined()
    expect(bindings.openFeedback).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'Navbar.vue',
        id: 'test-navbar-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
    expect(content).toContain('localStorage.removeItem(key)')
    expect(content).toContain('try {')
  })
})
