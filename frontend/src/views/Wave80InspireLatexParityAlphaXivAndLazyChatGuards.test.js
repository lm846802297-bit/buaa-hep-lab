import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createMemoryHistory, createRouter } from 'vue-router'
import { arxivFeedInspireLatexEu } from '../utils/arxivExport'
import { setPublicLocale } from '../composables/usePublicLocale'
import ResearchTopicView from './ResearchTopicView.vue'

function readSrc(rel) {
  return readFileSync(resolve(process.cwd(), 'src', rel), 'utf-8')
}

async function renderTopic(slug, locale) {
  setPublicLocale(locale)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/research/:topic', component: ResearchTopicView, props: true },
      { path: '/publications', component: { template: '<div />' } },
      { path: '/people', component: { template: '<div />' } },
      { path: '/events', component: { template: '<div />' } },
      { path: '/tools', component: { template: '<div />' } },
      { path: '/learning', component: { template: '<div />' } },
      { path: '/guide', component: { template: '<div />' } },
      { path: '/join', component: { template: '<div />' } },
      { path: '/', component: { template: '<div />' } },
    ],
  })
  await router.push(`/research/${slug}`)
  await router.isReady()
  const app = createSSRApp(ResearchTopicView, { topic: slug })
  app.use(router)
  return renderToString(app)
}

describe('Wave 80: Platform-wide INSPIRE-HEP LaTeX (EU) & alphaXiv parity + lazy PaperChatBox', () => {
  it('exports INSPIRE-HEP LaTeX (EU) references from arxivFeedInspireLatexEu', () => {
    expect(arxivFeedInspireLatexEu([])).toBe('')
    const tex = arxivFeedInspireLatexEu([
      {
        arxiv_id: '2505.01234',
        title: 'Electroweak Phase Transition Precision',
        authors: ['A. Author', 'B. Collaborator'],
        published_date: '2025-05-01',
        primary_category: 'hep-ph',
      },
    ])
    expect(tex).toContain('\\bibitem{')
    expect(tex).toContain('arXiv:2505.01234')
    expect(tex).toContain('hep-ph')
  })

  it('wires INSPIRE LaTeX (EU) export, per-paper alphaXiv link, and lazy PaperChatBox in ArxivFeedView', () => {
    const src = readSrc('views/ArxivFeedView.vue')
    expect(src).not.toContain("import PaperChatBox from '../components/PaperChatBox.vue'")
    expect(src).toContain("const PaperChatBox = defineAsyncComponent(() => import('../components/PaperChatBox.vue'))")
    expect(src).toContain('handleExportFeedInspireLatex')
    expect(src).toContain('导出 LaTeX (EU)')
    expect(src).toContain('paperAlphaXivUrl(paper)')
    expect(src).toContain('https://www.alphaxiv.org/abs/')
  })

  it('renders bilingual INSPIRE LaTeX (EU) export, Copy LaTeX, and alphaXiv links on ResearchTopicView with zero CJK leaks in EN', async () => {
    const htmlZh = await renderTopic('dark', 'zh')
    expect(htmlZh).toContain('导出 LaTeX (EU)')
    expect(htmlZh).toContain('复制 LaTeX')
    expect(htmlZh).toContain('alphaXiv ↗')
    expect(htmlZh).toContain('https://www.alphaxiv.org/abs/')

    const htmlEn = await renderTopic('dark', 'en')
    expect(htmlEn).toContain('Export LaTeX (EU)')
    expect(htmlEn).toContain('Copy LaTeX')
    expect(htmlEn).toContain('alphaXiv ↗')
    expect(htmlEn).toContain('https://www.alphaxiv.org/abs/')
    expect(htmlEn).not.toContain('导出 LaTeX (EU)')
    expect(htmlEn).not.toContain('复制 LaTeX')

    setPublicLocale('zh')
  })
})
