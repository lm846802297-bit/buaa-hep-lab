import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const apiDir = path.resolve(__dirname, '../api')
const servicesDir = path.resolve(__dirname, '../services')

describe('Wave 104 — 100% src/api & src/services Direct Coverage and Transport/SSE/AI-Config Hardening Guards', () => {
  it('maintains 100% (2/2) direct .test.js coverage across frontend/src/api/', () => {
    const apiModules = fs
      .readdirSync(apiDir)
      .filter((f) => /\.(?:js|ts)$/.test(f) && !/\.test\.(?:js|ts)$/.test(f))
      .sort()

    expect(apiModules).toEqual(['client.js', 'mailboxStream.js'])
    for (const mod of apiModules) {
      const testFile = mod.replace(/\.(js|ts)$/, '.test.$1')
      expect(fs.existsSync(path.join(apiDir, testFile)), `Missing direct unit test for api/${mod}`).toBe(true)
    }
  })

  it('maintains 100% (4/4) direct .test.js coverage across frontend/src/services/', () => {
    const serviceModules = fs
      .readdirSync(servicesDir)
      .filter((f) => /\.(?:js|ts)$/.test(f) && !/\.test\.(?:js|ts)$/.test(f))
      .sort()

    expect(serviceModules).toEqual([
      'aiConfigState.js',
      'aiService.js',
      'arxivFulltextService.js',
      'siteSearchService.js',
    ])
    for (const mod of serviceModules) {
      const testFile = mod.replace(/\.(js|ts)$/, '.test.$1')
      expect(fs.existsSync(path.join(servicesDir, testFile)), `Missing direct unit test for services/${mod}`).toBe(true)
    }
  })

  it('enforces Wave 104 security invariants across client.js, mailboxStream.js, and aiConfigState.js', () => {
    const clientSrc = fs.readFileSync(path.join(apiDir, 'client.js'), 'utf8')
    expect(clientSrc).toContain('export function shouldAttachAuthHeader(')
    expect(clientSrc).toContain('export function buildRequestUrl(')
    expect(clientSrc).toContain('encodeURIComponent(scope)')
    expect(clientSrc).toContain('CONTROL_CHAR_RE')

    const sseSrc = fs.readFileSync(path.join(apiDir, 'mailboxStream.js'), 'utf8')
    expect(sseSrc).toContain('MAX_SSE_BUFFER_BYTES')
    expect(sseSrc).toContain('decoder.decode()')
    expect(sseSrc).toContain('reader.cancel()')
    expect(sseSrc).toContain('typeof response.body.getReader')

    const aiSrc = fs.readFileSync(path.join(servicesDir, 'aiConfigState.js'), 'utf8')
    expect(aiSrc).toContain('export function isValidAiBaseUrl(')
    expect(aiSrc).toContain('export const MAX_PAPER_TRANSLATIONS = 200')
    expect(aiSrc).toContain('FORBIDDEN_RECORD_KEYS')
    expect(aiSrc).toContain('isValidCalendarDate')
    expect(aiSrc).not.toMatch(/(?:from|import)\s*\(?\s*['"][^'"]*aiService/)
  })
})
