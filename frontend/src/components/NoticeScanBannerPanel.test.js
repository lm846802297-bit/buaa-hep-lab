import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('NoticeScanBannerPanel SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'NoticeScanBannerPanel.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles SFC blocks cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'NoticeScanBannerPanel.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-noticescanbannerpanel-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.useRouter).toBeDefined()
    expect(bindings.useRoute).toBeDefined()
    expect(bindings.useNoticeScanState).toBeDefined()
    expect(bindings.AppIcon).toBeDefined()
    expect(bindings.router).toBeDefined()
    expect(bindings.route).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'NoticeScanBannerPanel.vue',
        id: 'test-noticescanbannerpanel-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
  })
})
