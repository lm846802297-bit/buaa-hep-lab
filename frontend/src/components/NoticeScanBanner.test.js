import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('NoticeScanBanner SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'NoticeScanBanner.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'NoticeScanBanner.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-noticescanbanner-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.computed).toBeDefined()
    expect(bindings.defineAsyncComponent).toBeDefined()
    expect(bindings.useNoticeScanState).toBeDefined()
    expect(bindings.NoticeScanBannerPanel).toBeDefined()
    expect(bindings.isNoticeScanning).toBeDefined()
    expect(bindings.hasUnreadNoticeResults).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'NoticeScanBanner.vue',
        id: 'test-noticescanbanner-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
