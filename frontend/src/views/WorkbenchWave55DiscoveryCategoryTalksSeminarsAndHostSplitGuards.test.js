import { describe, it, expect, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parse, compileScript } from '@vue/compiler-sfc'
import { demoAxiosAdapter, initDemoStorage } from '../mock/demoAdapter'

const repoRoot = resolve(process.cwd(), '..')
const readText = (relPath) => readFileSync(resolve(repoRoot, relPath), 'utf8')

describe('Wave 55: discovery category filter + bulk abstract toggle, talks/seminars hardening, and FeedbackHost/noticeScan/demo lazy splits', () => {
  beforeEach(() => {
    const store = {}
    globalThis.localStorage = {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v) },
      removeItem: (k) => { delete store[k] },
      clear: () => { Object.keys(store).forEach((k) => delete store[k]) },
    }
  })

  it('compiles ArxivDiscoveryPanel with dynamic category filter pills and expand/collapse all abstracts toggle', () => {
    const panel = readText('frontend/src/components/ArxivDiscoveryPanel.vue')
    const parsed = parse(panel)
    expect(parsed.errors).toHaveLength(0)
    const compiled = compileScript(parsed.descriptor, { id: 'wave55-discovery-panel' })
    expect(compiled.bindings?.availableCategoryOptions).toBeDefined()
    expect(compiled.bindings?.selectedCategoryFilter).toBeDefined()
    expect(compiled.bindings?.toggleCategoryFilter).toBeDefined()
    expect(compiled.bindings?.allFilteredAbstractsExpanded).toBeDefined()
    expect(compiled.bindings?.toggleExpandAllAbstracts).toBeDefined()

    expect(panel).toContain('class="category-pill-bar"')
    expect(panel).toContain('aria-label="arXiv 学科分类快速筛选"')
    expect(panel).toContain("allFilteredAbstractsExpanded ? '收起全部摘要' : '展开全部摘要'")
  })

  it('hardens talks.ts event_type allowlist, ISO date validation/clamping, bounded dedup scan, parse-email caps, and redacted 500 error', () => {
    const talks = readText('frontend/functions/api/routes/talks.ts')
    expect(talks).toContain("const ALLOWED_TALK_EVENT_TYPES = new Set(['talk', 'conference'])")
    expect(talks).toContain('const MAX_PARSE_EMAIL_TEXT_LENGTH = 100000')
    expect(talks).toContain('const MAX_PARSE_EMAIL_FILE_BYTES = 2 * 1024 * 1024')
    expect(talks).toContain('function normalizeIsoDate(raw: unknown): string')
    expect(talks).toContain('ORDER BY id DESC LIMIT 300')
    expect(talks).not.toContain("return c.json({ detail: err.message || '更新日程失败' }, 500)")
  })

  it('hardens seminars.ts status/date/presentations bounds, check-arxiv-presented LIKE escaping + ID cap, and batch-location length cap', () => {
    const seminars = readText('frontend/functions/api/routes/seminars.ts')
    expect(seminars).toContain("const ALLOWED_SEMINAR_STATUSES = new Set(['upcoming', 'completed', 'cancelled'])")
    expect(seminars).toContain('const MAX_SEMINAR_PRESENTATIONS = 30')
    expect(seminars).toContain('const MAX_CHECK_ARXIV_IDS = 20')
    expect(seminars).toContain('const MAX_BATCH_LOCATION_LENGTH = 300')
    expect(seminars).toContain('function escapeLikePattern(value: string): string')
    expect(seminars).toContain("ESCAPE '\\\\'")
    expect(seminars).toContain('const boundedArxivIds = arxivIds.slice(0, MAX_CHECK_ARXIV_IDS)')
  })

  it('lazy-loads BaseDialog in FeedbackHost, extracts noticeScanRunner from useNoticeScanState, and delegates system/auth demo routes', async () => {
    const feedbackHost = readText('frontend/src/components/FeedbackHost.vue')
    expect(parse(feedbackHost).errors).toHaveLength(0)
    expect(feedbackHost).not.toMatch(/^import\s+BaseDialog\s+from/m)
    expect(feedbackHost).toContain("defineAsyncComponent(() => import('./BaseDialog.vue'))")
    expect(feedbackHost).toContain('<BaseDialog v-if="feedback.confirmation"')

    const scanState = readText('frontend/src/composables/useNoticeScanState.js')
    expect(scanState).not.toMatch(/^import .*from ['"]\.\.\/api\/client['"]/m)
    expect(scanState).not.toMatch(/^import .*from ['"]\.\.\/utils\/noticeValidity['"]/m)
    expect(scanState).toContain("import('./noticeScanRunner')")

    const adapter = readText('frontend/src/mock/demoAdapter.js')
    const extHandlers = readText('frontend/src/mock/demoExtendedHandlers.js')
    expect(adapter).not.toContain("cleanUrl === '/api/auth/register'")
    expect(extHandlers).toContain("cleanUrl === '/api/auth/register'")
    expect(extHandlers).toContain("cleanUrl === '/api/system/status'")

    initDemoStorage(true)
    const [healthRes, meRes, loginRes] = await Promise.all([
      demoAxiosAdapter({ url: '/api/health', method: 'get' }),
      demoAxiosAdapter({ url: '/api/auth/me', method: 'get' }),
      demoAxiosAdapter({ url: '/api/auth/login', method: 'post', data: {} }),
    ])
    expect(healthRes.status).toBe(200)
    expect(healthRes.data.status).toBe('healthy')
    expect(meRes.status).toBe(200)
    expect(meRes.data.email).toBeTruthy()
    expect(loginRes.status).toBe(200)
    expect(loginRes.data.access_token).toBe('demo_jwt_token_laborbit_experience')
  })
})
