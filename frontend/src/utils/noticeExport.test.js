import { describe, expect, it } from 'vitest'
import { csvCell, noticesCsv, noticesMarkdown } from './noticeExport.js'

describe('noticeExport direct unit & injection hardening tests', () => {
  it('neutralizes formula prefixes including leading spaces, NUL bytes, and tabs', () => {
    expect(csvCell('=CMD()')).toBe('"\'=CMD()"')
    expect(csvCell('  =CMD()')).toBe('"\'=CMD()"')
    expect(csvCell('\x00+1+2')).toBe('"\'+1+2"')
    expect(csvCell('\t-evil')).toBe('"\'\t-evil"')
    expect(csvCell('Normal "Notice"\r\nText')).toBe('"Normal ""Notice"" Text"')
  })

  it('exports UTF-8 BOM CSV with status evaluation and fallback labels', () => {
    const csv = noticesCsv(
      [
        {
          title: '  @Urgent Deadline',
          category: 'deadline',
          importance: 'urgent',
          start_date: '2026-04-01',
          end_date: '2026-04-30',
          source_email_sender: 'office@buaa.edu.cn',
          source_email_subject: 'Submit\r\nReport',
          content: 'Body line 1\nBody line 2',
        },
        {
          title: 'Expired Item',
          category: 'custom-cat',
          importance: 'unknown',
          end_date: '2026-04-05',
        },
      ],
      { todayStr: '2026-04-10' }
    )
    expect(csv.startsWith('\uFEFF')).toBe(true)
    expect(csv).toContain('"\'@Urgent Deadline"')
    expect(csv).toContain('"有效中"')
    expect(csv).toContain('"已过期"')
    expect(csv).toContain('"custom-cat"')
    expect(csv).toContain('"常规"')
    expect(csv).toContain('"Submit Report"')
  })

  it('collapses newlines in markdown metadata headers while preserving multiline content body', () => {
    const md = noticesMarkdown(
      [
        {
          title: 'Notice\n## Fake',
          category: 'academic',
          importance: 'high',
          start_date: '2026-04-01\r\n2026',
          source_email_sender: 'prof@buaa.edu.cn\nInject',
          source_email_subject: 'Talk\r\nAnnouncement',
          content: 'Paragraph 1\r\n\r\nParagraph 2\x00Clean',
        },
      ],
      { todayStr: '2026-04-10', scopeLabel: 'All\nInject', categoryLabel: 'Academic' }
    )
    expect(md).toContain('- 筛选范围：All Inject · Academic')
    expect(md).toContain('## 1. Notice ## Fake')
    expect(md).not.toContain('\n## Fake')
    expect(md).toContain('发件人：prof@buaa.edu.cn Inject ｜ 主题：Talk Announcement')
    expect(md).toContain('Paragraph 1\n\nParagraph 2Clean')
    expect(md).not.toContain('\x00')
    expect(noticesMarkdown([])).toContain('暂无符合条件的通知条目')
  })
})
