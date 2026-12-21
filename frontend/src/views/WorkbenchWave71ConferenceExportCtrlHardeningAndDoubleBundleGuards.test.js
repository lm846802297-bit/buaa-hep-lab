import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { conferencesCsv, conferencesMarkdown, conferencesIcs } from '../utils/conferenceExport'

const ROOT = resolve(process.cwd())
const read = (rel) => readFileSync(resolve(ROOT, rel), 'utf8')

describe('Wave 71 Stage 1: /seminars?tab=conferences batch CSV / Markdown / ICS export', () => {
  const sampleConfs = [
    {
      id: 42,
      date: '2026-07-10',
      end_date: '2026-07-14',
      title: 'ICHEP "2026" Conference',
      sub_type: '国际大会',
      city: 'Beijing',
      location: 'CNCC',
      organizer: '=EVIL|ORG',
      abstract_deadline: '2026-04-30',
      early_bird_deadline: '2026-05-15',
      registration_deadline: '2026-06-20',
      website_url: 'https://ichep2026.example.org',
      registration_url: 'https://ichep2026.example.org/reg',
      notes: '+FormulaNote',
    },
    {
      id: 43,
      date: '',
      title: 'Undated Workshop',
    },
  ]

  it('exports UTF-8 BOM formula-safe CSV with all conference columns', () => {
    const csv = conferencesCsv(sampleConfs)
    expect(csv.startsWith('\uFEFFdate,end_date,title,sub_type,city,location,organizer,abstract_deadline,early_bird_deadline,registration_deadline,website_url,registration_url,notes\r\n')).toBe(true)
    expect(csv).toContain('"ICHEP ""2026"" Conference"')
    expect(csv).toContain('"\'=EVIL|ORG"')
    expect(csv).toContain('"\'+FormulaNote"')
  })

  it('generates structured Markdown briefing with deadlines and links plus empty fallback', () => {
    const md = conferencesMarkdown(sampleConfs, { title: 'Summer Conferences' })
    expect(md).toContain('# Summer Conferences')
    expect(md).toContain('导出会议：2 场')
    expect(md).toContain('2026-07-10 ~ 2026-07-14')
    expect(md).toContain('摘要截止 2026-04-30；早鸟截止 2026-05-15；注册截止 2026-06-20')
    expect(md).toContain('[会议官网](https://ichep2026.example.org)')
    expect(conferencesMarkdown([])).toContain('暂无可导出的学术会议')
  })

  it('generates RFC 5545 multi-day ICS with exclusive DTEND and skips undated entries', () => {
    const ics = conferencesIcs(sampleConfs, { now: new Date('2026-04-01T00:00:00Z') })
    expect(ics).toContain('BEGIN:VCALENDAR')
    expect((ics.match(/BEGIN:VEVENT/g) || []).length).toBe(1)
    expect(ics).toContain('DTSTART;VALUE=DATE:20260710')
    expect(ics).toContain('DTEND;VALUE=DATE:20260715')
    expect(ics).toContain('URL:https://ichep2026.example.org')
    expect(ics).not.toContain('Undated Workshop')
  })

  it('wires lazy conferenceExport imports and .conference-export-bar in ConferenceList.vue', () => {
    const src = read('src/components/ConferenceList.vue')
    expect(src).toContain('class="conference-export-bar"')
    expect(src).toContain("await import('../utils/conferenceExport')")
    expect(src).toContain('handleExportConferencesCsv')
    expect(src).toContain('handleCopyConferencesMarkdown')
    expect(src).toContain('handleExportConferencesIcs')
  })
})

describe('Wave 71 Stage 2: Backend single-line control-character hardening across 4 routes', () => {
  it('enforces CONTROL_CHAR_RE guards in notices.ts, talks.ts, seminars.ts, and favorites.ts', () => {
    for (const rel of [
      'functions/api/routes/notices.ts',
      'functions/api/routes/talks.ts',
      'functions/api/routes/seminars.ts',
      'functions/api/routes/favorites.ts',
    ]) {
      const src = read(rel)
      expect(src, `${rel} must define CONTROL_CHAR_RE`).toContain('const CONTROL_CHAR_RE = /[\\x00-\\x1f\\x7f]/')
      expect(src, `${rel} must invoke CONTROL_CHAR_RE.test`).toContain('CONTROL_CHAR_RE.test(')
    }
  })
})

describe('Wave 71 Stage 3: Double initial bundle trim (async locale toggle, avatar, and route motion)', () => {
  it('lazy-loads PublicLocaleToggle, UserAvatar across Navbar & MobileHeader, and App.vue page motion', () => {
    const heroSrc = read('src/components/WorldlinePublicHomeHero.vue')
    expect(heroSrc).toContain("defineAsyncComponent(() => import('./PublicLocaleToggle.vue'))")

    const navSrc = read('src/components/Navbar.vue')
    expect(navSrc).toContain("defineAsyncComponent(() => import('./UserAvatar.vue'))")

    const mobileHeaderSrc = read('src/components/MobileHeader.vue')
    expect(mobileHeaderSrc).toContain("defineAsyncComponent(() => import('./UserAvatar.vue'))")

    const appSrc = read('src/App.vue')
    expect(appSrc).toContain("import('./composables/motion')")
    expect(appSrc).not.toMatch(/from\s+['"]\.\/composables\/motion['"]/)
  })
})
