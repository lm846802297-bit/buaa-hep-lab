import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { arxivFeedCsv, arxivFeedMarkdown, arxivFeedBibtex, arxivFeedRis } from '../utils/arxivExport'
import { BALLOON_SVG_PATH, NATIONAL_DAY_FLAGS, buildNationalDayBalloons } from '../utils/nationalDayAssets'
import { MID_AUTUMN_MOONCAKES } from '../utils/midAutumnAssets'

const repoRoot = path.resolve(__dirname, '../../..')
const read = (rel) => fs.readFileSync(path.join(repoRoot, rel), 'utf8')

describe('Wave 72: arXiv feed batch export, 100% backend control-char hardening, and Sub-81KB/Sub-95KB bundle splits', () => {
  it('Stage 1: exports arXiv feed papers to formula-safe UTF-8 BOM CSV, Markdown digest, BibTeX, and RIS', () => {
    const papers = [
      {
        id: 'p1',
        arxiv_id: '2602.12345v1',
        title: '=SUM(A1:A2) Dark Matter Portal',
        authors: 'Alice Smith, Bob Jones',
        primary_category: 'hep-ph',
        published_date: '2026-02-15',
        recommend_comment: '+cmd|calc!A0 Recommended for dark matter study',
        recommender_name: 'prof_z',
        visibility: 'public',
        pdf_url: 'https://arxiv.org/pdf/2602.12345.pdf',
      },
      {
        id: 'p2',
        arxiv_id: '2602.67890',
        title: 'Neutrino Mass Matrix',
        authors: ['Carol Lee'],
        primary_category: 'hep-ph',
        published_date: '2026-02-14',
        recommend_comment: 'Key benchmark paper',
        recommender_name: 'dr_x',
        visibility: 'direct',
      },
    ]

    const csv = arxivFeedCsv(papers)
    expect(csv.startsWith('\uFEFF')).toBe(true)
    expect(csv).toContain('\r\n')
    expect(csv).toContain("'=SUM(A1:A2) Dark Matter Portal")
    expect(csv).toContain("'+cmd|calc!A0 Recommended for dark matter study")
    expect(csv).toContain('https://arxiv.org/abs/2602.12345v1')
    expect(csv).toContain('定向推荐')

    const md = arxivFeedMarkdown(papers, { scopeLabel: 'hep-ph' })
    expect(md).toContain('# BUAA HEP 文献推荐摘要')
    expect(md).toContain('导出文献：2 篇 · 视图：hep-ph')
    expect(md).toContain('arXiv:2602.12345v1')
    expect(md).toContain('[PDF](https://arxiv.org/pdf/2602.12345.pdf)')
    expect(md).toContain('推荐人：prof_z')

    const bib = arxivFeedBibtex(papers)
    expect(bib).toContain('@misc{')
    expect(bib).toContain('2602.12345v1')

    const ris = arxivFeedRis(papers)
    expect(ris).toContain('TY  - ')
    expect(ris).toContain('ER  -')

    const feedView = read('frontend/src/views/ArxivFeedView.vue')
    expect(feedView).toContain("await import('../utils/arxivExport')")
    expect(feedView).toContain('arxiv-export-bar')
    expect(feedView).toContain('handleExportFeedBibtex')
    expect(feedView).toContain('handleExportFeedCsv')
    expect(feedView).toContain('handleCopyFeedMarkdown')
    expect(feedView).toContain('clearTimeout(feedExportCopyTimer)')
  })

  it('Stage 2: enforces CONTROL_CHAR_RE and MULTILINE_CONTROL_CHAR_RE across all remaining backend text routes', () => {
    for (const rel of [
      'frontend/functions/api/routes/arxiv.ts',
      'frontend/functions/api/routes/scheduleImports.ts',
      'frontend/functions/api/routes/zotero.ts',
      'frontend/functions/api/routes/library.ts',
    ]) {
      const src = read(rel)
      expect(src, `${rel} must define CONTROL_CHAR_RE`).toContain('CONTROL_CHAR_RE')
    }

    const arxivTs = read('frontend/functions/api/routes/arxiv.ts')
    expect(arxivTs).toContain('MULTILINE_CONTROL_CHAR_RE')
    expect(arxivTs).toContain('CONTROL_CHAR_RE.test(')
    expect(arxivTs).toContain('MULTILINE_CONTROL_CHAR_RE.test(')

    const importsTs = read('frontend/functions/api/routes/scheduleImports.ts')
    expect(importsTs).toContain('MULTILINE_CONTROL_CHAR_RE')
    expect(importsTs).toContain('CONTROL_CHAR_RE.test(')
    expect(importsTs).toContain('MULTILINE_CONTROL_CHAR_RE.test(')

    const zoteroTs = read('frontend/functions/api/routes/zotero.ts')
    expect(zoteroTs).toContain('MULTILINE_CONTROL_CHAR_RE')
    expect(zoteroTs).toContain('Zotero API Key 包含无效控制字符')

    const libraryTs = read('frontend/functions/api/routes/library.ts')
    expect(libraryTs).toContain('搜索关键词包含无效控制字符')
  })

  it('Stage 3: lazy-splits decorative hero vectors and holiday particle assets cleanly', () => {
    const hero = read('frontend/src/components/WorldlinePublicHomeHero.vue')
    expect(hero).toContain("import('./WorldlineBlueprintVectors.vue')")
    expect(hero).toContain('class="worldline-blueprint-layer"')
    expect(hero).toContain('class="worldline-blueprint-art"')

    const vectors = read('frontend/src/components/WorldlineBlueprintVectors.vue')
    expect(vectors).toContain('worldline-gear')
    expect(vectors).toContain('worldline-detector-plan')
    expect(vectors).toContain('worldline-map')
    expect(vectors).toContain('worldline-field-curves')

    const ndVue = read('frontend/src/components/NationalDayCelebration.vue')
    expect(ndVue).toContain("import('../utils/nationalDayAssets')")
    expect(BALLOON_SVG_PATH.length).toBeGreaterThan(1000)
    expect(NATIONAL_DAY_FLAGS).toHaveLength(9)
    expect(buildNationalDayBalloons(['#ef4444', '#f59e0b', '#f43f5e', '#38bdf8', '#fb923c', '#c084fc', '#eab308', '#34d399', '#dc2626', '#fb7185'])).toHaveLength(10)

    const maVue = read('frontend/src/components/MidAutumnMooncakes.vue')
    expect(maVue).toContain("import('../utils/midAutumnAssets')")
    expect(MID_AUTUMN_MOONCAKES).toHaveLength(11)
  })
})
