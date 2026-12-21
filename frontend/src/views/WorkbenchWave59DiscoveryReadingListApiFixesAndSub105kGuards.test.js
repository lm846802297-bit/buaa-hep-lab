import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'
import {
  ARXIV_DISCOVERY_SAVED_KEY,
  loadSavedDiscoveryIds,
  saveSavedDiscoveryIds,
  toggleSavedDiscoveryId,
} from '../utils/arxivDiscoveryPresets'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '../../..')
const readText = (rel) => fs.readFileSync(path.join(repoRoot, rel), 'utf8')

function createMemoryStorage() {
  const map = new Map()
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)) },
    removeItem: (k) => { map.delete(k) },
  }
}

describe('Wave 59: discovery reading list & single-paper RIS copy, mailbox/arxiv API fixes, and sub-105 KB workbench bundle guards', () => {
  it('persists, normalizes, deduplicates, and toggles saved discovery reading-list IDs safely', () => {
    const store = createMemoryStorage()
    expect(loadSavedDiscoveryIds(store)).toEqual([])

    const r1 = toggleSavedDiscoveryId([], 'arXiv:2602.04118v2', store)
    expect(r1.saved).toBe(true)
    expect(r1.ids).toEqual(['2602.04118'])
    expect(JSON.parse(store.getItem(ARXIV_DISCOVERY_SAVED_KEY))).toEqual(['2602.04118'])

    const r2 = toggleSavedDiscoveryId(r1.ids, 'hep-ph/0601001v1', store)
    expect(r2.saved).toBe(true)
    expect(r2.ids).toEqual(['hep-ph/0601001', '2602.04118'])

    const bad = toggleSavedDiscoveryId(r2.ids, 'javascript:alert(1)', store)
    expect(bad.saved).toBe(false)
    expect(bad.ids).toEqual(['hep-ph/0601001', '2602.04118'])

    const r3 = toggleSavedDiscoveryId(r2.ids, '2602.04118', store)
    expect(r3.saved).toBe(false)
    expect(r3.ids).toEqual(['hep-ph/0601001'])

    saveSavedDiscoveryIds(['2602.04118v1', '2602.04118', 'invalid-id', '2602.04082'], store)
    expect(loadSavedDiscoveryIds(store)).toEqual(['2602.04118', '2602.04082'])
  })

  it('wires reading-list toggle, saved-only filter, single-paper RIS copy, and unmount timer cleanup in ArxivDiscoveryPanel', () => {
    const src = readText('frontend/src/components/ArxivDiscoveryPanel.vue')
    const parsed = parse(src)
    expect(parsed.errors).toHaveLength(0)
    const script = compileScript(parsed.descriptor, { id: 'ArxivDiscoveryPanel.vue' })
    const tmpl = compileTemplate({
      source: parsed.descriptor.template.content,
      filename: 'ArxivDiscoveryPanel.vue',
      id: 'ArxivDiscoveryPanel.vue',
      compilerOptions: { bindingMetadata: script.bindings },
    })
    expect(tmpl.errors).toHaveLength(0)

    expect(src).toContain('savedOnlyFilter')
    expect(src).toContain('toggleSavePaper')
    expect(src).toContain('handleCopyRis')
    expect(src).toContain('稍后精读')
    expect(src).toContain('复制 RIS')
    const unmountSection = src.slice(src.indexOf('onBeforeUnmount(() => {'))
    expect(unmountSection).toContain('clearTimeout(copiedRisTimer)')
  })

  it('returns HTTP 500 on mailbox DELETE /emails/:id errors and redacts raw upstream messages in mailbox/arxiv routes', () => {
    const mb = readText('frontend/functions/api/routes/mailbox.ts')
    const delStart = mb.indexOf("app.delete('/emails/:id'")
    const delEnd = mb.indexOf('const smtpTablesEnsuredDbs')
    const delBlock = mb.slice(delStart, delEnd)
    expect(delBlock).toContain("return c.json({ detail: '删除邮件失败，请稍后重试' }, 500);")

    expect(mb).not.toContain('连接测试异常: ${errMsg}')
    expect(mb).not.toContain('连接邮箱拉取附件失败: ${imapErr.message')
    expect(mb).toContain("detail: '连接邮箱拉取附件失败，请检查邮箱配置或稍后重试'")

    const ax = readText('frontend/functions/api/routes/arxiv.ts')
    expect(ax).not.toContain('批量抓取 arXiv 文献失败: ${e.message}')
    expect(ax).not.toContain('抓取 arXiv 文献失败: ${e.message}')
    expect(ax).not.toContain('抓取 DOI 元数据失败: ${e.message}')

    const nb = readText('frontend/src/components/Navbar.vue')
    expect(nb).toContain('let noticeRefreshTimer = null')
    expect(nb).toContain('clearTimeout(noticeRefreshTimer)')
  })

  it('lazy-loads presence, unread helpers, demoSeed, theme setters, and HomeView interactive helpers cleanly', () => {
    const ws = readText('frontend/src/components/WorkspaceSession.vue')
    expect(ws).not.toMatch(/^import .*usePresence/m)
    expect(ws).toContain("import('../composables/usePresence')")

    const nb = readText('frontend/src/components/Navbar.vue')
    expect(nb).not.toMatch(/^import .*noticeUnread/m)
    expect(nb).not.toMatch(/^import .*arxivUnread/m)
    expect(nb).not.toMatch(/^import .*resourceUnread/m)

    const mnb = readText('frontend/src/components/MobileNavBar.vue')
    expect(mnb).not.toMatch(/^import .*arxivUnread/m)
    expect(mnb).not.toMatch(/^import .*resourceUnread/m)

    const tr = readText('frontend/src/composables/themeRuntime.js')
    expect(tr).not.toContain('export function setBgVideoPaused')
    expect(tr).not.toContain('export function setGlassStyle')

    const da = readText('frontend/src/mock/demoAdapter.js')
    expect(da).toContain("import('./demoSeed')")

    const hv = readText('frontend/src/views/HomeView.vue')
    expect(hv).not.toMatch(/^import .*arxivUnread/m)
    expect(hv).toContain("import('../utils/homeWeekDragRuntime')")
    expect(hv).toContain("import('../utils/homeLiquidGlass')")
    expect(hv).toContain("import('../utils/homeBentoEditHelper')")
  })

  it('defers api/client behind dynamic imports across workbench boot components and composables', () => {
    for (const rel of [
      'frontend/src/components/UserAvatar.vue',
      'frontend/src/components/MobileHeader.vue',
      'frontend/src/components/Navbar.vue',
      'frontend/src/composables/useSiteConfig.js',
      'frontend/src/views/HomeView.vue',
    ]) {
      const src = readText(rel)
      expect(src).not.toMatch(/^import\s+[^\n]*from\s+['"]\.\.\/api\/client['"]/m)
      expect(src).toContain("import('../api/client')")
    }
  })
})
