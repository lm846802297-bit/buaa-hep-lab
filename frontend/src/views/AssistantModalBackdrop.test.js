import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import { parse } from '@vue/compiler-sfc'

describe('AssistantView Web-Only Surface & No-API Modal Guarantee', () => {
  const filePath = path.resolve(__dirname, 'AssistantView.vue')
  const content = fs.readFileSync(filePath, 'utf8')
  const parsed = parse(content)

  it('removes legacy API configuration modal and lightbox overlays completely', () => {
    const template = parsed.descriptor.template?.content || ''
    expect(template).not.toContain('config-modal-overlay')
    expect(template).not.toContain('API Key')
    expect(template).not.toContain('模型配置')
  })

  it('opens external ChatGPT and alphaXiv links safely with noopener noreferrer', () => {
    const template = parsed.descriptor.template?.content || ''
    expect(template).toContain('rel="noopener noreferrer"')
    expect(template).toContain('embeddedAlphaxivUrl')
    expect(template).toContain('alphaxivTargetUrl')
    expect(template).toContain('alphaxiv-embed-frame')
  })
})
