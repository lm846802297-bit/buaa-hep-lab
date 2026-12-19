import { describe, expect, it } from 'vitest'
import { renderLatex } from './latex'

describe('renderLatex HTML/XSS safety', () => {
  it('escapes raw HTML tags and script payloads outside math delimiters', () => {
    const html = renderLatex('<img src=x onerror=alert(1)> <script>alert(2)</script> Dark matter $m_\\chi$')
    expect(html).not.toMatch(/<script\b/i)
    expect(html).not.toMatch(/<img\b/i)
    expect(html).not.toMatch(/<[^>]+on\w+=/i)
    expect(html).toContain('&lt;script&gt;')
    expect(html).toContain('&lt;img')
    expect(html).toContain('katex')
  })

  it('escapes malicious HTML inside LaTeX text formatting macros', () => {
    const html = renderLatex('\\textbf{<svg onload=alert(1)>safe}')
    expect(html).not.toMatch(/<svg\b/i)
    expect(html).not.toMatch(/<[^>]+on\w+=/i)
    expect(html).toContain('<strong>')
    expect(html).toContain('&lt;svg')
  })

  it('keeps clean physics inline formulas intact without breaking rendering', () => {
    const html = renderLatex('Search for $e^+e^- \\to \\gamma A\'$ at Belle II')
    expect(html).toContain('Belle II')
    expect(html).toContain('katex')
  })
})
