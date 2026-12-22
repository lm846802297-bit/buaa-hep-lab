import { describe, expect, it } from 'vitest'
import {
  csvCell,
  collectSeminarArxivIds,
  seminarsCsv,
  seminarsMarkdown,
  seminarsIcs,
  seminarArxivLatexEu,
  seminarArxivBibtex,
} from './seminarExport.js'

describe('seminarExport direct unit & LaTeX/BibTeX/CSV hardening tests', () => {
  it('blocks leading-space, NUL-prefixed, and tab formula injections in csvCell', () => {
    expect(csvCell('=SUM(A1)')).toBe('"\'=SUM(A1)"')
    expect(csvCell('  =SUM(A1)')).toBe('"\'  =SUM(A1)"')
    expect(csvCell('\x00+CMD()')).toBe('"\'+CMD()"')
    expect(csvCell('\tindented')).toBe('"\'\tindented"')
    expect(csvCell('Safe "Text"')).toBe('"Safe ""Text"""')
  })

  it('prevents LaTeX comment escape and BibTeX brace/newline injection in seminarArxivLatexEu and seminarArxivBibtex', () => {
    const seminar = {
      date: '2026-05-12\r\n\\write18{id}',
      topic: 'Collider {Higgs}\n\\input{/etc/passwd}',
      presenter_name: 'Alice\n\\write18{pwn}',
      paper: {
        arxiv_id: 'https://arxiv.org/abs/2604.01234v2',
        title: 'Higgs {Portal}\r\n\\evil',
        primary_category: 'hep-ph\n\\cat',
      },
      presentations: [
        { presenter_name: 'Bob\r\n\\cmd', arxiv_id: '2604.01234, hep-ph/0101001' },
      ],
    }

    const tex = seminarArxivLatexEu(seminar)
    expect(tex).toContain('% BUAA HEP Seminar arXiv References (2026-05-12 \\write18{id}) — Collider {Higgs} \\input{/etc/passwd}')
    expect(tex).not.toMatch(/\n\\write18/)
    expect(tex).not.toMatch(/\n\\input/)
    expect(tex).not.toMatch(/\n\\cmd/)
    expect(tex).toContain('[arXiv:2604.01234 [hep-ph \\cat]]. % shared by Alice \\write18{pwn}')
    expect(tex).toContain('[arXiv:hep-ph/0101001]. % shared by Bob \\cmd')

    const bib = seminarArxivBibtex(seminar)
    expect(bib).toContain('title         = {Higgs Portal \\evil}')
    expect(bib).toContain('eprint        = {2604.01234}')
    expect(bib).toContain('eprint        = {hep-ph/0101001}')
    expect(bib).not.toMatch(/title\s*=\s*\{[^}]*\n/)
  })

  it('collects unique arXiv IDs and exports CSV, single-line-safe Markdown, and ICS', () => {
    const seminars = [
      {
        id: 1,
        date: '2026-05-12',
        time: '14:30',
        status: 'scheduled',
        presenter_name: 'Alice\nInject',
        topic: 'Dark Matter\r\n## Fake',
        location: 'Room 302\nFloor 3',
        paper: { arxiv_id: '2604.01234' },
        presentations: [{ presenter_name: 'Bob', arxiv_id: '2604.01234; 2604.99999' }],
        abstract: 'Abstract\nLine 2',
        notes: '  =FORMULA()',
      },
      {
        id: 2,
        date: '2026-05-19',
        time: '14:30',
        status: 'cancelled',
        presenter_name: 'Carol',
        topic: 'Cancelled Session',
      },
    ]

    expect(collectSeminarArxivIds(seminars[0])).toEqual(['2604.01234', '2604.99999'])
    const csv = seminarsCsv(seminars)
    expect(csv).toContain('"\'  =FORMULA()"')
    expect(csv).toContain('"2604.01234; 2604.99999"')

    const md = seminarsMarkdown(seminars, { title: 'Weekly\nTitle' })
    expect(md).toContain('# Weekly Title')
    expect(md).toContain('## 1. Dark Matter ## Fake')
    expect(md).not.toContain('\n## Fake')
    expect(md).toContain('- 主讲人：Alice Inject')

    const ics = seminarsIcs(seminars, { now: new Date('2026-05-01T00:00:00Z') })
    expect((ics.match(/BEGIN:VEVENT/g) || []).length).toBe(1)
  })
})
