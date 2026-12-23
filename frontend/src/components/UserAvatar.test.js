import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('UserAvatar SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'UserAvatar.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'UserAvatar.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-useravatar-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.user).toBeDefined()
    expect(bindings.ref).toBeDefined()
    expect(bindings.computed).toBeDefined()
    expect(bindings.watch).toBeDefined()
    expect(bindings.onBeforeUnmount).toBeDefined()
    expect(bindings.props).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'UserAvatar.vue',
        id: 'test-useravatar-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
    expect(content).toContain('function safeAvatarUrl(')
    expect(content).toContain('return safeAvatarUrl(av)')
    expect(content).toContain('URL.revokeObjectURL')
  })
})
