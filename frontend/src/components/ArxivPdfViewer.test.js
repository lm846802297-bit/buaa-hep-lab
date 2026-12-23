import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

describe('ArxivPdfViewer SFC contract and safety', () => {
  const filePath = path.resolve(__dirname, 'ArxivPdfViewer.vue')
  const content = fs.readFileSync(filePath, 'utf8')

  it('parses and compiles script setup and template cleanly with core bindings', () => {
    const { descriptor, errors } = parse(content, { filename: 'ArxivPdfViewer.vue' })
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: 'test-arxivpdfviewer-vue' })
    const bindings = compiled.bindings || {}
    expect(bindings.paperId).toBeDefined()
    expect(bindings.initialPage).toBeDefined()
    expect(bindings.readInitialPdfTheme).toBeDefined()
    expect(bindings.pdfTheme).toBeDefined()
    expect(bindings.togglePdfTheme).toBeDefined()
    if (descriptor.template) {
      const tpl = compileTemplate({
        source: descriptor.template.content,
        filename: 'ArxivPdfViewer.vue',
        id: 'test-arxivpdfviewer-vue',
      })
      expect(tpl.errors).toEqual([])
    }
  })

  it('upholds component security invariants', () => {
    expect(content).not.toMatch(/href=["']javascript:/i)
    expect(content).not.toMatch(/target=["']_blank["'](?![^>]*noreferrer)/)
    expect(content).toContain('function readInitialPdfTheme()')
  })
})
