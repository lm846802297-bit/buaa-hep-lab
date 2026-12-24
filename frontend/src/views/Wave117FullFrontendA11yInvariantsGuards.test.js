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

describe('Wave 117 full-frontend accessibility invariants across all Vue SFCs', () => {
  const vueFiles = listVueFiles(FRONTEND_SRC_DIR)

  it('audits all Vue SFC templates in frontend/src/', () => {
    expect(vueFiles.length).toBeGreaterThanOrEqual(115)
  })

  it('gives every <svg> across all Vue SFCs explicit a11y semantics (aria-hidden, aria-label, aria-labelledby, role, or <title>)', () => {
    const violations = []
    const svgRe = /<svg\b(?:[^>"']|"[^"]*"|'[^']*')*>/g
    for (const file of vueFiles) {
      const tpl = extractTemplateNoComments(fs.readFileSync(file, 'utf8'))
      const rel = path.relative(FRONTEND_SRC_DIR, file).replace(/\\/g, '/')
      for (const m of tpl.matchAll(svgRe)) {
        const tag = m[0]
        const hasA11yAttr = /\b(?:aria-hidden|aria-label|:aria-label|aria-labelledby|:aria-labelledby|role)\s*=/.test(tag)
        const closeIdx = tpl.indexOf('</svg>', m.index + tag.length)
        const inner = closeIdx === -1 ? '' : tpl.slice(m.index + tag.length, closeIdx)
        const hasTitle = inner.includes('<title')
        if (!hasA11yAttr && !hasTitle) {
          violations.push(`${rel}: ${tag.replace(/\s+/g, ' ').slice(0, 90)}`)
        }
      }
    }
    expect(violations).toEqual([])
  })

  it('gives every icon-only <button> across all Vue SFCs an explicit aria-label or aria-labelledby', () => {
    const violations = []
    const btnRe = /(<button\b(?:[^>"']|"[^"]*"|'[^']*')*>)([\s\S]*?)<\/button>/g
    for (const file of vueFiles) {
      const tpl = extractTemplateNoComments(fs.readFileSync(file, 'utf8'))
      const rel = path.relative(FRONTEND_SRC_DIR, file).replace(/\\/g, '/')
      for (const m of tpl.matchAll(btnRe)) {
        const openTag = m[1]
        const inner = m[2]
        if (/\b(?:aria-label|:aria-label|aria-labelledby|:aria-labelledby)\s*=/.test(openTag)) continue
        const stripped = inner.replace(/<[^>]+>/g, ' ').trim()
        const hasText = stripped.includes('{{') || /[A-Za-z0-9\u4e00-\u9fff]/.test(stripped)
        if (!hasText) {
          violations.push(`${rel}: ${openTag.replace(/\s+/g, ' ').slice(0, 110)}`)
        }
      }
    }
    expect(violations).toEqual([])
  })

  it('keeps zero missing button types, missing img alts, unsafe target=_blank links, untitled iframes, and positive tabindex', () => {
    const missingBtnType = []
    const missingImgAlt = []
    const unsafeBlankLinks = []
    const missingIframeTitle = []
    const positiveTabindex = []

    const btnTagRe = /<button\b(?:[^>"']|"[^"]*"|'[^']*')*>/g
    const imgTagRe = /<img\b(?:[^>"']|"[^"]*"|'[^']*')*>/g
    const aTagRe = /<a\b(?:[^>"']|"[^"]*"|'[^']*')*>/g
    const iframeTagRe = /<iframe\b(?:[^>"']|"[^"]*"|'[^']*')*>/g
    const posTabRe = /\btabindex\s*=\s*["']([1-9]\d*)["']/g

    for (const file of vueFiles) {
      const tpl = extractTemplateNoComments(fs.readFileSync(file, 'utf8'))
      const rel = path.relative(FRONTEND_SRC_DIR, file).replace(/\\/g, '/')

      for (const m of tpl.matchAll(btnTagRe)) {
        if (!/\b:?type\s*=/.test(m[0])) missingBtnType.push(rel)
      }
      for (const m of tpl.matchAll(imgTagRe)) {
        if (!/\b:?alt\s*=/.test(m[0])) missingImgAlt.push(rel)
      }
      for (const m of tpl.matchAll(aTagRe)) {
        if (/\btarget\s*=\s*["']_blank["']/.test(m[0])) {
          const relMatch = m[0].match(/\brel\s*=\s*["']([^"']*)["']/)
          const tokens = new Set((relMatch?.[1] || '').toLowerCase().split(/\s+/).filter(Boolean))
          if (!tokens.has('noopener') || !tokens.has('noreferrer')) unsafeBlankLinks.push(rel)
        }
      }
      for (const m of tpl.matchAll(iframeTagRe)) {
        if (!/\b:?title\s*=/.test(m[0])) missingIframeTitle.push(rel)
      }
      for (const m of tpl.matchAll(posTabRe)) {
        positiveTabindex.push(`${rel}: ${m[0]}`)
      }
    }

    expect(missingBtnType).toEqual([])
    expect(missingImgAlt).toEqual([])
    expect(unsafeBlankLinks).toEqual([])
    expect(missingIframeTitle).toEqual([])
    expect(positiveTabindex).toEqual([])
  })

  it('exposes accessible labels and pressed state on NoticeRating reaction buttons', () => {
    const src = fs.readFileSync(path.join(FRONTEND_SRC_DIR, 'components/NoticeRating.vue'), 'utf8')
    expect(src).toContain(":aria-label=\"`满意 / 点赞（${counts['super-happy'] || 0}）`\"")
    expect(src).toContain(":aria-pressed=\"currentRating === 'super-happy'\"")
    expect(src).toContain(":aria-label=\"`中立 / 已知悉（${counts['neutral'] || 0}）`\"")
    expect(src).toContain(":aria-pressed=\"currentRating === 'neutral'\"")
    expect(src).toContain(":aria-label=\"`不满 / 困扰（${counts['super-sad'] || 0}）`\"")
    expect(src).toContain(":aria-pressed=\"currentRating === 'super-sad'\"")
  })
})
