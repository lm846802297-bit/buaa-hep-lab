import { describe, expect, it } from 'vitest'
import {
  GUIDE_STORAGE_KEY,
  normalizeGuideState,
  computeGuideProgress,
  buildProjectReportMarkdown,
} from './researchProjectGuide.js'

const SAMPLE_TRACK = {
  id: 'dark-matter',
  code: 'DM-01',
  titleZh: '暗物质唯象实战',
  titleEn: 'Dark Matter Phenomenology',
  deliverableZh: '复现报告',
  deliverableEn: 'Repro Dossier',
  stages: [
    {
      id: 'stage-1',
      number: 1,
      titleZh: '模型设定',
      titleEn: 'Model Setup',
      goalZh: '写出拉氏量',
      goalEn: 'Write Lagrangian',
      tasks: [
        { id: 't1', zh: '定义场内容', en: 'Define field content' },
        { id: 't2', zh: '核对规范不变性', en: 'Verify gauge invariance' },
      ],
      links: [
        { labelZh: 'PDG', labelEn: 'PDG', href: 'https://pdg.lbl.gov/' },
        { labelZh: '恶意链接', labelEn: 'Evil', href: 'javascript:alert(1)' },
        { labelZh: '控制符链接', labelEn: 'Ctrl', href: 'https://example.com/\nfoo' },
      ],
    },
  ],
}

describe('researchProjectGuide', () => {
  it('blocks prototype-polluting keys and scrubs control characters in normalizeGuideState', () => {
    expect(GUIDE_STORAGE_KEY).toBe('buaa_hep_project_guide_v1')

    const malicious = JSON.parse(
      '{"checkedByTrack":{"__proto__":["x"],"dark-matter":["t1","t1",""]},"notesByTrack":{"dark-matter":{"constructor":"bad","stage-1":"verified"}},"metaByTrack":{"prototype":{"projectTitle":"p"},"dark-matter":{"projectTitle":"My\\r\\n# Injected","researcherName":"Alice\\u0000"}}}',
    )
    const normalized = normalizeGuideState(malicious)
    expect(({}).polluted).toBeUndefined()
    expect(Object.keys(normalized.checkedByTrack)).toEqual(['dark-matter'])
    expect(normalized.checkedByTrack['dark-matter']).toEqual(['t1'])
    expect(Object.keys(normalized.notesByTrack['dark-matter'])).toEqual(['stage-1'])
    expect(normalized.metaByTrack['dark-matter']).toEqual({
      projectTitle: 'My # Injected',
      researcherName: 'Alice',
    })
  })

  it('computes progress and generates bilingual Markdown reports filtering unsafe URLs', () => {
    const progress = computeGuideProgress(SAMPLE_TRACK, ['t1'])
    expect(progress.completed).toBe(1)
    expect(progress.total).toBe(2)
    expect(progress.percent).toBe(50)
    expect(computeGuideProgress(null)).toEqual({ completed: 0, total: 0, percent: 0, stageStats: [] })

    const mdEn = buildProjectReportMarkdown({
      track: SAMPLE_TRACK,
      checkedTaskIds: ['t1'],
      stageNotes: { 'stage-1': 'Checked relic density' },
      projectTitle: 'Scalar Singlet\n# Forged',
      researcherName: 'Bob\tLee',
      locale: 'en',
      generatedDate: '2026-05-01',
    })
    expect(mdEn).toContain('# Scalar Singlet # Forged')
    expect(mdEn).toContain('(`/guide?track=dark-matter`)')
    expect(mdEn).toContain('- [x] Define field content')
    expect(mdEn).toContain('- [ ] Verify gauge invariance')
    expect(mdEn).toContain('https://pdg.lbl.gov/')
    expect(mdEn).not.toContain('javascript:')
    expect(mdEn).not.toContain('https://example.com/')

    const mdZh = buildProjectReportMarkdown({ track: SAMPLE_TRACK, locale: 'zh', generatedDate: '2026-05-01' })
    expect(mdZh).toContain('科研项目研究导航教学')
  })
})
