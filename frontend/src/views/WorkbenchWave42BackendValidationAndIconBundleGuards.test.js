import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import { renderToString } from '@vue/server-renderer'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import AppIcon from '../components/AppIcon.vue'
import { PHOSPHOR_REGULAR_PATHS, PHOSPHOR_FILL_PATHS } from '../components/icons/phosphorPaths'

const read = (rel) => readFileSync(resolve(__dirname, rel), 'utf8')

describe('Wave 42: Backend validation hardening & lightweight SVG icon bundle guards', () => {
  it('hardens zotero.ts GET /collections against cycles and POST /push against non-string payloads', () => {
    const src = read('../../functions/api/routes/zotero.ts')
    expect(src).toContain('visited = new Set<string>()')
    expect(src).toContain('if (visited.has(key)) return')
    expect(src).toContain("for (const field of ['arxiv_id', 'title', 'abstract', 'published_date', 'published', 'journal', 'doi', 'collection_key'] as const)")
    expect(src).toContain("typeof val !== 'string'")
    expect(src).toContain('readOptionalString(body.arxiv_id)')
    expect(src).toContain("filter((authorName): authorName is string => typeof authorName === 'string')")
    expect(src).toContain("filter((t: unknown): t is string => typeof t === 'string')")
  })

  it('validates email format and File upload integrity in account.ts', () => {
    const src = read('../../functions/api/routes/account.ts')
    expect(src).toContain('邮箱格式无效，请输入正确的电子邮箱地址')
    expect(src).toContain("typeof rawFile === 'string' || typeof (rawFile as File).arrayBuffer !== 'function'")
    expect(src).toContain('if (file.size <= 0)')
  })

  it('hardens seminars.ts PUT /:id, DELETE /:id, share routes, and atomic POST /swap', () => {
    const src = read('../../functions/api/routes/seminars.ts')
    expect(src).toContain('(body.date !== undefined && !date)')
    expect(src).toContain('(body.topic !== undefined && !topic)')
    expect(src).toContain('(body.presenter_name !== undefined && !presenter_name)')
    expect(src).toContain("const ALLOWED_SEMINAR_STATUSES = new Set(['upcoming', 'completed', 'cancelled'])")
    expect(src).toContain("return c.json({ detail: '无效的主讲人用户 ID' }, 400)")
    expect(src).toContain('parsePositiveIntId(p.presenter_id)')
    expect(src).toContain("return c.json({ detail: 'arXiv 编号必须为字符串' }, 400)")
    expect(src).toContain("const existing = await c.env.DB.prepare('SELECT id FROM seminar_schedules WHERE id = ?').bind(id).first<{ id: number }>()")
    expect(src).toContain('await c.env.DB.batch([')
  })

  it('renders AppIcon without bundling multi-weight @phosphor-icons/vue and supports fill weight + newly mapped aliases', async () => {
    const iconSrc = read('../components/AppIcon.vue')
    expect(iconSrc).not.toContain('@phosphor-icons/vue')
    expect(iconSrc).toContain("from './icons/phosphorPaths'")

    const heartRegular = await renderToString(h(AppIcon, { name: 'heart', size: 13, weight: 'regular' }))
    const heartFill = await renderToString(h(AppIcon, { name: 'heart', size: 13, weight: 'fill' }))
    expect(heartRegular).toContain(PHOSPHOR_REGULAR_PATHS.PhHeart)
    expect(heartFill).toContain(PHOSPHOR_FILL_PATHS.PhHeart)
    expect(heartRegular).not.toEqual(heartFill)

    const newlyMapped = {
      microphone: PHOSPHOR_REGULAR_PATHS.PhMicrophone,
      filter: PHOSPHOR_REGULAR_PATHS.PhFunnel,
      minus: PHOSPHOR_REGULAR_PATHS.PhMinus,
      eye: PHOSPHOR_REGULAR_PATHS.PhEye,
      paperclip: PHOSPHOR_REGULAR_PATHS.PhPaperclip,
      attachment: PHOSPHOR_REGULAR_PATHS.PhPaperclip,
      link: PHOSPHOR_REGULAR_PATHS.PhLink,
      'alert-circle': PHOSPHOR_REGULAR_PATHS.PhWarningCircle,
      'arrow-left': PHOSPHOR_REGULAR_PATHS.PhArrowLeft,
      'arrow-right': PHOSPHOR_REGULAR_PATHS.PhArrowRight,
      font: PHOSPHOR_REGULAR_PATHS.PhTextT,
    }
    for (const [iconName, expectedPath] of Object.entries(newlyMapped)) {
      const html = await renderToString(h(AppIcon, { name: iconName, size: 16 }))
      expect(html, `AppIcon(${iconName}) should render its dedicated SVG path`).toContain(expectedPath)
      expect(html).toMatch(/viewbox="0 0 256 256"/i)
      expect(html).toContain('width="16"')
    }

    const paperHtml = await renderToString(h(AppIcon, { name: 'paper', size: 16 }))
    expect(paperHtml).toContain(PHOSPHOR_REGULAR_PATHS.PhArticle)
  })
})
