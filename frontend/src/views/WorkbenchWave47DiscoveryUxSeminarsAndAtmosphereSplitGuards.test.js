import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse, compileScript } from '@vue/compiler-sfc'
import { buildArxivBibtex, DEFAULT_ARXIV_INTERESTS } from '../utils/arxivDiscoveryPresets'
import { parseArxivRssFeed } from '../../functions/api/utils/arxivDiscovery'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '../..')

describe('Wave 47 arXiv discovery UX, seminars/mailbox integrity, and ForecastAtmosphere split guards', () => {
  it('generates valid arXiv BibTeX entries and cleans multi-author CDATA RSS creators', () => {
    const bib = buildArxivBibtex({
      arxiv_id: 'arXiv:2604.01234v2',
      title: 'Dark Photon\nSearches at   HL-LHC',
      authors: ['Alice Zhang', 'Bob Li'],
      published_date: '2026-04-12',
      primary_category: 'hep-ph',
      source_url: 'https://arxiv.org/abs/2604.01234',
    })
    expect(bib).toContain('@article{Zhang:2026_2604_01234,')
    expect(bib).toContain('author        = {Alice Zhang and Bob Li},')
    expect(bib).toContain('title         = {{Dark Photon Searches at HL-LHC}},')
    expect(bib).toContain('eprint        = {2604.01234},')
    expect(bib).toContain('primaryClass  = {hep-ph},')
    expect(DEFAULT_ARXIV_INTERESTS.directions).toEqual(['dark_matter', 'collider_higgs'])

    const rssXml = `
      <rss><channel><item>
        <title>Axion dark matter bounds (arXiv:2604.09999v1 [hep-ph])</title>
        <link>https://arxiv.org/abs/2604.09999</link>
        <dc:creator><![CDATA[<a href="x">Alice Chen</a>, <a href="y">Bob Wang</a> and Carol Liu]]></dc:creator>
        <description>Abstract: Probing axion dark matter with haloscopes.</description>
        <category>hep-ph</category>
      </item></channel></rss>
    `
    const parsed = parseArxivRssFeed(rssXml, 'hep-ph')
    expect(parsed).toHaveLength(1)
    expect(parsed[0].authors).toEqual(['Alice Chen', 'Bob Wang', 'Carol Liu'])
  })

  it('compiles ArxivDiscoveryPanel with result search/sort/hideInFeed, BibTeX export, and cancel rollback', () => {
    const panelPath = path.join(repoRoot, 'src/components/ArxivDiscoveryPanel.vue')
    const src = fs.readFileSync(panelPath, 'utf8')
    const { descriptor } = parse(src)
    const compiled = compileScript(descriptor, { id: 'wave47-discovery-panel' })
    const bindings = compiled.bindings || {}

    expect(bindings.filteredItems).toBeDefined()
    expect(bindings.resultSearch).toBeDefined()
    expect(bindings.sortBy).toBeDefined()
    expect(bindings.hideInFeed).toBeDefined()
    expect(bindings.handleCopyBibtex).toBeDefined()
    expect(bindings.handleCancelConfig).toBeDefined()
    expect(bindings.toggleConfigPanel).toBeDefined()
    expect(bindings.handleResetDefaultDirections).toBeDefined()
    expect(src).toContain('仅看组内未收录')
    expect(src).toContain('复制 BibTeX')
    expect(src).toContain('恢复默认方向')
  })

  it('guards WeakSet DDL caches and atomic mutations in seminars.ts, mailbox.ts, and arxivDiscovery.ts', () => {
    const semSrc = fs.readFileSync(path.join(repoRoot, 'functions/api/routes/seminars.ts'), 'utf8')
    expect(semSrc).toContain('ensuredScheduleInterestsDbs = new WeakSet<D1Database>()')
    expect(semSrc).toContain('INSERT OR IGNORE INTO schedule_interests')
    expect(semSrc).toMatch(/await ensureInterestsTable\(c\.env\.DB\);\s*await c\.env\.DB\.batch\(\[/)

    const mbSrc = fs.readFileSync(path.join(repoRoot, 'functions/api/routes/mailbox.ts'), 'utf8')
    expect(mbSrc).toContain('mailboxTablesEnsuredDbs = new WeakSet<D1Database>()')

    const adSrc = fs.readFileSync(path.join(repoRoot, 'functions/api/utils/arxivDiscovery.ts'), 'utf8')
    expect(adSrc).toContain('max_results=60')
    expect(adSrc).toContain('isKeywordOnlyQuery')
  })

  it('lazy-loads galaxyBackgroundEngine and localBgStorage in ForecastAtmosphere without token self-cancellation', () => {
    const faPath = path.join(repoRoot, 'src/components/ForecastAtmosphere.vue')
    const faSrc = fs.readFileSync(faPath, 'utf8')
    const { descriptor } = parse(faSrc)
    compileScript(descriptor, { id: 'wave47-forecast-atmosphere' })

    expect(faSrc).not.toMatch(/^import\s+.*from\s+['"]\.\.\/utils\/localBgStorage['"]/m)
    expect(faSrc).not.toContain('const fragmentShader =')
    expect(faSrc).toContain("await import('../utils/localBgStorage')")
    expect(faSrc).toContain("await import('../utils/galaxyBackgroundEngine')")
    expect(faSrc).toMatch(/async function initGalaxy\(\)\s*\{\s*destroyGalaxy\(\)\s*const token = \+\+galaxyInitToken/)

    const manifestPath = path.join(repoRoot, 'dist/.vite/manifest.json')
    if (fs.existsSync(manifestPath)) {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
      const faEntry = manifest['src/components/ForecastAtmosphere.vue']
      if (faEntry) {
        const staticImports = faEntry.imports || []
        expect(staticImports.some((k) => k.includes('localBgStorage') || k.includes('galaxyBackgroundEngine'))).toBe(false)
      }
    }
  })
})
