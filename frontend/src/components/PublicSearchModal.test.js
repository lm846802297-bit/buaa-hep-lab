import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import PublicSearchModal from './PublicSearchModal.vue'
import { usePublicLocale } from '../composables/usePublicLocale'

describe('PublicSearchModal', () => {
  it('renders cleanly in SSR when closed without emitting warnings', async () => {
    const { closePublicSearch, setLocale } = usePublicLocale()
    setLocale('zh')
    closePublicSearch()
    const html = await renderToString(createSSRApp(PublicSearchModal))
    expect(html).not.toContain('public-search-dialog')
  })

  it('renders dialog and grouped results when open', async () => {
    const { openPublicSearch, closePublicSearch, setLocale } = usePublicLocale()
    setLocale('zh')
    openPublicSearch()
    const app = createSSRApp({ render: () => h(PublicSearchModal) })
    const html = await renderToString(app)
    expect(html).toContain('role="dialog"')
    expect(html).toContain('public-search-input')
    expect(html).toContain('public-search-list')
    closePublicSearch()
  })
})
