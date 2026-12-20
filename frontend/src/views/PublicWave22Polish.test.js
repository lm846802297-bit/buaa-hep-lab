import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { resetPublicLocaleForTest } from '../composables/usePublicLocale'
import PublicHomeView from './PublicHomeView.vue'
import PublicationsView from './PublicationsView.vue'

function renderView(Component, props = {}) {
  const app = createSSRApp(Component, props)
  app.component('router-link', {
    props: ['to'],
    setup: (linkProps, { slots }) => () =>
      h('a', { href: typeof linkProps.to === 'string' ? linkProps.to : '/' }, slots.default?.()),
  })
  return renderToString(app)
}

describe('Wave 22 UX, print, focus, and navigation polish', () => {
  afterEach(() => {
    resetPublicLocaleForTest('zh')
  })

  it('prevents mobile menu focus-stealing in PublicPageChrome and WorldlinePublicHomeHero', () => {
    const chrome = readFileSync(resolve(process.cwd(), 'src/components/PublicPageChrome.vue'), 'utf8')
    expect(chrome).toContain('if (restoreFocus === true)')
    expect(chrome).not.toMatch(/@click="closeMenu"/)

    const hero = readFileSync(resolve(process.cwd(), 'src/components/WorldlinePublicHomeHero.vue'), 'utf8')
    expect(hero).toContain('if (restoreFocus === true)')
  })

  it('renders homepage reading progress bar and back-to-top control', async () => {
    resetPublicLocaleForTest('zh')
    const html = await renderView(PublicHomeView)
    expect(html).toContain('home-read-progress')
    expect(html).toContain('home-back-top')
    expect(html).toContain('返回顶部')

    resetPublicLocaleForTest('en')
    const htmlEn = await renderView(PublicHomeView)
    expect(htmlEn).toContain('Back to top')
  })

  it('provides collapsible inline BibTeX preview and clean print stylesheet on PublicationsView', async () => {
    resetPublicLocaleForTest('zh')
    const html = await renderView(PublicationsView)
    expect(html).toContain('bibtex-preview-btn')
    expect(html).toContain('预览 BibTeX')
    expect(html).toContain('aria-expanded="false"')

    resetPublicLocaleForTest('en')
    const htmlEn = await renderView(PublicationsView)
    expect(htmlEn).toContain('Preview BibTeX')

    const src = readFileSync(resolve(process.cwd(), 'src/views/PublicationsView.vue'), 'utf8')
    expect(src).toContain('.archive-controls')
    expect(src).not.toContain('.filters-panel')
    expect(src).toContain('.publications-page button:focus-visible')
  })

  it('ensures workbench logout button explicit type and focus-visible styling', () => {
    const navbar = readFileSync(resolve(process.cwd(), 'src/components/Navbar.vue'), 'utf8')
    expect(navbar).toMatch(/<button\s+type="button"\s+class="logout-btn-duck"/)
    expect(navbar).toContain('.account-btn-duck:focus-visible')
    expect(navbar).toContain('.logout-btn-duck:focus-visible')
  })

  it('keeps print and prefers-reduced-motion coverage across guide, learning, and section nav', () => {
    const guide = readFileSync(resolve(process.cwd(), 'src/views/ResearchProjectGuideView.vue'), 'utf8')
    expect(guide).toContain('@media (prefers-reduced-motion: reduce)')
    expect(guide).toContain('.guide-page button:focus-visible')

    const learning = readFileSync(resolve(process.cwd(), 'src/views/LearningView.vue'), 'utf8')
    expect(learning).toContain('@media print')
    expect(learning).toContain('@media (prefers-reduced-motion: reduce)')
    expect(learning).toContain('.learning-shell button:focus-visible')

    const sectionNav = readFileSync(resolve(process.cwd(), 'src/components/PublicSectionNav.vue'), 'utf8')
    expect(sectionNav).toContain('@media print')
  })
})
