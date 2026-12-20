import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { readOptionalString, readRawString } from '../../functions/api/utils/params'
import { DEMO_BASE_DATE_STR } from '../mock/demoConstants.js'
import { DEMO_BASE_DATE_STR as REEXPORTED_DEMO_BASE_DATE } from '../mock/demoData.js'

const read = (rel) => readFileSync(resolve(process.cwd(), rel), 'utf8')

describe('Wave 40: backend input hardening, WeakSet DB caching, cascade cleanup, and demoConstants split', () => {
  it('readOptionalString and readRawString safely reject non-string JSON inputs', () => {
    expect(readOptionalString('  hep-ph  ')).toBe('hep-ph')
    expect(readOptionalString(12345)).toBe('')
    expect(readOptionalString({ nested: true }, 'talk')).toBe('talk')
    expect(readOptionalString(['a'])).toBe('')
    expect(readRawString('  keep-spaces  ')).toBe('  keep-spaces  ')
    expect(readRawString(999)).toBe('')
    expect(readRawString(null)).toBe('')
  })

  it('auth.ts uses WeakSet<D1Database> caches, string guards, and full user cascade cleanup', () => {
    const src = read('functions/api/routes/auth.ts')
    expect(src).toContain('inviteSchemaEnsuredDbs = new WeakSet<D1Database>()')
    expect(src).toContain('userPresenceSchemaEnsuredDbs = new WeakSet<D1Database>()')
    expect(src).toContain('tutorialSchemaEnsuredDbs = new WeakSet<D1Database>()')
    expect(src).not.toMatch(/let (inviteSchemaEnsured|userPresenceSchemaEnsured|tutorialSchemaEnsured)\s*=/)
    expect(src).toContain('readOptionalString(body.email).toLowerCase()')
    expect(src).toContain('readRawString(body.password)')
    for (const tbl of [
      'paper_read_marks',
      'arxiv_feed_views',
      'paper_comments',
      'paper_likes',
      'recommendation_recipients',
      'library_access',
      'notice_ratings',
      'issue_feedback',
    ]) {
      expect(src).toContain(`DELETE FROM ${tbl} WHERE user_id = ?`)
    }
  })

  it('talks.ts uses WeakSet<D1Database> cache and guards POST, PUT, and parse-email payloads', () => {
    const src = read('functions/api/routes/talks.ts')
    expect(src).toContain('talksColumnsEnsuredDbs = new WeakSet<D1Database>()')
    expect(src).not.toMatch(/let columnsEnsured\s*=/)
    expect(src).toContain('readOptionalString(body.title)')
    expect(src).toContain('readOptionalString(jsonBody.text)')
    expect(src).toContain('字段 ${key} 格式无效，必须为字符串')
    expect(src).toContain('日期与标题均为必填项')
  })

  it('arxiv.ts validates string fields, non-empty PUT title, and positive-int recipient_ids', () => {
    const src = read('functions/api/routes/arxiv.ts')
    expect(src).toContain('readOptionalString(body.url_or_id)')
    expect(src).toContain('readOptionalString(body.arxiv_id)')
    expect(src).toContain('readOptionalString(body.title_zh)')
    expect(src).toContain('readOptionalString(body.content)')
    expect(src).toContain('文献标题不能为空')
    expect(src).toContain('parsePositiveIntId(id as any)')
  })

  it('mailbox.ts caches ensureSmtpTables per DB and guards config/SMTP/notice string and memberId inputs', () => {
    const src = read('functions/api/routes/mailbox.ts')
    expect(src).toContain('smtpTablesEnsuredDbs = new WeakSet<D1Database>()')
    expect(src).toContain('if (smtpTablesEnsuredDbs.has(db)) return;')
    expect(src).toContain('readOptionalString(body.email_address)')
    expect(src).toContain('readOptionalString(body.host)')
    expect(src).toContain('readOptionalString(body.subject)')
    expect(src).toContain('body.member_ids.map((id: unknown) => parsePositiveIntId(id as any))')
  })

  it('schedule.js imports DEMO_BASE_DATE_STR from demoConstants.js instead of demoData.js', () => {
    expect(DEMO_BASE_DATE_STR).toBe('2026-10-21')
    expect(REEXPORTED_DEMO_BASE_DATE).toBe(DEMO_BASE_DATE_STR)
    const sched = read('src/utils/schedule.js')
    expect(sched).toContain("from '../mock/demoConstants.js'")
    expect(sched).not.toContain("from '../mock/demoData'")
  })
})
