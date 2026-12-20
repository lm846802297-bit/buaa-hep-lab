import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { resolve, join } from 'node:path'

function readRepoFile(relPath) {
  return readFileSync(resolve(__dirname, '../../..', relPath), 'utf-8')
}

function listTsFiles(dir) {
  const out = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) {
      out.push(...listTsFiles(full))
    } else if (entry.endsWith('.ts')) {
      out.push(full)
    }
  }
  return out
}

describe('Wave 41 backend WeakSet migration, N+1/404 fixes, and entry-chunk trim guards', () => {
  it('replaces all remaining module-level boolean schema caches across functions/api with WeakSet<D1Database>', () => {
    const apiDir = resolve(__dirname, '../../functions/api')
    const offenders = []
    for (const file of listTsFiles(apiDir)) {
      const content = readFileSync(file, 'utf-8')
      if (/^let\s+\w*Ensured\s*=\s*false/m.test(content)) {
        offenders.push(file)
      }
    }
    expect(offenders).toEqual([])

    const notices = readRepoFile('frontend/functions/api/routes/notices.ts')
    expect(notices).toContain('const noticesTableEnsuredDbs = new WeakSet<D1Database>()')
    expect(notices).toContain('const noticeRatingsTableEnsuredDbs = new WeakSet<D1Database>()')

    const imports = readRepoFile('frontend/functions/api/routes/scheduleImports.ts')
    expect(imports).toContain('const pendingImportsTableEnsuredDbs = new WeakSet<D1Database>()')
    expect(imports).toContain('const importsTalksColumnsEnsuredDbs = new WeakSet<D1Database>()')
    expect(imports).toContain('const importsNoticesTableEnsuredDbs = new WeakSet<D1Database>()')
  })

  it('guards notices.ts rating target existence (404), non-string PUT fields (400), and malformed batch entries', () => {
    const notices = readRepoFile('frontend/functions/api/routes/notices.ts')
    expect(notices).toContain("const targetNotice = await c.env.DB.prepare('SELECT id FROM notices WHERE id = ?').bind(noticeId).first()")
    expect(notices).toContain("return c.json({ detail: '通知不存在或已被删除' }, 404)")
    expect(notices).toContain("if (!item || typeof item !== 'object' || Array.isArray(item))")
    expect(notices).toContain("for (const key of ['title', 'content', 'category', 'importance', 'start_date', 'end_date'] as const)")
    expect(notices).toContain('const rating = readOptionalString(body.rating)')
  })

  it('eliminates N+1 reply queries in feedback.ts and returns 404 on PATCH /:id for missing items', () => {
    const feedback = readRepoFile('frontend/functions/api/routes/feedback.ts')
    expect(feedback).toContain('async function attachRepliesToIssues(db: D1Database, issues: any[])')
    expect(feedback).toContain('WHERE r.feedback_id IN (${placeholders})')
    expect(feedback).not.toContain('WHERE r.feedback_id = ?')
    expect(feedback).toContain("const existing = await c.env.DB.prepare('SELECT id FROM issue_feedback WHERE id = ?').bind(id).first()")
    expect(feedback).toContain("if (!existing) return c.json({ detail: '未找到对应的反馈记录' }, 404)")
  })

  it('hardens scheduleImports.ts and seminars.ts string parsing against non-string JSON payloads', () => {
    const imports = readRepoFile('frontend/functions/api/routes/scheduleImports.ts')
    expect(imports).toContain("body.data && typeof body.data === 'object' && !Array.isArray(body.data)")
    expect(imports).toContain('const title = readOptionalString(cardData.title)')
    expect(imports).toContain('const targetUrl = readOptionalString(body.url)')

    const seminars = readRepoFile('frontend/functions/api/routes/seminars.ts')
    expect(seminars).toContain('const itemType = readOptionalString(body.item_type ?? body.type).toLowerCase()')
    expect(seminars).toContain("if (!p || typeof p !== 'object') continue")
    expect(seminars).toContain("if (body.scope !== undefined && body.scope !== null && typeof body.scope !== 'string')")
  })

  it('keeps entry boot on lightweight themeRuntime and lazily loads useCustomFont only when active', () => {
    const mainJs = readRepoFile('frontend/src/main.js')
    const appVue = readRepoFile('frontend/src/App.vue')
    const styleView = readRepoFile('frontend/src/views/StyleView.vue')
    const themeRuntime = readRepoFile('frontend/src/composables/themeRuntime.js')

    expect(mainJs).toContain("from './composables/themeRuntime'")
    expect(mainJs).not.toContain("from './composables/useThemeStyle'")
    expect(mainJs).not.toContain("import { initCustomFont } from './composables/useCustomFont'")
    expect(mainJs).toContain("localStorage.getItem('labhub_custom_font_active') === 'true'")
    expect(mainJs).toContain("import('./composables/useCustomFont')")

    expect(appVue).toContain("from './composables/themeRuntime'")
    expect(appVue).not.toContain("from './composables/useThemeStyle'")
    expect(styleView).toContain('initCustomFont()')

    expect(themeRuntime).not.toContain('COLOR_SCHEMES')
    expect(themeRuntime).not.toContain('BG_OPTIONS')
    expect(themeRuntime).not.toContain('deriveThemePalette')
  })
})
