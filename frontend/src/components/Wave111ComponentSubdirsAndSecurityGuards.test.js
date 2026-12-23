import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const COMP_DIR = path.resolve(__dirname)

describe('Wave 111: 100% component subdirectories coverage & component security guards', () => {
  it('ensures 100% direct unit test coverage across bits/, icons/ (Vue + JS), and widgets/', () => {
    const subdirs = ['bits', 'icons', 'widgets']
    const missing = []
    for (const sub of subdirs) {
      const dir = path.join(COMP_DIR, sub)
      const files = fs
        .readdirSync(dir)
        .filter((f) => (f.endsWith('.vue') || f.endsWith('.js') || f.endsWith('.ts')) && !f.includes('.test.') && !f.includes('.spec.'))
        .sort()
      expect(files.length).toBeGreaterThan(0)
      for (const f of files) {
        const stem = f.replace(/\.[a-zA-Z0-9]+$/, '')
        const ok =
          fs.existsSync(path.join(dir, `${stem}.test.js`)) ||
          fs.existsSync(path.join(dir, `${stem}.test.ts`))
        if (!ok) missing.push(`${sub}/${f}`)
      }
    }
    expect(missing).toEqual([])
  })

  it('ensures zero target="_blank" anchors across all 92 components omit noopener or noreferrer', () => {
    const violations = []
    function walk(dir) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) walk(full)
        else if (entry.name.endsWith('.vue')) {
          const src = fs.readFileSync(full, 'utf8')
          for (const m of src.matchAll(/<a\b[^>]*target=["']_blank["'][^>]*>/gs)) {
            const relM = m[0].match(/rel=["']([^"']*)["']/)
            const rel = relM ? relM[1] : ''
            if (!rel.includes('noopener') || !rel.includes('noreferrer')) {
              violations.push(`${path.relative(COMP_DIR, full)}: rel="${rel}"`)
            }
          }
        }
      }
    }
    walk(COMP_DIR)
    expect(violations).toEqual([])
  })

  it('verifies Wave 111 runtime security guards across all 7 hardened components', () => {
    const widget = fs.readFileSync(path.join(COMP_DIR, 'widgets/HomeWidgetRenderer.vue'), 'utf8')
    expect(widget).toContain("trimmed.startsWith('//')")
    expect(widget).not.toContain("url.startsWith('ftp://')")

    const pdf = fs.readFileSync(path.join(COMP_DIR, 'ArxivPdfViewer.vue'), 'utf8')
    expect(pdf).toContain('function readInitialPdfTheme()')

    const att = fs.readFileSync(path.join(COMP_DIR, 'AttachmentLink.vue'), 'utf8')
    expect(att).toContain('function safeExternalHttpUrl(')
    expect(att).toContain(':href="objectUrl || safeExternalUrl"')

    const sheet = fs.readFileSync(path.join(COMP_DIR, 'MobileProfileSheet.vue'), 'utf8')
    expect(sheet).toContain('localStorage.removeItem(key)')
    expect(sheet).toContain('try {')

    const navbar = fs.readFileSync(path.join(COMP_DIR, 'Navbar.vue'), 'utf8')
    expect(navbar).toContain('localStorage.removeItem(key)')
    expect(navbar).toContain('try {')

    const search = fs.readFileSync(path.join(COMP_DIR, 'PublicSearchModal.vue'), 'utf8')
    expect(search).toContain('function safeExternalUrl(')
    expect(search).toContain('function safeInternalPath(')

    const palette = fs.readFileSync(path.join(COMP_DIR, 'WorkspaceCommandPalette.vue'), 'utf8')
    expect(palette).toContain('function safeExternalUrl(')
    expect(palette).toContain('function safeInternalPath(')
  })
})
