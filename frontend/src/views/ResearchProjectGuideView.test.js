import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import ResearchProjectGuideView from './ResearchProjectGuideView.vue'
import { researchProjectTracks } from '../content/researchProjectGuide'
import { buildProjectReportMarkdown, computeGuideProgress } from '../utils/researchProjectGuide'
import { usePublicLocale } from '../composables/usePublicLocale'
import { publicI18n } from '../content/publicI18n'

function mountSsr() {
  const app = createSSRApp(ResearchProjectGuideView)
  app.component('router-link', {
    props: ['to'],
    setup: (props, { slots }) => () => h('a', { href: props.to }, slots.default?.()),
  })
  return renderToString(app)
}

describe('ResearchProjectGuideView (/guide) & interactive workflow engine', () => {
  it('defines five 6-stage HEP phenomenology tracks covering all five research directions with unique IDs and HTTPS primary URLs', () => {
    expect(researchProjectTracks).toHaveLength(5)
    const trackIds = new Set(researchProjectTracks.map(t => t.id))
    expect(trackIds.size).toBe(5)
    const directionIds = new Set(researchProjectTracks.map(t => t.directionId))
    expect(directionIds).toEqual(new Set(['dark', 'collider', 'phase', 'neutrino', 'precision']))

    for (const track of researchProjectTracks) {
      expect(track.stages).toHaveLength(6)
      const taskIds = new Set()
      for (const stage of track.stages) {
        expect(stage.tasks).toHaveLength(3)
        for (const task of stage.tasks) taskIds.add(task.id)
        for (const link of stage.links || []) {
          if (link.href) expect(new URL(link.href).protocol).toBe('https:')
        }
      }
      expect(taskIds.size).toBe(18)
    }
  })

  it('computes stage completion progress and exports reproducible Markdown dossiers in ZH and EN', () => {
    const dmTrack = researchProjectTracks[0]
    const checked = ['dm-01-t1', 'dm-01-t2', 'dm-01-t3', 'dm-04-t1']
    const prog = computeGuideProgress(dmTrack, checked)
    expect(prog.total).toBe(18)
    expect(prog.completed).toBe(4)
    expect(prog.percent).toBe(22)
    expect(prog.stageStats[0].isComplete).toBe(true)
    expect(prog.stageStats[3].completed).toBe(1)

    const mdZh = buildProjectReportMarkdown({
      track: dmTrack,
      checkedTaskIds: checked,
      stageNotes: { 'dm-04': 'Xe-131 v_min = 432 km/s < 776 km/s' },
      projectTitle: '非弹性暗物质靶核灵敏度评估',
      researcherName: '测试研究者',
      locale: 'zh',
      generatedDate: '2026-12-19',
    })
    expect(mdZh).toContain('# 非弹性暗物质靶核灵敏度评估')
    expect(mdZh).toContain('4 / 18 (22%)')
    expect(mdZh).toContain('Xe-131 v_min = 432 km/s < 776 km/s')
    expect(mdZh).toContain('8 项可复现检查清单')
    expect(mdZh).toContain('https://doi.org/10.1103/physrevd.33.1585')

    const mdEn = buildProjectReportMarkdown({
      track: researchProjectTracks[2],
      checkedTaskIds: ['gw-01-t1'],
      locale: 'en',
      generatedDate: '2026-12-19',
    })
    expect(mdEn).toContain('8-Point HEP Phenomenology Reproducibility Checklist')
    expect(mdEn).toContain('1 / 18 (6%)')

    const cevnsTrack = researchProjectTracks.find(t => t.id === 'neutrino-cevns-nsi')
    const axionTrack = researchProjectTracks.find(t => t.id === 'axion-uldm-precision')
    expect(cevnsTrack?.sandboxType).toBe('cevns')
    expect(axionTrack?.sandboxType).toBe('axion')
    const mdCevns = buildProjectReportMarkdown({
      track: cevnsTrack,
      checkedTaskIds: ['nu-01-t1', 'nu-04-t1'],
      locale: 'zh',
      generatedDate: '2026-12-19',
    })
    expect(mdCevns).toContain('2 / 18 (11%)')
    expect(mdCevns).toContain('中微子非标准相互作用与 CEνNS 唯象研究项目')
  })

  it('renders cleanly in SSR for both ZH and EN locales with embedded sandbox, 5 tracks, and verified anchor papers', async () => {
    const { setLocale } = usePublicLocale()
    setLocale('zh')
    const htmlZh = await mountSsr()
    expect(htmlZh).toContain('科研项目研究导航教学')
    expect(htmlZh).toContain('暗物质热退耦与非弹性直接探测实战项目')
    expect(htmlZh).toContain('对撞机新粒子与长寿命粒子（LLP）唯象搜寻项目')
    expect(htmlZh).toContain('早期宇宙一阶相变与随机引力波谱预测项目')
    expect(htmlZh).toContain('中微子非标准相互作用与 CEνNS 唯象研究项目')
    expect(htmlZh).toContain('轴子 / 超轻暗物质微波腔与量子精密探测项目')
    expect(htmlZh).toContain('LIVE OFFLINE VERIFICATION SANDBOX')
    expect(htmlZh).toContain('本方向课题组代表论文（可一键引用写入阶段 02 笔记）')

    setLocale('en')
    const htmlEn = await mountSsr()
    expect(htmlEn).toContain('Guided HEP Research Project Navigator')
    expect(htmlEn).toContain('Download Markdown Archive')
    expect(htmlEn).toContain('Dark Matter Freeze-Out &amp; Inelastic Direct-Detection Project')
    expect(htmlEn).toContain('Neutrino NSI &amp; CEνNS Phenomenology Project')
    expect(htmlEn).toContain('Axion &amp; Ultralight DM Haloscope &amp; Precision Sensing Project')
    expect(htmlEn).toContain('Verified Group Anchor Papers (One-Click Cite to Stage 02 Notes)')
    setLocale('zh')
  })
})

describe('publicI18n ZH/EN parity & nav.projectGuide', () => {
  function flattenKeys(obj, prefix = '') {
    return Object.entries(obj).flatMap(([k, v]) => {
      const next = prefix ? `${prefix}.${k}` : k
      return v && typeof v === 'object' && !Array.isArray(v) ? flattenKeys(v, next) : [next]
    })
  }

  it('keeps ZH and EN i18n key trees identical and defines nav.projectGuide in both locales', () => {
    const zhKeys = flattenKeys(publicI18n.zh).sort()
    const enKeys = flattenKeys(publicI18n.en).sort()
    expect(zhKeys).toEqual(enKeys)
    expect(publicI18n.zh.nav.projectGuide).toBe('科研导航')
    expect(publicI18n.en.nav.projectGuide).toBe('Project Guide')
  })
})
