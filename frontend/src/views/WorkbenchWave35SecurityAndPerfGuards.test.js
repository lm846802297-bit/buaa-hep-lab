import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { sanitizeUploadMimeType, isSafeInlineImageMime } from '../../functions/api/routes/files'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const FRONTEND_ROOT = path.resolve(__dirname, '../..')

describe('Wave 35 — file upload XSS defense, seminar route validation, markdown/url safety, and SeminarView async split', () => {
  it('neutralizes SVG/HTML/script MIME types and extensions in sanitizeUploadMimeType & isSafeInlineImageMime', () => {
    expect(isSafeInlineImageMime('image/png')).toBe(true)
    expect(isSafeInlineImageMime('image/jpeg; charset=binary')).toBe(true)
    expect(isSafeInlineImageMime('image/webp')).toBe(true)
    expect(isSafeInlineImageMime('image/gif')).toBe(true)
    expect(isSafeInlineImageMime('image/svg+xml')).toBe(false)
    expect(isSafeInlineImageMime('text/html')).toBe(false)

    expect(sanitizeUploadMimeType('image/svg+xml', 'diagram.svg')).toBe('application/octet-stream')
    expect(sanitizeUploadMimeType('image/png', 'tricky.svg')).toBe('application/octet-stream')
    expect(sanitizeUploadMimeType('text/html; charset=utf-8', 'index.html')).toBe('application/octet-stream')
    expect(sanitizeUploadMimeType('application/javascript', 'app.js')).toBe('application/octet-stream')
    expect(sanitizeUploadMimeType('', 'slides.pdf')).toBe('application/pdf')
    expect(sanitizeUploadMimeType('application/octet-stream', 'fig.png')).toBe('image/png')
    expect(sanitizeUploadMimeType('application/zip', 'archive.zip')).toBe('application/octet-stream')
  })

  it('enforces safe inline image allowlist, active MIME sandboxing, and fileId validation in routes/files.ts', () => {
    const src = fs.readFileSync(path.join(FRONTEND_ROOT, 'functions/api/routes/files.ts'), 'utf-8')
    expect(src).toContain('SAFE_INLINE_IMAGE_TYPES')
    expect(src).toContain('ACTIVE_UNSAFE_MIME_TYPES')
    expect(src).toContain('sanitizeUploadMimeType(file.type, file.name)')
    expect(src).toContain('!/^[a-zA-Z0-9._-]+$/.test(fileId)')
    expect(src).toContain('isSafeInlineImageMime(rawContentType)')
    expect(src).not.toContain("contentType.startsWith('image/')")
    expect(src).toContain(`headers.set('Content-Security-Policy', "default-src 'none'; sandbox")`)
  })

  it('validates seminar IDs, bounded non-zero integer days, and signed SQLite date modifiers in routes/seminars.ts', () => {
    const src = fs.readFileSync(path.join(FRONTEND_ROOT, 'functions/api/routes/seminars.ts'), 'utf-8')
    const postponeIdx = src.indexOf('async function handlePostponeCascade')
    expect(postponeIdx).toBeGreaterThan(-1)
    const postponeSlice = src.slice(postponeIdx, postponeIdx + 1600)
    expect(postponeSlice).toContain('parsePositiveIntId(seminarIdParam ?? body.seminar_id ?? body.id)')
    expect(postponeSlice).toContain('!Number.isInteger(days) || days === 0 || Math.abs(days) > 365')
    expect(postponeSlice).toContain('sqliteDayModifier')
    expect(postponeSlice).toContain('SET date = date(date, ?)')
    expect(postponeSlice).not.toContain("'+' || ? || ' days'")

    const swapIdx = src.indexOf("app.post('/swap'")
    expect(swapIdx).toBeGreaterThan(-1)
    const swapSlice = src.slice(swapIdx, swapIdx + 700)
    expect(swapSlice).toContain('parsePositiveIntId(body.id1)')
    expect(swapSlice).toContain('parsePositiveIntId(body.id2)')
    expect(swapSlice).toContain('id1 === id2')
  })

  it('lazy-loads TalkManager on demand in SeminarView.vue with v-if gate and queued action helper', () => {
    const src = fs.readFileSync(path.join(FRONTEND_ROOT, 'src/views/SeminarView.vue'), 'utf-8')
    expect(src).not.toContain("import TalkManager from '../components/TalkManager.vue'")
    expect(src).toContain("const TalkManager = defineAsyncComponent(() => import('../components/TalkManager.vue'))")
    expect(src).toContain('<TalkManager v-if="talkManagerMounted" ref="talkManager"')
    expect(src).toContain('function runTalkManagerAction(')
    expect(src).toContain('watch(talkManager,')
  })
})
