import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const FRONTEND_SRC_DIR = path.resolve(__dirname, '..')

function listVueFiles(dir) {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...listVueFiles(full))
    } else if (entry.isFile() && entry.name.endsWith('.vue')) {
      out.push(full)
    }
  }
  return out.sort()
}

function extractTemplateNoComments(source) {
  const m = source.match(/<template\b[^>]*>([\s\S]*)<\/template>/)
  if (!m) return ''
  return m[1].replace(/<!--[\s\S]*?-->/g, '')
}

describe('Wave 118 full-frontend form-control and modal-dialog accessibility invariants', () => {
  const vueFiles = listVueFiles(FRONTEND_SRC_DIR)

  it('gives every visible <input>, <select>, and <textarea> across all Vue SFCs an accessible name', () => {
    const violations = []
    const controlRe = /<(input|select|textarea)\b(?:[^>"']|"[^"]*"|'[^']*')*>/g
    for (const file of vueFiles) {
      const tpl = extractTemplateNoComments(fs.readFileSync(file, 'utf8'))
      const rel = path.relative(FRONTEND_SRC_DIR, file).replace(/\\/g, '/')
      const labelFors = new Set(
        [...tpl.matchAll(/<label\b[^>]*\bfor\s*=\s*["']([^"']+)["']/g)].map((m) => m[1]),
      )
      const tplWithoutWrappedLabels = tpl.replace(/<label\b[^>]*>[\s\S]*?<\/label>/g, ' ')
      for (const m of tplWithoutWrappedLabels.matchAll(controlRe)) {
        const tag = m[0]
        if (/\btype\s*=\s*["']hidden["']/.test(tag)) continue
        if (/\b(?:aria-label|:aria-label|aria-labelledby|:aria-labelledby)\s*=/.test(tag)) continue
        const idMatch = tag.match(/\bid\s*=\s*["']([^"']+)["']/)
        if (idMatch && labelFors.has(idMatch[1])) continue
        violations.push(`${rel}: ${tag.replace(/\s+/g, ' ').slice(0, 100)}`)
      }
    }
    expect(violations).toEqual([])
  })

  it('gives every modal backdrop/overlay across all Vue SFCs an explicit dialog role and aria-modal="true"', () => {
    const violations = []
    const backdropRe = /<div\b(?:[^>"']|"[^"]*"|'[^']*')*class="[^"]*(?:modal-backdrop|modal-overlay|dialog-overlay)[^"]*"(?:[^>"']|"[^"]*"|'[^']*')*>/g
    for (const file of vueFiles) {
      const tpl = extractTemplateNoComments(fs.readFileSync(file, 'utf8'))
      const rel = path.relative(FRONTEND_SRC_DIR, file).replace(/\\/g, '/')
      for (const m of tpl.matchAll(backdropRe)) {
        const snippet = tpl.slice(m.index, m.index + 380)
        const hasDialogRole = /role="(?:dialog|alertdialog)"/.test(snippet)
        const hasAriaModal = /aria-modal="true"/.test(snippet)
        if (!hasDialogRole || !hasAriaModal) {
          violations.push(`${rel}: ${snippet.replace(/\s+/g, ' ').slice(0, 120)}`)
        }
      }
    }
    expect(violations).toEqual([])
  })

  it('exposes role="dialog", aria-modal="true", and accessible labels on all three NoticesView modals', () => {
    const src = fs.readFileSync(path.join(FRONTEND_SRC_DIR, 'views/NoticesView.vue'), 'utf8')
    expect(src).toContain('<div class="modal-card detail-modal" role="dialog" aria-modal="true" :aria-label="selectedNotice.title || \'通知详情\'">')
    expect(src).toContain('<div class="modal-card edit-modal" role="dialog" aria-modal="true" :aria-label="isEditing ? \'编辑重要通知\' : \'新建重要通知\'">')
    expect(src).toContain('<div class="modal-card ai-scan-modal" role="dialog" aria-modal="true" aria-label="AI 扫描识别一周内教务与公共事务通知">')
  })
})
