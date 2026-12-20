import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const FRONTEND_ROOT = path.resolve(__dirname, '../..')

function readFrontend(relPath) {
  return fs.readFileSync(path.join(FRONTEND_ROOT, relPath), 'utf-8')
}

describe('Wave 37 D1 Schema Fix, Cascade Cleanup, Input Hardening, Shortcuts & GSAP Lazy Loading', () => {
  it('aligns seminars.ts arxiv_feed_views upsert with ensureArxivFeedViewsTable schema (no updated_at)', () => {
    const seminars = readFrontend('functions/api/routes/seminars.ts')
    expect(seminars).toContain('ensureArxivFeedViewsTable')
    expect(seminars).toContain('INSERT INTO arxiv_feed_views (user_id, last_paper_id, last_viewed_at)')
    expect(seminars).not.toContain('arxiv_feed_views (user_id, last_viewed_at, updated_at)')
    expect(seminars).toContain("typeof body.topic !== 'string'")
  })

  it('validates recommendation URLs in arxiv.ts and hardens account.ts payload & avatar filename handling', () => {
    const arxiv = readFrontend('functions/api/routes/arxiv.ts')
    expect(arxiv).toContain('sanitizeSafeUrl')
    expect(arxiv).toContain('const pdf_url = sanitizeSafeUrl(body.pdf_url)')
    expect(arxiv).toContain('const source_url = sanitizeSafeUrl(body.source_url)')

    const account = readFrontend('functions/api/routes/account.ts')
    expect(account).toContain('safeFileName')
    expect(account).toContain("typeof body.real_name !== 'string'")
    expect(account).toContain("typeof body.current_password !== 'string'")
  })

  it('cleans up orphaned notice_ratings on notice deletion and schedule_interests on talk deletion', () => {
    const notices = readFrontend('functions/api/routes/notices.ts')
    expect(notices).toContain('DELETE FROM notice_ratings WHERE notice_id = ?')

    const talks = readFrontend('functions/api/routes/talks.ts')
    expect(talks).toContain("DELETE FROM schedule_interests WHERE item_type IN ('talk', 'conference') AND item_id = ?")
  })

  it('supports Ctrl/Cmd +/-/0 zoom keyboard shortcuts alongside Escape exit in AssistantView', () => {
    const assistant = readFrontend('src/views/AssistantView.vue')
    expect(assistant).toContain("e?.key === 'Escape'")
    expect(assistant).toContain('(e.ctrlKey || e.metaKey) && !e.altKey')
    expect(assistant).toContain('zoomIn()')
    expect(assistant).toContain('zoomOut()')
    expect(assistant).toContain('resetZoom()')
  })

  it('lazy-loads GSAP + Draggable on demand in SeminarView (removing unused Flip) and drops dead import in NoticesView', () => {
    const seminar = readFrontend('src/views/SeminarView.vue')
    expect(seminar).not.toMatch(/import\s*\{\s*gsap\s*\}\s*from\s*['"]gsap['"]/)
    expect(seminar).not.toContain("from 'gsap/Flip'")
    expect(seminar).not.toContain('motionContext')
    expect(seminar).toContain("import('gsap')")
    expect(seminar).toContain("import('gsap/Draggable')")
    expect(seminar).toContain('dragInitGen')
    expect(seminar).toContain('seminarAlive')

    const notices = readFrontend('src/views/NoticesView.vue')
    expect(notices).not.toContain('isAiAssistantReady')
  })
})
