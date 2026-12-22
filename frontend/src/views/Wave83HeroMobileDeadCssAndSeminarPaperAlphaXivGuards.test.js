import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const readSrc = (rel) => readFileSync(resolve(process.cwd(), 'src', rel), 'utf-8')

describe('Wave 83: Hero single-mode CSS cleanup, MobileHeader/ProfileSheet CSS deduplication, SeminarDetailDrawer primary alphaXiv', () => {
  it('removes unreachable multi-mode visual switcher CSS from WorldlinePublicHomeHero.vue', () => {
    const src = readSrc('components/WorldlinePublicHomeHero.vue')
    const style = src.slice(src.indexOf('<style'))
    expect(style).not.toContain('.worldline-visual-controls')
    expect(style).not.toContain('.visual-terminal')
    expect(style).not.toContain('.visual-photo')
    expect(style).toContain('.worldline-home.visual-blueprint')
    expect(style).toContain('.worldline-navigation a:focus-visible')
  })

  it('deduplicates MobileHeader.vue and MobileProfileSheet.vue scoped stylesheets cleanly', () => {
    const mh = readSrc('components/MobileHeader.vue')
    const mps = readSrc('components/MobileProfileSheet.vue')
    const mhStyle = mh.slice(mh.indexOf('<style'))
    const mpsStyle = mps.slice(mps.indexOf('<style'))

    expect(mhStyle).toContain('.mobile-header')
    expect(mhStyle).toContain('.mobile-avatar-btn')
    expect(mhStyle).not.toContain('.mobile-profile-sheet')
    expect(mhStyle).not.toContain('.sheet-nav-item')
    expect(mhStyle).not.toContain('.mobile-drawer-enter-active')

    expect(mpsStyle).toContain('.mobile-profile-sheet')
    expect(mpsStyle).toContain('.sheet-nav-item')
    expect(mpsStyle).toContain('.mobile-drawer-enter-active')
    expect(mpsStyle).not.toContain('.mobile-header-inner')
    expect(mpsStyle).not.toContain('.brand-badge')
    expect(mpsStyle).not.toContain('.mobile-avatar-btn')
  })

  it('renders alphaXiv ↗ alongside 阅读原文 for the primary linked paper in SeminarDetailDrawer.vue', () => {
    const src = readSrc('components/SeminarDetailDrawer.vue')
    expect(src).toContain('paperAlphaXivUrl')
    expect(src).toContain('v-if="paperAlphaXivUrl(item.paper)"')
    expect(src).toContain('class="paper-block-actions"')
  })
})
