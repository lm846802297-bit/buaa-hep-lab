import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'

const frontendRoot = path.resolve(__dirname, '../..')

function readRepoFile(relPath) {
  return fs.readFileSync(path.join(frontendRoot, relPath), 'utf8')
}

describe('Wave 38 security, cascade delete, alphaXiv companion window, and AI config split guards', () => {
  it('validates scheduleImports URLs/attachments, guards duplicate resolve (409), and enforces DELETE authz + 404', () => {
    const src = readRepoFile('functions/api/routes/scheduleImports.ts')
    expect(src).toContain('sanitizeSafeUrl')
    expect(src).toContain('sanitizeAttachmentJson')
    expect(src).toContain("pendingItem.status === 'completed'")
    expect(src).toContain('409')
    expect(src).toContain('existing.created_by_id !== user.id')
    expect(src).toContain('404')
  })

  it('validates notices attachments and string payload types across create, batch, and update', () => {
    const src = readRepoFile('functions/api/routes/notices.ts')
    expect(src).toContain('sanitizeAttachmentJson')
    expect(src).toContain("typeof body.title !== 'string'")
    expect(src).toContain("typeof body.content !== 'string'")
  })

  it('cascades seminar deletion to schedule_interests and validates seminar string fields', () => {
    const src = readRepoFile('functions/api/routes/seminars.ts')
    expect(src).toContain("DELETE FROM schedule_interests WHERE item_type = 'seminar' AND item_id = ?")
    expect(src).toContain("typeof body.topic !== 'string'")
    expect(src).toContain("typeof body.abstract !== 'string'")
    expect(src).toContain("typeof body.location !== 'string'")
  })

  it('validates feedback string fields and verifies parent feedback existence before reply insert', () => {
    const src = readRepoFile('functions/api/routes/feedback.ts')
    expect(src).toContain("typeof body.title !== 'string'")
    expect(src).toContain("typeof body.content !== 'string'")
    expect(src).toContain('SELECT id FROM issue_feedback WHERE id = ?')
    expect(src).toContain('404')
  })

  it('provides first-party alphaXiv independent login/companion window in AssistantView without touching aiService', () => {
    const src = readRepoFile('src/views/AssistantView.vue')
    expect(src).toContain('function openAlphaxivCompanionWindow(')
    expect(src).toContain('登录 / 独立窗')
    expect(src).not.toContain('aiService')
  })

  it('decouples lightweight aiConfigState from heavy aiService across high-traffic workbench modules', () => {
    const decoupledFiles = [
      'src/views/ArxivFeedView.vue',
      'src/views/MailboxView.vue',
      'src/components/PendingImportsModal.vue',
      'src/components/SmartPasteImportModal.vue',
      'src/utils/pasteClassifier.js',
      'src/services/siteSearchService.js',
    ]
    for (const rel of decoupledFiles) {
      const src = readRepoFile(rel)
      expect(src).not.toMatch(/import\s+\{[^}]*\}\s+from\s+['"][^'"]*aiService(?:\.js)?['"]/)
      expect(src).toContain('aiConfigState')
    }
    const aiServiceSrc = readRepoFile('src/services/aiService.js')
    expect(aiServiceSrc).toContain("from './aiConfigState'")
  })
})
