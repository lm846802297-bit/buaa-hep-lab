import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const repoFrontend = resolve(import.meta.dirname, '..', '..')

describe('Wave 26: backend parameter validation and frontend lifecycle hardening', () => {
  it('routes numeric path IDs through parsePositiveIntId rather than unguarded parseInt/Number', () => {
    const routeFiles = [
      'functions/api/routes/arxiv.ts',
      'functions/api/routes/auth.ts',
      'functions/api/routes/feedback.ts',
      'functions/api/routes/library.ts',
      'functions/api/routes/mailbox.ts',
      'functions/api/routes/notices.ts',
      'functions/api/routes/resources.ts',
      'functions/api/routes/scheduleImports.ts',
      'functions/api/routes/seminars.ts',
      'functions/api/routes/talks.ts',
    ]
    for (const rel of routeFiles) {
      const src = readFileSync(resolve(repoFrontend, rel), 'utf-8')
      expect(src, `${rel} should import parsePositiveIntId`).toContain("from '../utils/params'")
      expect(src, `${rel} should not pass unvalidated parseInt(c.req.param('id'))`).not.toMatch(
        /(?:Number\.)?parseInt\s*\(\s*c\.req\.param\(\s*'(?:id|commentId)'\s*\)/
      )
      expect(src, `${rel} should not pass unvalidated Number(c.req.param('id'))`).not.toMatch(
        /Number\s*\(\s*c\.req\.param\(\s*'id'\s*\)/
      )
    }
  })

  it('guards URI decoding on favorites and resources routes against malformed percent-encoding', () => {
    for (const rel of ['functions/api/routes/favorites.ts', 'functions/api/routes/resources.ts']) {
      const src = readFileSync(resolve(repoFrontend, rel), 'utf-8')
      expect(src).toContain('safeDecodeURIComponent')
      expect(src).not.toMatch(/decodeURIComponent\s*\(\s*c\.req\.param/)
    }
  })

  it('cleans up MailboxView sync stream & finishTimer and guards clipboard availability', () => {
    const src = readFileSync(resolve(repoFrontend, 'src/views/MailboxView.vue'), 'utf-8')
    expect(src).toContain('!navigator.clipboard?.writeText')
    const unmountBlock = src.slice(src.indexOf('onBeforeUnmount(() => {'))
    expect(unmountBlock).toContain('clearTimeout(finishTimer)')
    expect(unmountBlock).toContain('abortSync()')
  })

  it('cleans up search debounce timer in ResourceHubView and copy timers in LearningView and HepPhysicsPlot', () => {
    const rh = readFileSync(resolve(repoFrontend, 'src/views/ResourceHubView.vue'), 'utf-8')
    const rhUnmount = rh.slice(rh.indexOf('onBeforeUnmount(() => {'), rh.indexOf('function copyDetailDescription'))
    expect(rhUnmount).toContain('clearTimeout(detailCopiedTimer)')
    expect(rhUnmount).toContain('clearTimeout(timer)')

    const lv = readFileSync(resolve(repoFrontend, 'src/views/LearningView.vue'), 'utf-8')
    expect(lv).toContain('clearTimeout(copiedCodeTimer)')
    expect(lv).toContain('onBeforeUnmount')

    const hp = readFileSync(resolve(repoFrontend, 'src/components/HepPhysicsPlot.vue'), 'utf-8')
    expect(hp).toContain('clearTimeout(copiedPyTimer)')
    expect(hp).toContain('onBeforeUnmount')
  })
})
