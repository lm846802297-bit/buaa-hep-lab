import { afterEach, describe, expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { publications } from '../content/lab'
import { formatPhysicsTitleTokens } from '../utils/physicsTypography'
import { resetPublicLocaleForTest } from '../composables/usePublicLocale'
import PublicationsView from './PublicationsView.vue'

function createTestApp() {
  const app = createSSRApp(PublicationsView)
  app.component('router-link', {
    props: ['to'],
    setup: (props, { slots }) => () => h('a', { href: typeof props.to === 'string' ? props.to : '/' }, slots.default?.()),
  })
  return app
}

describe('PublicationsView standalone archive page', () => {
  afterEach(() => {
    resetPublicLocaleForTest('zh')
  })

  it('renders all verified publications, RSS link, and single main landmark in zh default', async () => {
    resetPublicLocaleForTest('zh')
    const html = await renderToString(createTestApp())
    const mains = [...html.matchAll(/<main\b[^>]*>/g)]
    expect(mains).toHaveLength(1)
    expect(html).toContain('代表论文与成果库')
    expect(html).toContain('/rss.xml')
    expect(html).toContain('全部成员 (108)')
    expect(html).toContain('王小平 (74)')
    expect(html).toContain('刘佳 (94)')
    expect(html).toContain('双方合作 (60)')
    expect(html).toContain('仅看代表成果 (29)')
    expect(html).toContain('紧凑目录')
    expect(html).toContain('Phys.Rev.D')
    const plainHtml = html.replace(/<[^>]+>/g, '')
    for (const paper of publications) {
      expect(html).toContain(paper.id)
      const renderedTitle = formatPhysicsTitleTokens(paper.title).map(seg => seg.text).join('')
      expect(plainHtml).toContain(renderedTitle)
    }
    expect(html).not.toContain('member@example.com')
    expect(html).not.toContain('/api/seminars')
  })

  it('switches UI copy to English cleanly when locale is en', async () => {
    resetPublicLocaleForTest('en')
    const html = await renderToString(createTestApp())
    expect(html).toContain('Publications &amp; Preprints')
    expect(html).toContain('Export Filtered (.bib)')
    expect(html).toContain('Featured Only (29)')
    expect(html).toContain('Compact')
  })
})
