import { describe, expect, it } from 'vitest'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createMemoryHistory, createRouter } from 'vue-router'
import PublicHomeView from './PublicHomeView.vue'
import PublicationsView from './PublicationsView.vue'
import EventsView from './EventsView.vue'
import PeopleView from './PeopleView.vue'
import ToolsView from './ToolsView.vue'
import ResearchProjectGuideView from './ResearchProjectGuideView.vue'
import JoinUsView from './JoinUsView.vue'
import ResearchTopicView from './ResearchTopicView.vue'
import PublicSearchModal from '../components/PublicSearchModal.vue'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { usePublicLocale } from '../composables/usePublicLocale'

async function renderView(component, path = '/', props = {}) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: PublicHomeView },
      { path: '/publications', component: PublicationsView },
      { path: '/events', component: EventsView },
      { path: '/people', component: PeopleView },
      { path: '/tools', component: ToolsView },
      { path: '/guide', component: ResearchProjectGuideView },
      { path: '/join', component: JoinUsView },
      { path: '/research/:topic', component: ResearchTopicView, props: true },
      { path: '/learning/:slug(.*)*', component: { template: '<div />' } },
      { path: '/hub', component: { template: '<div />' } },
    ],
  })
  await router.push(path)
  await router.isReady()
  const app = createSSRApp(component, props)
  app.use(router)
  return renderToString(app)
}

describe('Wave 21 public accessibility, search UX, and reading polish', () => {
  it('renders id="main-heading" skip-link anchor and reading progress bar on all subpages', async () => {
    const cases = [
      [PublicationsView, '/publications', {}],
      [EventsView, '/events', {}],
      [PeopleView, '/people', {}],
      [ToolsView, '/tools', {}],
      [ResearchProjectGuideView, '/guide', {}],
      [JoinUsView, '/join', {}],
      [ResearchTopicView, '/research/dark', { topic: 'dark' }],
    ]
    for (const [comp, path, props] of cases) {
      const html = await renderView(comp, path, props)
      expect(html, `${path} should include id="main-heading"`).toContain('id="main-heading"')
      expect(html, `${path} should include subpage-read-progress`).toContain('subpage-read-progress')
    }
  })

  it('renders homepage skip link, explicit button types, and enriched footer links', async () => {
    const html = await renderView(PublicHomeView, '/')
    expect(html).not.toContain('worldline-skip-link')
    expect(html).toContain('href="#research"')
    expect(html).toContain('/buaa-hep-events.ics')
    expect(html).toContain('/events')
    expect(html).toContain('/people')
    const buttonTags = html.match(/<button\b[^>]*>/g) || []
    expect(buttonTags.length).toBeGreaterThan(10)
    for (const tag of buttonTags) {
      expect(tag, `Every homepage <button> should declare type=`).toMatch(/\btype="/)
    }
  })

  it('renders citation copy button alongside BibTeX copy on research topic pages without adding arxiv links', async () => {
    const html = await renderView(ResearchTopicView, '/research/dark', { topic: 'dark' })
    expect(html).toContain('citation-copy-btn')
    expect(html).toContain('bibtex-copy-btn')
    const pubBlock = html.match(/<div class="topic-publications"[^>]*>([\s\S]*?)<\/div>\s*(?:<!--|<details|<\/section)/)
    expect(pubBlock).toBeTruthy()
    const arxivLinks = pubBlock[1].match(/href="https:\/\/arxiv\.org\/abs\//g) || []
    expect(arxivLinks.length).toBeGreaterThanOrEqual(2)
    expect(arxivLinks.length).toBeLessThanOrEqual(4)
  })

  it('renders combobox ARIA attributes and listbox ID on PublicSearchModal', async () => {
    const { openPublicSearch, closePublicSearch } = usePublicLocale()
    openPublicSearch()
    try {
      const html = await renderView(PublicSearchModal, '/')
      expect(html).toContain('role="combobox"')
      expect(html).toContain('aria-controls="public-search-listbox"')
      expect(html).toContain('id="public-search-listbox"')
      expect(html).toContain('id="public-search-option-0"')
    } finally {
      closePublicSearch()
    }
  })

  it('keeps quiet-research workbench sidebar bottom account & logout buttons unclipped and non-jumping', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8')
    expect(css).toContain(':root[data-color-scheme="quiet-research"] .account-btn-duck .avatar-circle')
    expect(css).toContain(':root[data-color-scheme="quiet-research"] .account-btn-duck .text')
    expect(css).toMatch(/:root\[data-color-scheme="quiet-research"\] \.account-btn-duck \.text,[\s\S]*?position:\s*static;/)
    expect(css).toMatch(/:root\[data-color-scheme="quiet-research"\] \.logout-btn-duck \.text,[\s\S]*?position:\s*static;/)
    expect(css).toMatch(/:root\[data-color-scheme="quiet-research"\] \.forecast-sidebar\s*\{[\s\S]*?overflow-y:\s*auto;/)
  })
})
