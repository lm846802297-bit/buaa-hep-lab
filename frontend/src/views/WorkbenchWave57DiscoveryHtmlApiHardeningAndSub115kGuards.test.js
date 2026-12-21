import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'
import { buildArxivHtmlUrl, buildArxivIdsList } from '../utils/arxivDiscoveryPresets'
import { escapeLikePattern } from '../../functions/api/utils/params'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '../../..')

function readText(rel) {
  return fs.readFileSync(path.join(repoRoot, rel), 'utf8')
}

describe('Wave 57: Discovery HTML & batch copy, API LIKE/error hardening, and sub-115 KB workbench splits', () => {
  it('builds canonical arXiv HTML URLs and deduplicated arXiv ID lists, and wires them into ArxivDiscoveryPanel.vue', () => {
    expect(buildArxivHtmlUrl('arXiv:2602.04118v2')).toBe('https://arxiv.org/html/2602.04118')
    expect(buildArxivHtmlUrl('hep-ph/0501234v1')).toBe('https://arxiv.org/html/hep-ph/0501234')
    expect(buildArxivHtmlUrl('doi:10.1103/PhysRevD.100.015001')).toBe('')
    expect(buildArxivHtmlUrl('url:https://example.org')).toBe('')
    expect(buildArxivHtmlUrl('javascript:alert(1)')).toBe('')

    expect(buildArxivIdsList([
      { arxiv_id: 'arXiv:2602.04118v2' },
      { arxiv_id: '2602.04118' },
      { arxiv_id: 'doi:10.1000/test' },
      { arxiv_id: 'hep-ph/0501234v1' },
    ])).toBe('arXiv:2602.04118\narXiv:hep-ph/0501234')

    const src = readText('frontend/src/components/ArxivDiscoveryPanel.vue')
    const parsed = parse(src)
    expect(parsed.errors).toHaveLength(0)
    const compiled = compileScript(parsed.descriptor, { id: 'wave57-discovery' })
    expect(compiled.bindings?.handleCopySelectedArxivIds).toBeDefined()
    expect(compiled.bindings?.handleCopySelectedBibtex).toBeDefined()
    expect(compiled.bindings?.copiedSelectedIds).toBeDefined()
    expect(compiled.bindings?.copiedSelectedBibtex).toBeDefined()

    const tmpl = compileTemplate({
      source: parsed.descriptor.template.content,
      filename: 'ArxivDiscoveryPanel.vue',
      id: 'wave57-discovery',
    })
    expect(tmpl.errors).toHaveLength(0)

    expect(src).toContain('buildArxivHtmlUrl(paper.arxiv_id)')
    expect(src).toContain('复制选中 IDs')
    expect(src).toContain('复制选中 BibTeX')
    expect(src).toContain('clearTimeout(copiedSelectedIdsTimer)')
    expect(src).toContain('clearTimeout(copiedSelectedBibtexTimer)')
  })

  it('escapes LIKE patterns, bounds search/field lengths, chunks favorite deletes, and redacts raw error leaks across API routes', () => {
    expect(escapeLikePattern('100%_test\\path')).toBe('100\\%\\_test\\\\path')

    const resources = readText('frontend/functions/api/routes/resources.ts')
    expect(resources).toContain('MAX_RESOURCE_SEARCH_LENGTH = 200')
    expect(resources).toContain('escapeLikePattern(q)')
    expect(resources).toContain("ESCAPE '\\\\'")
    expect(resources).toContain('MAX_BOOK_TITLE_LENGTH = 300')

    const library = readText('frontend/functions/api/routes/library.ts')
    expect(library).toContain('MAX_LIBRARY_SEARCH_LENGTH = 200')
    expect(library).toContain('FAVORITE_DELETE_CHUNK_SIZE = 50')
    expect(library).toContain('escapeLikePattern(q)')
    expect(library).toContain("ESCAPE '\\\\'")

    const arxiv = readText('frontend/functions/api/routes/arxiv.ts')
    expect(arxiv).not.toContain('return c.json({ success: false, detail: err.message }, 500)')
    expect(arxiv).toContain("detail: '标记浏览状态失败，请稍后重试'")
    expect(arxiv).toContain("detail: '标记全部已读失败，请稍后重试'")

    const zotero = readText('frontend/functions/api/routes/zotero.ts')
    expect(zotero).not.toContain('${err.message')
    expect(zotero).toContain("detail: '连接 Zotero 官方服务超时或失败，请稍后重试'")
    expect(zotero).toContain("detail: '连接 Zotero 获取收藏夹失败，请稍后重试'")
    expect(zotero).toContain("detail: '向 Zotero 提交条目失败，请稍后重试'")
  })

  it('lazy-splits HomeBentoSlot1, HomeBentoDragOverlay, HomeFrontierSection, MobileProfileSheet, NoticeScanBannerPanel, holidays, and mailboxStream cleanly', () => {
    const home = readText('frontend/src/views/HomeView.vue')
    expect(home).toContain("defineAsyncComponent(() => import('../components/HomeBentoSlot1.vue'))")
    expect(home).toContain("defineAsyncComponent(() => import('../components/HomeBentoDragOverlay.vue'))")
    expect(home).toContain("defineAsyncComponent(() => import('../components/HomeFrontierSection.vue'))")
    expect(home).toContain("import('../utils/holidays')")
    expect(home).not.toMatch(/from\s+['"]\.\.\/utils\/holidays['"]/)
    expect(home).toContain('v-bind="widgetCommonProps"')

    const mobileHeader = readText('frontend/src/components/MobileHeader.vue')
    expect(mobileHeader).toContain("defineAsyncComponent(() => import('./MobileProfileSheet.vue'))")
    expect(mobileHeader).toMatch(/<MobileProfileSheet[\s\S]*?v-if="showMenu"/)

    const noticeBanner = readText('frontend/src/components/NoticeScanBanner.vue')
    expect(noticeBanner).toContain("defineAsyncComponent(() => import('./NoticeScanBannerPanel.vue'))")

    const client = readText('frontend/src/api/client.js')
    expect(client).toContain("import('./mailboxStream')")

    for (const rel of [
      'frontend/src/components/HomeBentoSlot1.vue',
      'frontend/src/components/HomeBentoDragOverlay.vue',
      'frontend/src/components/HomeFrontierSection.vue',
      'frontend/src/components/MobileProfileSheet.vue',
      'frontend/src/components/NoticeScanBannerPanel.vue',
    ]) {
      const sfc = readText(rel)
      const parsed = parse(sfc)
      expect(parsed.errors, `${rel} SFC parse errors`).toHaveLength(0)
      const script = compileScript(parsed.descriptor, { id: rel })
      const tmpl = compileTemplate({
        source: parsed.descriptor.template.content,
        filename: rel,
        id: rel,
        compilerOptions: { bindingMetadata: script.bindings },
      })
      expect(tmpl.errors, `${rel} template compile errors`).toHaveLength(0)
    }
  })
})
