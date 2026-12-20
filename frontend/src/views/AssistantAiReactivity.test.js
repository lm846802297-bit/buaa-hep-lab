import { describe, it, expect, beforeEach, vi } from 'vitest'
import fs from 'fs'
import path from 'path'
import { parse, compileScript } from '@vue/compiler-sfc'
import {
  saveAiConfig,
  setAiConnectivityPassed,
} from '../services/aiService'

describe('AssistantView Web-Only Architecture & Global AI Config Reactivity', () => {
  const assistantPath = path.resolve(__dirname, 'AssistantView.vue')
  const assistantContent = fs.readFileSync(assistantPath, 'utf8')
  const assistantParsed = parse(assistantContent)

  const mailboxPath = path.resolve(__dirname, 'MailboxView.vue')
  const mailboxContent = fs.readFileSync(mailboxPath, 'utf8')

  const arxivPath = path.resolve(__dirname, 'ArxivFeedView.vue')
  const arxivContent = fs.readFileSync(arxivPath, 'utf8')

  let store = {}
  beforeEach(() => {
    store = {}
    global.localStorage = {
      getItem: vi.fn((key) => store[key] !== undefined ? store[key] : null),
      setItem: vi.fn((key, val) => { store[key] = String(val) }),
      removeItem: vi.fn((key) => { delete store[key] }),
      clear: vi.fn(() => { store = {} })
    }
  })

  it('compiles AssistantView SFC cleanly without any API key or provider configuration logic', () => {
    const compiled = compileScript(assistantParsed.descriptor, { id: 'test-assistant-web-only' })
    const bindings = compiled.bindings || {}
    expect('WEB_AI_TOOLS' in bindings).toBe(true)
    expect('promptText' in bindings).toBe(true)
    expect('launchChatGptWithPrompt' in bindings).toBe(true)
    expect('launchAlphaxivWithPrompt' in bindings).toBe(true)
    expect('openChatGptCompanionWindow' in bindings).toBe(true)
    expect('loadAlphaxivInWorkbench' in bindings).toBe(true)
    expect(assistantContent).not.toContain('aiService')
    expect(assistantContent).not.toContain('testAiConnection')
    expect(assistantContent).not.toContain('sendChatMessageStream')
    expect(assistantContent).not.toContain('PRESET_PROVIDERS')
  })

  it('exclusively integrates ChatGPT and alphaXiv web editions with zero Codex or other AI services', () => {
    expect(assistantContent).toContain('https://chatgpt.com/')
    expect(assistantContent).toContain('https://www.alphaxiv.org/')
    expect(assistantContent).toContain('ChatGPT 网页版')
    expect(assistantContent).toContain('alphaXiv 网页版')
    expect(assistantContent).not.toContain('https://chatgpt.com/codex')
    expect(assistantContent.toLowerCase()).not.toContain('codex')
    for (const forbidden of ['DeepSeek', 'deepseek', '硅基流动', 'SiliconFlow', 'Moonshot', 'Ollama', 'Claude', 'Gemini', 'Qwen', 'Kimi', 'apiKey']) {
      expect(assistantContent, `AssistantView must not reference ${forbidden}`).not.toContain(forbidden)
    }
  })

  it('preserves labhub-ai-config-changed listeners in MailboxView and ArxivFeedView', () => {
    expect(mailboxContent).toContain("window.addEventListener('labhub-ai-config-changed', refreshAiState)")
    expect(mailboxContent).toContain("window.removeEventListener('labhub-ai-config-changed', refreshAiState)")
    expect(arxivContent).toContain("window.addEventListener('labhub-ai-config-changed', checkAiReady)")
    expect(arxivContent).toContain("window.removeEventListener('labhub-ai-config-changed', checkAiReady)")
  })

  it('dispatches labhub-ai-config-changed event when saving config or updating connectivity in aiService', () => {
    const events = []
    const originalWindow = global.window
    global.window = { dispatchEvent: vi.fn((evt) => events.push(evt.type)) }
    try {
      setAiConnectivityPassed(true)
      expect(events).toContain('labhub-ai-config-changed')
      events.length = 0
      saveAiConfig({ provider: 'deepseek', baseUrl: 'https://api.deepseek.com/v1' })
      expect(events).toContain('labhub-ai-config-changed')
    } finally {
      global.window = originalWindow
    }
  })
})

describe('Cloudflare _headers CSP allows inline alphaXiv iframe', () => {
  it('permits framing https://www.alphaxiv.org in frontend/public/_headers', () => {
    const headersPath = path.resolve(__dirname, '../../public/_headers')
    const headersTxt = fs.readFileSync(headersPath, 'utf-8')
    expect(headersTxt).toContain("frame-src 'self' https://www.alphaxiv.org https://alphaxiv.org")
  })
})
