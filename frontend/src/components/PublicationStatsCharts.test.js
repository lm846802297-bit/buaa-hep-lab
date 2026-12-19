import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import PublicationStatsCharts from './PublicationStatsCharts.vue'
import { publications, publicationCategories } from '../content/lab'
import { usePublicLocale } from '../composables/usePublicLocale'

describe('PublicationStatsCharts', () => {
  it('renders yearly stacked SVG bars and topic distribution bars in ZH and EN', async () => {
    const { setLocale } = usePublicLocale()
    setLocale('zh')
    const appZh = createSSRApp({
      render: () => h(PublicationStatsCharts, {
        publications,
        categories: publicationCategories,
      }),
    })
    const htmlZh = await renderToString(appZh)
    expect(htmlZh).toContain('按年份分布')
    expect(htmlZh).toContain('按研究方向分布')
    expect(htmlZh).toContain('2026')
    expect(htmlZh).toContain('svg-bar-published')

    setLocale('en')
    const appEn = createSSRApp({
      render: () => h(PublicationStatsCharts, {
        publications,
        categories: publicationCategories,
      }),
    })
    const htmlEn = await renderToString(appEn)
    expect(htmlEn).toContain('Annual Output')
    expect(htmlEn).toContain('Distribution by Research Area')
    setLocale('zh')
  })
})
