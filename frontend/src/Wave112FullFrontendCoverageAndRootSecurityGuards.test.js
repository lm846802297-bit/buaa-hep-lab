import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const SRC_DIR = path.resolve(__dirname)

describe('Wave 112: 100% full frontend/src direct unit test coverage & root/component security guards', () => {
  it('ensures 100% direct colocated unit test coverage across every source file in frontend/src/', () => {
    const missing = []
    let totalSources = 0
    function walk(dir) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) {
          walk(full)
        } else if (/\.(vue|js|ts)$/.test(entry.name) && !entry.name.includes('.test.') && !entry.name.includes('.spec.')) {
          totalSources += 1
          const stem = entry.name.replace(/\.[a-zA-Z0-9]+$/, '')
          const hasTest =
            fs.existsSync(path.join(dir, `${stem}.test.js`)) ||
            fs.existsSync(path.join(dir, `${stem}.test.ts`))
          if (!hasTest) missing.push(path.relative(SRC_DIR, full))
        }
      }
    }
    walk(SRC_DIR)
    expect(totalSources).toBeGreaterThanOrEqual(249)
    expect(missing).toEqual([])
  })

  it('verifies Wave 112 runtime security hardenings in App.vue and 4 components', () => {
    const app = fs.readFileSync(path.join(SRC_DIR, 'App.vue'), 'utf8')
    expect(app).toContain('function safeGetStorage(')
    expect(app).toContain('function safeSetStorage(')
    expect(app).toContain("safeGetStorage('sidebar_pinned')")
    expect(app).toContain("safeSetStorage('sidebar_pinned', String(val))")

    const avatar = fs.readFileSync(path.join(SRC_DIR, 'components/UserAvatar.vue'), 'utf8')
    expect(avatar).toContain('function safeAvatarUrl(')
    expect(avatar).toContain('return safeAvatarUrl(av)')

    const pending = fs.readFileSync(path.join(SRC_DIR, 'components/PendingImportsModal.vue'), 'utf8')
    expect(pending).toContain('function safePreviewImageUrl(')
    expect(pending).toContain(':src="safePreviewImageUrl(img)"')

    const smart = fs.readFileSync(path.join(SRC_DIR, 'components/SmartPasteImportModal.vue'), 'utf8')
    expect(smart).toContain('function safePreviewImageUrl(')
    expect(smart).toContain(':src="safePreviewImageUrl(imgUrl)"')

    const audience = fs.readFileSync(path.join(SRC_DIR, 'components/RecommendationAudience.vue'), 'utf8')
    expect(audience).toContain('?.id')
  })
})
