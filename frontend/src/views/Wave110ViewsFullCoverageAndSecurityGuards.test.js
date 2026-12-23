import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const VIEWS_DIR = path.resolve(__dirname)

describe('Wave 110: 100% frontend/src/views direct coverage & security guards', () => {
  it('ensures every .vue view in frontend/src/views has a direct sibling .test.{js,ts} suite (25/25)', () => {
    const vueFiles = fs
      .readdirSync(VIEWS_DIR)
      .filter((f) => f.endsWith('.vue'))
      .sort()
    expect(vueFiles.length).toBeGreaterThanOrEqual(25)

    const missing = []
    for (const vf of vueFiles) {
      const stem = vf.slice(0, -4)
      const hasJs = fs.existsSync(path.join(VIEWS_DIR, `${stem}.test.js`))
      const hasTs = fs.existsSync(path.join(VIEWS_DIR, `${stem}.test.ts`))
      if (!hasJs && !hasTs) missing.push(vf)
    }
    expect(missing).toEqual([])
  })

  it('ensures zero target="_blank" anchors across all 25 views omit noopener or noreferrer', () => {
    const vueFiles = fs
      .readdirSync(VIEWS_DIR)
      .filter((f) => f.endsWith('.vue'))
      .sort()
    const violations = []
    for (const vf of vueFiles) {
      const src = fs.readFileSync(path.join(VIEWS_DIR, vf), 'utf8')
      const matches = src.matchAll(/<a\b[^>]*target=["']_blank["'][^>]*>/gs)
      for (const m of matches) {
        const tag = m[0]
        const relMatch = tag.match(/rel=["']([^"']*)["']/)
        const rel = relMatch ? relMatch[1] : ''
        if (!rel.includes('noopener') || !rel.includes('noreferrer')) {
          violations.push(`${vf}: rel="${rel}"`)
        }
      }
    }
    expect(violations).toEqual([])
  })

  it('verifies Wave 110 runtime security guards across MailboxView, NoticesView, AssistantView, AccountView, and SetupView', () => {
    const mailbox = fs.readFileSync(path.join(VIEWS_DIR, 'MailboxView.vue'), 'utf8')
    expect(mailbox).toContain('function safeMailboxUrl(')
    expect(mailbox).toContain('function buildAttachmentDownloadUrl(')
    expect(mailbox).toContain(':href="safeMailboxUrl(att.url)"')
    expect(mailbox).toContain(':href="buildAttachmentDownloadUrl(doc.url)"')
    expect(mailbox).toContain(':href="safeMailboxUrl(confForm.handbook_url)"')

    const notices = fs.readFileSync(path.join(VIEWS_DIR, 'NoticesView.vue'), 'utf8')
    expect(notices).toContain('function safeNoticeAttachmentUrl(')
    expect(notices).toContain('safeNoticeAttachmentUrl(a.url)')
    expect(notices).toContain('safeNoticeAttachmentUrl(found.poster_url)')

    const assistant = fs.readFileSync(path.join(VIEWS_DIR, 'AssistantView.vue'), 'utf8')
    expect(assistant).toContain('function safeExternalHttpsUrl(')
    expect(assistant).toContain('safeExternalHttpsUrl(url, ALPHAXIV_WEB_URL)')
    expect(assistant).toContain('safeExternalHttpsUrl(url, CHATGPT_WEB_URL)')

    const account = fs.readFileSync(path.join(VIEWS_DIR, 'AccountView.vue'), 'utf8')
    expect(account).toContain('function safeStorageSet(')

    const setup = fs.readFileSync(path.join(VIEWS_DIR, 'SetupView.vue'), 'utf8')
    expect(setup).toContain("localStorage.setItem('labhub_token'")
    expect(setup).toContain('} catch {')
  })
})
