import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const SRC_ROOT = path.resolve(process.cwd(), 'src')

describe('Wave 29 Performance Chunk Splitting & Icon Alias Integrity', () => {
  it('lazy-loads heavy modals and tabs in SeminarView.vue with v-if gates', () => {
    const txt = fs.readFileSync(path.join(SRC_ROOT, 'views/SeminarView.vue'), 'utf-8')
    expect(txt).toContain("defineAsyncComponent(() => import('../components/SmartPasteImportModal.vue'))")
    expect(txt).toContain("defineAsyncComponent(() => import('../components/PendingImportsModal.vue'))")
    expect(txt).toContain("defineAsyncComponent(() => import('../components/ScheduleImportDialog.vue'))")
    expect(txt).toContain("defineAsyncComponent(() => import('../components/ConferenceList.vue'))")
    expect(txt).toContain('<ScheduleImportDialog v-if="showImport"')
    expect(txt).toMatch(/<SmartPasteImportModal[\s\S]*?v-if="showSmartPasteModal"/)
    expect(txt).toMatch(/<PendingImportsModal[\s\S]*?v-if="showPendingImportsModal"/)
  })

  it('lazy-loads HomeWidgetAddDrawer in HomeView.vue and ZoteroCollectionTree in ArxivFeedView.vue', () => {
    const homeTxt = fs.readFileSync(path.join(SRC_ROOT, 'views/HomeView.vue'), 'utf-8')
    expect(homeTxt).toContain("defineAsyncComponent(() => import('../components/HomeWidgetAddDrawer.vue'))")
    expect(homeTxt).toMatch(/<HomeWidgetAddDrawer[\s\S]*?v-if="showAddDrawer"/)

    const arxivTxt = fs.readFileSync(path.join(SRC_ROOT, 'views/ArxivFeedView.vue'), 'utf-8')
    expect(arxivTxt).toContain("defineAsyncComponent(() => import('../components/ZoteroCollectionTree.vue'))")
  })

  it('maps every tutorial icon name in useTutorial.js to a valid key in AppIcon.vue', () => {
    const appIconTxt = fs.readFileSync(path.join(SRC_ROOT, 'components/AppIcon.vue'), 'utf-8')
    const mapMatch = appIconTxt.match(/const icons = \{([^}]+)\}/)
    expect(mapMatch).toBeTruthy()
    const validKeys = new Set()
    for (const m of mapMatch[1].matchAll(/(?:'([^']+)'|([a-zA-Z0-9_]+))\s*:/g)) {
      validKeys.add(m[1] || m[2])
    }

    const tutorialTxt = fs.readFileSync(path.join(SRC_ROOT, 'composables/useTutorial.js'), 'utf-8')
    const missing = []
    for (const m of tutorialTxt.matchAll(/icon:\s*['"]([^'"]+)['"]/g)) {
      if (!validKeys.has(m[1])) missing.push(m[1])
    }
    expect(missing).toEqual([])
    for (const requiredAlias of ['sparkles', 'x', 'shield', 'info', 'attachment']) {
      expect(validKeys.has(requiredAlias), `AppIcon missing alias ${requiredAlias}`).toBe(true)
    }
  })
})
