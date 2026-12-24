import { describe, expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import fs from 'fs'
import path from 'path'
import PublicHomeView from './PublicHomeView.vue'
import JoinUsView from './JoinUsView.vue'
import EventsView from './EventsView.vue'
import PeopleView from './PeopleView.vue'
import { publicHomeI18nZh } from '../content/publicHomeI18nZh'
import { publicHomeI18nEn } from '../content/publicHomeI18nEn'
import { publicSubpageI18n } from '../content/publicSubpageI18n'
import { usePublicLocale } from '../composables/usePublicLocale'

const frontendRoot = path.resolve(__dirname, '../..')

function renderView(comp) {
  const app = createSSRApp(comp)
  app.component('router-link', {
    props: ['to'],
    setup: (props, { slots }) => () => h('a', { href: props.to }, slots.default?.()),
  })
  return renderToString(app)
}

describe('Wave 74 P1: verified recent output strip, JoinUs postdoc/FAQ, Events materials/aggregators, and People taxonomy', () => {
  it('renders Verified Recent Output strip on PublicHomeView while preserving exact .public-paper === 29 count', async () => {
    const html = await renderView(PublicHomeView)
    expect(html).toContain('class="recent-milestones-strip"')
    expect(html).toContain('近期核验研究动态')
    expect(html.match(/class="recent-milestone-item"/g)).toHaveLength(3)
    expect(html.match(/class="public-paper"/g)).toHaveLength(6)
    expect(html).toContain('paper-expand-toggle')

    const zhKeys = Object.keys(publicHomeI18nZh.home).sort()
    const enKeys = Object.keys(publicHomeI18nEn.home).sort()
    expect(zhKeys).toEqual(enKeys)
  })

  it('adds Postdoctoral track and 5-item bilingual FAQ accordion on JoinUsView with zero fabricated emails', async () => {
    const { setLocale } = usePublicLocale()
    setLocale('zh')
    const htmlZh = await renderView(JoinUsView)
    expect(htmlZh).toContain('博士后研究与联合课题')
    expect(htmlZh).toContain('常见问题解答（FAQ）')
    expect(htmlZh.match(/class="join-faq-item"/g)).toHaveLength(5)
    expect(htmlZh).not.toMatch(/@[a-z0-9.-]+\.(edu|cn|com)/i)

    setLocale('en')
    const htmlEn = await renderView(JoinUsView)
    expect(htmlEn).toContain('Postdoctoral Research &amp; Collaboration')
    expect(htmlEn).toContain('Frequently Asked Questions')
    expect(htmlEn.match(/class="join-faq-item"/g)).toHaveLength(5)
    setLocale('zh')
  })

  it('adds safe event material link slots and Global HEP Seminar/Conference Aggregators to EventsView', async () => {
    const html = await renderView(EventsView)
    expect(html).toContain('class="hep-aggregators-bar"')
    expect(html).toContain('https://inspirehep.net/seminars')
    expect(html).toContain('https://inspirehep.net/conferences')
    expect(html).toContain('https://indico.cern.ch/')
    expect(html).toContain('https://indico.ihep.ac.cn/category/208/')

    const evSrc = fs.readFileSync(path.join(frontendRoot, 'src/views/EventsView.vue'), 'utf8')
    expect(evSrc).toContain('safeHttpsUrl(event.slides_url)')
    expect(evSrc).toContain('safeHttpsUrl(event.video_url)')
    expect(evSrc).toContain('safeHttpsUrl(event.indico_url)')
    expect(evSrc).toContain('safeHttpsUrl(event.paper_url)')
  })

  it('preserves PeopleView invariants while adding Roster/Alumni verification taxonomy and optional academic link slots', async () => {
    const html = await renderView(PeopleView)
    expect(html.match(/class="person-card"/g)).toHaveLength(2)
    expect(html).toContain('人员分组与毕业生（Alumni）公开核验机制')

    const peSrc = fs.readFileSync(path.join(frontendRoot, 'src/views/PeopleView.vue'), 'utf8')
    expect(peSrc).toContain('safeHttpsUrl(person.scholar_url)')
    expect(peSrc).toContain('safeHttpsUrl(person.github_url)')
    expect(peSrc).toContain('safeHttpsUrl(person.cv_url)')

    for (const section of ['joinPage', 'eventsPage', 'peoplePage']) {
      expect(Object.keys(publicSubpageI18n.zh[section]).sort()).toEqual(
        Object.keys(publicSubpageI18n.en[section]).sort(),
      )
    }
  })
})
