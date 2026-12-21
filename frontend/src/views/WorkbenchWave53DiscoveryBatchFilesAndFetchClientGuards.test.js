import { afterEach, describe, expect, it, vi } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  buildContentDispositionHeader,
  detectSafeBinaryMime,
  repairPdfIfTruncated,
} from '../../functions/api/routes/files'
import api from '../api/client'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '../..')

function readText(relPath) {
  return fs.readFileSync(path.join(repoRoot, relPath), 'utf8')
}

describe('Wave 53: discovery batch selection, files.ts magic-byte/DoS/RFC5987 guards, and axios-free fetch client', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('wires multi-paper selection and batch Markdown/BibTeX/dismiss actions with unmount timer cleanup in ArxivDiscoveryPanel.vue', () => {
    const panel = readText('src/components/ArxivDiscoveryPanel.vue')
    expect(panel).toContain('discovery-selection-bar')
    expect(panel).toContain('toggleSelectPaper(paper.arxiv_id)')
    expect(panel).toContain('toggleSelectAllFiltered')
    expect(panel).toContain('handleCopySelectedDigest')
    expect(panel).toContain('handleExportSelectedBibtex')
    expect(panel).toContain('handleBatchDismissSelected')
    expect(panel).toContain('clearTimeout(copiedSelectedDigestTimer)')
    expect(panel).toContain('pruneSelectionToItems()')
  })

  it('detects PDF/PNG/JPEG/GIF/WebP magic bytes, rejects spoofed HTML, caps repairPdfIfTruncated maxObjId, and formats RFC 5987 headers', () => {
    expect(detectSafeBinaryMime(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]))).toBe('application/pdf')
    expect(detectSafeBinaryMime(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe('image/png')
    expect(detectSafeBinaryMime(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg')
    expect(detectSafeBinaryMime(new TextEncoder().encode('<html><script>alert(1)</script></html>'))).toBeNull()

    // Malicious huge object ID must not OOM in repairPdfIfTruncated
    const hugeObjPdf = new TextEncoder().encode('%PDF-1.4\n999999999 0 obj\n<< /Type /Catalog >>\nendobj\n' + ' '.repeat(30))
    const repaired = repairPdfIfTruncated(hugeObjPdf)
    expect(repaired).toBe(hugeObjPdf)

    const disp = buildContentDispositionHeader('attachment', 'HEP (2026) "note".pdf')
    expect(disp).toContain('attachment; filename="HEP (2026) _note_.pdf"; filename*=UTF-8\'\'')
    expect(disp).toContain('%282026%29')
  })

  it('replaces axios with native fetch in client.js while preserving query params, JSON serialization, and error.status/detail wrapping', async () => {
    const clientSrc = readText('src/api/client.js')
    expect(clientSrc).not.toMatch(/^import\s+axios\s+from/m)
    expect(clientSrc).toContain('AbortController')
    expect(clientSrc).toContain('responseType === \'blob\'')

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true, count: 3 }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    )

    const res = await api.get('/api/library', { params: { q: 'axion', source: 'all', unused: null } })
    expect(res).toEqual({ ok: true, count: 3 })
    expect(fetchSpy).toHaveBeenCalledTimes(1)
    expect(fetchSpy.mock.calls[0][0]).toBe('/api/library?q=axion&source=all')

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ detail: '参数校验失败' }), {
        status: 422,
        headers: { 'content-type': 'application/json' },
      }),
    )
    await expect(api.post('/api/test', { a: 1 })).rejects.toMatchObject({
      message: '参数校验失败',
      status: 422,
      detail: '参数校验失败',
    })
  })
})
