import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const SRC_ROOT = path.resolve(process.cwd(), 'src')
const ROUTES_ROOT = path.resolve(process.cwd(), 'functions/api/routes')

function collectFiles(dir, ext) {
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(ext) && !f.endsWith('.test.js') && !f.endsWith('.test.ts'))
    .sort()
    .map((f) => path.join(dir, f))
}

function findOpenTags(tpl, tagName) {
  const results = []
  const needle = '<' + tagName
  let i = 0
  while (i < tpl.length) {
    const idx = tpl.indexOf(needle, i)
    if (idx === -1) break
    const after = tpl[idx + needle.length] || ''
    if (after && !' \t\r\n/>'.includes(after)) {
      i = idx + needle.length
      continue
    }
    let j = idx + needle.length
    let quote = null
    while (j < tpl.length) {
      const ch = tpl[j]
      if (quote) {
        if (ch === quote && tpl[j - 1] !== '\\') quote = null
      } else {
        if (ch === "'" || ch === '"') quote = ch
        else if (ch === '>') {
          results.push(tpl.slice(idx, j + 1))
          j += 1
          break
        }
      }
      j += 1
    }
    i = j
  }
  return results
}

describe('Wave 28 L1 Static Guards: Button Semantics, External Links, A11y & Backend JSON', () => {
  it('ensures every <button> across all views and components declares an explicit type attribute', () => {
    const vueFiles = [
      ...collectFiles(path.join(SRC_ROOT, 'views'), '.vue'),
      ...collectFiles(path.join(SRC_ROOT, 'components'), '.vue'),
    ]
    const violations = []
    for (const fp of vueFiles) {
      const txt = fs.readFileSync(fp, 'utf-8')
      const m = txt.match(/<template>([\s\S]*)<\/template>/)
      if (!m) continue
      const buttons = findOpenTags(m[1], 'button')
      for (const tag of buttons) {
        if (!/(?<!:)\btype\s*=/.test(tag) && !/:type\s*=/.test(tag)) {
          violations.push(`${path.relative(SRC_ROOT, fp)}: ${tag.replace(/\s+/g, ' ').slice(0, 100)}`)
        }
      }
    }
    expect(violations).toEqual([])
  })

  it('ensures every target="_blank" link across views and components includes rel="noopener..."', () => {
    const vueFiles = [
      ...collectFiles(path.join(SRC_ROOT, 'views'), '.vue'),
      ...collectFiles(path.join(SRC_ROOT, 'components'), '.vue'),
    ]
    const violations = []
    for (const fp of vueFiles) {
      const txt = fs.readFileSync(fp, 'utf-8')
      const m = txt.match(/<template>([\s\S]*)<\/template>/)
      if (!m) continue
      const anchors = findOpenTags(m[1], 'a')
      for (const tag of anchors) {
        if (/target\s*=\s*["']_blank["']/.test(tag) && !/noopener/.test(tag)) {
          violations.push(`${path.relative(SRC_ROOT, fp)}: ${tag.replace(/\s+/g, ' ').slice(0, 100)}`)
        }
      }
    }
    expect(violations).toEqual([])
  })

  it('ensures all workbench views provide :focus-visible and prefers-reduced-motion styles, and key academic views provide @media print', () => {
    const workbenchViews = [
      'SeminarView.vue',
      'NoticesView.vue',
      'MailboxView.vue',
      'LibraryView.vue',
      'ArxivFeedView.vue',
      'HomeView.vue',
      'ResourceHubView.vue',
      'FavoritesView.vue',
      'AssistantView.vue',
      'AdminFeedbackView.vue',
      'SetupView.vue',
      'AccountView.vue',
      'StyleView.vue',
      'FeedbackView.vue',
      'QuickShareView.vue',
    ]
    for (const name of workbenchViews) {
      const txt = fs.readFileSync(path.join(SRC_ROOT, 'views', name), 'utf-8')
      expect(txt, `${name} missing :focus-visible`).toContain(':focus-visible')
      expect(txt, `${name} missing prefers-reduced-motion`).toContain('prefers-reduced-motion')
    }

    const printViews = [
      'SeminarView.vue',
      'NoticesView.vue',
      'MailboxView.vue',
      'LibraryView.vue',
      'ArxivFeedView.vue',
      'HomeView.vue',
      'ResourceHubView.vue',
      'FavoritesView.vue',
      'AssistantView.vue',
    ]
    for (const name of printViews) {
      const txt = fs.readFileSync(path.join(SRC_ROOT, 'views', name), 'utf-8')
      expect(txt, `${name} missing @media print`).toContain('@media print')
    }
  })

  it('ensures all Cloudflare Pages API route c.req.json() calls guard against malformed JSON with .catch()', () => {
    const routeFiles = collectFiles(ROUTES_ROOT, '.ts')
    const violations = []
    for (const fp of routeFiles) {
      const lines = fs.readFileSync(fp, 'utf-8').split(/\r?\n/)
      lines.forEach((line, idx) => {
        if (line.includes('c.req.json(') && !line.includes('.catch(')) {
          violations.push(`${path.basename(fp)}:${idx + 1}: ${line.trim()}`)
        }
      })
    }
    expect(violations).toEqual([])
  })
})
