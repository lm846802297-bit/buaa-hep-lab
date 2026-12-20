import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { effectScope } from 'vue'
import { describe, expect, it } from 'vitest'
import { useTutorialState } from '../composables/tutorialState'
import { useTutorial } from '../composables/useTutorial'

const ROOT = resolve(process.cwd(), '..')
const read = (rel) => readFileSync(resolve(ROOT, rel), 'utf8')

describe('Wave 45 API integrity and tutorial state split guards', () => {
  it('coerces feedback resolved flags to booleans, populates author fields, and batches reply+resolved writes', () => {
    const src = read('frontend/functions/api/routes/feedback.ts')
    expect(src).toContain('resolved: Boolean(issue.resolved)')
    expect(src).toContain('author: issue.author || issue.user_name')
    expect(src).toContain('author: row.author || row.admin_name')
    expect(src).toContain("typeof body.resolved !== 'boolean'")
    expect(src).toContain('c.env.DB.batch([')
    expect(src).toContain('JOIN users u ON u.id = f.user_id')
  })

  it('caches uploaded_files sha256 DDL per D1 instance, validates File instances, and rolls back R2 on D1 failure', () => {
    const src = read('frontend/functions/api/routes/files.ts')
    expect(src).toContain('const ensuredUploadedFilesSha256Dbs = new WeakSet<D1Database>()')
    expect(src).toContain('!(rawFile instanceof File)')
    expect(src).toContain('c.env.FILES_BUCKET?.delete(fileId)')
  })

  it('deletes notices and ratings atomically via DB.batch and enforces CAS locking on schedule import resolution', () => {
    const noticesSrc = read('frontend/functions/api/routes/notices.ts')
    expect(noticesSrc).toContain('await ensureNoticeRatingsTable(c.env.DB)')
    expect(noticesSrc).toContain("c.env.DB.prepare('DELETE FROM notice_ratings WHERE notice_id = ?')")
    expect(noticesSrc).toContain('await c.env.DB.batch([')

    const importsSrc = read('frontend/functions/api/routes/scheduleImports.ts')
    expect(importsSrc).toContain("['talk', 'conference', 'notice'].includes(targetType)")
    expect(importsSrc).toContain('getShanghaiToday()')
    expect(importsSrc).toContain('normalizeIsoDate(')
    expect(importsSrc).toContain("SET status = 'resolving' WHERE id = ? AND status = 'pending'")
    expect(importsSrc).toContain("SET status = 'pending' WHERE id = ? AND status = 'resolving'")
  })

  it('decouples workbench shell components from the heavy tutorial step catalog while preserving module-scoped reactivity', () => {
    const shellFiles = [
      'frontend/src/App.vue',
      'frontend/src/components/Navbar.vue',
      'frontend/src/components/DemoModeBanner.vue',
      'frontend/src/components/WorkspaceCommandPalette.vue',
      'frontend/src/views/AccountView.vue',
      'frontend/src/views/SetupView.vue',
    ]
    for (const rel of shellFiles) {
      const src = read(rel)
      expect(src, `${rel} should import lightweight tutorialState`).toContain('composables/tutorialState')
      expect(src, `${rel} should not statically import useTutorial`).not.toContain('composables/useTutorial')
    }

    const state = useTutorialState()
    const scope = effectScope()
    let full
    scope.run(() => {
      full = useTutorial()
    })

    state.openTutorial({ role: 'admin', mandatory: false })
    expect(full.showTutorial.value).toBe(true)
    expect(state.currentSubStep.value?.id).toBe(full.currentSubStep.value?.id)

    // Disposing the component scope (simulating SystemTutorialModal unmount) must not break tutorialState reactivity
    scope.stop()
    state.currentStepIndex.value = 1
    state.currentSubStepIndex.value = 0
    expect(state.currentSubStep.value?.id).toBeTruthy()
    expect(state.currentSubStep.value?.id).not.toBe('home_pin_sidebar')

    state.closeTutorial()
    expect(state.showTutorial.value).toBe(false)
    state.currentStepIndex.value = 0
    state.currentSubStepIndex.value = 0
    state.setUserRole('student')
  })
})
