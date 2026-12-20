import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'

describe('AssistantView Minimalist Layout & Responsive Toolbar', () => {
  const content = fs.readFileSync(path.resolve(__dirname, 'AssistantView.vue'), 'utf8')

  it('keeps UI non-blocking without alert/confirm or prompt workbench bloat', () => {
    expect(content).not.toContain('window.confirm(')
    expect(content).not.toContain('alert(')
    expect(content).not.toContain('labhub_web_ai_prompt_history')
    expect(content).toContain('alphaxiv-embed-frame')
  })

  it('adapts toolbar and embedded alphaXiv frame cleanly on mobile screens', () => {
    expect(content).toContain('@media (max-width: 820px)')
    expect(content).toContain('flex-basis: 100%;')
  })
})
