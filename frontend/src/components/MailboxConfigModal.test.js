import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('MailboxConfigModal SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'MailboxConfigModal.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'MailboxConfigModal.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-mailboxconfigmodal-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.open).toBeDefined()
    expect(bindings.isAdmin).toBeDefined()
    expect(bindings.config).toBeDefined()
    expect(bindings.currentUser).toBeDefined()
    expect(bindings.ref).toBeDefined()
    expect(bindings.watch).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'MailboxConfigModal.vue',
        id: 'test-mailboxconfigmodal-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
