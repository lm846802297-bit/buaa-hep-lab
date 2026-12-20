import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createMemoryHistory, createRouter } from 'vue-router'
import PublicationsView from './PublicationsView.vue'
import EventsView from './EventsView.vue'
import ToolsView from './ToolsView.vue'
import ResearchProjectGuideView from './ResearchProjectGuideView.vue'
import { researchProjectTracks } from '../content/researchProjectGuide'
import { publications } from '../content/lab'
import { resetPublicLocaleForTest } from '../composables/usePublicLocale'
import { hasQueryKeys, readQueryParam, replaceUrlPreservingState } from '../utils/publicRouteQuery'

const stub = { render: () => h('div') }

async function renderWithRoute(Component, path, routePath) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: stub },
      { path: '/publications', component: routePath === '/publications' ? Component : stub },
      { path: '/people', component: stub },
      { path: '/events', component: routePath === '/events' ? Component : stub },
      { path: '/tools', component: routePath === '/tools' ? Component : stub },
      { path: '/guide', component: routePath === '/guide' ? Component : stub },
      { path: '/join', component: stub },
      { path: '/research/:topic', component: stub },
      { path: '/learning/:topic?', component: stub },
      { path: '/hub', component: stub },
    ],
  })
  await router.push(path)
  await router.isReady()
  return renderToString(createSSRApp(Component).use(router))
}

describe('Public route query synchronization & link integrity (Wave 13)', () => {
  afterEach(() => {
    resetPublicLocaleForTest('zh')
    vi.unstubAllGlobals()
  })

  it('uses canonical ?category= query parameter in all /guide to /publications links', () => {
    for (const track of researchProjectTracks) {
      for (const stage of track.stages) {
        for (const link of stage.links || []) {
          if (link.to && link.to.startsWith('/publications?')) {
            expect(link.to).toContain('category=')
            expect(link.to).not.toContain('topic=')
          }
        }
      }
    }
  })

  it('applies ?category= and backwards-compatible ?topic= filters on /publications', async () => {
    const darkOnly = publications.find(p => p.categories.includes('dark') && !p.categories.includes('neutrino'))
    const neutrinoOnly = publications.find(p => p.categories.includes('neutrino') && !p.categories.includes('dark'))
    expect(darkOnly).toBeDefined()
    expect(neutrinoOnly).toBeDefined()

    const htmlCat = await renderWithRoute(PublicationsView, '/publications?category=neutrino', '/publications')
    const htmlAlias = await renderWithRoute(PublicationsView, '/publications?topic=dark', '/publications')
    expect(htmlCat).toMatch(/aria-pressed="true"[^>]*>中微子与新相互作用<\/button>/)
    expect(htmlCat).toContain(neutrinoOnly.id)
    expect(htmlCat).not.toContain(darkOnly.id)
    expect(htmlAlias).toMatch(/aria-pressed="true"[^>]*>暗物质与暗扇区<\/button>/)
    expect(htmlAlias).toContain(darkOnly.id)
    expect(htmlAlias).not.toContain(neutrinoOnly.id)
  })

  it('renders every /guide?track= research direction cleanly with finite sandbox values', async () => {
    for (const track of researchProjectTracks) {
      const html = await renderWithRoute(ResearchProjectGuideView, `/guide?track=${track.id}`, '/guide')
      expect(html).toContain(track.titleZh)
      expect(html).not.toContain('NaN')
      expect(html).not.toContain('undefined')
      expect(html).not.toContain('[object Object]')
    }
    const htmlNeutrino = await renderWithRoute(ResearchProjectGuideView, '/guide?track=neutrino-cevns-nsi', '/guide')
    expect(htmlNeutrino).toContain('74.55') // Q_W for Xe-131
    expect(htmlNeutrino).toContain('运动学允许')
    const htmlAxion = await renderWithRoute(ResearchProjectGuideView, '/guide?track=axion-uldm-precision', '/guide')
    expect(htmlAxion).toContain('2.418e+9') // Compton freq for 10 ueV
    expect(htmlAxion).toContain('5.691e+11') // f_a GeV
  })

  it('applies ?tab= query on /tools for deep-linked calculators', async () => {
    const htmlAxion = await renderWithRoute(ToolsView, '/tools?tab=axion#hep-calculator', '/tools')
    expect(htmlAxion).toMatch(/aria-selected="true"[^>]*>轴子 \/ 超轻暗物质<\/button>/)
    const htmlCevns = await renderWithRoute(ToolsView, '/tools?tab=cevns#hep-calculator', '/tools')
    expect(htmlCevns).toMatch(/aria-selected="true"[^>]*>CEνNS 与轻 Z′ 媒介<\/button>/)
  })

  it('applies ?q= query on /events and expands scope to all when scope is omitted', async () => {
    const html = await renderWithRoute(EventsView, '/events?q=ICHEP', '/events')
    expect(html).toContain('ICHEP')
  })

  it('preserves window.history.state in replaceUrlPreservingState and handles URLSearchParams/route.query', () => {
    expect(readQueryParam({ category: ['dark', 'phase'] }, 'category')).toBe('dark')
    expect(readQueryParam(new URLSearchParams('topic=collider'), 'topic')).toBe('collider')
    expect(hasQueryKeys({ tab: 'axion' })).toBe(true)
    expect(hasQueryKeys({})).toBe(false)

    const existingState = { back: '/', current: '/tools', position: 2 }
    const replaceSpy = vi.fn()
    vi.stubGlobal('window', {
      location: { pathname: '/tools', search: '', hash: '' },
      history: { state: existingState, replaceState: replaceSpy },
    })
    expect(replaceUrlPreservingState('/tools?tab=axion')).toBe(true)
    expect(replaceSpy).toHaveBeenCalledWith(existingState, '', '/tools?tab=axion')
    expect(replaceUrlPreservingState('/tools')).toBe(false)
  })
})
