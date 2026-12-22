import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const srcDir = path.resolve(__dirname, '..')
const routerDir = path.join(srcDir, 'router')
const utilsDir = path.join(srcDir, 'utils')

describe('Wave 105 — 100% src/router Direct Coverage & Email/Scraper/Head/Route/Scope/Command Security Guards', () => {
  it('maintains 100% (2/2) direct .test.js coverage across frontend/src/router/', () => {
    const routerModules = fs
      .readdirSync(routerDir)
      .filter((f) => /\.(?:js|ts)$/.test(f) && !/\.test\.(?:js|ts)$/.test(f))
      .sort()

    expect(routerModules).toEqual(['authRedirect.js', 'index.js'])
    for (const mod of routerModules) {
      const testFile = mod.replace(/\.(js|ts)$/, '.test.$1')
      expect(fs.existsSync(path.join(routerDir, testFile)), `Missing direct unit test for router/${mod}`).toBe(true)
    }
  })

  it('maintains direct unit test coverage across all 7 Wave 105 hardened src/utils/ security & routing modules', () => {
    const hardenedUtils = [
      'emailHtml.ts',
      'webScraper.js',
      'publicHeadMeta.js',
      'publicRouteQuery.js',
      'userScope.js',
      'commandPaletteResolver.js',
      'seminarHandoff.js',
    ]
    for (const mod of hardenedUtils) {
      const testFile = mod.replace(/\.(js|ts)$/, '.test.$1')
      expect(fs.existsSync(path.join(utilsDir, testFile)), `Missing direct unit test for utils/${mod}`).toBe(true)
    }
  })

  it('enforces Wave 105 security invariants across router, LoginView, emailHtml, webScraper, publicHeadMeta, publicRouteQuery, userScope, and resolvers', () => {
    const routerSrc = fs.readFileSync(path.join(routerDir, 'index.js'), 'utf8')
    expect(routerSrc).toContain('sanitizeAuthRedirect')
    expect(routerSrc).toContain('SAFE_HASH_SELECTOR_RE')
    expect(routerSrc).toContain('safeStorageGet')
    expect(routerSrc).toContain("typeof document === 'undefined'")

    const loginSrc = fs.readFileSync(path.join(srcDir, 'views/LoginView.vue'), 'utf8')
    expect(loginSrc).toContain("from '../router/authRedirect'")
    expect(loginSrc).toContain('router.push(sanitizeAuthRedirect(route.query.redirect))')

    const emailSrc = fs.readFileSync(path.join(utilsDir, 'emailHtml.ts'), 'utf8')
    expect(emailSrc).toContain('isSafeEmailImageDataUri')
    expect(emailSrc).toContain('isSafeEmailInlineStyle')
    expect(emailSrc).toContain('STRIPPED_EMAIL_TAGS')
    expect(emailSrc).toContain('CONTROL_CHAR_RE')

    const scraperSrc = fs.readFileSync(path.join(utilsDir, 'webScraper.js'), 'utf8')
    expect(scraperSrc).toContain('String.fromCodePoint')
    expect(scraperSrc).toContain('CONTROL_CHAR_RE')

    const headSrc = fs.readFileSync(path.join(utilsDir, 'publicHeadMeta.js'), 'utf8')
    expect(headSrc).toContain('export function normalizePublicCanonicalPath(')

    const querySrc = fs.readFileSync(path.join(utilsDir, 'publicRouteQuery.js'), 'utf8')
    expect(querySrc).toContain('export function isSafeRelativeAppUrl(')

    const scopeSrc = fs.readFileSync(path.join(utilsDir, 'userScope.js'), 'utf8')
    expect(scopeSrc).toContain('FORBIDDEN_SCOPE_NAMES')
    expect(scopeSrc).toContain('Number.isFinite')
    expect(scopeSrc).toContain('Array.isArray')
  })
})
