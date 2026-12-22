import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { paperAlphaXivUrl } from '../utils/papers'

const readSrc = (rel) => readFileSync(resolve(process.cwd(), 'src', rel), 'utf-8')

describe('Wave 82: PublicHomeView dead scoped CSS purge & workbench alphaXiv parity', () => {
  it('removes unreachable legacy header/hero/SVG scoped CSS fossils from PublicHomeView.vue', () => {
    const src = readSrc('views/PublicHomeView.vue')
    const styleBlock = src.slice(src.indexOf('<style'))
    expect(styleBlock).not.toContain('.public-header')
    expect(styleBlock).not.toContain('.public-hero')
    expect(styleBlock).not.toContain('.collision-figure')
    expect(styleBlock).not.toContain('.hero-blueprint-decor')
    expect(styleBlock).not.toContain('.blueprint-gear-large')
    expect(styleBlock).not.toContain('.detector-rings')
    expect(styleBlock).not.toContain('@keyframes collision-core-pulse')
    // Active worldline-theme and section rules remain intact
    expect(styleBlock).toContain('.lab-public.worldline-theme')
    expect(styleBlock).toContain('.research-strip')
    expect(styleBlock).toContain('.public-section')
    expect(styleBlock).toContain('.public-paper')
    expect(styleBlock).toContain('.recent-milestones-strip')
  })

  it('builds canonical alphaXiv URLs for modern, versioned, legacy, and URL-backed arXiv papers', () => {
    expect(paperAlphaXivUrl({ arxiv_id: '2501.12345v2' })).toBe('https://www.alphaxiv.org/abs/2501.12345')
    expect(paperAlphaXivUrl({ arxiv_id: 'hep-ph/0501234' })).toBe('https://www.alphaxiv.org/abs/hep-ph%2F0501234')
    expect(paperAlphaXivUrl({ arxiv_id: 'url:custom', source_url: 'https://arxiv.org/abs/2406.09876v1' }))
      .toBe('https://www.alphaxiv.org/abs/2406.09876')
    expect(paperAlphaXivUrl({ arxiv_id: 'doi:10.1007/JHEP01(2025)001' })).toBe('')
    expect(paperAlphaXivUrl({ arxiv_id: 'custom:seminar-note' })).toBe('')
    expect(paperAlphaXivUrl(null)).toBe('')
  })

  it('wires alphaXiv external reading links in FavoritesView.vue and LibraryView.vue', () => {
    const favSrc = readSrc('views/FavoritesView.vue')
    const libSrc = readSrc('views/LibraryView.vue')
    expect(favSrc).toContain('paperAlphaXivUrl')
    expect(favSrc).toContain('alphaXiv ↗')
    expect(libSrc).toContain('paperAlphaXivUrl')
    expect(libSrc).toContain('alphaXiv ↗')
    expect(libSrc).toContain('@click.stop>alphaXiv ↗</a>')
  })
})
