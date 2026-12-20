import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'

describe('AssistantView Accessibility, Print, and Reduced-Motion Support', () => {
  const content = fs.readFileSync(path.resolve(__dirname, 'AssistantView.vue'), 'utf8')

  it('provides accessible live announcements, focus-visible outlines, reduced-motion, and print hiding', () => {
    expect(content).toContain('aria-live="polite"')
    expect(content).toContain(':focus-visible')
    expect(content).toContain('@media (prefers-reduced-motion: reduce)')
    expect(content).toContain('@media print')
  })

  it('uses explicit button types and safe clipboard fallback with timer cleanup on unmount', () => {
    expect(content).toContain('navigator?.clipboard?.writeText')
    expect(content).toContain('.catch(() =>')
    expect(content).toContain('onBeforeUnmount')
    expect(content).toContain('clearTimeout(copyFeedbackTimer)')
    expect(content).toContain('clearTimeout(statusTimer)')
  })
})
