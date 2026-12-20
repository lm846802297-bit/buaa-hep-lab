import { afterEach, describe, expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createMemoryHistory, createRouter } from 'vue-router'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import PublicationsView from './PublicationsView.vue'
import ToolsView from './ToolsView.vue'
import ResearchTopicView from './ResearchTopicView.vue'
import { resetPublicLocaleForTest, usePublicLocale } from '../composables/usePublicLocale'

const stub = { render: () => h('div') }

async function renderWithRoute(Component, fullPath, routePath, props = {}) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: stub },
      { path: '/publications', component: routePath === '/publications' ? Component : stub },
      { path: '/people', component: stub },
      { path: '/events', component: stub },
      { path: '/tools', component: routePath === '/tools' ? Component : stub },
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

describe('Wave 17 public polish, CSV export, multi-token tools & bilingual SSR', () => {
  afterEach(() => {
    resetPublicLocaleForTest()
  })

  it('renders CSV export button and active filter chips on filtered PublicationsView', async () => {
    const htmlAll = await renderWithRoute(PublicationsView, '/publications', '/publications')
    expect(htmlAll).toContain('导出 CSV (.csv)')
    expect(htmlAll).not.toContain('active-filter-bar')

    const htmlFiltered = await renderWithRoute(PublicationsView, '/publications?category=dark&year=2025&q=axion', '/publications')
    expect(htmlFiltered).toContain('active-filter-bar')
    const chipMatches = htmlFiltered.match(/class="active-filter-chip"/g) || []
    expect(chipMatches.length).toBe(3)
    expect(htmlFiltered).toContain('清除全部')
  })

  it('renders English CSV label and active filter chips in EN mode', async () => {
    usePublicLocale().setLocale('en')
    const html = await renderWithRoute(PublicationsView, '/publications?category=neutrino&featured=1', '/publications')
    expect(html).toContain('Download CSV (.csv)')
    expect(html).toContain('Clear all')
    expect((html.match(/class="active-filter-chip"/g) || []).length).toBe(2)
  })

  it('supports multi-token ?q= and ?cat= URL filtering and localized unit aria-labels on ToolsView', async () => {
    const htmlFull = await renderWithRoute(ToolsView, '/tools', '/tools')
    const allCards = (htmlFull.match(/class="tool-card"/g) || []).length
    expect(allCards).toBeGreaterThan(15)
    expect(htmlFull).toContain('aria-label="能量单位"')
    expect(htmlFull).toContain('aria-label="衰变宽度单位"')
    expect(htmlFull).toContain('aria-label="散射截面单位"')

    const htmlMulti = await renderWithRoute(ToolsView, '/tools?q=hep%20inspire', '/tools')
    const filteredCards = (htmlMulti.match(/class="tool-card"/g) || []).length
    expect(filteredCards).toBeGreaterThan(0)
    expect(filteredCards).toBeLessThan(allCards)
    expect(htmlMulti.toLowerCase()).toContain('inspire')
  })

  it('localizes ResearchTopicView resource category badges and synchronous EN headings with zero CJK leaks', async () => {
    usePublicLocale().setLocale('en')
    const html = await renderWithRoute(ResearchTopicView, '/research/dark', '/research/:topic', { topic: 'dark' })
    const catMatches = [...html.matchAll(/<span class="resource-category"[^>]*>([^<]+)<\/span>/g)].map(m => m[1].trim())
    expect(catMatches.length).toBeGreaterThan(0)
    for (const cat of catMatches) {
      expect(cat).not.toMatch(/[\u4e00-\u9fff]/)
    }
    expect(html).toContain('Conceptual schematic of a dark matter halo')
  })

  it('wires Escape dismissal in PublicPageChrome and PublicSectionNav and syncPublicHeadMeta in ResearchTopicView', () => {
    const chromeSrc = readFileSync(resolve('src/components/PublicPageChrome.vue'), 'utf8')
    const snavSrc = readFileSync(resolve('src/components/PublicSectionNav.vue'), 'utf8')
    const topicSrc = readFileSync(resolve('src/views/ResearchTopicView.vue'), 'utf8')
    expect(chromeSrc).toContain("event.key === 'Escape'")
    expect(chromeSrc).toContain('pointerdown')
    expect(snavSrc).toContain("event.key === 'Escape'")
    expect(snavSrc).toContain('pointerdown')
    expect(topicSrc).toContain('syncPublicHeadMeta({')
  })
})
