import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { escapeHtml, parseHttpByteRange } from '../../functions/api/utils/params'

const ROOT = resolve(process.cwd())

function readSource(relPath) {
  return readFileSync(resolve(ROOT, relPath), 'utf8')
}

describe('Wave 34: Upstream fetch timeouts, Zotero HTML escaping & video Range OOM guards', () => {
  it('zotero.ts validates numeric user_id, escapes note HTML, and routes all upstream fetches through fetchWithTimeout', () => {
    const src = readSource('functions/api/routes/zotero.ts')
    expect(src).toContain('fetchWithTimeout')
    expect(src).toContain('parsePositiveIntId')
    expect(src).toContain('escapeHtml(')
    expect(src).not.toMatch(/\bawait\s+fetch\(/)
    const calls = src.match(/fetchWithTimeout\(/g) || []
    expect(calls.length).toBeGreaterThanOrEqual(5)
    expect(escapeHtml('<img src=x onerror=alert(1)>')).toBe('&lt;img src=x onerror=alert(1)&gt;')
  })

  it('papers.ts and arxiv.ts guard all external fetches with fetchWithTimeout and size caps on proxy endpoints', () => {
    const papersSrc = readSource('functions/api/utils/papers.ts')
    expect(papersSrc).not.toMatch(/\bawait\s+fetch\(/)
    expect((papersSrc.match(/fetchWithTimeout\(/g) || []).length).toBeGreaterThanOrEqual(6)

    const arxivSrc = readSource('functions/api/routes/arxiv.ts')
    expect(arxivSrc).not.toMatch(/\bawait\s+fetch\(/)
    expect((arxivSrc.match(/fetchWithTimeout\(/g) || []).length).toBeGreaterThanOrEqual(2)
    expect(arxivSrc).toContain('MAX_PROXY_PDF_BYTES')
    expect(arxivSrc).toContain('MAX_PROXY_MARKDOWN_BYTES')
  })

  it('video.ts clamps Range requests via parseHttpByteRange to prevent Worker memory exhaustion', () => {
    const src = readSource('functions/api/routes/video.ts')
    expect(src).toContain('parseHttpByteRange(')
    expect(src).toContain('MAX_RANGE_BYTES')
    const capped = parseHttpByteRange('bytes=0-105165865', 105165866, 5 * 1024 * 1024, 2 * 1024 * 1024)
    expect(capped).toEqual({ start: 0, end: 5 * 1024 * 1024 - 1 })
    expect(parseHttpByteRange('bytes=-', 105165866, 5 * 1024 * 1024, 2 * 1024 * 1024)).toBeNull()
  })

  it('seminars.ts uses parsePositiveIntId for interest-toggle and link-presentation-paper IDs', () => {
    const src = readSource('functions/api/routes/seminars.ts')
    expect(src).not.toContain('const itemId = Number(body.item_id')
    expect(src).not.toContain('const seminarId = Number(body.seminar_id)')
    expect(src).not.toContain('const presentationId = Number(body.presentation_id)')
    expect(src).toContain('parsePositiveIntId(body.item_id ?? body.id)')
    expect(src).toContain('parsePositiveIntId(body.seminar_id)')
    expect(src).toContain('parsePositiveIntId(body.presentation_id)')
  })
})
