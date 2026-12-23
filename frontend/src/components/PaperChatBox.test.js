import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('PaperChatBox SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'PaperChatBox.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'PaperChatBox.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-paperchatbox-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.paper).toBeDefined()
    expect(bindings.currentUser).toBeDefined()
    expect(bindings.expanded).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'PaperChatBox.vue',
        id: 'test-paperchatbox-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)

  })
})
