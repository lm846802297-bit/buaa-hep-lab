import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse, compileScript } from '@vue/compiler-sfc'
import { buildArxivBibtexCollection } from '../utils/arxivDiscoveryPresets'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '../..')

describe('Wave 48 discovery Zotero/BibTeX export, talks atomic delete, and HomeView async split guards', () => {
  it('exports multi-paper BibTeX collections and exposes /arxiv?scope=discover in command palette', () => {
    const bib = buildArxivBibtexCollection([
      {
        arxiv_id: '2604.01001',
        title: 'Axion Cosmology',
        authors: ['Alice Zhang'],
        published_date: '2026-04-01',
        primary_category: 'hep-ph',
      },
      {
        arxiv_id: '2604.01002',
        title: 'Higgs Trilinear Coupling',
        authors: ['Bob Li', 'Carol Wang'],
        published_date: '2026-04-02',
        primary_category: 'hep-ex',
      },
    ])
    expect(bib).toContain('2 entries')
    expect(bib).toContain('@article{Zhang:2026_2604_01001,')
    expect(bib).toContain('@article{Li:2026_2604_01002,')
    expect(buildArxivBibtexCollection([])).toBe('')

    const paletteSrc = fs.readFileSync(path.join(repoRoot, 'src/components/WorkspaceCommandPalette.vue'), 'utf8')
    expect(paletteSrc).toContain("id: 'nav-arxiv-discover'")
    expect(paletteSrc).toContain("to: '/arxiv?scope=discover'")
  })

  it('compiles ArxivDiscoveryPanel and ArxivFeedView with Zotero push wiring, batch .bib export, and modal race guards', () => {
    const panelSrc = fs.readFileSync(path.join(repoRoot, 'src/components/ArxivDiscoveryPanel.vue'), 'utf8')
    const panelCompiled = compileScript(parse(panelSrc).descriptor, { id: 'wave48-discovery-panel' })
    expect(panelCompiled.bindings?.handleExportAllBibtex).toBeDefined()
    expect(panelCompiled.bindings?.isZoteroPushed).toBeDefined()
    expect(panelSrc).toContain("'push-zotero'")
    expect(panelSrc).toContain('导出 .bib')
    expect(panelSrc).toContain('存入 Zotero')

    const feedSrc = fs.readFileSync(path.join(repoRoot, 'src/views/ArxivFeedView.vue'), 'utf8')
    compileScript(parse(feedSrc).descriptor, { id: 'wave48-arxiv-feed-view' })
    expect(feedSrc).toContain('@push-zotero="openZoteroPushModal"')
    expect(feedSrc).toContain(':pushed-zotero-keys="zoteroPushedKeys"')
    expect(feedSrc).toContain('let zoteroModalRequestId = 0')
    expect(feedSrc).toContain('if (reqId !== zoteroModalRequestId) return')
    expect(feedSrc).toContain('source_url: paper.source_url,')
  })

  it('guards WeakSet schedule_interests DDL and atomic DB.batch deletion in talks.ts', () => {
    const talksSrc = fs.readFileSync(path.join(repoRoot, 'functions/api/routes/talks.ts'), 'utf8')
    expect(talksSrc).toContain('ensuredTalkScheduleInterestsDbs = new WeakSet<D1Database>()')
    expect(talksSrc).toMatch(/await ensureTalkScheduleInterestsTable\(c\.env\.DB\);\s*await c\.env\.DB\.batch\(\[/)
  })

  it('lazy-loads PersonalAgenda, SeminarReminders, and NoticeMarquee in HomeView via defineAsyncComponent', () => {
    const hvSrc = fs.readFileSync(path.join(repoRoot, 'src/views/HomeView.vue'), 'utf8')
    compileScript(parse(hvSrc).descriptor, { id: 'wave48-home-view' })
    expect(hvSrc).not.toMatch(/^import\s+PersonalAgenda\s+from/m)
    expect(hvSrc).not.toMatch(/^import\s+SeminarReminders\s+from/m)
    expect(hvSrc).not.toMatch(/^import\s+NoticeMarquee\s+from/m)
    expect(hvSrc).toContain("defineAsyncComponent(() => import('../components/PersonalAgenda.vue'))")
    expect(hvSrc).toContain("defineAsyncComponent(() => import('../components/SeminarReminders.vue'))")
    expect(hvSrc).toContain("defineAsyncComponent(() => import('../components/NoticeMarquee.vue'))")

    const manifestPath = path.join(repoRoot, 'dist/.vite/manifest.json')
    if (fs.existsSync(manifestPath)) {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
      const hvEntry = manifest['src/views/HomeView.vue']
      if (hvEntry) {
        const staticImports = hvEntry.imports || []
        for (const comp of ['PersonalAgenda', 'SeminarReminders', 'NoticeMarquee']) {
          expect(staticImports.some((k) => k.includes(comp))).toBe(false)
        }
      }
    }
  })
})
