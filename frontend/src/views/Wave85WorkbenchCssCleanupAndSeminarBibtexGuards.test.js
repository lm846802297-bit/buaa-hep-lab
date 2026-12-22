import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { seminarArxivBibtex, seminarArxivLatexEu } from '../utils/seminarExport'

const read = (rel) => readFileSync(resolve(process.cwd(), rel), 'utf-8')

describe('Wave 85: Workbench dead scoped CSS cleanup & SeminarDetailDrawer BibTeX parity', () => {
  const scheduleOverview = read('src/components/ScheduleOverview.vue')
  const mailboxView = read('src/views/MailboxView.vue')
  const noticesView = read('src/views/NoticesView.vue')
  const seminarDetailDrawer = read('src/components/SeminarDetailDrawer.vue')

  it('prunes legacy timeline-slot & adjacent-grid CSS fossils from ScheduleOverview.vue', () => {
    for (const deadSelector of [
      '.adjacent-grid',
      '.timeline-slot',
      '.sharing-list',
      '.empty-slot',
      '.semester-nav-bar',
    ]) {
      expect(scheduleOverview).not.toContain(deadSelector)
    }
    expect(scheduleOverview).toContain('.export-week-btn')
    expect(scheduleOverview).toContain('.checkbox-pill input')
  })

  it('prunes extracted/legacy scoped CSS fossils from MailboxView.vue & NoticesView.vue while keeping live classes', () => {
    for (const deadSelector of [
      '.sender-email-chip',
      '.email-card-header',
      '.config-actions',
      '.unbind-btn',
      '.account-avatar-placeholder',
      '.sender-avatar',
      '.account-select-notice',
      '.poster-preview-card',
      '.form-row-3',
    ]) {
      expect(mailboxView).not.toContain(deadSelector)
    }
    expect(mailboxView).toContain('.tab-count')

    for (const deadSelector of [
      '.header-desc',
      '.search-box',
      '.search-icon',
      '.search-input',
      '.clear-search-btn',
      '.checkbox-row',
      '.form-checkbox',
    ]) {
      expect(noticesView).not.toContain(deadSelector)
    }
    expect(noticesView).toContain('.primary-btn .app-icon')
  })

  it('wires 1-click BibTeX copy alongside INSPIRE LaTeX (EU) in SeminarDetailDrawer.vue', () => {
    expect(seminarDetailDrawer).toContain('handleCopyArxivBibtex')
    expect(seminarDetailDrawer).toContain('seminar-bibtex-copy-btn')
    expect(seminarDetailDrawer).toContain('复制 BibTeX')
    expect(seminarDetailDrawer).toContain('clearTimeout(copiedBibtexTimer)')
  })

  it('generates deduplicated BibTeX entries matching seminarArxivLatexEu arXiv IDs', () => {
    const seminar = {
      date: '2026-10-15',
      topic: 'Higgs {EFT} & Dark Matter',
      presenter_name: 'Alice Zhang',
      paper: {
        arxiv_id: 'arXiv:2405.12345v2',
        title: 'Precision {Higgs} Couplings at FCC-ee',
        primary_category: 'hep-ph',
      },
      presentations: [
        { presenter_name: 'Bob Li', arxiv_id: '2405.12345, https://arxiv.org/abs/2501.09876v1' },
        { presenter_name: 'Carol Wu', arxiv_id: '2501.09876' },
      ],
    }

    const bib = seminarArxivBibtex(seminar)
    const tex = seminarArxivLatexEu(seminar)
    expect(bib).toContain('% BUAA HEP Seminar BibTeX References (2026-10-15) — Higgs EFT & Dark Matter')
    expect(bib.match(/@misc\{/g)?.length).toBe(2)
    expect(bib).toContain('eprint        = {2405.12345}')
    expect(bib).toContain('primaryClass  = {hep-ph}')
    expect(bib).toContain('title         = {Precision Higgs Couplings at FCC-ee}')
    expect(bib).toContain('eprint        = {2501.09876}')
    expect(bib).toContain('url           = {https://arxiv.org/abs/2501.09876}')
    expect(tex).toContain('[arXiv:2405.12345 [hep-ph]].')
    expect(tex).toContain('[arXiv:2501.09876].')
    expect(seminarArxivBibtex(null)).toBe('')
    expect(seminarArxivBibtex({ presentations: [] })).toBe('')
  })
})
