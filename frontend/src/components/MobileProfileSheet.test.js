import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('MobileProfileSheet SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'MobileProfileSheet.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'MobileProfileSheet.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-mobileprofilesheet-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.user).toBeDefined()
    expect(bindings.roleLabel).toBeDefined()
    expect(bindings.logout).toBeDefined()
    expect(bindings.navigateTo).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'MobileProfileSheet.vue',
        id: 'test-mobileprofilesheet-vue',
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
