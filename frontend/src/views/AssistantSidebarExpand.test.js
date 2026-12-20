import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'

describe('AssistantView Local Draft History & Responsive Layout', () => {
  const content = fs.readFileSync(path.resolve(__dirname, 'AssistantView.vue'), 'utf8')

  it('persists prompt drafts locally without API calls and confirms before clearing', () => {
    expect(content).toContain('labhub_web_ai_prompt_history')
    expect(content).toContain('confirmAction(')
    expect(content).not.toContain('window.confirm(')
    expect(content).not.toContain('alert(')
  })

  it('collapses two-column web tool grid cleanly on mobile screens', () => {
    expect(content).toContain('@media (max-width: 820px)')
    expect(content).toContain('grid-template-columns: 1fr;')
  })
})
