export function openMailboxSyncStream(apiBaseUrl, onProgress, onDone, onError, externalController) {
  const token = localStorage.getItem('labhub_token') || localStorage.getItem('laborbit_token')
  const base = String(apiBaseUrl || '').replace(/\/$/, '')
  const url = `${base}/api/mailbox/sync-stream`
  const controller = externalController || new AbortController()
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
        if (errData.detail) errMsg = errData.detail
      } catch {}
      throw new Error(errMsg)
    }
    const reader = response.body.getReader()
    const decoder = new TextDecoder('utf-8')
    let buffer = ''
    let finished = false
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop()
      for (const line of lines) {
        const trimmed = line.trim()
        if (trimmed.startsWith('data: ')) {
          try {
            const data = JSON.parse(trimmed.slice(6))
            if (data.type === 'progress') {
              onProgress?.(data)
            } else if (data.type === 'done') {
              finished = true
              onDone?.(data)
            } else if (data.type === 'error') {
              finished = true
              onError?.(new Error(data.message || '邮件同步出错'))
            }
          } catch (e) {
            console.warn('SSE parse error:', e)
          }
        }
      }
    }
    if (!finished) {
      onDone?.({ message: '同步完成' })
    }
  }).catch((err) => {
    if (err?.name !== 'AbortError') {
      onError?.(err)
    }
  })
  return () => controller.abort()
}
