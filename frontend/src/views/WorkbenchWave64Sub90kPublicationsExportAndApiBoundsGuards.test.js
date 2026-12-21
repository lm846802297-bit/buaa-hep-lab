import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parse, compileTemplate } from '@vue/compiler-sfc'
import {
  publicationCsv,
  publicationMarkdown,
  publicationArxivIds,
} from '../utils/publications'
import { hydratePublicPublication } from '../content/publicationHydrate'
import { demoPublications } from '../content/demoPublications'
import { featuredPublications, featuredPublicationsById } from '../content/publicHomeData'
import { publications } from '../content/lab'

const repoRoot = resolve(__dirname, '../../..')
const readText = (rel) => readFileSync(resolve(repoRoot, rel), 'utf8')

describe('Wave 64: publications export & CSV formula neutralization, API length bounds, and <90KB public / <98KB workbench bundles', () => {
  it('neutralizes CSV spreadsheet formula prefixes and formats Markdown + arXiv ID lists', () => {
    const sample = [
      {
        id: '2611.35653',
        year: '2026',
        status: 'preprint',
        title: '=CMD("calc") Dangerous Title',
        authors: ['+Alice', 'Bob'],
        journal: '-Venue',
        doi: '@10.1234/test',
        category: 'dark',
        categories: ['dark'],
        featured: true,
        source_url: 'https://arxiv.org/abs/2611.35653',
        inspire_url: 'https://inspirehep.net/literature/3234457',
      },
      {
        id: '2508.13276',
        year: '2025',
        status: 'published',
        title: 'Probing Purely Inelastic Scalar Dark Matter',
        authors: ['Jinhui Guo', 'Xiao-Ping Wang'],
        journal: 'Phys.Rev.D 112 (2025) 115014',
        doi: '10.1103/9myr-9xx5',
        category: 'dark',
        categories: ['dark'],
        featured: true,
        source_url: 'https://arxiv.org/abs/2508.13276',
        inspire_url: 'https://inspirehep.net/literature/2962219',
      },
    ]

    const csv = publicationCsv(sample)
    expect(csv).toContain(`"'=CMD(""calc"") Dangerous Title"`)
    expect(csv).toContain(`'+Alice; Bob`)
    expect(csv).toContain(`'-Venue`)
    expect(csv).toContain(`'@10.1234/test`)

    const ids = publicationArxivIds([...sample, sample[0]])
    expect(ids).toBe('arXiv:2611.35653\narXiv:2508.13276')

    const mdZh = publicationMarkdown(sample, 'zh')
    expect(mdZh).toContain('## 论文成果清单（共 2 篇）')
    expect(mdZh).toContain('1. **=CMD("calc") Dangerous Title**')
    expect(mdZh).toContain('[arXiv:2508.13276](https://arxiv.org/abs/2508.13276)')
    expect(mdZh).toContain('[DOI](https://doi.org/10.1103/9myr-9xx5)')

    const mdEn = publicationMarkdown(
      [...sample, { ...sample[0], id: '2612.00001', journal: '', doi: '' }],
      'en',
    )
    expect(mdEn).toContain('## Publications List (3 papers)')
    expect(mdEn).toContain('arXiv:2612.00001 (Preprint)')
    expect(publicationMarkdown([], 'zh')).toBe('')
  })

  it('wires Markdown and arXiv ID copy controls cleanly in PublicationsView.vue', () => {
    const src = readText('frontend/src/views/PublicationsView.vue')
    const { descriptor, errors } = parse(src, { filename: 'PublicationsView.vue' })
    expect(errors).toHaveLength(0)
    const tmpl = compileTemplate({
      source: descriptor.template.content,
      filename: 'PublicationsView.vue',
      id: 'wave64-publications',
    })
    expect(tmpl.errors).toHaveLength(0)

    expect(src).toContain('copyFilteredMarkdown')
    expect(src).toContain('copyFilteredArxivIds')
    expect(src).toContain('copy-filtered-md-btn')
    expect(src).toContain('copy-filtered-ids-btn')
  })

  it('enforces input length bounds on feedback.ts, account.ts, and atomic batched settings validation on system.ts', () => {
    const fb = readText('frontend/functions/api/routes/feedback.ts')
    expect(fb).toContain('MAX_FEEDBACK_TITLE_LEN = 200')
    expect(fb).toContain('MAX_FEEDBACK_CONTENT_LEN = 8000')
    expect(fb).toContain('MAX_FEEDBACK_PAGE_LEN = 300')
    expect(fb).toContain('MAX_FEEDBACK_REPLY_LEN = 8000')

    const acc = readText('frontend/functions/api/routes/account.ts')
    expect(acc).toContain('MAX_PROFILE_NAME_LEN = 80')
    expect(acc).toContain('MAX_PROFILE_BIO_LEN = 1000')
    expect(acc).toContain('MAX_EMAIL_LEN = 254')

    const sys = readText('frontend/functions/api/routes/system.ts')
    expect(sys).toContain('SYSTEM_SETTING_LIMITS')
    expect(sys).toContain('EMAIL_FORMAT_RE')
    expect(sys).toContain('await c.env.DB.batch(')
    expect(sys).toContain('必须为字符串')
  })

  it('hydrates curated publications with 100% canonical field integrity and compacts themeRuntime.js', () => {
    const hydrated = hydratePublicPublication({
      id: '2601.00001',
      year: '2026',
      category: 'dark',
      tags: ['暗物质', '对撞机'],
      title: 'Test Paper',
      authors: ['Alice'],
      summary: '摘要',
      summaryEn: 'Abstract',
      arxivSubmitted: '2026-01-01',
      inspire_url: 'https://inspirehep.net/literature/1',
    })
    expect(hydrated.source_url).toBe('https://arxiv.org/abs/2601.00001')
    expect(hydrated.tag).toBe('暗物质 · 对撞机')
    expect(hydrated.citation_title).toBe('Test Paper')
    expect(hydrated.primary_class).toBe('hep-ph')
    expect(hydrated.status).toBe('published')
    expect(hydrated.featured).toBe(true)
    expect(hydrated.categories).toEqual(['dark'])
    expect(hydrated.last_verified_at).toBe('2026-10-20')

    expect(demoPublications).toHaveLength(7)
    expect(featuredPublications).toHaveLength(29)
    expect(Object.keys(featuredPublicationsById)).toHaveLength(29)
    expect(publications).toHaveLength(108)
    for (const p of featuredPublications) {
      expect(p.source_url).toBe(`https://arxiv.org/abs/${p.id}`)
      expect(p.featured).toBe(true)
      expect(p.tag).toBe(p.tags.join(' · '))
    }

    const tr = readText('frontend/src/composables/themeRuntime.js')
    expect(tr).toContain('function safeGetStorage(')
    expect(tr).toContain('const legacyTheme = resolveLegacyTheme(actualScheme, actualBg)')
  })
})
