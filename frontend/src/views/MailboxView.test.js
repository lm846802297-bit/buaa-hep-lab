import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('MailboxView SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'MailboxView.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'MailboxView.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-mailboxview' })
    const bindings = compiled.bindings || {}
    expect(bindings.mailboxApi).toBeDefined()
    expect(bindings.authApi).toBeDefined()
    expect(bindings.talkApi).toBeDefined()
    expect(bindings.safeMailboxUrl).toBeDefined()
    expect(bindings.buildAttachmentDownloadUrl).toBeDefined()
    expect(bindings.extractAttachmentsList).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'MailboxView.vue',
        id: 'test-mailboxview',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds view security and external-link invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).toContain(':href="safeMailboxUrl(att.url)"')
    expect(content).toContain(':href="safeMailboxUrl(doc.url)"')
    expect(content).toContain(':href="buildAttachmentDownloadUrl(doc.url)"')
    expect(content).toContain(':href="safeMailboxUrl(confForm.handbook_url)"')
  })
})
