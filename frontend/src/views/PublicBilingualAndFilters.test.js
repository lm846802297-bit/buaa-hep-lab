import { describe, expect, it, afterEach } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createMemoryHistory, createRouter } from 'vue-router'
import { hepEvents, hepEventSources } from '../content/hepEvents'
import { localizeHepEventEn, localizeHepSourceEn } from '../content/hepEventsEn'
import { researchTopicResources } from '../content/researchTopicDetails'
import { resourceCategoryLabelsEn } from '../content/publicI18n'
import { setPublicLocale } from '../composables/usePublicLocale'
import { usePublicHeroVisual } from '../composables/usePublicHeroVisual'
import PublicPageChrome from '../components/PublicPageChrome.vue'
import EventsView from './EventsView.vue'

const CJK_RE = /[\u4e00-\u9fff]/

function makeRouter(initialPath = '/events') {
  const stub = { template: '<div />' }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: stub },
      { path: '/publications', component: stub },
      { path: '/people', component: stub },
      { path: '/events', component: stub },
      { path: '/tools', component: stub },
      { path: '/guide', component: stub },
      { path: '/join', component: stub },
      { path: '/hub', component: stub },
      { path: '/research/:id', component: stub },
    ],
  })
  return router.push(initialPath).then(() => router.isReady()).then(() => router)
}

describe('Wave 15 bilingual parity, domestic event filter & nav a11y', () => {
  afterEach(() => {
    setPublicLocale('zh')
  })

  it('translates every curated HEP event and source to English with zero CJK leaks', () => {
    for (const src of hepEventSources) {
      const en = localizeHepSourceEn(src)
      expect(CJK_RE.test(en.label), `Untranslated source: ${src.url} -> ${en.label}`).toBe(false)
    }
    for (const ev of hepEvents) {
      const en = localizeHepEventEn(ev)
      for (const field of ['name', 'city', 'speaker', 'platform', 'fundingNote']) {
        if (en[field]) {
          expect(CJK_RE.test(en[field]), `Untranslated ${field} on ${ev.id}: ${en[field]}`).toBe(false)
        }
      }
      for (const topic of en.topics || []) {
        expect(CJK_RE.test(topic), `Untranslated topic on ${ev.id}: ${topic}`).toBe(false)
      }
    }
  })

  it('provides synchronous English labels for all researchTopicResources categories', () => {
    for (const res of researchTopicResources) {
      const label = resourceCategoryLabelsEn[res.category]
      expect(label, `Missing EN category label for ${res.category}`).toBeTruthy()
      expect(CJK_RE.test(label)).toBe(false)
    }
  })

  it('localizes hero visual credit, alt, and note when locale switches to English', () => {
    setPublicLocale('zh')
    const { activeHeroVisual } = usePublicHeroVisual()
    expect(activeHeroVisual.value.photoCredit).toContain('粒子加速器蓝图概念插画')

    setPublicLocale('en')
    expect(CJK_RE.test(activeHeroVisual.value.photoCredit)).toBe(false)
    expect(CJK_RE.test(activeHeroVisual.value.alt)).toBe(false)
    expect(CJK_RE.test(activeHeroVisual.value.photoNote)).toBe(false)
  })

  it('matches mainland and hmt events when /events filters region=domestic', async () => {
    const router = await makeRouter('/events?scope=all&region=domestic')
    const app = createSSRApp({ render: () => h(EventsView) })
    app.use(router)
    const html = await renderToString(app)
    const domesticCount = hepEvents.filter(e => e.region === 'mainland' || e.region === 'hmt').length
    expect(domesticCount).toBeGreaterThan(20)
    expect(html).toContain(`${domesticCount} / ${hepEvents.length}`)
  })

  it('marks the active public navigation link with aria-current="page"', async () => {
    const router = await makeRouter('/guide')
    const app = createSSRApp({ render: () => h(PublicPageChrome, { active: 'guide' }) })
    app.use(router)
    const html = await renderToString(app)
    expect(html).toMatch(/<a\b[^>]*aria-current="page"[^>]*href="\/guide"|<a\b[^>]*href="\/guide"[^>]*aria-current="page"/)
    expect((html.match(/aria-current="page"/g) || []).length).toBe(1)
  })
})
