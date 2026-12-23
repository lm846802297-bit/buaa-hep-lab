import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const utilsDir = path.resolve(__dirname, '../utils')

describe('Wave 107 — 100% src/utils/ Direct Coverage & Security Invariant Guards', () => {
  it('maintains 100% (64/64) direct .test.{js,ts} unit coverage across frontend/src/utils/', () => {
    const modules = fs
      .readdirSync(utilsDir)
      .filter((f) => /\.(?:js|ts)$/.test(f) && !/\.test\.(?:js|ts)$/.test(f))
      .sort()

    expect(modules.length).toBe(64)
    for (const mod of modules) {
      const stem = mod.replace(/\.(?:js|ts)$/, '')
      const hasDirectTest =
        fs.existsSync(path.join(utilsDir, `${stem}.test.js`)) ||
        fs.existsSync(path.join(utilsDir, `${stem}.test.ts`))
      expect(hasDirectTest, `Missing direct unit test for utils/${mod}`).toBe(true)
    }
  })

  it('enforces Wave 107 security & robustness invariants across hardened utility modules', () => {
    const arxivSrc = fs.readFileSync(path.join(utilsDir, 'arxivDiscoveryPresets.js'), 'utf8')
    expect(arxivSrc).toContain('DISCOVERY_CONTROL_CHAR_RE')
    expect(arxivSrc).toContain('function sanitizeDiscoveryHttpUrl(')

    const guideSrc = fs.readFileSync(path.join(utilsDir, 'researchProjectGuide.js'), 'utf8')
    expect(guideSrc).toContain('FORBIDDEN_KEYS')
    expect(guideSrc).toContain('function isSafeHttpUrl(')
    expect(guideSrc).toContain('function cleanSingleLine(')

    const learningSrc = fs.readFileSync(path.join(utilsDir, 'learning.js'), 'utf8')
    expect(learningSrc).toContain('export function sanitizeLearningFilename(')

    const weatherSrc = fs.readFileSync(path.join(utilsDir, 'homeWeather.js'), 'utf8')
    expect(weatherSrc).toContain('Object.prototype.hasOwnProperty.call(WEATHER_CODE_LABELS')
    expect(weatherSrc).toContain('function finiteNumber(')

    const navbarSrc = fs.readFileSync(path.join(utilsDir, 'navbarRuntime.js'), 'utf8')
    expect(navbarSrc).toContain('try { hasPinGuided =')
    expect(navbarSrc).toContain('try { hasPeeked =')

    const confSrc = fs.readFileSync(path.join(utilsDir, 'homeConferences.js'), 'utf8')
    expect(confSrc).toContain('ISO_DATE_RE')
    expect(confSrc).toContain('Number.isFinite(diff)')

    const schedSrc = fs.readFileSync(path.join(utilsDir, 'scheduleCore.js'), 'utf8')
    expect(schedSrc).toContain('!Number.isFinite(count)')

    const tutSrc = fs.readFileSync(path.join(utilsDir, 'tutorialEligibility.js'), 'utf8')
    expect(tutSrc).toContain('export function resetTutorialEligibilityForTest()')
    expect(tutSrc).toContain('Array.isArray(cachedUser)')

    const natSrc = fs.readFileSync(path.join(utilsDir, 'nationalDayAssets.js'), 'utf8')
    expect(natSrc).toContain('HEX6_RE')
  })
})
