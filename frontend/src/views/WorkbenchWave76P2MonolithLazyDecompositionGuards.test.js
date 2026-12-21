import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const SRC_ROOT = path.resolve(import.meta.dirname, '..')
const read = (rel) => fs.readFileSync(path.join(SRC_ROOT, rel), 'utf8')

describe('Wave 76 P2 Part 2: SeminarView & MailboxView monolith lazy modal decomposition', () => {
  it('splits SeminarSmtpNoticeDialog and SeminarAdminDialogs out of SeminarView as lazy v-if async components', () => {
    const sv = read('views/SeminarView.vue')
    expect(sv).toContain("defineAsyncComponent(() => import('../components/SeminarSmtpNoticeDialog.vue'))")
    expect(sv).toContain("defineAsyncComponent(() => import('../components/SeminarAdminDialogs.vue'))")
    expect(sv).toContain('<SeminarSmtpNoticeDialog')
    expect(sv).toContain('v-if="showSeminarNoticeModal"')
    expect(sv).toContain('<SeminarAdminDialogs')
    expect(sv).toContain('v-if="showAssociationModal || showBatchLocationModal || showPostponeModal"')

    // SeminarView must no longer statically import smtpNotice, mailboxApi, or ThinHoundCheckbox
    expect(sv).not.toContain('../utils/smtpNotice')
    expect(sv).not.toContain('mailboxApi')
    expect(sv).not.toContain('ThinHoundCheckbox')
  })

  it('keeps SeminarSmtpNoticeDialog self-contained with SMTP template/recipient logic and explicit button types', () => {
    const smtp = read('components/SeminarSmtpNoticeDialog.vue')
    expect(smtp).toContain("from '../utils/smtpNotice'")
    expect(smtp).toContain('mailboxApi.sendSeminarNotice')
    expect(smtp).toContain('ThinHoundCheckbox')
    expect(smtp).toContain(':focus-within')

    const template = smtp.slice(smtp.indexOf('<template>'), smtp.lastIndexOf('</template>'))
    const buttons = template.match(/<button\b[^>]*>/g) || []
    expect(buttons.length).toBeGreaterThanOrEqual(4)
    for (const btn of buttons) {
      expect(btn).toMatch(/\btype="(button|submit)"/)
    }
  })

  it('keeps SeminarAdminDialogs self-contained with association, batch-location, and postpone dialogs', () => {
    const admin = read('components/SeminarAdminDialogs.vue')
    expect(admin).toContain('seminarApi.getAssociationStats')
    expect(admin).toContain('seminarApi.batchMatchPresenters')
    expect(admin).toContain('seminarApi.batchLocation')
    expect(admin).toContain('seminarApi.postponeCascade')
    expect(admin).toContain(':focus-visible')

    const template = admin.slice(admin.indexOf('<template>'), admin.lastIndexOf('</template>'))
    const buttons = template.match(/<button\b[^>]*>/g) || []
    expect(buttons.length).toBeGreaterThanOrEqual(8)
    for (const btn of buttons) {
      expect(btn).toMatch(/\btype="(button|submit)"/)
    }
  })

  it('splits MailboxConfigModal out of MailboxView as a lazy v-if async component and removes eager startup SMTP fetch', () => {
    const mv = read('views/MailboxView.vue')
    expect(mv).toContain("defineAsyncComponent(() => import('../components/MailboxConfigModal.vue'))")
    expect(mv).toContain('<MailboxConfigModal')
    expect(mv).toContain('v-if="showConfigModal"')
    expect(mv).toContain('@config-saved="handleConfigSaved"')
    expect(mv).toContain('@config-deleted="handleConfigDeleted"')

    // Eager SMTP config loading & form state must no longer reside in MailboxView
    expect(mv).not.toContain('loadSmtpConfig')
    expect(mv).not.toContain('handleSaveSmtpConfig')
    expect(mv).not.toContain('handleTestSmtpConnection')
    expect(mv).not.toContain('smtpPresets')
  })

  it('keeps MailboxConfigModal self-contained with IMAP/POP3 + Admin SMTP presets, tests, and focus-visible styling', () => {
    const modal = read('components/MailboxConfigModal.vue')
    expect(modal).toContain('mailboxApi.getSmtpConfig')
    expect(modal).toContain('mailboxApi.saveSmtpConfig')
    expect(modal).toContain('mailboxApi.testSmtp')
    expect(modal).toContain('mailboxApi.saveConfig')
    expect(modal).toContain('mailboxApi.testConfig')
    expect(modal).toContain('mailboxApi.deleteConfig')
    expect(modal).toContain(':focus-visible')

    const template = modal.slice(modal.indexOf('<template>'), modal.lastIndexOf('</template>'))
    const buttons = template.match(/<button\b[^>]*>/g) || []
    expect(buttons.length).toBeGreaterThanOrEqual(10)
    for (const btn of buttons) {
      expect(btn).toMatch(/\btype="(button|submit)"/)
    }
  })
})
