import { describe, expect, it } from 'vitest'
import { getHubExternalUrl, isHubEnabled, parseBooleanFlag } from './siteMode'

describe('siteMode deployment helpers', () => {
  it('parses boolean environment flags safely', () => {
    expect(parseBooleanFlag(undefined, true)).toBe(true)
    expect(parseBooleanFlag('', false)).toBe(false)
    expect(parseBooleanFlag('false', true)).toBe(false)
    expect(parseBooleanFlag('0', true)).toBe(false)
    expect(parseBooleanFlag('off', true)).toBe(false)
    expect(parseBooleanFlag('true', false)).toBe(true)
    expect(parseBooleanFlag('1', false)).toBe(true)
    expect(parseBooleanFlag('yes', false)).toBe(true)
  })

  it('defaults /hub to enabled and disables it when VITE_ENABLE_HUB=false', () => {
    expect(isHubEnabled({})).toBe(true)
    expect(isHubEnabled({ VITE_ENABLE_HUB: 'true' })).toBe(true)
    expect(isHubEnabled({ VITE_ENABLE_HUB: 'false' })).toBe(false)
    expect(isHubEnabled({ VITE_ENABLE_HUB: '0' })).toBe(false)
  })

  it('validates external hub URLs and rejects unsafe protocols', () => {
    expect(getHubExternalUrl({})).toBe('')
    expect(getHubExternalUrl({ VITE_HUB_EXTERNAL_URL: 'https://hub.example.org/app' })).toBe('https://hub.example.org/app')
    expect(getHubExternalUrl({ VITE_HUB_EXTERNAL_URL: 'javascript:alert(1)' })).toBe('')
    expect(getHubExternalUrl({ VITE_HUB_EXTERNAL_URL: 'not-a-url' })).toBe('')
  })
})
