import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

function createMemoryStorage() {
  const store = new Map()
  return {
    getItem: (k) => (store.has(String(k)) ? store.get(String(k)) : null),
    setItem: (k, v) => { store.set(String(k), String(v)) },
    removeItem: (k) => { store.delete(String(k)) },
    clear: () => { store.clear() },
  }
}
import { demoAxiosAdapter, initDemoStorage } from '../mock/demoAdapter'

function readText(relPath) {
  return readFileSync(resolve(process.cwd(), '..', relPath), 'utf8')
}

describe('Wave 51: discovery single-paper undo, favorites data integrity, and demoAdapter secondary split', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage())
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('supports single-paper undismiss in arxiv.ts, client.js, and ArxivDiscoveryPanel.vue with timer cleanup', () => {
    const arxivRoute = readText('frontend/functions/api/routes/arxiv.ts')
    expect(arxivRoute).toContain("app.delete('/discover/dismiss/:arxivId{.*}'")
    expect(arxivRoute).toContain('safeDecodeURIComponent(')
    expect(arxivRoute).toContain('DELETE FROM user_arxiv_discovery_dismissals WHERE user_id = ? AND lower(arxiv_id) = lower(?)')

    const client = readText('frontend/src/api/client.js')
    expect(client).toContain('undismissDiscovery: (arxiv_id) => api.delete(`/api/arxiv/discover/dismiss/${encodeURIComponent(arxiv_id)}`)')

    const panel = readText('frontend/src/components/ArxivDiscoveryPanel.vue')
    expect(panel).toContain('class="discovery-undo-banner"')
    expect(panel).toContain('handleUndoDismiss')
    expect(panel).toContain('arxivApi.undismissDiscovery(')
    expect(panel).toContain('clearTimeout(undoDismissTimer)')
  })

  it('undismisses only the specified paper in demoAxiosAdapter while keeping other dismissed papers intact', async () => {
    initDemoStorage(true)

    await demoAxiosAdapter({ url: '/api/arxiv/discover/dismiss', method: 'post', data: { arxiv_id: '2602.04118' } })
    await demoAxiosAdapter({ url: '/api/arxiv/discover/dismiss', method: 'post', data: { arxiv_id: '2602.03945' } })

    const undoRes = await demoAxiosAdapter({ url: '/api/arxiv/discover/dismiss/2602.04118', method: 'delete' })
    expect(undoRes.status).toBe(200)
    expect(undoRes.data.removed).toBe(true)

    const interestsRes = await demoAxiosAdapter({ url: '/api/arxiv/interests', method: 'get' })
    expect(interestsRes.data.dismissed_count).toBe(1)

    const saved = JSON.parse(localStorage.getItem('demo_arxiv_dismissed') || '[]')
    expect(saved).toEqual(['2602.03945'])
  })

  it('resolves arXiv-only favorites in GET and removes all numeric/arXiv aliases in DELETE in favorites.ts', () => {
    const favRoute = readText('frontend/functions/api/routes/favorites.ts')
    expect(favRoute).toContain('async function fetchVisibleArxivPapersByArxivId(')
    expect(favRoute).toContain('FROM arxiv_papers ap')
    expect(favRoute).toContain('ra.paper_id IS NULL OR ap.recommended_by_id = ? OR rr.user_id IS NOT NULL')
    expect(favRoute).toContain('async function findLibraryPaperByTarget(')
    expect(favRoute).toContain('const deleteTargets = new Set<string>([target])')
    expect(favRoute).toContain('deleteTargets.add(String(paper.id))')
    expect(favRoute).toContain('DELETE FROM favorites WHERE user_id = ? AND kind = ? AND target IN (${placeholders})')
  })

  it('lazy-splits seminars, library, and notices demo routes into demoExtendedHandlers.js with runtime parity', async () => {
    const adapter = readText('frontend/src/mock/demoAdapter.js')
    const extended = readText('frontend/src/mock/demoExtendedHandlers.js')

    expect(adapter).not.toContain("cleanUrl.startsWith('/api/seminars')")
    expect(adapter).not.toContain("cleanUrl === '/api/library'")
    expect(adapter).not.toContain("cleanUrl.startsWith('/api/notices')")
    expect(extended).not.toMatch(/^import .*demoData/m)
    expect(extended).toContain("cleanUrl.startsWith('/api/seminars')")
    expect(extended).toContain("cleanUrl === '/api/library'")
    expect(extended).toContain("cleanUrl.startsWith('/api/notices')")

    initDemoStorage(true)
    const [semRes, libRes, noticeRes] = await Promise.all([
      demoAxiosAdapter({ url: '/api/seminars', method: 'get' }),
      demoAxiosAdapter({ url: '/api/library', method: 'get' }),
      demoAxiosAdapter({ url: '/api/notices', method: 'get' }),
    ])
    expect(semRes.status).toBe(200)
    expect(Array.isArray(semRes.data)).toBe(true)
    expect(libRes.status).toBe(200)
    expect(Array.isArray(libRes.data)).toBe(true)
    expect(noticeRes.status).toBe(200)
    expect(Array.isArray(noticeRes.data)).toBe(true)
  })
})
