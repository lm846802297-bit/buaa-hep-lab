import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  ARXIV_INTERESTS_PROFILE_SCHEMA,
  highlightMatchedTermsHtml,
  parseArxivInterestsProfile,
  serializeArxivInterestsProfile,
} from '../utils/arxivDiscoveryPresets'
import { createFallbackWeather, weatherLabel } from '../utils/homeWeather'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '../..')

function readText(relPath) {
  return fs.readFileSync(path.join(repoRoot, relPath), 'utf8')
}

describe('Wave 52: discovery keyword highlight & profile JSON, library/resources/account guards, and HomeView lazy split', () => {
  it('highlights matched keywords outside HTML tags and KaTeX subtrees without corrupting math or void tags', () => {
    const html = 'Axion <span class="katex"><span class="katex-mathml">axion<br></span></span> and LISA gravitational wave &amp; GW highway'
    const out = highlightMatchedTermsHtml(html, ['axion', 'LISA', 'GW'])
    expect(out).toContain('<mark class="discovery-hit">Axion</mark>')
    expect(out).toContain('<span class="katex"><span class="katex-mathml">axion<br></span></span>')
    expect(out).toContain('<mark class="discovery-hit">LISA</mark>')
    expect(out).toContain('<mark class="discovery-hit">GW</mark>')
    expect(out).not.toContain('<mark class="discovery-hit">gw</mark>ay')
    expect(out).toContain('&amp;')
  })

  it('round-trips arXiv interest profile JSON with strict direction/category/max_results validation', () => {
    const raw = serializeArxivInterestsProfile({
      directions: ['dark_matter', 'nonexistent_dir'],
      categories: ['hep-ph', 'astro-ph.CO'],
      keywords: ['axion', 'axion', 'SMEFT'],
      exclude_keywords: ['lattice'],
      max_results: 20,
    })
    const parsedObj = JSON.parse(raw)
    expect(parsedObj.schema).toBe(ARXIV_INTERESTS_PROFILE_SCHEMA)
    expect(parsedObj.directions).toEqual(['dark_matter'])

    const imported = parseArxivInterestsProfile(raw)
    expect(imported.ok).toBe(true)
    expect(imported.profile).toEqual({
      directions: ['dark_matter'],
      categories: ['hep-ph', 'astro-ph.CO'],
      keywords: ['axion', 'SMEFT'],
      exclude_keywords: ['lattice'],
      max_results: 20,
    })

    expect(parseArxivInterestsProfile('{bad json').ok).toBe(false)
    expect(parseArxivInterestsProfile(JSON.stringify({ directions: [], categories: [], keywords: [] })).ok).toBe(false)

    const panel = readText('src/components/ArxivDiscoveryPanel.vue')
    expect(panel).toContain('renderHighlightedText(paper.title, paper)')
    expect(panel).toContain('renderHighlightedText(paper.abstract, paper)')
    expect(panel).toContain('handleExportInterestsProfile')
    expect(panel).toContain('handleImportInterestsProfile')
  })

  it('guards library.ts against empty-ID LIKE matches & alias favorite leaks, allows nullable fields on PUT resources, and sniffs/GCs avatars in account.ts', () => {
    const libraryTs = readText('functions/api/routes/library.ts')
    expect(libraryTs).toContain("lp.arxiv_id IS NOT NULL AND TRIM(lp.arxiv_id) != ''")
    expect(libraryTs).toContain('INSTR(sp.arxiv_id, lp.arxiv_id) > 0')
    expect(libraryTs).toContain('INSTR(ap.arxiv_id, lp.arxiv_id) > 0')
    expect(libraryTs).not.toContain("LIKE '%' || lp.arxiv_id || '%'")
    expect(libraryTs).toContain('SELECT alias_id FROM library_aliases WHERE library_id = ?')
    expect(libraryTs).toContain("DELETE FROM favorites WHERE kind = 'paper' AND target IN")

    const resourcesTs = readText('functions/api/routes/resources.ts')
    const putStart = resourcesTs.indexOf("app.put('/books/:id'")
    const putBlock = resourcesTs.slice(putStart, resourcesTs.indexOf("app.delete('/books/:id'", putStart))
    expect(putBlock).toContain("body.original_title !== undefined && body.original_title !== null && typeof body.original_title !== 'string'")
    expect(putBlock).toContain("body.authors !== undefined && body.authors !== null && typeof body.authors !== 'string'")
    expect(putBlock).toContain("body.description !== undefined && body.description !== null && typeof body.description !== 'string'")

    const accountTs = readText('functions/api/routes/account.ts')
    expect(accountTs).toContain('function detectAvatarImageMime(bytes: Uint8Array)')
    expect(accountTs).toContain('const byteLength = buffer.byteLength')
    expect(accountTs).toContain('detectAvatarImageMime(uint8)')
    expect(accountTs).toContain('SELECT COUNT(*) as cnt FROM users WHERE avatar = ? AND id != ?')
    expect(accountTs).toContain('DELETE FROM uploaded_files WHERE id = ?')
  })

  it('lazy-loads HomeView weather fetcher and Bento drag controller on demand with unmount/release guards', () => {
    const home = readText('src/views/HomeView.vue')
    expect(home).not.toMatch(/^import .*homeWeather/m)
    expect(home).not.toMatch(/^import .*homeBentoDrag/m)
    expect(home).toContain("import('../utils/homeWeather')")
    expect(home).toContain("import('../utils/homeBentoDrag')")
    expect(home).toContain('weatherAbortCtrl?.abort()')
    expect(home).toContain('releasedBeforeLoad')

    expect(weatherLabel(0)).toBe('晴')
    expect(weatherLabel(999)).toBe('天气观测')
    const fb = createFallbackWeather('BUAA')
    expect(fb.loading).toBe(false)
    expect(fb.label).toContain('BUAA')
    expect(fb.daily).toHaveLength(4)
  })
})
