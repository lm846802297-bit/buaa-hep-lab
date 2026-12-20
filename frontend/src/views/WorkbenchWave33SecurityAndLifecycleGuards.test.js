import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { validatePublicMailHost } from '../../functions/api/utils/params'

const ROOT = resolve(process.cwd())

function readSource(relPath) {
  return readFileSync(resolve(ROOT, relPath), 'utf8')
}

describe('Wave 33: Mail-host SSRF hardening & frontend timer lifecycle guards', () => {
  it('mailbox.ts imports validatePublicMailHost and never connects to unvalidated raw host fields', () => {
    const src = readSource('functions/api/routes/mailbox.ts')
    expect(src).toContain('validatePublicMailHost')
    expect(src).not.toMatch(/client\.connect\(\s*(config\.server_host|smtpConfig\.host)\b/)

    // All 7 validation sites (sync-stream, POST /config, POST /test, single-email fetch, POST /smtp-config, POST /test-smtp, POST /send-seminar-notice)
    const calls = src.match(/validatePublicMailHost\(/g) || []
    expect(calls.length).toBeGreaterThanOrEqual(7)

    // Sanity check runtime helper directly
    expect(validatePublicMailHost('imap.buaa.edu.cn')).toBe('imap.buaa.edu.cn')
    expect(validatePublicMailHost('127.0.0.1')).toBeNull()
    expect(validatePublicMailHost('169.254.169.254')).toBeNull()
    expect(validatePublicMailHost('localhost')).toBeNull()
    expect(validatePublicMailHost('metadata.google.internal')).toBeNull()
    expect(validatePublicMailHost('printer.local')).toBeNull()
  })

  it('SeminarCarousel3D clears wheelSnapTimer and pauses idle timer when tab is hidden', () => {
    const src = readSource('src/components/SeminarCarousel3D.vue')
    const unmountIdx = src.indexOf('onBeforeUnmount(')
    expect(unmountIdx).toBeGreaterThan(-1)
    const unmountBlock = src.slice(unmountIdx, unmountIdx + 900)

    expect(unmountBlock).toContain('clearTimeout(wheelSnapTimer)')
    expect(unmountBlock).toContain("removeEventListener('visibilitychange', handleVisibilityChange)")
    expect(src).toContain("addEventListener('visibilitychange', handleVisibilityChange)")
    expect(src).toContain('document.hidden')
  })

  it('HomeView pauses its 60s reactive clock updates when hidden and resyncs on visibilitychange', () => {
    const src = readSource('src/views/HomeView.vue')
    expect(src).toMatch(/clock\s*=\s*setInterval\([\s\S]{0,160}document\.hidden/)
    expect(src).toContain("addEventListener('visibilitychange', handleClockVisibilityChange)")
    expect(src).toContain("removeEventListener('visibilitychange', handleClockVisibilityChange)")
  })
})
