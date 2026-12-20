import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { getFocusableElements, trapDialogTabKey } from './focusTrap'
import { publicPeople, publications } from '../content/lab'
import PeopleView from '../views/PeopleView.vue'
import ToolsView from '../views/ToolsView.vue'
import WorldlinePublicHomeHero from '../components/WorldlinePublicHomeHero.vue'
import QuietResearchPublicHomeHero from '../components/QuietResearchPublicHomeHero.vue'

function makeRouterLinkApp(Component) {
  const app = createSSRApp({ render: () => h(Component) })
  app.component('router-link', {
    props: ['to'],
    setup: (props, { slots }) => () => h('a', { href: typeof props.to === 'string' ? props.to : '/' }, slots.default?.()),
  })
  return app
}

describe('P1/P2/P3 site audit upgrades', () => {
  it('exposes /tools and /join links in public homepage hero navigation', async () => {
    for (const Hero of [WorldlinePublicHomeHero, QuietResearchPublicHomeHero]) {
      const html = await renderToString(makeRouterLinkApp(Hero))
      expect(html).toContain('href="/tools"')
      expect(html).toContain('href="/join"')
    }
  })

  it('renders verified INSPIRE-HEP and ORCID profile links on PeopleView', async () => {
    const html = await renderToString(makeRouterLinkApp(PeopleView))
    for (const person of publicPeople.filter(p => p.visibility === 'public')) {
      expect(person.orcid).toMatch(/^\d{4}-\d{4}-\d{4}-\d{3}[0-9X]$/)
      expect(person.inspire_url).toMatch(/^https:\/\/inspirehep\.net\/authors\/\d+$/)
      expect(html).toContain(person.inspire_url)
      expect(html).toContain(`https://orcid.org/${person.orcid}`)
    }
  })

  it('renders interactive checkboxes for the reproducibility checklist on ToolsView', async () => {
    const html = await renderToString(makeRouterLinkApp(ToolsView))
    expect(html).toContain('type="checkbox"')
    expect(html).toContain('0 / 8')
  })

  it('includes newly verified 2024-2026 INSPIRE-HEP group publications', () => {
    const ids = new Set(publications.map(p => p.id))
    for (const id of ['2611.35653', '2608.07995', '2607.28346', '2511.17321', '2504.20163', '2412.10724', '2306.08039']) {
      expect(ids.has(id)).toBe(true)
    }
  })

  it('traps Tab and Shift+Tab inside a modal container', () => {
    const focused = []
    const first = {
      getAttribute: () => null,
      hasAttribute: () => false,
      focus: () => focused.push('first'),
    }
    const last = {
      getAttribute: () => null,
      hasAttribute: () => false,
      focus: () => focused.push('last'),
    }
    const container = {
      querySelectorAll: () => [first, last],
      contains: el => el === first || el === last,
    }
    expect(getFocusableElements(container)).toHaveLength(2)
    let prevented = false
    const ev = { key: 'Tab', shiftKey: true, preventDefault: () => { prevented = true } }
    expect(trapDialogTabKey(ev, container)).toBe(true)
    expect(prevented).toBe(true)
    expect(focused).toEqual(['last'])
  })

  it('provides concise English summaries for all 108 verified publications and renders PDF links', () => {
    const pubView = readFileSync(resolve(__dirname, '../views/PublicationsView.vue'), 'utf-8')
    const homeView = readFileSync(resolve(__dirname, '../views/PublicHomeView.vue'), 'utf-8')
    expect(publications.every(p => typeof p.summaryEn === 'string' && p.summaryEn.trim().length >= 30)).toBe(true)
    expect(pubView).toContain('https://arxiv.org/pdf/${paper.id}')
    expect(homeView).toContain('https://arxiv.org/pdf/${paper.id}')
    expect(pubView).toContain('copyFilteredBibtex')
  })

  it('decouples KaTeX CSS from main.js and traps keyboard focus in HepUtilityDrawer', () => {
    const mainJs = readFileSync(resolve(__dirname, '../main.js'), 'utf-8')
    const latexJs = readFileSync(resolve(__dirname, './latex.js'), 'utf-8')
    const markdownJs = readFileSync(resolve(__dirname, './markdown.js'), 'utf-8')
    const drawerVue = readFileSync(resolve(__dirname, '../components/HepUtilityDrawer.vue'), 'utf-8')
    expect(mainJs).not.toContain('katex/dist/katex.min.css')
    expect(latexJs).toContain('katex/dist/katex.min.css')
    expect(markdownJs).toContain('katex/dist/katex.min.css')
    expect(drawerVue).toContain('trapDialogTabKey')
    expect(drawerVue).toContain('getFocusableElements')
  })

  it('exposes bilingual summaries, PDF/INSPIRE links on topic pages, and indexes calculator & summaryEn in global search', async () => {
    const topicView = readFileSync(resolve(__dirname, '../views/ResearchTopicView.vue'), 'utf-8')
    const toolsView = readFileSync(resolve(__dirname, '../views/ToolsView.vue'), 'utf-8')
    expect(topicView).toContain('paper.summaryEn')
    expect(topicView).toContain('https://arxiv.org/pdf/${paper.id}')
    expect(topicView).toContain('paper.inspire_url')
    expect(toolsView).toContain('id="hep-calculator"')
    expect(toolsView).not.toContain('var(--border)')

    const { searchPublicCorpus } = await import('./publicSearch')
    const calcHits = searchPublicCorpus('ctau', { locale: 'en' })
    expect(calcHits.some(item => item.to === '/tools#hep-calculator')).toBe(true)
    const orcidHits = searchPublicCorpus('0000-0002-2258-7741', { locale: 'en' })
    expect(orcidHits.some(item => item.to === '/people')).toBe(true)
  })
})
