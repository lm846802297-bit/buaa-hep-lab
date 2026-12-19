import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import JoinUsView from './JoinUsView.vue'
import { usePublicLocale } from '../composables/usePublicLocale'

function mountSsr() {
  const app = createSSRApp(JoinUsView)
  app.component('router-link', {
    props: ['to'],
    setup: (props, { slots }) => () => h('a', { href: props.to }, slots.default?.()),
  })
  return renderToString(app)
}

describe('JoinUsView (/join)', () => {
  it('renders allowlist-compliant bilingual preparation guide without fabricated contact details', async () => {
    const { setLocale } = usePublicLocale()
    setLocale('zh')
    const htmlZh = await mountSsr()
    expect(htmlZh).toContain('加入我们与学术交流')
    expect(htmlZh).toContain('https://physics.buaa.edu.cn/info/1265/3153.htm')
    expect(htmlZh).toContain('https://faculty.pku.edu.cn/liujia/zh_CN/index.htm')
    expect(htmlZh).not.toMatch(/@[a-z0-9.-]+\.(edu|cn|com)/i)

    setLocale('en')
    const htmlEn = await mountSsr()
    expect(htmlEn).toContain('Join Us &amp; Academic Exchange')
    expect(htmlEn).toContain('Official Faculty Profile')
    setLocale('zh')
  })
})
