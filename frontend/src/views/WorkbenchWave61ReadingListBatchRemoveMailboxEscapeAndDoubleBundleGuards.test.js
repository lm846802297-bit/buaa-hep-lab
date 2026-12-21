import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  ARXIV_DISCOVERY_SAVED_KEY,
  batchSaveDiscoveryIds,
  batchRemoveSavedDiscoveryIds,
  loadSavedDiscoveryIds,
} from '../utils/arxivDiscoveryPresets'
import { publications, featuredPublications as labFeatured, directions } from '../content/lab'
import { featuredPublications, totalPublicationsCount } from '../content/publicHomeData'

const readText = (rel) => readFileSync(resolve(__dirname, rel), 'utf8')

function createMemoryStorage() {
  const map = new Map()
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)) },
    removeItem: (k) => { map.delete(k) },
  }
}

describe('Wave 61: reading-list batch removal & export, mailbox ESCAPE/redaction, and dual public/workbench bundle splits', () => {
  it('supports batchRemoveSavedDiscoveryIds with normalization and exposes batch unsave + reading-list BibTeX export in ArxivDiscoveryPanel', () => {
    const store = createMemoryStorage()
    const saved = batchSaveDiscoveryIds([], ['arXiv:2602.04118v2', '2602.03901', '2602.03810'], store)
    expect(saved.addedCount).toBe(3)

    const removed = batchRemoveSavedDiscoveryIds(saved.ids, ['2602.04118', 'arXiv:2602.03810v1', '9999.00001'], store)
    expect(removed.removedCount).toBe(2)
    expect(removed.ids).toEqual(['2602.03901'])
    expect(loadSavedDiscoveryIds(store)).toEqual(['2602.03901'])
    expect(JSON.parse(store.getItem(ARXIV_DISCOVERY_SAVED_KEY))).toEqual(['2602.03901'])

    const noop = batchRemoveSavedDiscoveryIds(removed.ids, ['2602.04118'], store)
    expect(noop.removedCount).toBe(0)
    expect(noop.ids).toEqual(['2602.03901'])

    const panel = readText('../components/ArxivDiscoveryPanel.vue')
    expect(panel).toContain('batchRemoveSavedDiscoveryIds')
    expect(panel).toContain('handleBatchUnsaveSelected')
    expect(panel).toContain('批量移出精读')
    expect(panel).toContain('handleExportSavedBibtex')
    expect(panel).toContain('导出精读 .bib')
    expect(panel).toContain('arxiv-reading-list-')
  })

  it('escapes LIKE wildcards on notices & pending_schedule_imports in mailbox.ts and redacts raw IMAP/webScraper error strings', () => {
    const mb = readText('../../functions/api/routes/mailbox.ts')
    expect(mb).toContain("SELECT id FROM notices WHERE attachments LIKE ? ESCAPE '\\\\' OR content LIKE ? ESCAPE '\\\\'")
    expect(mb).toContain("SELECT id FROM pending_schedule_imports WHERE attachments LIKE ? ESCAPE '\\\\' OR poster_url = ?")
    expect(mb).toContain('function formatImapSafeError(')
    expect(mb).toContain("formatImapSafeError(err, 'IMAP 直连同步失败')")
    expect(mb).toContain("formatImapSafeError(err, 'IMAP 连接失败')")
    expect(mb).not.toContain('IMAP 直连同步失败: ${err.message')
    expect(mb).not.toContain('IMAP 连接失败: ${errMsg}')

    const ws = readText('../../functions/api/utils/webScraper.ts')
    expect(ws).toContain('isKnownPolicyMsg')
    expect(ws).not.toContain('抓取网页失败: ${err.message')
  })

  it('decouples PublicHomeView from the full 108-paper lab.js archive while keeping single-source-of-truth parity', () => {
    expect(totalPublicationsCount).toBe(publications.length)
    expect(featuredPublications).toBe(labFeatured)
    expect(featuredPublications).toEqual(publications.filter((p) => p.featured))
    const featIds = new Set(featuredPublications.map((p) => p.id))
    for (const dir of directions) {
      for (const refId of dir.references || []) {
        expect(featIds.has(refId), `Direction ${dir.id} reference ${refId} must be in featuredPublications`).toBe(true)
      }
    }

    const home = readText('./PublicHomeView.vue')
    expect(home).toContain("from '../content/publicHomeData'")
    expect(home).not.toMatch(/^import .*from ['"]\.\.\/content\/lab['"]/m)
    expect(home).toContain("from '../utils/publicationFilter'")
    expect(home).toContain("await import('../utils/publications')")

    const hero = readText('../components/WorldlinePublicHomeHero.vue')
    expect(hero).toContain("from '../content/labProfile'")
    expect(hero).not.toMatch(/^import .*from ['"]\.\.\/content\/lab['"]/m)
  })

  it('delegates HomeView dashboard mount, Navbar hover guide timers, and DemoModeBanner reset confirmation to lazy modules', () => {
    const hv = readText('./HomeView.vue')
    expect(hv).toContain("import('../utils/homeDashboardRuntime')")

    const nb = readText('../components/Navbar.vue')
    expect(nb).toContain('createNavbarGuideController')

    const dmb = readText('../components/DemoModeBanner.vue')
    expect(dmb).not.toMatch(/^import .*confirmAction.*from/m)
    expect(dmb).toContain("await import('../composables/feedback')")
  })
})
