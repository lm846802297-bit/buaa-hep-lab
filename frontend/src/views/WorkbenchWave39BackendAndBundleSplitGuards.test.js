import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { lab } from '../content/lab'
import { lab as profileLab } from '../content/labProfile'
import { resetPublicLocaleForTest, usePublicLocale } from '../composables/usePublicLocale'
import { usePublicLocaleState } from '../composables/publicLocaleState'

const read = (rel) => readFileSync(resolve(__dirname, rel), 'utf8')

describe('Wave 39 backend hygiene, query batching, cascade delete, and shell bundle split guards', () => {
  it('batches system_settings reads, caches schema ensure per DB, and guards setup non-string payloads in system.ts', () => {
    const src = read('../../functions/api/routes/system.ts')
    expect(src).toContain('ensuredSystemSettingsDbs = new WeakSet<D1Database>()')
    expect(src).toContain('async function getSettingsMap(')
    expect(src).toContain('SELECT key, value FROM system_settings WHERE key IN (')
    expect(src).toContain("typeof body.admin_name === 'string'")
    expect(src).toContain("typeof body.admin_email === 'string'")
    expect(src).toContain("typeof body.admin_password === 'string'")
    expect(src).toContain('初始化表单字段类型无效')
  })

  it('hardens zotero.ts PUT /config and POST /push against non-string payloads and unsafe source_url', () => {
    const src = read('../../functions/api/routes/zotero.ts')
    expect(src).toContain('sanitizeSafeUrl')
    expect(src).toContain("typeof body.api_key === 'string'")
    expect(src).toContain('默认收藏夹参数格式无效')
    expect(src).toContain('const safeSourceUrl = sanitizeSafeUrl(body.source_url)')
    expect(src).toContain('文献链接格式无效，仅支持 http(s) 网址')
  })

  it('caches DDL alters per DB in library.ts and resources.ts and adds 404 + favorites cascade on library DELETE', () => {
    const libSrc = read('../../functions/api/routes/library.ts')
    expect(libSrc).toContain('ensuredLibrarySeminarIdDbs = new WeakSet<D1Database>()')
    expect(libSrc).toContain('await ensureLibrarySeminarIdColumn(c.env.DB)')
    expect(libSrc).toContain("SELECT id, arxiv_id FROM library_papers WHERE id = ?")
    expect(libSrc).toContain("return c.json({ detail: '文献库条目不存在' }, 404)")
    expect(libSrc).toContain("DELETE FROM favorites WHERE kind = 'paper' AND (target = ? OR target = ?)")

    const resSrc = read('../../functions/api/routes/resources.ts')
    expect(resSrc).toContain('ensuredResourceUpdatedAtDbs = new WeakSet<D1Database>()')
    expect(resSrc).toContain('await ensureResourceUpdatedAtColumn(c.env.DB)')
    expect(resSrc).toContain("const name = typeof body.name === 'string' ? body.name.trim() : ''")
  })

  it('eliminates N+1 D1 queries in favorites.ts GET and preserves direct-access provenance flag', () => {
    const favSrc = read('../../functions/api/routes/favorites.ts')
    expect(favSrc).toContain('async function fetchByColumnChunks<T>(')
    expect(favSrc).toContain('D1_IN_CHUNK_SIZE')
    expect(favSrc).toContain('await Promise.all([')
    expect(favSrc).toContain('from_direct: hasDirectAccess')
    // Ensure no per-row SELECT inside the result assembly loop
    const loopSection = favSrc.slice(favSrc.indexOf('const result: any[] = []'), favSrc.indexOf("app.put('/:kind/:target{.*}'"))
    expect(loopSection).not.toContain('c.env.DB.prepare(')
  })

  it('decouples App.vue from publicI18n and workbench site config from content/lab catalog while keeping shared state synced', () => {
    const appSrc = read('../App.vue')
    expect(appSrc).toContain("from './composables/publicLocaleState'")
    expect(appSrc).not.toContain("from './composables/usePublicLocale'")
    expect(appSrc).not.toContain('publicI18n')

    const stateSrc = read('../composables/publicLocaleState.js')
    expect(stateSrc).not.toContain('publicI18n')

    const siteCfgSrc = read('../composables/useSiteConfig.js')
    expect(siteCfgSrc).toContain("from '../content/labProfile'")
    expect(siteCfgSrc).not.toContain("from '../content/lab'")

    const setupSrc = read('./SetupView.vue')
    expect(setupSrc).toContain("from '../content/labProfile'")
    expect(setupSrc).not.toContain("from '../content/lab'")

    expect(lab).toBe(profileLab)

    resetPublicLocaleForTest('zh')
    const state = usePublicLocaleState()
    const full = usePublicLocale()
    expect(state.isEn.value).toBe(false)
    full.setLocale('en')
    expect(state.isEn.value).toBe(true)
    resetPublicLocaleForTest('zh')
  })

  it('removes unused PhTerminal from AppIcon.vue', () => {
    const iconSrc = read('../components/AppIcon.vue')
    expect(iconSrc).not.toContain('PhTerminal')
    expect(iconSrc).not.toContain('terminal:')
  })
})
