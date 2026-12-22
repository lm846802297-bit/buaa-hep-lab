import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  AI_CONNECTIVITY_KEY,
  AI_STORAGE_KEY,
  DEFAULT_AI_CONFIG,
  MAX_PAPER_TRANSLATIONS,
  PAPER_TRANSLATIONS_STORAGE_KEY,
  isAiAssistantReady,
  isModelVisionCapable,
  isValidAiBaseUrl,
  loadAiConfig,
  loadPaperTranslations,
  normalizeModelItem,
  normalizeNoticeDates,
  sanitizeReasoningEffort,
  saveAiConfig,
  savePaperTranslation,
  setAiConnectivityPassed,
} from './aiConfigState'

function createMockStorage() {
  const map = new Map()
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)) },
    removeItem: (k) => { map.delete(k) },
    clear: () => { map.clear() },
  }
}

describe('services/aiConfigState — config validation, URL safety, translation cache LRU & Chinese date parsing', () => {
  const originalLocalStorage = globalThis.localStorage

  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: createMockStorage(),
      configurable: true,
      writable: true,
    })
  })

  afterEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: originalLocalStorage,
      configurable: true,
      writable: true,
    })
    vi.restoreAllMocks()
  })

  it('validates AI base URLs strictly to http/https without control chars or whitespace', () => {
    expect(isValidAiBaseUrl('https://api.deepseek.com/v1')).toBe(true)
    expect(isValidAiBaseUrl('http://localhost:11434/v1')).toBe(true)
    expect(isValidAiBaseUrl('javascript:alert(1)')).toBe(false)
    expect(isValidAiBaseUrl('file:///etc/passwd')).toBe(false)
    expect(isValidAiBaseUrl('ftp://example.com/v1')).toBe(false)
    expect(isValidAiBaseUrl('//evil.example/v1')).toBe(false)
    expect(isValidAiBaseUrl('https://api.deepseek.com/v1\nX-Test: 1')).toBe(false)
    expect(isValidAiBaseUrl('https://api.deepseek.com/ v1')).toBe(false)

    saveAiConfig({ provider: 'ollama', baseUrl: 'javascript:alert(1)', apiKey: '' })
    setAiConnectivityPassed(true)
    expect(isAiAssistantReady()).toBe(false)
  })

  it('handles corrupted localStorage JSON, clamps temperature to [0, 2], and filters null models safely', () => {
    localStorage.setItem(AI_STORAGE_KEY, '["not","an","object"]')
    expect(loadAiConfig()).toEqual(DEFAULT_AI_CONFIG)

    localStorage.setItem(AI_STORAGE_KEY, 'null')
    expect(loadAiConfig()).toEqual(DEFAULT_AI_CONFIG)

    localStorage.setItem(
      AI_STORAGE_KEY,
      JSON.stringify({
        provider: 'custom',
        baseUrl: 'https://proxy.example/v1',
        temperature: 99,
        models: [null, undefined, 'gpt-4o-mini'],
      })
    )
    const cfg = loadAiConfig()
    expect(cfg.temperature).toBe(2)
    expect(cfg.models).toHaveLength(1)
    expect(cfg.models[0].id).toBe('gpt-4o-mini')
    expect(cfg.models[0].supportsVision).toBe(true)

    localStorage.setItem(AI_STORAGE_KEY, JSON.stringify({ temperature: -5 }))
    expect(loadAiConfig().temperature).toBe(0)

    localStorage.setItem(AI_STORAGE_KEY, JSON.stringify({ temperature: 'NaN' }))
    expect(loadAiConfig().temperature).toBe(DEFAULT_AI_CONFIG.temperature)
    expect(normalizeModelItem(null)).toBeNull()
  })

  it('sanitizes reasoning effort and evaluates vision capability accurately', () => {
    expect(sanitizeReasoningEffort('HIGH')).toBe('high')
    expect(sanitizeReasoningEffort('off')).toBeNull()
    expect(sanitizeReasoningEffort('none')).toBeNull()
    expect(sanitizeReasoningEffort('invalid-level')).toBeNull()

    expect(isModelVisionCapable({ provider: 'deepseek', model: 'deepseek-chat' })).toBe(false)
    expect(isModelVisionCapable({ provider: 'siliconflow', model: 'Qwen/Qwen2.5-VL-72B-Instruct' })).toBe(true)
    expect(isModelVisionCapable({ provider: 'openai', model: 'gpt-4o-mini' })).toBe(true)
  })

  it('rejects non-object cache payloads, blocks prototype-polluting paper keys, and evicts oldest translations beyond MAX_PAPER_TRANSLATIONS', () => {
    localStorage.setItem(PAPER_TRANSLATIONS_STORAGE_KEY, '[1,2,3]')
    expect(loadPaperTranslations()).toEqual({})

    expect(savePaperTranslation('__proto__', { title: 'evil' })).toBeUndefined()
    expect(savePaperTranslation('constructor', { title: 'evil' })).toBeUndefined()
    expect(savePaperTranslation('prototype', { title: 'evil' })).toBeUndefined()
    expect(({}).title).toBeUndefined()

    const seeded = {}
    for (let i = 0; i < MAX_PAPER_TRANSLATIONS; i++) {
      seeded[`2401.${String(i).padStart(5, '0')}`] = { title: `Paper ${i}`, updatedAt: 1000 + i }
    }
    localStorage.setItem(PAPER_TRANSLATIONS_STORAGE_KEY, JSON.stringify(seeded))

    const updated = savePaperTranslation('2605.99999', { title: 'Newest Paper' })
    expect(Object.keys(updated)).toHaveLength(MAX_PAPER_TRANSLATIONS)
    expect(updated['2605.99999'].title).toBe('Newest Paper')
    expect(updated['2401.00000']).toBeUndefined()
    expect(updated['2401.00001']).toBeDefined()
  })

  it('parses Chinese full dates preserving future year, rejects impossible calendar dates, and handles leap-year adjustment safely', () => {
    // Regression: Chinese full date "2027年5月8日" must preserve 2027 instead of overwriting with currentYear 2026
    const cnFull = normalizeNoticeDates('2026年12月20日', '2027年5月8日', '2026-12-15')
    expect(cnFull).toEqual({ start_date: '2026-12-20', end_date: '2027-05-08' })

    // Invalid calendar dates must not leak raw invalid strings
    const invalid = normalizeNoticeDates('2026-99-99', '2026-02-31', '2026-04-15')
    expect(invalid).toEqual({ start_date: '2026-04-15', end_date: '' })

    // Hallucinated leap-day in past leap year (2024-02-29) adjusted to non-leap 2026 clamps to 2026-02-28
    const leapFix = normalizeNoticeDates('2024-02-29', '2024-03-10', '2026-02-01')
    expect(leapFix).toEqual({ start_date: '2026-02-28', end_date: '2026-03-10' })
  })
})
