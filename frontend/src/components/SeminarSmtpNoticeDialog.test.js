import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('SeminarSmtpNoticeDialog SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'SeminarSmtpNoticeDialog.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'SeminarSmtpNoticeDialog.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-seminarsmtpnoticedialog-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.open).toBeDefined()
    expect(bindings.seminars).toBeDefined()
    expect(bindings.nextSeminarItem).toBeDefined()
    expect(bindings.members).toBeDefined()
    expect(bindings.currentUser).toBeDefined()
    expect(bindings.computed).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'SeminarSmtpNoticeDialog.vue',
        id: 'test-seminarsmtpnoticedialog-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
