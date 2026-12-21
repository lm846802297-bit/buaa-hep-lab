import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  ARXIV_DISCOVERY_SAVED_KEY,
  batchSaveDiscoveryIds,
  clearSavedDiscoveryIds,
  loadSavedDiscoveryIds,
} from '../utils/arxivDiscoveryPresets'
import { PHOSPHOR_CORE_PATHS, PHOSPHOR_REGULAR_PATHS } from '../components/icons/phosphorPaths'
import { PHOSPHOR_EXTRA_PATHS } from '../components/icons/phosphorExtraPaths'

const ROOT = resolve(process.cwd(), '..')
const readText = (rel) => readFileSync(resolve(ROOT, rel), 'utf8')

function createMemoryStorage() {
  const map = new Map()
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  }
}

describe('Wave 60 arXiv reading-list batch workflow, papers LIKE escaping, and sub-100 KB bundle guards', () => {
  it('supports batch saving and clearing persisted arXiv discovery reading-list IDs', () => {
    const store = createMemoryStorage()
    const first = batchSaveDiscoveryIds([], ['arXiv:2602.04118v2', 'hep-ph/0501001', 'invalid-id', '2602.04118'], store)
    expect(first.addedCount).toBe(2)
    expect(first.ids).toEqual(['2602.04118', 'hep-ph/0501001'])
    expect(loadSavedDiscoveryIds(store)).toEqual(['2602.04118', 'hep-ph/0501001'])

    const dup = batchSaveDiscoveryIds(first.ids, ['2602.04118'], store)
    expect(dup.addedCount).toBe(0)
    expect(dup.ids).toEqual(['2602.04118', 'hep-ph/0501001'])

    const cleared = clearSavedDiscoveryIds(store)
    expect(cleared).toEqual([])
    expect(store.getItem(ARXIV_DISCOVERY_SAVED_KEY)).toBeNull()
  })

  it('wires batch reading-list save and clear actions into ArxivDiscoveryPanel and demo reset', () => {
    const panel = readText('frontend/src/components/ArxivDiscoveryPanel.vue')
    expect(panel).toContain('batchSaveDiscoveryIds')
    expect(panel).toContain('clearSavedDiscoveryIds')
    expect(panel).toContain('handleBatchSaveSelected')
    expect(panel).toContain('批量加入精读')
    expect(panel).toContain('handleClearSavedReadingList')
    expect(panel).toContain('清空精读')

    const demoAdapter = readText('frontend/src/mock/demoAdapter.js')
    expect(demoAdapter).toContain("localStorage.removeItem('laborbit_arxiv_discovery_saved_v1')")
  })

  it('escapes SQL LIKE wildcards with ESCAPE clause across DOI and seminar version lookups in papers.ts', () => {
    const papers = readText('frontend/functions/api/utils/papers.ts')
    expect(papers).toContain('function escapeLikePattern(value: string): string')
    expect(papers).toContain("source_url LIKE ? ESCAPE '\\\\'")
    expect(papers).toContain("arxiv_id LIKE ? ESCAPE '\\\\'")
    expect(papers).toContain('escapeLikePattern(doiClean)')
    expect(papers).toContain('escapeLikePattern(cleanId)')
  })

  it('lazy-loads navbarRuntime and deferred sub-view Phosphor icons out of the initial workbench bundle', () => {
    const navbar = readText('frontend/src/components/Navbar.vue')
    const mobileNav = readText('frontend/src/components/MobileNavBar.vue')
    const appIcon = readText('frontend/src/components/AppIcon.vue')

    expect(navbar).toContain("import('../utils/navbarRuntime')")
    expect(navbar).not.toMatch(/^import\s+\{\s*confirmAction\s*\}\s+from\s+['"]\.\.\/composables\/feedback['"]/m)
    expect(mobileNav).toContain("import('../utils/navbarRuntime')")
    expect(appIcon).toContain("import('./icons/phosphorExtraPaths')")
    expect(appIcon).toContain('PHOSPHOR_CORE_PATHS')
    expect(Object.keys(PHOSPHOR_CORE_PATHS).length + Object.keys(PHOSPHOR_EXTRA_PATHS).length).toBe(
      Object.keys(PHOSPHOR_REGULAR_PATHS).length,
    )
  })
})
