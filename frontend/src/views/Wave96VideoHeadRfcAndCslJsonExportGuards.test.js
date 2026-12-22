import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { publications } from '../content/lab'
import {
  publicationCslJson,
  singlePublicationCslItem,
  singlePublicationCslJson,
} from '../utils/publications'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const frontendDir = path.resolve(__dirname, '../..')

function readRel(rel) {
  return fs.readFileSync(path.join(frontendDir, rel), 'utf8')
}

describe('Wave 96: RFC 9110 video HEAD/timeout, CSL-JSON bibliography export, and 100% view print coverage', () => {
  it('exports valid CSL-JSON 1.0.2 records for all 108 verified publications', () => {
    const raw = publicationCslJson(publications)
    const parsed = JSON.parse(raw)
    expect(Array.isArray(parsed)).toBe(true)
    expect(parsed).toHaveLength(108)

    for (const item of parsed) {
      expect(item.id).toMatch(/^arXiv\d+/)
      expect(['article-journal', 'article']).toContain(item.type)
      expect(typeof item.title).toBe('string')
      expect(item.title.length).toBeGreaterThan(3)
      expect(Array.isArray(item.author)).toBe(true)
      expect(item.author.length).toBeGreaterThan(0)
      expect(item.issued?.['date-parts']?.[0]?.[0]).toBeGreaterThanOrEqual(2008)
      expect(item.number).toMatch(/^arXiv:/)
      expect(item.URL).toMatch(/^https:\/\//)
    }

    const publishedSample = publications.find(p => p.status === 'published' && p.doi && p.journal)
    const publishedCsl = singlePublicationCslItem(publishedSample)
    expect(publishedCsl.type).toBe('article-journal')
    expect(publishedCsl.DOI).toBe(publishedSample.doi)
    expect(publishedCsl['container-title']).toBeTruthy()

    const preprintSample = publications.find(p => p.status === 'preprint')
    const preprintCsl = JSON.parse(singlePublicationCslJson(preprintSample))
    expect(preprintCsl.type).toBe('article')
    expect(preprintCsl.genre).toBe('Preprint')
  })

  it('wires bilingual CSL-JSON batch export and per-paper CSL-JSON preview tab in PublicationsView.vue', () => {
    const src = readRel('src/views/PublicationsView.vue')
    expect(src).toContain('publicationCslJson')
    expect(src).toContain('singlePublicationCslJson')
    expect(src).toContain('function downloadCslJson()')
    expect(src).toContain('buaa-hep-publications.csl.json')
    expect(src).toContain('application/vnd.citationstyles.csl+json;charset=utf-8')
    expect(src).toContain("Download CSL-JSON (.json)")
    expect(src).toContain("导出 CSL-JSON (.json)")
    expect(src).toContain("previewCitationFormat === 'csl-json'")
    expect(src).toContain('>CSL-JSON</button>')
  })

  it('short-circuits zero-byte HEAD before chunk fetching and replaces bare fetch with fetchWithTimeout in video.ts', () => {
    const src = readRel('functions/api/routes/video.ts')
    const headIdx = src.indexOf("c.req.method === 'HEAD'")
    const fetchIdx = src.indexOf('await Promise.all(chunksToFetch.map(')
    expect(headIdx).toBeGreaterThan(-1)
    expect(fetchIdx).toBeGreaterThan(headIdx)
    expect(src).toContain('fetchWithTimeout(')
    expect(src).not.toMatch(/\bawait\s+fetch\(/)
    expect(src).toContain('buildRangeNotSatisfiableResponse')
  })

  it('achieves 100% @media print coverage across all frontend/src/views/*.vue and drops dead .topic-layout rule', () => {
    const viewsDir = path.join(frontendDir, 'src/views')
    const vueFiles = fs.readdirSync(viewsDir).filter(f => f.endsWith('.vue')).sort()
    expect(vueFiles.length).toBeGreaterThanOrEqual(20)
    const missingPrint = vueFiles.filter(f => !fs.readFileSync(path.join(viewsDir, f), 'utf8').includes('@media print'))
    expect(missingPrint).toEqual([])

    const topicView = readRel('src/views/ResearchTopicView.vue')
    expect(topicView).not.toContain('.topic-layout')
  })
})
