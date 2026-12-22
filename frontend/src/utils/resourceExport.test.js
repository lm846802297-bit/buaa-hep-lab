import { describe, expect, it } from 'vitest'
import { resourcesMarkdown, resourcesCsv } from './resourceExport.js'

describe('resourceExport direct unit & URL/CSV hardening tests', () => {
  const books = [
    {
      category: '教材',
      title: '  =HYPERLINK("bad","QFT")',
      original_title: 'Quantum Field Theory\r\nVol 1',
      authors: '\x00+Peskin & Schroeder',
      tutorial_url: 'javascript:alert(1)',
      exercise_url: 'data:text/html,<script>1</script>',
      github_url: '//evil.example/repo',
      download_url: '/api/files/12',
      description: 'Notes\r\nwith\x00ctrl',
    },
    {
      category: '网站',
      title: 'INSPIRE',
      download_url: 'inspirehep.net',
      tutorial_url: 'https://example.org/doc(1).pdf',
      exercise_url: 'vbscript:msgbox(1)',
      github_url: 'file:///etc/passwd',
    },
  ]

  it('blocks unsafe schemes and protocol-relative links while keeping relative, https, and bare hosts', () => {
    const md = resourcesMarkdown(books, '教材\nInject')
    expect(md).toContain('# 资料整合清单 · 教材 Inject (2 项)')
    expect(md).not.toContain('javascript:')
    expect(md).not.toContain('data:text/html')
    expect(md).not.toContain('//evil.example')
    expect(md).not.toContain('vbscript:')
    expect(md).not.toContain('file:///')
    expect(md).toContain('[下载](/api/files/12)')
    expect(md).toContain('[下载](https://inspirehep.net)')
    expect(md).toContain('[讲义](https://example.org/doc%281%29.pdf)')
    expect(md).not.toContain('\x00')
  })

  it('neutralizes leading-space and NUL-prefixed formulas and strips unsafe URLs in CSV', () => {
    const csv = resourcesCsv(books)
    const lines = csv.split('\n')
    expect(lines).toHaveLength(3)
    expect(lines[1]).toContain('"\'=HYPERLINK(""bad"",""QFT"")"')
    expect(lines[1]).toContain("'+Peskin & Schroeder")
    expect(lines[1]).not.toContain('javascript:')
    expect(lines[1]).not.toContain('//evil.example')
    expect(lines[1]).toContain('/api/files/12')
    expect(lines[2]).toContain('https://inspirehep.net')
    expect(lines[2]).not.toContain('vbscript:')
    expect(lines[2]).not.toContain('file:///')
  })
})
