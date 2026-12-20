import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import ToolsView from './ToolsView.vue'
import { usePublicLocale } from '../composables/usePublicLocale'

function mountSsr() {
  const app = createSSRApp(ToolsView)
  app.component('router-link', {
    props: ['to'],
    setup: (props, { slots }) => () => h('a', { href: props.to }, slots.default?.()),
  })
  return renderToString(app)
}

describe('ToolsView (/tools)', () => {
  it('renders curated HEP tools and 8-item reproducibility checklist in ZH and EN', async () => {
    const { setLocale } = usePublicLocale()
    setLocale('zh')
    const htmlZh = await mountSsr()
    expect(htmlZh).toContain('高能物理工具与可复现研究清单')
    expect(htmlZh).toContain('MadGraph5_aMC@NLO')
    expect(htmlZh).toContain('FeynCalc')
    expect(htmlZh).toContain('checklist-item')
    expect(htmlZh).toContain('高能物理自然单位换算与 arXiv 速查')
    expect(htmlZh).toContain('Higgs (125.1 GeV)')
    expect(htmlZh).toContain('运动学与暗物质反冲')
    expect(htmlZh).toContain('相变引力波峰频')
    expect(htmlZh).toContain('对撞机显著性 Z_A')
    expect(htmlZh).toContain('CEνNS 与轻 Z′ 媒介')
    expect(htmlZh).toContain('轴子 / 超轻暗物质')

    setLocale('en')
    const htmlEn = await mountSsr()
    expect(htmlEn).toContain('HEP Toolkits &amp; Reproducible Research Checklist')
    expect(htmlEn).toContain('Copy Markdown Checklist')
    expect(htmlEn).toContain('Interactive HEP Natural Units &amp; arXiv Lookup')
    expect(htmlEn).toContain('Kinematics &amp; DM Recoil')
    expect(htmlEn).toContain('Phase-Transition GW')
    expect(htmlEn).toContain('Collider Significance')
    expect(htmlEn).toContain('CEνNS &amp; Light Z′')
    expect(htmlEn).toContain('Axion / Ultralight DM')
    setLocale('zh')
  })
})
