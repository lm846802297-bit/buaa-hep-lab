import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { resourcesCsv, resourcesMarkdown } from '../utils/resourceExport'
import { featuredPublications, publications } from '../content/lab'
import { featuredPublicationSummariesEn } from '../content/publicHomeEnContent'

const readRepoFile = (relPath) => readFileSync(resolve(process.cwd(), relPath), 'utf8')

describe('Wave 68 — Stage 1: ResourceHub Markdown & formula-safe CSV exports', () => {
  const sampleBooks = [
    {
      category: '教材',
      title: '=HYPERLINK("http://bad","QFT Textbook")',
      original_title: 'An Introduction to Quantum Field Theory',
      authors: '+Peskin & Schroeder',
      tutorial_url: 'https://example.org/notes.pdf',
      exercise_url: 'https://example.org/hw.pdf',
      github_url: 'https://github.com/example/qft',
      download_url: '/api/files/12',
      description: '-Classic particle physics reference',
    },
    {
      category: '网站',
      title: 'INSPIRE-HEP',
      authors: 'CERN',
      download_url: 'inspirehep.net',
      description: '@High-energy physics literature database',
    },
  ]

  it('exports structured Markdown catalog and neutralizes spreadsheet formula prefixes in CSV', () => {
    const md = resourcesMarkdown(sampleBooks, '教材')
    expect(md).toContain('# 资料整合清单 · 教材 (2 项)')
    expect(md).toContain('[讲义](https://example.org/notes.pdf)')
    expect(md).toContain('[下载](https://inspirehep.net)')

    const csv = resourcesCsv(sampleBooks)
    const lines = csv.split('\n')
    expect(lines).toHaveLength(3)
    expect(lines[0]).toBe('category,title,original_title,authors,tutorial_url,exercise_url,github_url,download_url,description')
    expect(lines[1]).toContain("'=HYPERLINK(")
    expect(lines[1]).toContain("'+Peskin & Schroeder")
    expect(lines[1]).toContain("'-Classic particle physics reference")
    expect(lines[2]).toContain("'@High-energy physics literature database")
    expect(lines[2]).toContain('https://inspirehep.net')
  })

  it('wires CSV and Markdown export buttons into ResourceHubView.vue', () => {
    const viewSrc = readRepoFile('src/views/ResourceHubView.vue')
    expect(viewSrc).toContain('handleDownloadResourcesCsv')
    expect(viewSrc).toContain('handleCopyResourcesMarkdown')
    expect(viewSrc).toContain('resource-export-bar')
  })
})

describe('Wave 68 — Stage 2: Mailbox test endpoint validation & safe error sanitization', () => {
  it('enforces credential length & header control char guards on POST /test and /test-smtp and removes raw SMTP error leaks', () => {
    const src = readRepoFile('functions/api/routes/mailbox.ts')
    expect(src).toContain('function formatSmtpSafeError(')
    expect(src).toContain("message: formatSmtpSafeError(connErr, 'SMTP 连接或授权码认证失败')")
    expect(src).not.toContain('SMTP 连接或授权码认证失败: ${connErr.message')
    expect((src.match(/hasHeaderControlChars\(password\)/g) || []).length).toBeGreaterThanOrEqual(2)
  })
})

describe('Wave 68 — Stage 3: Lazy featured summaryEn split (Sub-84 KB public initial bundle)', () => {
  it('removes inline summaryEn from publicHomeData.js and demoPublications.js while preserving 100% parity in lab.js', () => {
    expect(Object.keys(featuredPublicationSummariesEn)).toHaveLength(29)
    expect(featuredPublications).toHaveLength(29)
    expect(publications).toHaveLength(108)
    for (const p of featuredPublications) {
      expect(typeof p.summaryEn).toBe('string')
      expect(p.summaryEn.trim().length).toBeGreaterThanOrEqual(30)
      expect(p.summaryEn).toBe(featuredPublicationSummariesEn[p.id])
    }

    const phdSrc = readRepoFile('src/content/publicHomeData.js')
    const dpSrc = readRepoFile('src/content/demoPublications.js')
    expect(phdSrc).not.toContain('"summaryEn"')
    expect(dpSrc).not.toContain('"summaryEn"')

    const phvSrc = readRepoFile('src/views/PublicHomeView.vue')
    expect(phvSrc).toContain('featuredPublicationSummariesEn')
  })
})
