import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it } from 'vitest'
import ResearchTopicView from './ResearchTopicView.vue'
import LoginView from './LoginView.vue'
import { publications } from '../content/lab'
import { publicationBibtex, publicationRis } from '../utils/publications'
import { setPublicLocale } from '../composables/usePublicLocale'

async function renderView(component, path, props = {}) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/publications', component: { template: '<div />' } },
      { path: '/research/:topic', component: { template: '<div />' } },
      { path: '/login', component: { template: '<div />' } },
      { path: '/:pathMatch(.*)*', component: { template: '<div />' } },
    ],
  })
  await router.push(path)
  await router.isReady()
  const app = createSSRApp(component, props)
  app.use(router)
  return renderToString(app)
}

describe('Wave 24: Research topic bibliography exports & overlay/auth accessibility', () => {
  it('renders one-click topic BibTeX and RIS export actions in both ZH and EN while keeping arXiv link invariants', async () => {
    setPublicLocale('zh')
    const htmlZh = await renderView(ResearchTopicView, '/research/dark', { topic: 'dark' })
    expect(htmlZh).toContain('导出本方向 BibTeX')
    expect(htmlZh).toContain('导出本方向 RIS')
    expect(htmlZh).toContain('class="topic-export-btn"')

    const topicPubMatch = htmlZh.match(/<div class="topic-publications"[^>]*>([\s\S]*?)<details/)
    expect(topicPubMatch).toBeTruthy()
    const arxivLinks = topicPubMatch[1].match(/href="https:\/\/arxiv\.org\/abs\//g) || []
    expect(arxivLinks.length).toBeGreaterThanOrEqual(2)
    expect(arxivLinks.length).toBeLessThanOrEqual(4)

    setPublicLocale('en')
    const htmlEn = await renderView(ResearchTopicView, '/research/neutrino', { topic: 'neutrino' })
    expect(htmlEn).toContain('Export Topic BibTeX')
    expect(htmlEn).toContain('Export Topic RIS')
    setPublicLocale('zh')
  })

  it('produces valid BibTeX and RIS bibliographies for every dark-matter topic paper', () => {
    const darkPapers = publications.filter(p => (p.categories || [p.category]).includes('dark'))
    expect(darkPapers.length).toBeGreaterThanOrEqual(3)
    const bib = publicationBibtex(darkPapers)
    const ris = publicationRis(darkPapers)
    expect(bib).toContain('@article{')
    expect(bib).toContain(darkPapers[0].id)
    expect(ris).toContain('TY  - JOUR')
    expect(ris).toContain('ER  -')
  })

  it('renders LoginView with explicit button types and mode toggle aria-pressed state', async () => {
    const html = await renderView(LoginView, '/login')
    expect(html).toContain('type="submit"')
    expect(html).toContain('aria-pressed="true"')
    expect(html).toContain('aria-pressed="false"')
  })

  it('enforces explicit button type, focus-visible, reduced-motion, and print styles across Wave 24 overlays and auth views', () => {
    const fullTargets = [
      'src/views/LoginView.vue',
      'src/components/HepUtilityDrawer.vue',
      'src/components/WorkspaceCommandPalette.vue',
      'src/components/DemoModeBanner.vue',
      'src/components/PublicSearchModal.vue',
    ]
    for (const rel of fullTargets) {
      const src = readFileSync(resolve(process.cwd(), rel), 'utf-8')
      expect(src, `${rel} focus-visible`).toContain(':focus-visible')
      expect(src, `${rel} prefers-reduced-motion`).toContain('prefers-reduced-motion: reduce')
      expect(src, `${rel} @media print`).toContain('@media print')
    }

    const dialogTargets = [
      'src/components/BaseDialog.vue',
      'src/components/FeedbackHost.vue',
      'src/components/DemoModeBanner.vue',
      'src/components/HepUtilityDrawer.vue',
      'src/components/WorkspaceCommandPalette.vue',
      'src/views/LoginView.vue',
    ]
    for (const rel of dialogTargets) {
      const src = readFileSync(resolve(process.cwd(), rel), 'utf-8')
      expect(src, `${rel} @media print`).toContain('@media print')
      expect(src, `${rel} focus-visible`).toContain(':focus-visible')
      const templateMatch = src.match(/<template>([\s\S]*?)<\/template>/)
      expect(templateMatch).toBeTruthy()
      const buttonTags = templateMatch[1].match(/<button\b[^>]*>/g) || []
      for (const tag of buttonTags) {
        expect(tag, `${rel} button missing explicit type: ${tag}`).toMatch(/\btype="(button|submit|reset)"/)
      }
    }
  })
})
