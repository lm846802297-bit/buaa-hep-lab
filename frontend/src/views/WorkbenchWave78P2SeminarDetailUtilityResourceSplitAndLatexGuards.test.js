import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { seminarArxivLatexEu, collectSeminarArxivIds } from '../utils/seminarExport'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const readSrc = (rel) => fs.readFileSync(path.resolve(__dirname, '..', rel), 'utf8')

describe('Wave 78 P2 Part 4: Seminar Detail/Utility & ResourceHub Lazy Splits + Seminar INSPIRE LaTeX', () => {
  describe('seminarArxivLatexEu unit behavior', () => {
    it('exports deduplicated INSPIRE-HEP LaTeX (EU) entries across main paper and presentations', () => {
      const seminar = {
        date: '2026-05-12',
        topic: 'Higgs Self-Coupling & Di-Higgs Phenomenology',
        presenter_name: 'Alice',
        paper: {
          arxiv_id: '2405.12345v2',
          title: 'Probing Trilinear Higgs Coupling at the HL-LHC',
          primary_category: 'hep-ph',
        },
        presentations: [
          { presenter_name: 'Alice', arxiv_id: 'https://arxiv.org/abs/2405.12345v1, 2501.00999' },
          { presenter_name: 'Bob', arxiv_id: 'arXiv:hep-ph/0501234v2' },
        ],
      }

      const ids = collectSeminarArxivIds(seminar)
      expect(ids).toEqual(['2405.12345v2', '2405.12345v1', '2501.00999', 'hep-ph/0501234'])

      const tex = seminarArxivLatexEu(seminar)
      expect(tex).toContain('% BUAA HEP Seminar arXiv References (2026-05-12)')
      expect(tex).toContain('%\\cite{Alice_240512345}')
      expect(tex).toContain('\\bibitem{Alice_240512345}')
      expect(tex).toContain('[arXiv:2405.12345 [hep-ph]].')
      expect(tex).toContain('\\bibitem{Alice_250100999}')
      expect(tex).toContain('[arXiv:2501.00999].')
      expect(tex).toContain('\\bibitem{Bob_hepph0501234}')
      expect(tex).toContain('[arXiv:hep-ph/0501234].')
      // Deduplicated across main paper (v2) and presentation (v1)
      expect((tex.match(/\\bibitem\{/g) || []).length).toBe(3)
    })

    it('returns empty string when seminar has no arXiv references', () => {
      expect(seminarArxivLatexEu(null)).toBe('')
      expect(seminarArxivLatexEu({ date: '2026-05-12', topic: 'Internal Discussion', presentations: [] })).toBe('')
    })
  })

  it('lazily splits SeminarDetailDrawer and SeminarUtilityDialogs behind v-if in SeminarView', () => {
    const sv = readSrc('views/SeminarView.vue')
    expect(sv).toContain("defineAsyncComponent(() => import('../components/SeminarDetailDrawer.vue'))")
    expect(sv).toContain("defineAsyncComponent(() => import('../components/SeminarUtilityDialogs.vue'))")
    expect(sv).toContain('v-if="!!selectedItem"')
    expect(sv).toContain('v-if="!!topicItem || !!abstractItem || showSettings || showChanges"')
    expect(sv).not.toContain("import AttachmentLink from '../components/AttachmentLink.vue'")

    const drawer = readSrc('components/SeminarDetailDrawer.vue')
    expect(drawer).toContain('handleCopyArxivLatex')
    expect(drawer).toContain("import('../utils/seminarExport')")
    expect(drawer).toContain('clearTimeout(copiedLatexTimer)')
    expect(drawer).toContain('https://www.alphaxiv.org/abs/')
    expect(drawer).toContain(':focus-visible')

    const util = readSrc('components/SeminarUtilityDialogs.vue')
    expect(util).toContain('seminarApi.topic')
    expect(util).toContain('seminarApi.abstract')
    expect(util).toContain('seminarApi.updateSettings')
  })

  it('lazily splits ResourceHubEditorDialog behind v-if and removes static FileField from ResourceHubView', () => {
    const rh = readSrc('views/ResourceHubView.vue')
    expect(rh).toContain("defineAsyncComponent(() => import('../components/ResourceHubEditorDialog.vue'))")
    expect(rh).toContain('v-if="showModal || showAddCategoryDialog"')
    expect(rh).not.toContain("import FileField from '../components/FileField.vue'")

    const ed = readSrc('components/ResourceHubEditorDialog.vue')
    expect(ed).toContain("import FileField from './FileField.vue'")
    expect(ed).toContain('resourceApi.createBook')
    expect(ed).toContain('resourceApi.updateBook')
    expect(ed).toContain('resourceApi.createCategory')
  })
})
