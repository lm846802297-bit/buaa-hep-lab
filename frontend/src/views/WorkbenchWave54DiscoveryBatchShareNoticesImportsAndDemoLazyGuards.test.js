import { describe, it, expect, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parse } from '@vue/compiler-sfc'
import { demoAxiosAdapter, initDemoStorage } from '../mock/demoAdapter'

const repoRoot = resolve(process.cwd(), '..')
const readText = (relPath) => readFileSync(resolve(repoRoot, relPath), 'utf8')

describe('Wave 54: discovery template fix + score filter + batch share, notices/imports hardening, and demo/weekDrag lazy splits', () => {
  beforeEach(() => {
    const store = {}
    globalThis.localStorage = {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v) },
      removeItem: (k) => { delete store[k] },
      clear: () => { Object.keys(store).forEach((k) => delete store[k]) },
    }
  })

  it('compiles ArxivDiscoveryPanel and ArxivFeedView with valid v-else branch, min-score filter, and batch share wiring', () => {
    const panel = readText('frontend/src/components/ArxivDiscoveryPanel.vue')
    const feed = readText('frontend/src/views/ArxivFeedView.vue')

    expect(parse(panel).errors).toHaveLength(0)
    expect(parse(feed).errors).toHaveLength(0)

    // Wave 54 P0 fix: selection bar and discovery list live inside one <template v-else> branch
    expect(panel).toContain('<template v-else>')
    expect(panel).toContain('<div class="discovery-selection-bar"')
    expect(panel).toContain('<section class="discovery-list"')
    expect(panel).not.toContain('<section v-else class="discovery-list"')

    // Min match-score threshold filter + batch share emit
    expect(panel).toContain('const SCORE_THRESHOLD_OPTIONS = [')
    expect(panel).toContain('const minScoreFilter = ref(0)')
    expect(panel).toContain("emit('batch-share-papers'")
    expect(panel).toContain('function handleBatchShareSelected()')

    // ArxivFeedView batch prefill integration
    expect(feed).toContain('@batch-share-papers="handleBatchPrefillFromDiscovery"')
    expect(feed).toContain('function handleBatchPrefillFromDiscovery(papers)')
    expect(feed).toContain('is_batch: true')
  })

  it('hardens notices.ts LIKE escaping, importance allowlist, date clamping, batch limits, and scoped ratings queries', () => {
    const notices = readText('frontend/functions/api/routes/notices.ts')

    expect(notices).toContain("const ALLOWED_NOTICE_IMPORTANCES = new Set(['normal', 'important', 'urgent'])")
    expect(notices).toContain('const MAX_NOTICE_BATCH_SIZE = 100')
    expect(notices).toContain('function escapeLikePattern(value: string): string')
    expect(notices).toContain("ESCAPE '\\\\'")
    expect(notices).toContain('if (endDateStr < startDateStr)')
    expect(notices).toContain('WHERE notice_id IN (')
    expect(notices).not.toContain("SELECT notice_id, rating, COUNT(*) as cnt FROM notice_ratings GROUP BY notice_id, rating")
  })

  it('hardens scheduleImports.ts payload size limits, JSON validation, ISO date clamping, and redacted 500 errors', () => {
    const imports = readText('frontend/functions/api/routes/scheduleImports.ts')

    expect(imports).toContain('const MAX_PENDING_RAW_TEXT_LENGTH = 50000')
    expect(imports).toContain('const MAX_PENDING_PARSED_DATA_LENGTH = 100000')
    expect(imports).toContain("const ALLOWED_IMPORT_NOTICE_IMPORTANCES = new Set(['normal', 'important', 'urgent'])")
    expect(imports).toContain('function sanitizeOrderedDateRange(')
    expect(imports).toContain('const date = normalizeIsoDate(cardData.date) || getShanghaiToday()')
    expect(imports).toContain("const abstractDeadline = isConference ? normalizeIsoDate(cardData.abstract_deadline) : ''")
    expect(imports).toContain("const registrationDeadline = isConference ? normalizeIsoDate(cardData.registration_deadline) : ''")
    expect(imports).not.toContain('err.message')
  })

  it('lazy-loads demoData in demoAdapter.js and useWeekDrag in HomeView.vue while preserving full demo API parity', async () => {
    const adapter = readText('frontend/src/mock/demoAdapter.js')
    const home = readText('frontend/src/views/HomeView.vue')

    expect(adapter).not.toMatch(/^import .*from ['"]\.\/demoData['"]/m)
    expect(adapter).toContain("import('./demoData')")
    expect(home).not.toMatch(/^import .*from ['"]\.\.\/composables\/useWeekDrag['"]/m)
    expect(home).toContain("import('../composables/useWeekDrag')")
    expect(home).toContain('homeWeekDrag.dispose()')

    initDemoStorage(true)
    const [statusRes, interestsRes, discoverRes, booksRes] = await Promise.all([
      demoAxiosAdapter({ url: '/api/system/status', method: 'get' }),
      demoAxiosAdapter({ url: '/api/arxiv/interests', method: 'get' }),
      demoAxiosAdapter({ url: '/api/arxiv/discover', method: 'get' }),
      demoAxiosAdapter({ url: '/api/resources/books', method: 'get' }),
    ])

    expect(statusRes.status).toBe(200)
    expect(statusRes.data.lab_short_name).toBe('BUAA · HEP')
    expect(interestsRes.status).toBe(200)
    expect(Array.isArray(interestsRes.data.presets)).toBe(true)
    expect(discoverRes.status).toBe(200)
    expect(Array.isArray(discoverRes.data.items)).toBe(true)
    expect(discoverRes.data.items.length).toBeGreaterThan(0)
    expect(booksRes.status).toBe(200)
    expect(Array.isArray(booksRes.data)).toBe(true)
    expect(booksRes.data.length).toBeGreaterThan(0)
  })
})
