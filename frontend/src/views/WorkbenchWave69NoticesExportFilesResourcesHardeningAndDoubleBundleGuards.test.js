import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import { renderToString } from '@vue/server-renderer'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parse, compileScript } from '@vue/compiler-sfc'
import AppIcon from '../components/AppIcon.vue'
import { csvCell, noticesCsv, noticesMarkdown } from '../utils/noticeExport'
import { sanitizeUploadFilename, MAX_FILENAME_LENGTH } from '../../functions/api/routes/files'

const readRepoFile = (rel) => readFileSync(resolve(__dirname, '..', rel), 'utf8')
const readBackendFile = (rel) => readFileSync(resolve(__dirname, '../..', rel), 'utf8')

describe('Wave 69: Notices exports, files/resources/library API hardening, and double bundle trim guards', () => {
  it('exports formula-safe UTF-8 CSV and Markdown briefings for notices', () => {
    expect(csvCell('=CMD()')).toBe('"' + "'=CMD()" + '"')
    expect(csvCell('+1+2')).toBe('"' + "'+1+2" + '"')
    expect(csvCell('-10')).toBe('"' + "'-10" + '"')
    expect(csvCell('@SUM(A1)')).toBe('"' + "'@SUM(A1)" + '"')

    const sample = [
      {
        title: '=基金申报截止提醒',
        category: 'deadline',
        importance: 'urgent',
        start_date: '2026-10-01',
        end_date: '2026-10-31',
        source_email_sender: 'dean@buaa.edu.cn',
        source_email_subject: '关于年度申报的通知',
        content: '请于月底前提交材料。',
      },
      {
        title: '常规例会调整',
        category: 'admin',
        importance: 'normal',
        start_date: '2026-09-01',
        end_date: '2026-09-10',
        content: '改为周四下午。',
      },
    ]

    const csv = noticesCsv(sample, { todayStr: '2026-10-15' })
    expect(csv.startsWith('\uFEFF')).toBe(true)
    expect(csv).toContain('"' + "'=基金申报截止提醒" + '"')
    expect(csv).toContain('"截止日期"')
    expect(csv).toContain('"紧急"')
    expect(csv).toContain('"有效中"')
    expect(csv).toContain('"已过期"')

    const md = noticesMarkdown(sample, {
      todayStr: '2026-10-15',
      scopeLabel: '全部',
      categoryLabel: '全部分类',
    })
    expect(md).toContain('# 通知中心导出清单')
    expect(md).toContain('导出条目：2 条')
    expect(md).toContain('## 1. =基金申报截止提醒')
    expect(md).toContain('发件人：dean@buaa.edu.cn')
    expect(noticesMarkdown([])).toContain('暂无符合条件的通知条目')
  })

  it('wires CSV and Markdown export bar with unmount timer cleanup in NoticesView.vue', () => {
    const src = readRepoFile('views/NoticesView.vue')
    const { descriptor } = parse(src)
    const compiled = compileScript(descriptor, { id: 'wave69-notices-view' })
    expect(compiled.bindings.handleDownloadNoticesCsv).toBeDefined()
    expect(compiled.bindings.handleCopyNoticesMarkdown).toBeDefined()
    expect(src).toContain('notices-export-bar')
    expect(src).toContain('onBeforeUnmount')
    expect(src).toContain('clearTimeout(copiedNoticeExportTimer)')
  })

  it('hardens files.ts filename sanitization and MIME allowlist plus resources.ts and library.ts bounds', () => {
    expect(sanitizeUploadFilename('bad\x00name\r\n.pdf')).toBe('badname.pdf')
    expect(sanitizeUploadFilename('   ')).toBe('attachment')
    const longPdf = `${'a'.repeat(300)}.pdf`
    const sanitized = sanitizeUploadFilename(longPdf)
    expect(sanitized.length).toBe(MAX_FILENAME_LENGTH)
    expect(sanitized.endsWith('.pdf')).toBe(true)

    const filesSrc = readBackendFile('functions/api/routes/files.ts')
    expect(filesSrc).toContain('sanitizeUploadFilename(file.name)')
    expect(filesSrc).toContain('ALLOWED_TYPES.has(rawContentType)')

    const resSrc = readBackendFile('functions/api/routes/resources.ts')
    expect(resSrc).toContain('const MAX_ORDER_NUM = 100000;')
    expect(resSrc).toContain('CONTROL_CHAR_RE.test(name)')
    expect(resSrc).toContain('clampOrderNum(parsedOrderNum)')

    const libSrc = readBackendFile('functions/api/routes/library.ts')
    expect(libSrc).toContain("const ALLOWED_LIBRARY_SOURCES = new Set(['all', 'recommendation', 'direct', 'seminar']);")
    expect(libSrc).toContain('!ALLOWED_LIBRARY_SOURCES.has(source)')
  })

  it('lazy-loads publicHeadMeta in PublicHomeView and consolidates custom sidebar icons in AppIcon', async () => {
    const phvSrc = readRepoFile('views/PublicHomeView.vue')
    expect(phvSrc).not.toMatch(/^import .*publicHeadMeta/m)
    expect(phvSrc).toContain("import('../utils/publicHeadMeta')")

    const appIconSrc = readRepoFile('components/AppIcon.vue')
    expect(appIconSrc).toContain("from './icons/customIconSpecs'")
    expect(appIconSrc).not.toContain('IconResourceDb.vue')

    const expectedCustom = [
      ['workbench', '0 0 1024 1024', 'fill="currentColor"', 'icon-workbench'],
      ['feed-paper', '0 0 64 64', 'fill="none"', 'icon-feed-paper'],
      ['paper-library', '0 0 1024 1024', 'fill="currentColor"', 'icon-paper-library'],
      ['resource-db', '-48 -32 1120 1088', 'fill="currentColor"', 'icon-resource-db'],
      ['schedule', '0 0 1024 1024', 'fill="currentColor"', 'icon-schedule'],
      ['robot', '0 0 24 24', 'fill="none"', 'icon-robot'],
      ['style', '0 0 1024 1024', 'fill="currentColor"', 'icon-style'],
    ]
    for (const [name, vb, fillAttr, cls] of expectedCustom) {
      const html = await renderToString(h(AppIcon, { name, size: 21 }))
      expect(html.toLowerCase()).toContain(`viewbox="${vb}"`)
      expect(html).toContain(fillAttr)
      expect(html).toContain(cls)
      expect(html).toContain('width="21"')
    }
  })
})
