import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'

const read = (rel) => fs.readFileSync(path.resolve(__dirname, rel), 'utf8')

describe('Wave 36 SQLite Bug Fixes, Safe URL Hardening, Assistant Zoom/Expand & LiquidGlass Lazy Loading', () => {
  it('fixes SQLite || string-concat bugs to logical OR in talks.ts deduplication queries and validates URLs', () => {
    const talksTs = read('../../functions/api/routes/talks.ts')
    expect(talksTs).not.toContain('date = ? || title = ?')
    expect(talksTs).not.toContain("event_type IS NULL || event_type != 'conference'")
    expect(talksTs).toContain('date = ? OR title = ?')
    expect(talksTs).toContain("event_type IS NULL OR event_type != 'conference'")
    expect(talksTs).toContain('sanitizeSafeUrl')
  })

  it('aligns seminars.ts library_recommendation_sources INSERT with schema_d1.sql columns and validates slides_url', () => {
    const seminarsTs = read('../../functions/api/routes/seminars.ts')
    expect(seminarsTs).not.toContain('library_recommendation_sources (library_paper_id')
    expect(seminarsTs).toContain('library_recommendation_sources (library_id, recommendation_id, is_public, user_ids)')
    expect(seminarsTs).toContain('sanitizeSafeUrl(body.slides_url)')
  })

  it('hardens resources.ts book updates against non-string payloads, empty titles, unsafe URLs, and orphaned favorites', () => {
    const resourcesTs = read('../../functions/api/routes/resources.ts')
    expect(resourcesTs).toContain("typeof body.title !== 'string'")
    expect(resourcesTs).toContain("sanitizeSafeUrl(body.cover_url)")
    expect(resourcesTs).toContain("DELETE FROM favorites WHERE kind = 'book' AND target = ?")
  })

  it('sanitizes external links in TalkManager & ResourceHubView and restricts AttachmentLink image preview to raster types', () => {
    const talkMgr = read('../components/TalkManager.vue')
    expect(talkMgr).toContain("import { sanitizePaperUrl } from '../utils/papers'")
    expect(talkMgr).toContain(':href="sanitizePaperUrl(selected.registration_url)"')
    expect(talkMgr).toContain(':href="sanitizePaperUrl(selected.website_url)"')
    expect(talkMgr).toContain(':href="sanitizePaperUrl(selected.handbook_url)"')

    const resourceHub = read('./ResourceHubView.vue')
    expect(resourceHub).toContain(':href="normalizeUrl(book.tutorial_url)"')
    expect(resourceHub).toContain(':href="normalizeUrl(book.exercise_url)"')
    expect(resourceHub).toContain(':href="normalizeUrl(book.github_url)"')
    expect(resourceHub).toContain("trimmed.startsWith('//')")

    const attachment = read('../components/AttachmentLink.vue')
    expect(attachment).toContain('/^image\\/(png|jpeg|webp|gif)$/i.test(blob.type')
    expect(attachment).not.toContain("blob.type.startsWith('image/')")
  })

  it('adds full-viewport window expand (Esc exit) and cross-origin iframe zoom controls to AssistantView', () => {
    const assistant = read('./AssistantView.vue')
    expect(assistant).toContain('ZOOM_LEVELS')
    expect(assistant).toContain('iframeZoomStyle')
    expect(assistant).toContain('toggleExpandedWindow')
    expect(assistant).toContain('is-expanded')
    expect(assistant).toContain("e?.key === 'Escape'")
    expect(assistant).toContain('restoreBodyOverflow')
    expect(assistant).toContain('放大窗口')
  })

  it('lazy-loads LiquidGlass on demand in HomeView with generation and unmount cleanup guards', () => {
    const home = read('./HomeView.vue')
    expect(home).not.toContain("import { LiquidGlass } from '../libs/liquidglass'")
    expect(home).toContain("import('../libs/liquidglass')")
    expect(home).toContain('liquidGlassGen')
    expect(home).toContain('destroyLiquidGlass()')
  })
})
