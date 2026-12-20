import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it, vi } from 'vitest'

describe('Wave 25: Internal workbench bug fixes, stability & non-blocking feedback', () => {
  it('binds window listeners only once across repeated useHomeGridEngine() calls', async () => {
    const addSpy = vi.fn()
    const origWindow = globalThis.window
    globalThis.window = {
      addEventListener: addSpy,
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
      localStorage: {
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {},
      },
    }
    try {
      vi.resetModules()
      const mod = await import('../composables/useHomeGridEngine.js')
      mod.useHomeGridEngine()
      const afterFirstCall = addSpy.mock.calls.length
      expect(afterFirstCall).toBeGreaterThanOrEqual(2)
      mod.useHomeGridEngine()
      mod.useHomeGridEngine()
      mod.useHomeGridEngine()
      expect(addSpy).toHaveBeenCalledTimes(afterFirstCall)
    } finally {
      globalThis.window = origWindow
    }
  })

  it('guards seminars /check-arxiv-presented current_seminar_id against NaN', () => {
    const src = readFileSync(resolve(process.cwd(), 'functions/api/routes/seminars.ts'), 'utf-8')
    expect(src).toContain('Number.isInteger(parsedCurrentSeminarId)')
    expect(src).toContain('parsedCurrentSeminarId > 0')
  })

  it('replaces blocking native alert()/confirm() calls with non-blocking feedback across workbench modules', () => {
    const targets = [
      'src/views/NoticesView.vue',
      'src/composables/useNoticeScanState.js',
      'src/views/LibraryView.vue',
      'src/views/AccountView.vue',
      'src/views/StyleView.vue',
      'src/components/DemoModeBanner.vue',
      'src/components/Navbar.vue',
      'src/components/MobileHeader.vue',
    ]
    for (const rel of targets) {
      const src = readFileSync(resolve(process.cwd(), rel), 'utf-8')
      expect(src, `${rel} should not call native window.confirm()`).not.toMatch(/window\.confirm\s*\(/)
      expect(src, `${rel} should not call bare confirm()`).not.toMatch(/(?<![\w.])confirm\s*\(/)
      expect(src, `${rel} should not call native alert()`).not.toMatch(/(?<![\w.])alert\s*\(/)
    }
    const navbarSrc = readFileSync(resolve(process.cwd(), 'src/components/Navbar.vue'), 'utf-8')
    expect(navbarSrc).toContain("'laborbit_token'")
    expect(navbarSrc).toContain("'laborbit_user'")
  })

  it('handles clipboard failures gracefully and cleans up timers on unmount across workbench views and components', () => {
    const assistantSrc = readFileSync(resolve(process.cwd(), 'src/views/AssistantView.vue'), 'utf-8')
    expect(assistantSrc).toContain('navigator?.clipboard?.writeText')
    expect(assistantSrc).toContain('clearTimeout(copyFeedbackTimer)')
    expect(assistantSrc).toContain('.catch(() =>')

    const arxivSrc = readFileSync(resolve(process.cwd(), 'src/views/ArxivFeedView.vue'), 'utf-8')
    expect(arxivSrc).toContain('clearTimeout(zoteroCloseTimer)')
    expect(arxivSrc).toContain('clearTimeout(scrollHighlightTimer)')
    expect(arxivSrc).toContain('clearTimeout(clearHighlightTimer)')

    const drawerSrc = readFileSync(resolve(process.cwd(), 'src/components/HepUtilityDrawer.vue'), 'utf-8')
    expect(drawerSrc).toContain('clearTimeout(copiedSummaryTimer)')
    expect(drawerSrc).toContain('clearTimeout(copiedBibTimer)')

    const segSrc = readFileSync(resolve(process.cwd(), 'src/components/SlidingSegmented.vue'), 'utf-8')
    expect(segSrc).toContain('clearTimeout(clickGliderTimer)')
    expect(segSrc).toContain('clearTimeout(mountGliderTimer)')

    const resSrc = readFileSync(resolve(process.cwd(), 'src/views/ResourceHubView.vue'), 'utf-8')
    expect(resSrc).toContain('clearTimeout(detailCopiedTimer)')
  })

  it('enforces explicit button types and focus/print rules in FeedbackView and QuickShareView', () => {
    for (const rel of ['src/views/FeedbackView.vue', 'src/views/QuickShareView.vue']) {
      const src = readFileSync(resolve(process.cwd(), rel), 'utf-8')
      expect(src).toContain(':focus-visible')
      expect(src).toContain('@media print')
      const tpl = src.match(/<template>([\s\S]*?)<\/template>/)[1]
      const btns = tpl.match(/<button\b[^>]*>/g) || []
      for (const b of btns) {
        expect(b, `${rel} button missing type: ${b}`).toMatch(/\btype="(button|submit|reset)"/)
      }
    }
  })
})
