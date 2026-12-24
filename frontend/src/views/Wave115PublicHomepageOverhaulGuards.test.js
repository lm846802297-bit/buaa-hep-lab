import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import PublicHomeView from './PublicHomeView.vue'
import { homeUpcomingEvents, featuredPublications } from '../content/publicHomeData'
import { hepEvents } from '../content/hepEvents'

const readRepo = (rel) => readFileSync(resolve(process.cwd(), rel), 'utf-8')

describe('Wave 115: Public homepage overhaul (AVIF/WebP picture, nav declutter, curated papers, events & join CTAs, a11y)', () => {
  it('serves responsive AVIF/WebP blueprint via <picture> and removes unrelated ATLAS sr-only text', async () => {
    const app = createSSRApp(PublicHomeView)
    app.component('router-link', { props: ['to'], setup: (props, { slots }) => () => h('a', { href: props.to }, slots.default?.()) })
    const html = await renderToString(app)

    expect(html).toContain('<picture class="worldline-blueprint-picture"')
    expect(html).toContain('srcset="/images/particle-accelerator-blueprint.avif" type="image/avif"')
    expect(html).toContain('srcset="/images/particle-accelerator-blueprint.webp" type="image/webp"')
    expect(html).not.toContain('ATLAS detector photographs')
    expect(html).toContain('高能理论与')
    expect(html).toContain('粒子唯象')
    expect(html).toContain('研究组')
  })

  it('declutters header navigation, deduplicates homepage skip links, and marks decorative SVGs aria-hidden', async () => {
    const app = createSSRApp(PublicHomeView)
    app.component('router-link', { props: ['to'], setup: (props, { slots }) => () => h('a', { href: props.to }, slots.default?.()) })
    const html = await renderToString(app)

    const navBlock = html.match(/<nav id="worldline-navigation"[\s\S]*?<\/nav>/)?.[0] || ''
    const navLinks = navBlock.match(/<a\b[^>]*>/g) || []
    expect(navLinks.length).toBeLessThanOrEqual(8)
    expect(html).not.toContain('worldline-skip-link')

    const svgTags = html.match(/<svg\b[^>]*>/g) || []
    expect(svgTags.length).toBeGreaterThan(0)
    for (const tag of svgTags) {
      expect(tag).toContain('aria-hidden="true"')
    }
  })

  it('caps default homepage paper cards to 6 with expand toggle and renders U_A(1)_{Lμ−Lτ} subscripts safely', async () => {
    const app = createSSRApp(PublicHomeView)
    app.component('router-link', { props: ['to'], setup: (props, { slots }) => () => h('a', { href: props.to }, slots.default?.()) })
    const html = await renderToString(app)

    const paperCards = html.match(/class="public-paper"/g) || []
    expect(paperCards).toHaveLength(6)
    expect(html).toContain('paper-expand-toggle')
    expect(html).toContain(String(featuredPublications.length))
    expect(html).toMatch(/<sub\b[^>]*>A<\/sub>/)
    expect(html).toMatch(/<sub\b[^>]*>Lμ−Lτ<\/sub>/)
    expect(html).not.toContain('U_A(1)_{Lμ−Lτ}')
  })

  it('surfaces curated upcoming events in sync with hepEvents.js and direct /people + /join CTAs', async () => {
    const eventsById = Object.fromEntries(hepEvents.map(e => [e.id, e]))
    expect(homeUpcomingEvents).toHaveLength(3)
    for (const ev of homeUpcomingEvents) {
      const canonical = eventsById[ev.id]
      expect(canonical, `Event ${ev.id} must exist in hepEvents.js`).toBeTruthy()
      expect(ev.start).toBe(canonical.start)
      expect(ev.url).toBe(canonical.url)
    }

    const app = createSSRApp(PublicHomeView)
    app.component('router-link', { props: ['to'], setup: (props, { slots }) => () => h('a', { href: props.to }, slots.default?.()) })
    const html = await renderToString(app)

    expect(html).toContain('class="home-events-strip"')
    expect(html).toContain('href="/buaa-hep-events.ics"')
    expect(html).toContain('class="about-cta-row"')
    expect(html).toContain('查看完整团队与合作网络')
    expect(html).toContain('招生与加入我们')
  })

  it('unifies theme_color across manifest.webmanifest and removes provisional suffix from SEO metadata', () => {
    const manifest = JSON.parse(readRepo('public/manifest.webmanifest'))
    expect(manifest.theme_color).toBe('#F4F1E9')

    const prerender = readRepo('scripts/prerender-public.mjs')
    expect(prerender).not.toContain('北京航空航天大学粒子物理研究组（暂定名称）')
  })
})
