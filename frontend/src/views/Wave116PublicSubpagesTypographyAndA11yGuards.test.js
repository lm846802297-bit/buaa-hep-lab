import { describe, expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createMemoryHistory, createRouter } from 'vue-router'
import { formatPhysicsTitleTokens } from '../utils/physicsTypography'
import { publications, publicationCategories } from '../content/lab'
import PublicationsView from './PublicationsView.vue'
import ResearchTopicView from './ResearchTopicView.vue'
import PublicationStatsCharts from '../components/PublicationStatsCharts.vue'

const stub = { render: () => h('div') }

function stripSsrComments(html) {
  return html.replace(/<!--[\s\S]*?-->/g, '')
}

async function renderView(Component, path, routePath = path, props = {}) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: stub },
      { path: '/publications', component: routePath === '/publications' ? Component : stub },
      { path: '/people', component: stub },
      { path: '/events', component: stub },
      { path: '/tools', component: stub },
      { path: '/guide', component: stub },
      { path: '/join', component: stub },
      { path: '/hub', component: stub },
      { path: '/research/:topic', component: routePath.startsWith('/research') ? Component : stub, props: true },
    ],
  })
  await router.push(path)
  await router.isReady()
  const app = createSSRApp({ render: () => h(Component, props) })
  app.use(router)
  return stripSsrComments(await renderToString(app))
}

describe('Wave 116 public subpages physics typography, SVG a11y hygiene, and hero diagram LCP', () => {
  it('tokenizes physics subscripts and superscripts safely without touching normal prose', () => {
    expect(formatPhysicsTitleTokens('An Axial U_A(1)_{Lμ−Lτ}: UV Completion')).toEqual([
      { tag: 'span', text: 'An Axial U' },
      { tag: 'sub', text: 'A' },
      { tag: 'span', text: '(1)' },
      { tag: 'sub', text: 'Lμ−Lτ' },
      { tag: 'span', text: ': UV Completion' },
    ])
    expect(formatPhysicsTitleTokens('Revisiting Z′_eμ and (g-2)_μ bounds')).toEqual([
      { tag: 'span', text: 'Revisiting Z′' },
      { tag: 'sub', text: 'eμ' },
      { tag: 'span', text: ' and (g-2)' },
      { tag: 'sub', text: 'μ' },
      { tag: 'span', text: ' bounds' },
    ])
    expect(formatPhysicsTitleTokens('snake_case_identifier remains plain')).toEqual([
      { tag: 'span', text: 'snake_case_identifier remains plain' },
    ])
  })

  it('marks every decorative bar SVG in PublicationStatsCharts and PublicationsView as aria-hidden', async () => {
    const chartHtml = stripSsrComments(await renderToString(createSSRApp({
      render: () => h(PublicationStatsCharts, {
        publications,
        categories: publicationCategories,
        selectedYear: 'all',
        selectedCategory: 'all',
        activeQuery: '',
      }),
    })))
    const chartSvgs = chartHtml.match(/<svg\b[^>]*>/g) || []
    expect(chartSvgs.length).toBeGreaterThan(0)
    expect(chartSvgs.every(tag => tag.includes('aria-hidden="true"'))).toBe(true)

    const pubHtml = await renderView(PublicationsView, '/publications')
    const pubSvgs = pubHtml.match(/<svg\b[^>]*>/g) || []
    const unlabelled = pubSvgs.filter(tag => !tag.includes('aria-hidden="true"') && !tag.includes('aria-label=') && !tag.includes('role="img"'))
    expect(unlabelled).toEqual([])
  })

  it('renders formatted physics subscripts on /publications with zero raw TeX brace leaks', async () => {
    const html = await renderView(PublicationsView, '/publications')
    expect(html).toMatch(/U<sub\b[^>]*>A<\/sub>\(1\)<sub\b[^>]*>Lμ−Lτ<\/sub>/)
    expect(html).toMatch(/Z′<sub\b[^>]*>eμ<\/sub>/)
    expect(html).toMatch(/\(g-2\)<sub\b[^>]*>μ<\/sub>/)
    expect(html).not.toContain('U_A(1)_{')
  })

  it('renders formatted physics subscripts and eager high-priority hero diagrams across /research/*', async () => {
    for (const topic of ['dark', 'neutrino', 'collider']) {
      const html = await renderView(ResearchTopicView, `/research/${topic}`, '/research/:topic', { topic })
      expect(html).toContain('loading="eager"')
      expect(html).toContain('fetchpriority="high"')
      expect(html).not.toContain('_{')
      if (topic === 'neutrino' || topic === 'collider') {
        expect(html).toMatch(/U<sub\b[^>]*>A<\/sub>\(1\)<sub\b[^>]*>Lμ−Lτ<\/sub>/)
      }
    }
  })
})
