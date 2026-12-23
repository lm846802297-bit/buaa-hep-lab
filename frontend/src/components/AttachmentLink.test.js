import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('AttachmentLink SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'AttachmentLink.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'AttachmentLink.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-attachmentlink-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.url).toBeDefined()
    expect(bindings.label).toBeDefined()
    expect(bindings.poster).toBeDefined()
    expect(bindings.safeExternalHttpUrl).toBeDefined()
    expect(bindings.safeExternalUrl).toBeDefined()
    expect(bindings.remotePoster).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'AttachmentLink.vue',
        id: 'test-attachmentlink-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
    expect(content).toContain(':href="objectUrl || safeExternalUrl"')
    expect(content).toContain(':src="safeExternalUrl"')
  })
})
