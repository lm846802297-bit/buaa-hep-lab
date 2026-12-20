import { afterEach, describe, expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createMemoryHistory, createRouter } from 'vue-router'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import PublicSearchModal from '../components/PublicSearchModal.vue'
import PublicPageChrome from '../components/PublicPageChrome.vue'
import ResearchTopicView from './ResearchTopicView.vue'
import { resetPublicLocaleForTest, usePublicLocale } from '../composables/usePublicLocale'

const stub = { render: () => h('div') }

async function renderWithRouter(Component, fullPath, routePath, props = {}) {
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
      { path: '/research/:topic', component: routePath.startsWith('/research') ? Component : stub, props: true },
    ],
  })
  await router.push(fullPath)
  await router.isReady()
  const app = createSSRApp({ render: () => h(Component, props) })
  app.use(router)
  return renderToString(app)
}

describe('Wave 19 search scopes/highlights, skip-link, slash shortcut, and topic pager', () => {
  afterEach(() => {
    resetPublicLocaleForTest()
  })

  it('renders category scope tabs and quick starter chips in PublicSearchModal in both ZH and EN', async () => {
    const { openPublicSearch, closePublicSearch, setLocale } = usePublicLocale()
    setLocale('zh')
    openPublicSearch()
    const htmlZh = await renderToString(createSSRApp({ render: () => h(PublicSearchModal) }))
    expect(htmlZh).toContain('role="tablist"')
    expect(htmlZh).toContain('class="search-scope-tab')
    expect(htmlZh).toContain('论文')
    expect(htmlZh).toContain('方向与路线')
    expect(htmlZh).toContain('class="search-quick-chip"')
    expect(htmlZh).toContain('相变引力波')

    setLocale('en')
    const htmlEn = await renderToString(createSSRApp({ render: () => h(PublicSearchModal) }))
    expect(htmlEn).toContain('Topics &amp; Guides')
    expect(htmlEn).toContain('Facilities &amp; Terms')
    expect(htmlEn).toContain('Dark Matter')
    expect(htmlEn).not.toMatch(/[\u4e00-\u9fff]/)
    closePublicSearch()
  })

  it('renders bilingual skip-to-main-content link in PublicPageChrome', async () => {
    const htmlZh = await renderWithRouter(PublicPageChrome, '/events', '/events', { active: 'events' })
    expect(htmlZh).toContain('class="subpage-skip-link"')
    expect(htmlZh).toContain('跳至正文内容')

    usePublicLocale().setLocale('en')
    const htmlEn = await renderWithRouter(PublicPageChrome, '/events', '/events', { active: 'events' })
    expect(htmlEn).toContain('Skip to main content')
  })

  it('renders Copy Topic Link and adjacent Previous/Next direction pager across ResearchTopicView routes', async () => {
    const htmlDark = await renderWithRouter(ResearchTopicView, '/research/dark', '/research/:topic', { topic: 'dark' })
    expect(htmlDark).toContain('copy-topic-link-btn')
    expect(htmlDark).toContain('复制专题链接')
    expect(htmlDark).toContain('class="topic-pager"')
    expect(htmlDark).toContain('href="/research/neutrino"')
    expect(htmlDark).not.toContain('上一研究方向')

    const htmlNeutrino = await renderWithRouter(ResearchTopicView, '/research/neutrino', '/research/:topic', { topic: 'neutrino' })
    expect(htmlNeutrino).toContain('href="/research/dark"')
    expect(htmlNeutrino).toContain('href="/research/collider"')

    usePublicLocale().setLocale('en')
    const htmlPrecisionEn = await renderWithRouter(ResearchTopicView, '/research/precision', '/research/:topic', { topic: 'precision' })
    expect(htmlPrecisionEn).toContain('Copy Topic Link')
    expect(htmlPrecisionEn).toContain('Previous Direction')
    expect(htmlPrecisionEn).toContain('href="/research/phase"')
  })

  it('wires slash shortcut with editable-element guard in App.vue', () => {
    const appSrc = readFileSync(resolve('src/App.vue'), 'utf8')
    expect(appSrc).toContain("event.key === '/'")
    expect(appSrc).toContain('isContentEditable')
  })
})
