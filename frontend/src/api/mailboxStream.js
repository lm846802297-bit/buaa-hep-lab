export const MAX_SSE_BUFFER_BYTES = 1024 * 1024

const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/
const SCHEME_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:/
const HTTP_SCHEME_RE = /^https?:\/\//i

function readStoredAuthToken() {
  if (typeof localStorage === 'undefined') return null
  try {
    return localStorage.getItem('labhub_token') || localStorage.getItem('laborbit_token')
  } catch {
    return null
  }
}

export function openMailboxSyncStream(apiBaseUrl, onProgress, onDone, onError, externalController) {
  const token = readStoredAuthToken()
  const base = String(apiBaseUrl || '').trim().replace(/\/$/, '')
  const controller = externalController || new AbortController()
  if (base && (CONTROL_CHAR_RE.test(base) || /^\/\//.test(base) || (SCHEME_RE.test(base) && !HTTP_SCHEME_RE.test(base)))) {
    Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        onError?.(new Error('不允许的同步流地址'))
      }
    })
    return () => controller.abort()
  }
  const url = `${base}/api/mailbox/sync-stream`
  fetch(url, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    signal: controller.signal
  }).then(async (response) => {
    if (!response.ok) {
      let errMsg = `同步失败 (HTTP ${response.status})`
      try {
        const errData = await response.json()
        if (errData?.detail) errMsg = errData.detail
      } catch {}
      throw new Error(errMsg)
    }
    if (!response.body || typeof response.body.getReader !== 'function') {
      throw new Error('同步响应流不可用')
    }
    const reader = response.body.getReader()
    const decoder = new TextDecoder('utf-8')
    let buffer = ''
    let finished = false
    let streamDone = false

    const processLine = (rawLine) => {
      const trimmed = String(rawLine || '').replace(/\r$/, '').trim()
      if (!/^data:\s?/i.test(trimmed)) return
      const rawPayload = trimmed.replace(/^data:\s?/i, '')
      if (!rawPayload || rawPayload === '[DONE]') return
      try {
        const data = JSON.parse(rawPayload)
        if (!data || typeof data !== 'object') return
        if (data.type === 'progress') {
          onProgress?.(data)
        } else if (data.type === 'done') {
          if (!finished) {
            finished = true
            onDone?.(data)
          }
        } else if (data.type === 'error') {
          if (!finished) {
            finished = true
            onError?.(new Error(data.message || '邮件同步出错'))
          }
        }
      } catch (e) {
        console.warn('SSE parse error:', e)
      }
    }

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) {
          streamDone = true
          break
        }
        buffer += decoder.decode(value, { stream: true })
        if (buffer.length > MAX_SSE_BUFFER_BYTES) {
          throw new Error('同步流缓冲区超限')
        }
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''
        for (const line of lines) {
          processLine(line)
        }
      }
      buffer += decoder.decode()
      if (buffer.trim()) {
        for (const line of buffer.split('\n')) {
          processLine(line)
        }
      }
    } finally {
      if (!streamDone && typeof reader.cancel === 'function') {
        try {
          await reader.cancel()
        } catch {}
      }
    }

    if (!finished && !controller.signal.aborted) {
      onDone?.({ message: '同步完成' })
    }
  }).catch((err) => {
    if (err?.name !== 'AbortError' && !controller.signal.aborted) {
      onError?.(err)
    }
  })
  return () => controller.abort()
}
