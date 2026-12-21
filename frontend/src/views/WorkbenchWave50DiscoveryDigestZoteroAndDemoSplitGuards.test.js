import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  buildInspireSearchUrl,
  buildArxivMarkdownDigest,
  DEMO_DISCOVERY_CANDIDATES,
} from '../utils/arxivDiscoveryPresets'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '../../..')

function readText(relPath) {
  return fs.readFileSync(path.join(repoRoot, relPath), 'utf8')
}

describe('Wave 50 guards: INSPIRE-HEP & Markdown digest, Zotero non-arXiv/default-collection fixes, and lazy demo split', () => {
  it('builds valid INSPIRE-HEP search URLs and Markdown reading digests', () => {
    expect(buildInspireSearchUrl('2602.04118v2')).toBe(
      'https://inspirehep.net/literature?q=eprint%3A2602.04118'
    )
    expect(buildInspireSearchUrl('arXiv:hep-ph/0501234v1')).toBe(
      'https://inspirehep.net/literature?q=eprint%3Ahep-ph%2F0501234'
    )
    expect(buildInspireSearchUrl('doi:10.1103/PhysRevD.105.012345')).toBe('')
    expect(buildInspireSearchUrl('url:https://example.com/paper')).toBe('')
    expect(buildInspireSearchUrl('')).toBe('')

    const digest = buildArxivMarkdownDigest([
      {
        ...DEMO_DISCOVERY_CANDIDATES[0],
        match_score: 92,
        matched_directions: ['暗物质物理'],
        matched_keywords: ['dark photon'],
      },
    ])
    expect(digest).toContain('# arXiv 推荐文献清单（1 篇）')
    expect(digest).toContain('Sub-GeV Dark Photon Dark Matter Searches')
    expect(digest).toContain('匹配 92%')
    expect(digest).toContain('[INSPIRE](https://inspirehep.net/literature?q=eprint%3A2602.04118)')
    expect(digest).toContain('暗物质物理')
    expect(buildArxivMarkdownDigest([])).toBe('')
  })

  it('wires INSPIRE link and copy-markdown-digest controls into ArxivDiscoveryPanel.vue', () => {
    const panel = readText('frontend/src/components/ArxivDiscoveryPanel.vue')
    expect(panel).toContain('buildInspireSearchUrl')
    expect(panel).toContain('buildArxivMarkdownDigest')
    expect(panel).toContain('handleCopyMarkdownDigest')
    expect(panel).toContain('复制清单')
    expect(panel).toContain('INSPIRE')
    expect(panel).toContain('clearTimeout(copiedDigestTimer)')
  })

  it('fixes Zotero non-arXiv doi:/url: item payloads and defers default collection persistence until after creation succeeds', () => {
    const zotero = readText('frontend/functions/api/routes/zotero.ts')
    expect(zotero).toContain('const isSyntheticDoi = /^doi:/i.test(rawArxiv);')
    expect(zotero).toContain('const isSyntheticUrl = /^url:/i.test(rawArxiv);')
    expect(zotero).toContain("const resolvedItemType = isArxivPreprint ? 'preprint' : (cleanDoi || journal ? 'journalArticle' : 'document');")
    expect(zotero).toContain('itemPayload.publicationTitle = journal;')

    const createSuccessIdx = zotero.indexOf('parentItemKey = successList[0].key;')
    const defaultUpdateIdx = zotero.indexOf('UPDATE users SET zotero_default_collection = ? WHERE id = ?')
    expect(createSuccessIdx).toBeGreaterThan(-1)
    expect(defaultUpdateIdx).toBeGreaterThan(createSuccessIdx)
  })

  it('lazy-splits extended demo routes out of demoAdapter.js into demoExtendedHandlers.js', () => {
    const adapter = readText('frontend/src/mock/demoAdapter.js')
    const extended = readText('frontend/src/mock/demoExtendedHandlers.js')

    expect(adapter).not.toMatch(/^import .*demoExtendedHandlers/m)
    expect(adapter).toContain("await import('./demoExtendedHandlers')")
    expect(adapter).not.toContain("cleanUrl.startsWith('/api/mailbox')")
    expect(adapter).not.toContain("cleanUrl.startsWith('/api/zotero')")
    expect(extended).toContain('export function handleExtendedArxivDemoRoute')
    expect(extended).toContain('export function handleExtendedDemoRoute')
    expect(extended).toContain("cleanUrl.startsWith('/api/mailbox')")
    expect(extended).toContain("cleanUrl.startsWith('/api/zotero')")
  })
})
