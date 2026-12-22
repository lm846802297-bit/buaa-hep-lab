import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MAX_SSE_BUFFER_BYTES, openMailboxSyncStream } from './mailboxStream'

function makeStreamResponse(chunks, options = {}) {
  const encoder = new TextEncoder()
  let idx = 0
  const cancel = vi.fn(async () => {})
  return {
    ok: options.ok ?? true,
    status: options.status ?? 200,
    json: options.json ?? (async () => ({})),
    cancelSpy: cancel,
    body: options.noBody
      ? null
      : {
          getReader() {
            return {
              async read() {
                if (idx >= chunks.length) return { done: true, value: undefined }
                const chunk = chunks[idx++]
                return { done: false, value: typeof chunk === 'string' ? encoder.encode(chunk) : chunk }
              },
              cancel,
            }
          },
        },
  }
}

describe('api/mailboxStream — SSE parsing, EOF flush, OOM buffer cap & stream cleanup', () => {
  const originalFetch = globalThis.fetch
  const originalLocalStorage = globalThis.localStorage

  beforeEach(() => {
    vi.restoreAllMocks()
    const storage = {
      getItem: vi.fn((k) => (k === 'labhub_token' ? 'stream-jwt' : null)),
    }
    Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true, writable: true })
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    Object.defineProperty(globalThis, 'localStorage', { value: originalLocalStorage, configurable: true, writable: true })
  })

  it('parses chunked SSE progress events, optional space after data:, and flushes trailing EOF done event without newline', async () => {
    const res = makeStreamResponse([
      'data: {"type":"progress","current":1,"total":2}\r\n',
      'data:{"type":"progress","current":2,"total":2}\n',
      'data: [DONE]\n',
      'data:{"type":"done","synced":2}', // no trailing newline!
    ])
    globalThis.fetch = vi.fn(async () => res)

    const progress = []
    let donePayload = null
    const onError = vi.fn()

    await new Promise((resolve) => {
      openMailboxSyncStream(
        'https://buaa-hep-hub.pages.dev/',
        (p) => progress.push(p),
        (d) => { donePayload = d; resolve() },
        (e) => { onError(e); resolve() }
      )
    })

    expect(globalThis.fetch).toHaveBeenCalledWith(
      'https://buaa-hep-hub.pages.dev/api/mailbox/sync-stream',
      expect.objectContaining({
        headers: { Authorization: 'Bearer stream-jwt' },
      })
    )
    expect(progress).toEqual([
      { type: 'progress', current: 1, total: 2 },
      { type: 'progress', current: 2, total: 2 },
    ])
    expect(donePayload).toEqual({ type: 'done', synced: 2 })
    expect(onError).not.toHaveBeenCalled()
  })

  it('handles HTTP error responses, missing response.body, and unsafe apiBaseUrl gracefully', async () => {
    const unsafeErr = await new Promise((resolve) => {
      openMailboxSyncStream('javascript:alert(1)', vi.fn(), vi.fn(), resolve)
    })
    expect(unsafeErr.message).toContain('不允许的同步流地址')

    globalThis.fetch = vi.fn(async () => ({
      ok: false,
      status: 503,
      json: async () => ({ detail: '邮箱服务暂不可用' }),
    }))
    const httpErr = await new Promise((resolve) => {
      openMailboxSyncStream('', vi.fn(), vi.fn(), resolve)
    })
    expect(httpErr.message).toBe('邮箱服务暂不可用')

    globalThis.fetch = vi.fn(async () => makeStreamResponse([], { noBody: true }))
    const noBodyErr = await new Promise((resolve) => {
      openMailboxSyncStream('', vi.fn(), vi.fn(), resolve)
    })
    expect(noBodyErr.message).toContain('同步响应流不可用')
  })

  it('enforces MAX_SSE_BUFFER_BYTES cap and cancels the underlying reader on oversized unterminated chunks', async () => {
    const hugeChunk = 'data: ' + 'a'.repeat(MAX_SSE_BUFFER_BYTES + 64)
    const res = makeStreamResponse([hugeChunk])
    globalThis.fetch = vi.fn(async () => res)

    const capErr = await new Promise((resolve) => {
      openMailboxSyncStream('', vi.fn(), vi.fn(), resolve)
    })

    expect(capErr.message).toContain('缓冲区超限')
    expect(res.cancelSpy).toHaveBeenCalledTimes(1)
  })

  it('works cleanly when localStorage throws SecurityError and suppresses AbortError on user cancel', async () => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem: () => { throw new Error('SecurityError') },
      },
      configurable: true,
      writable: true,
    })

    globalThis.fetch = vi.fn((_url, init) => new Promise((_resolve, reject) => {
      init.signal.addEventListener('abort', () => {
        const err = new Error('Aborted')
        err.name = 'AbortError'
        reject(err)
      })
    }))

    const onError = vi.fn()
    const cancel = openMailboxSyncStream('', vi.fn(), vi.fn(), onError)
    cancel()
    await new Promise((r) => setTimeout(r, 10))
    expect(onError).not.toHaveBeenCalled()
  })
})
