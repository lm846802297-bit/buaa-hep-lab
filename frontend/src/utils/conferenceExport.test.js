import { describe, expect, it } from 'vitest'
import { conferencesCsv, conferencesMarkdown, conferencesIcs } from './conferenceExport.js'

describe('conferenceExport direct unit & injection hardening tests', () => {
  const maliciousConfs = [
    {
      id: '42\r\nSUMMARY:INJECTED',
      date: '2026-08-10',
      end_date: '2026-08-12',
      title: 'ICHEP 2026\r\n## Fake Heading',
      sub_type: '国际大会',
      city: 'Beijing',
      location: 'CNCC, Hall A; Room 1\\2',
      organizer: '  =CMD|calc',
      abstract_deadline: '2026-05-01',
      early_bird_deadline: '2026-06-01',
      registration_deadline: '2026-07-01',
      website_url: 'https://ichep.example.org\r\nX-EVIL:1',
      registration_url: 'javascript:alert(1)',
      notes: 'Line1\nLine2\x00Hidden',
    },
    {
      id: 99,
      date: '2026-09-01',
      title: 'Clean Workshop',
      website_url: 'https://hep.example.org/conf(2026)',
      registration_url: 'https://hep.example.org/reg',
    },
    {
      id: 100,
      date: 'not-a-date',
      title: 'Undated Entry',
    },
  ]

  it('blocks ICS CRLF/property injection in website_url and id while emitting valid RFC 5545 VEVENTs', () => {
    const ics = conferencesIcs(maliciousConfs, {
      calendarName: 'Conf\r\nX-CAL:BAD',
      now: new Date('2026-04-01T12:00:00Z'),
    })
    expect(ics).toContain('BEGIN:VCALENDAR')
    expect(ics).toContain('END:VCALENDAR')
    expect(ics).not.toContain('\r\nX-EVIL:1')
    expect(ics).not.toContain('\r\nSUMMARY:INJECTED')
    expect(ics).not.toContain('\r\nX-CAL:BAD')
    expect(ics).not.toContain('javascript:')
    expect(ics).not.toContain('\x00')
    expect(ics).toContain('UID:conf-42SUMMARYINJECTED-20260810@laborbit.buaa-hep')
    expect(ics).toContain('DTSTART;VALUE=DATE:20260810')
    expect(ics).toContain('DTEND;VALUE=DATE:20260813')
    expect(ics).toContain('URL:https://hep.example.org/conf(2026)')
    expect((ics.match(/BEGIN:VEVENT/g) || []).length).toBe(2)
  })

  it('sanitizes URLs and multiline markdown fields in conferencesMarkdown', () => {
    const md = conferencesMarkdown(maliciousConfs, { title: 'My\nTitle' })
    expect(md).toContain('# My Title')
    expect(md).toContain('## 1. ICHEP 2026 ## Fake Heading')
    expect(md).not.toContain('\n## Fake Heading')
    expect(md).not.toContain('javascript:alert')
    expect(md).not.toContain('X-EVIL:1')
    expect(md).toContain('[会议官网](https://hep.example.org/conf%282026%29)')
    expect(md).toContain('[注册入口](https://hep.example.org/reg)')
    expect(conferencesMarkdown([])).toContain('暂无可导出的学术会议')
  })

  it('neutralizes leading-space formulas and strips unsafe URLs in conferencesCsv', () => {
    const csv = conferencesCsv(maliciousConfs)
    expect(csv.startsWith('\uFEFFdate,end_date,title,')).toBe(true)
    expect(csv).toContain('"\'  =CMD|calc"')
    expect(csv).not.toContain('javascript:alert')
    expect(csv).not.toContain('X-EVIL:1')
    expect(csv).toContain('"https://hep.example.org/conf(2026)"')
  })
})
