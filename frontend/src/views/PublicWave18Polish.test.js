import { afterEach, describe, expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createMemoryHistory, createRouter } from 'vue-router'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import EventsView from './EventsView.vue'
import ResearchProjectGuideView from './ResearchProjectGuideView.vue'
import ToolsView from './ToolsView.vue'
import PeopleView from './PeopleView.vue'
import JoinUsView from './JoinUsView.vue'
import { resetPublicLocaleForTest, usePublicLocale } from '../composables/usePublicLocale'

const stub = { render: () => h('div') }

async function renderWithRoute(Component, fullPath, routePath, props = {}) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: stub },
      { path: '/publications', component: stub },
      { path: '/people', component: routePath === '/people' ? Component : stub },
      { path: '/events', component: routePath === '/events' ? Component : stub },
      { path: '/tools', component: routePath === '/tools' ? Component : stub },
      { path: '/guide', component: routePath === '/guide' ? Component : stub },
      { path: '/join', component: routePath === '/join' ? Component : stub },
      { path: '/hub', component: stub },
      { path: '/learning/:topic?', component: stub },
      { path: '/research/:topic', component: stub, props: true },
    ],
  })
  await router.push(fullPath)
  await router.isReady()
  const app = createSSRApp({ render: () => h(Component, props) })
  app.use(router)
  return renderToString(app)
}

describe('Wave 18 Events, Guide, Tools, People & JoinUs UX polish', () => {
  afterEach(() => {
    resetPublicLocaleForTest()
  })

  it('renders Google Calendar links, interactive topic chips, localized deadlines, aria-pressed, and active filter chips on EventsView', async () => {
    const htmlAll = await renderWithRoute(EventsView, '/events?scope=all', '/events')
    expect(htmlAll).toContain('https://calendar.google.com/calendar/render?')
    expect(htmlAll).toContain('+ Google 日历 ↗')
    expect(htmlAll).toContain('class="topic-chip-btn"')
    expect(htmlAll).toContain('aria-pressed="true"')
    expect(htmlAll).toContain('active-filter-bar')
    expect(htmlAll).not.toContain('(abstract)')
    expect(htmlAll).not.toContain('(registration)')
    expect(htmlAll).not.toContain('(application)')
    expect(htmlAll).toMatch(/摘要投稿|注册|申请/)

    const htmlFiltered = await renderWithRoute(EventsView, '/events?scope=all&region=domestic&q=dark', '/events')
    const chipCount = (htmlFiltered.match(/class="active-filter-chip"/g) || []).length
    expect(chipCount).toBe(3)

    usePublicLocale().setLocale('en')
    const htmlEn = await renderWithRoute(EventsView, '/events?scope=all', '/events')
    expect(htmlEn).toContain('+ Google Calendar ↗')
    expect(htmlEn).toMatch(/\(Abstract\)|\(Registration\)|\(Application\)/)
  })

  it('localizes Guide sandbox aria-labels, adds Copy Track Link, and wires tablist keyboard navigation', async () => {
    const htmlColliderZh = await renderWithRoute(ResearchProjectGuideView, '/guide?track=collider-llp-search', '/guide')
    expect(htmlColliderZh).toContain('复制路线链接')
    expect(htmlColliderZh).toContain('aria-label="洛伦兹助推因子 gamma"')
    expect(htmlColliderZh).not.toContain('aria-label="Boost gamma"')

    const htmlAxionZh = await renderWithRoute(ResearchProjectGuideView, '/guide?track=axion-uldm-precision', '/guide')
    expect(htmlAxionZh).toContain('aria-label="局域暗物质密度"')
    expect(htmlAxionZh).not.toContain('aria-label="Local DM density"')

    usePublicLocale().setLocale('en')
    const htmlCevnsEn = await renderWithRoute(ResearchProjectGuideView, '/guide?track=neutrino-cevns-nsi', '/guide')
    expect(htmlCevnsEn).toContain('Copy Track Link')
    expect(htmlCevnsEn).toContain('aria-label="Z-prime mass MeV"')

    const guideSrc = readFileSync(resolve('src/views/ResearchProjectGuideView.vue'), 'utf8')
    expect(guideSrc).toContain('onTrackTabKeydown')
    expect(guideSrc).toContain("event.key === 'ArrowRight'")
  })

  it('renders Copy Summary and Copy Link actions on ToolsView in both locales', async () => {
    const htmlZh = await renderWithRoute(ToolsView, '/tools?tab=axion', '/tools')
    expect(htmlZh).toContain('复制当前计算摘要')
    expect(htmlZh).toContain('复制工具链接')

    usePublicLocale().setLocale('en')
    const htmlEn = await renderWithRoute(ToolsView, '/tools?tab=collider', '/tools')
    expect(htmlEn).toContain('Copy Summary')
    expect(htmlEn).toContain('Copy Link')
  })

  it('adds Copy ORCID button on PeopleView while strictly preserving external anchor link counts inside .person-card', async () => {
    const htmlZh = await renderWithRoute(PeopleView, '/people', '/people')
    expect((htmlZh.match(/class="copy-orcid-btn"/g) || []).length).toBe(2)
    expect(htmlZh).toContain('复制 ORCID')

    // Preserve Playwright invariant: 2 person cards, 6 https:// links inside .person-card (2 official + 2 INSPIRE + 2 ORCID)
    const cards = htmlZh.split('<article class="person-card"').slice(1)
    expect(cards.length).toBe(2)
    const httpsLinks = cards.flatMap(card => card.match(/<a\b[^>]*href="https:\/\/[^"]+"/g) || [])
    expect(httpsLinks.length).toBe(6)
    expect(httpsLinks.filter(l => l.includes('inspirehep.net/authors/')).length).toBe(2)
    expect(httpsLinks.filter(l => l.includes('orcid.org/')).length).toBe(2)
  })

  it('renders bilingual inquiry email template button in JoinUsView without fabricating private email addresses', async () => {
    const htmlZh = await renderWithRoute(JoinUsView, '/join', '/join')
    expect(htmlZh).toContain('复制学术联系邮件模板')
    expect(htmlZh).not.toMatch(/mailto:/i)

    usePublicLocale().setLocale('en')
    const htmlEn = await renderWithRoute(JoinUsView, '/join', '/join')
    expect(htmlEn).toContain('Copy Inquiry Email Template')
  })
})
