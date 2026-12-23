import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('AccountView SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'AccountView.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'AccountView.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-accountview' })
    const bindings = compiled.bindings || {}
    expect(bindings.authApi).toBeDefined()
    expect(bindings.accountApi).toBeDefined()
    expect(bindings.zoteroApi).toBeDefined()
    expect(bindings.safeStorageSet).toBeDefined()
    expect(bindings.updated).toBeDefined()
    expect(bindings.saveProfile).toBeDefined()
    expect(bindings.saveCredentials).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'AccountView.vue',
        id: 'test-accountview',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds view security and external-link invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).toContain('https://www.zotero.org/settings/keys')
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
