import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import {
  extractCommandArxivId,
  extractCommandDoi,
  buildDynamicPaletteCommands
} from '../utils/commandPaletteResolver'

const SRC_ROOT = path.resolve(import.meta.dirname, '..')
const read = (rel) => fs.readFileSync(path.join(SRC_ROOT, rel), 'utf8')

describe('Wave 77 P2 Part 3: Command Palette HEP resolver & Account/Style lazy splitting', () => {
  describe('commandPaletteResolver unit behavior', () => {
    it('extracts new-style, versioned, URL, and legacy hep-ph arXiv IDs cleanly', () => {
      expect(extractCommandArxivId('2405.12345')).toBe('2405.12345')
      expect(extractCommandArxivId('arXiv:2405.12345v2')).toBe('2405.12345')
      expect(extractCommandArxivId('https://arxiv.org/abs/2501.00421v1')).toBe('2501.00421')
      expect(extractCommandArxivId('https://arxiv.org/pdf/2501.00421.pdf')).toBe('2501.00421')
      expect(extractCommandArxivId('hep-ph/0601234')).toBe('hep-ph/0601234')
      expect(extractCommandArxivId('plain text query')).toBe('')
    })

    it('builds instant Seminar scheduling handoff, arXiv, alphaXiv, INSPIRE-HEP, and PDF actions for an arXiv ID', () => {
      const cmds = buildDynamicPaletteCommands('2405.12345', 0)
      expect(cmds).toHaveLength(5)
      expect(cmds[0].to).toEqual({
        path: '/seminars',
        query: { view: 'timeline', schedule_arxiv: '2405.12345' }
      })
      expect(cmds[1].href).toBe('https://arxiv.org/abs/2405.12345')
      expect(cmds[2].href).toBe('https://www.alphaxiv.org/abs/2405.12345')
      expect(cmds[3].href).toContain('https://inspirehep.net/literature?q=eprint%3A2405.12345')
      expect(cmds[4].href).toBe('https://arxiv.org/pdf/2405.12345.pdf')
    })

    it('extracts DOIs and builds doi.org + INSPIRE-HEP quick lookup commands', () => {
      expect(extractCommandDoi('10.1103/PhysRevD.109.015001')).toBe('10.1103/PhysRevD.109.015001')
      const cmds = buildDynamicPaletteCommands('https://doi.org/10.1103/PhysRevD.109.015001', 0)
      expect(cmds).toHaveLength(2)
      expect(cmds[0].href).toBe('https://doi.org/10.1103/PhysRevD.109.015001')
      expect(cmds[1].href).toContain('https://inspirehep.net/literature?q=doi%3A10.1103')
    })

    it('provides INSPIRE-HEP and arXiv search fallbacks when static commands have zero matches', () => {
      const cmds = buildDynamicPaletteCommands('electroweak phase transition', 0)
      expect(cmds).toHaveLength(2)
      expect(cmds[0].href).toContain('https://inspirehep.net/literature?q=')
      expect(cmds[1].href).toContain('https://arxiv.org/search/?query=')
      expect(buildDynamicPaletteCommands('组会', 3)).toHaveLength(0)
    })
  })

  it('wires commandPaletteResolver and safe external href opening into WorkspaceCommandPalette', () => {
    const wcp = read('components/WorkspaceCommandPalette.vue')
    expect(wcp).toContain("from '../utils/commandPaletteResolver'")
    expect(wcp).toContain('buildDynamicPaletteCommands')
    expect(wcp).toContain('safeExternalUrl(cmd.href)')
    expect(wcp).toContain("window.open(target, '_blank', 'noopener,noreferrer')")
  })

  it('extracts AccountAdminPanels lazily from AccountView, removes unmount ReferenceError, and purges dead theme CSS', () => {
    const av = read('views/AccountView.vue')
    expect(av).toContain("defineAsyncComponent(() => import('../components/AccountAdminPanels.vue'))")
    expect(av).toContain(`<AccountAdminPanels v-if="user?.role === 'admin'" :user="user" />`)
    expect(av).not.toContain('showCustomThemeModal')
    expect(av).not.toContain('themeSnapshot')
    expect(av).not.toContain('BaseDialog')
    expect(av).not.toContain('ThinHoundCheckbox')
    expect(av).not.toContain('usePresence')
    expect(av).not.toContain('.bg-dim-slider')
    expect(av).not.toContain('.font-preview-stage')
    expect(av).toContain(':focus-visible')

    const admin = read('components/AccountAdminPanels.vue')
    expect(admin).toContain('初始密码长度不得少于 8 位')
    expect(admin).not.toContain('不得少于 6 位')
    expect(admin).toContain('authApi.createMember')
    expect(admin).toContain('authApi.createInviteCode')
    expect(admin).toContain('clearInterval(memberPollTimer)')
    expect(admin).toContain(':focus-visible')
  })

  it('extracts StyleCustomThemeDialog lazily from StyleView behind v-if and removes static BaseDialog/ThinHoundCheckbox', () => {
    const sv = read('views/StyleView.vue')
    expect(sv).toContain("defineAsyncComponent(() => import('../components/StyleCustomThemeDialog.vue'))")
    expect(sv).toContain('<StyleCustomThemeDialog')
    expect(sv).toContain('v-if="showCustomThemeModal"')
    expect(sv).not.toContain('BaseDialog')
    expect(sv).not.toContain('ThinHoundCheckbox')
    expect(sv).not.toContain('deriveThemePalette')
    expect(sv).not.toContain('.custom-theme-dialog-content')

    const dlg = read('components/StyleCustomThemeDialog.vue')
    expect(dlg).toContain('deriveThemePalette')
    expect(dlg).toContain('applyPreviewPaletteToDOM')
    expect(dlg).toContain('onBeforeUnmount')
    expect(dlg).toContain(':focus-visible')
  })
})
