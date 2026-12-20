import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { publications } from '../content/lab.js'
import { demoPublications, demoPublicationsById } from '../content/demoPublications.js'
import { DEMO_PAPER_CATALOG } from '../mock/demoData.js'

const read = (rel) => readFileSync(resolve(process.cwd(), rel), 'utf8')

describe('Wave 44: API batching, video fail-closed, favorites canonicalization, CI SPA guard, and demo bundle split', () => {
  it('batches DELETE cascades atomically in library.ts and resources.ts and guards authors/order_num types', () => {
    const libSrc = read('functions/api/routes/library.ts')
    expect(libSrc).toContain('await c.env.DB.batch([')
    expect(libSrc).toContain('Array.isArray(parsedAuthors)')

    const resSrc = read('functions/api/routes/resources.ts')
    expect(resSrc).toContain('await c.env.DB.batch([')
    expect(resSrc).toContain("return c.json({ detail: '无效的资料 ID' }, 400)")
    expect(resSrc).toContain("body.original_title !== undefined && body.original_title !== null && typeof body.original_title !== 'string'")
    expect(resSrc).toContain("const parsedOrderNum = typeof body.order_num === 'number'")
  })

  it('canonicalizes book favorite targets, guards null arxiv_id, and applies visibility filtering in favorites.ts', () => {
    const favSrc = read('functions/api/routes/favorites.ts')
    expect(favSrc).toContain('Array.isArray(parsedAuthors)')
    expect(favSrc).toContain('target = String(bookId);')
    expect(favSrc).toContain('targetId = String(bookId);')
    expect(favSrc).toContain('LEFT JOIN recommendation_audiences ra ON ra.paper_id = ap.id')
    expect(favSrc).toContain('LEFT JOIN recommendation_recipients rr ON rr.paper_id = ap.id AND rr.user_id = ?')
  })

  it('fetches video chunks in parallel and fails closed (502 no-store) when any chunk fails in video.ts', () => {
    const vidSrc = read('functions/api/routes/video.ts')
    expect(vidSrc).toContain('await Promise.all(chunksToFetch.map(')
    expect(vidSrc).toContain('if (sliceResults.some((slice) => slice === null))')
    expect(vidSrc).toContain('status: 502')
    expect(vidSrc).toContain("'Cache-Control': 'no-store'")
  })

  it('decouples demoData.js and DemoModeBanner.vue from the full 108-paper lab.js catalog with single-source-of-truth references', () => {
    const demoDataSrc = read('src/mock/demoData.js')
    expect(demoDataSrc).toContain("from '../content/labProfile.js'")
    expect(demoDataSrc).toContain("from '../content/demoPublications.js'")
    expect(demoDataSrc).not.toContain("from '../content/lab'")

    const bannerSrc = read('src/components/DemoModeBanner.vue')
    expect(bannerSrc).not.toMatch(/^import\s+\{\s*resetDemoStorage\s*\}\s+from/m)
    expect(bannerSrc).toContain("await import('../mock/demoAdapter')")

    expect(demoPublications).toHaveLength(7)
    expect(DEMO_PAPER_CATALOG).toHaveLength(7)
    for (const dp of demoPublications) {
      expect(demoPublicationsById[dp.id]).toBe(dp)
      expect(publications.find((p) => p.id === dp.id)).toBe(dp)
    }
  })
})
