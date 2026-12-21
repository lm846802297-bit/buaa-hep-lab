import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const read = (rel) => readFileSync(resolve(__dirname, rel), 'utf8')

describe('Wave 43: Backend D1 atomicity, orphan-attachment protection, member PATCH validation, and HomeWidgetRenderer lazy split', () => {
  it('batches multi-table writes/deletes atomically and prevents duplicate read-mark race in arxiv.ts', () => {
    const src = read('../../functions/api/routes/arxiv.ts')
    expect(src).toContain('const accessBatch = [')
    expect(src).toContain('await db.batch(accessBatch)')
    expect(src).toContain("if (visibility !== 'public' && visibility !== 'direct')")
    expect(src).toContain("INSERT OR IGNORE INTO paper_read_marks (paper_id, user_id, created_at)")
    // Atomic 7-table cascade delete on arxiv paper deletion
    const delBlock = src.slice(src.indexOf("app.delete('/:id'"))
    expect(delBlock).toContain('await c.env.DB.batch([')
    expect(delBlock).toContain("DELETE FROM paper_comments WHERE paper_id = ?")
    expect(delBlock).toContain("DELETE FROM arxiv_papers WHERE id = ?")
  })

  it('protects notices and pending_schedule_imports attachments in mailbox.ts cleanupOrphanPosters and batches DELETE /config', () => {
    const src = read('../../functions/api/routes/mailbox.ts')
    expect(src).toContain('const [talkRef, semPresRef, semSchedRef, emailRef, noticeRef, pendingImportRef] = await Promise.all([')
    expect(src).toContain("SELECT id FROM notices WHERE attachments LIKE ? ESCAPE '\\\\' OR content LIKE ? ESCAPE '\\\\'")
    expect(src).toContain("SELECT id FROM pending_schedule_imports WHERE attachments LIKE ? ESCAPE '\\\\' OR poster_url = ?")
    expect(src).toContain('if (talkRef || semPresRef || semSchedRef || emailRef || noticeRef || pendingImportRef) continue;')
    const delCfg = src.slice(src.indexOf("app.delete('/config'"), src.indexOf("app.get('/emails'"))
    expect(delCfg).toContain('await c.env.DB.batch([')
  })

  it('returns 404 for missing members and validates identity/seminar-permission/email strictly in auth.ts', () => {
    const src = read('../../functions/api/routes/auth.ts')
    const patchRole = src.slice(src.indexOf("app.patch('/members/:id/role'"), src.indexOf("app.patch('/members/:id/identity'"))
    expect(patchRole).toContain("if (!updated) return c.json({ detail: '用户不存在' }, 404)")

    const patchIdentity = src.slice(src.indexOf("app.patch('/members/:id/identity'"), src.indexOf("app.patch('/members/:id/seminar-permission'"))
    expect(patchIdentity).toContain("if (body.identity !== 'teacher' && body.identity !== 'student')")
    expect(patchIdentity).toContain("if (!updated) return c.json({ detail: '用户不存在' }, 404)")

    const patchSemPerm = src.slice(src.indexOf("app.patch('/members/:id/seminar-permission'"), src.indexOf("app.post('/members'"))
    expect(patchSemPerm).toContain("if (typeof body.can_manage_seminars !== 'boolean')")
    expect(patchSemPerm).toContain("if (!updated) return c.json({ detail: '用户不存在' }, 404)")

    const postMember = src.slice(src.indexOf("app.post('/members'"), src.indexOf("app.delete('/members/:id'"))
    expect(postMember).toContain('/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)')
  })

  it('lazy-loads HomeWidgetRenderer via defineAsyncComponent in HomeView.vue', () => {
    const src = read('./HomeView.vue')
    expect(src).toContain("const HomeWidgetRenderer = defineAsyncComponent(() => import('../components/widgets/HomeWidgetRenderer.vue'))")
    expect(src).not.toContain("import HomeWidgetRenderer from '../components/widgets/HomeWidgetRenderer.vue'")
  })
})
