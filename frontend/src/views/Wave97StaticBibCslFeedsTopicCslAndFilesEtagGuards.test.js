import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const frontendDir = path.resolve(__dirname, '../..')

function readRel(rel) {
  return fs.readFileSync(path.join(frontendDir, rel), 'utf8')
}

describe('Wave 97: Static /publications.bib & /publications.csl.json feeds, topic CSL-JSON export, and /api/files ETag/304', () => {
  it('emits static publications.bib and publications.csl.json in prerender-public.mjs and sets MIME/cache headers', () => {
    const prerender = readRel('scripts/prerender-public.mjs')
    expect(prerender).toContain("publicationBibtex, publicationCslJson")
    expect(prerender).toContain("join(outputDir, 'publications.bib')")
    expect(prerender).toContain("join(outputDir, 'publications.csl.json')")

    const headers = readRel('public/_headers')
    expect(headers).toContain('/publications.bib')
    expect(headers).toContain('Content-Type: application/x-bibtex; charset=utf-8')
    expect(headers).toContain('/publications.csl.json')
    expect(headers).toContain('Content-Type: application/vnd.citationstyles.csl+json; charset=utf-8')
  })

  it('wires bilingual CSL-JSON topic export in ResearchTopicView.vue and publicSubpageI18n.js', () => {
    const view = readRel('src/views/ResearchTopicView.vue')
    expect(view).toContain('publicationCslJson')
    expect(view).toContain('function downloadTopicCslJson()')
    expect(view).toContain('papers.csl.json')
    expect(view).toContain("t('topicPage.exportTopicCslJson')")

    const i18n = readRel('src/content/publicSubpageI18n.js')
    expect(i18n).toContain("exportTopicCslJson: '导出本方向 CSL-JSON'")
    expect(i18n).toContain("exportTopicCslJson: 'Export Topic CSL-JSON'")
  })

  it('enforces strong ETag + If-None-Match 304 before R2 fetch and Vary: Authorization in files.ts', () => {
    const filesSrc = readRel('functions/api/routes/files.ts')
    const matchIdx = filesSrc.indexOf('matchesIfNoneMatch(')
    const r2Idx = filesSrc.indexOf('c.env.FILES_BUCKET.get(fileId)')
    expect(matchIdx).toBeGreaterThan(-1)
    expect(r2Idx).toBeGreaterThan(matchIdx)
    expect(filesSrc).toContain('status: 304')
    expect(filesSrc).toContain("headers.set('Vary', 'Authorization')")
    expect(filesSrc).toContain("headers.set('ETag', etag)")
  })
})
