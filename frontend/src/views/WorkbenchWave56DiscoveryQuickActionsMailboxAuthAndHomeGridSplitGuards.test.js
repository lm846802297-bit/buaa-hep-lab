import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'
import * as scheduleCore from '../utils/scheduleCore.js'
import * as schedule from '../utils/schedule.js'
import * as homeGridState from '../composables/homeGridState.js'
import * as homeGridEngine from '../composables/useHomeGridEngine.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '../../..')

function readText(rel) {
  return fs.readFileSync(path.join(repoRoot, rel), 'utf8')
}

describe('Wave 56: Discovery quick actions, mailbox/auth hardening, and HomeView scheduleCore + homeGridState lazy splits', () => {
  it('adds one-click arXiv ID copy, downloadable .md reading list, and / search shortcut with cleanup in ArxivDiscoveryPanel.vue', () => {
    const src = readText('frontend/src/components/ArxivDiscoveryPanel.vue')
    const parsed = parse(src)
    expect(parsed.errors).toHaveLength(0)

    const compiled = compileScript(parsed.descriptor, { id: 'wave56-discovery' })
    expect(compiled.bindings?.handleCopyArxivId).toBeDefined()
    expect(compiled.bindings?.handleDownloadMarkdownDigest).toBeDefined()
    expect(compiled.bindings?.handleDownloadSelectedMarkdownDigest).toBeDefined()
    expect(compiled.bindings?.handleSearchInputEscape).toBeDefined()
    expect(compiled.bindings?.handleDiscoveryKeydown).toBeDefined()
    expect(compiled.bindings?.copiedArxivId).toBeDefined()
    expect(compiled.bindings?.resultSearchInputRef).toBeDefined()

    const tmpl = compileTemplate({
      source: parsed.descriptor.template.content,
      filename: 'ArxivDiscoveryPanel.vue',
      id: 'wave56-discovery',
    })
    expect(tmpl.errors).toHaveLength(0)

    expect(src).toContain('class="meta-id meta-id-btn"')
    expect(src).toContain('@click="handleCopyArxivId(paper.arxiv_id)"')
    expect(src).toContain('下载 .md')
    expect(src).toContain('导出选中 .md')
    expect(src).toContain('buaa-hep-arxiv-digest-')
    expect(src).toContain("window.addEventListener('keydown', handleDiscoveryKeydown)")
    expect(src).toContain("window.removeEventListener('keydown', handleDiscoveryKeydown)")
    expect(src).toContain('clearTimeout(copiedArxivIdTimer)')
  })

  it('hardens mailbox.ts LIKE escaping, SMTP/email CRLF & recipient <= 100 caps, and redacts raw 500 err.message leaks', () => {
    const src = readText('frontend/functions/api/routes/mailbox.ts')
    expect(src).toContain('const MAX_MAIL_SEARCH_LENGTH = 200;')
    expect(src).toContain('const MAX_SEMINAR_NOTICE_RECIPIENTS = 100;')
    expect(src).toContain('function escapeLikePattern(value: string): string')
    expect(src).toContain('function hasHeaderControlChars(value: string): boolean')
    expect(src).toContain("ESCAPE '\\\\'")
    expect(src).toContain('escapeLikePattern(q)')
    expect(src).toContain('if (memberIds.length > MAX_SEMINAR_NOTICE_RECIPIENTS)')
    expect(src).toContain('if (allRecipients.length > MAX_SEMINAR_NOTICE_RECIPIENTS)')
    expect(src).toContain('hasHeaderControlChars(subject)')
    expect(src).toContain('hasHeaderControlChars(fromEmail)')
    expect(src).not.toContain('保存邮箱配置失败: ${err.message')
    expect(src).not.toContain('解除绑定失败: ${err.message')
    expect(src).not.toContain('清空邮件失败: ${err.message')
    expect(src).not.toContain('保存 SMTP 配置失败: ${err.message')
    expect(src).not.toContain('发送组会通知邮件失败: ${sendErr.message')
    expect(src).not.toContain('发信接口处理异常: ${err.message')
  })

  it('hardens auth.ts login/register/member email, name, control-char, and password length checks', () => {
    const src = readText('frontend/functions/api/routes/auth.ts')
    expect(src).toContain('const MAX_AUTH_EMAIL_LENGTH = 254;')
    expect(src).toContain('const MAX_AUTH_NAME_LENGTH = 80;')
    expect(src).toContain('const MAX_LOGIN_PASSWORD_LENGTH = 256;')
    expect(src).toContain('function hasControlChars(value: string): boolean')
    expect(src).toContain('email.length > MAX_AUTH_EMAIL_LENGTH || password.length > MAX_LOGIN_PASSWORD_LENGTH')
    expect(src).toContain('!AUTH_EMAIL_PATTERN.test(email)')
    expect(src).toContain('const memberPasswordErr = passwordError(password);')
  })

  it('splits scheduleCore.js and homeGridState.js out of HomeView initial static graph while keeping full re-export parity', () => {
    const home = readText('frontend/src/views/HomeView.vue')
    expect(home).not.toMatch(/^import .*from ['"]\.\.\/utils\/schedule['"]/m)
    expect(home).toContain("from '../utils/scheduleCore'")
    expect(home).not.toMatch(/^import .*from ['"]\.\.\/composables\/useHomeGridEngine['"]/m)
    expect(home).toContain("from '../composables/homeGridState'")
    expect(home).toContain("import('../composables/useHomeGridEngine')")

    expect(schedule.addDays).toBe(scheduleCore.addDays)
    expect(schedule.monday).toBe(scheduleCore.monday)
    expect(schedule.nextSeminar).toBe(scheduleCore.nextSeminar)
    expect(schedule.shanghaiToday).toBe(scheduleCore.shanghaiToday)
    expect(schedule.sortSeminars).toBe(scheduleCore.sortSeminars)
    expect(schedule.DEMO_FROZEN_TIME_MS).toBe(scheduleCore.DEMO_FROZEN_TIME_MS)

    expect(homeGridEngine.SIZE_SPANS).toBe(homeGridState.SIZE_SPANS)
    expect(homeGridEngine.setHomeEditMode).toBe(homeGridState.setHomeEditMode)
    expect(homeGridEngine.toggleHomeEditMode).toBe(homeGridState.toggleHomeEditMode)
    expect(homeGridEngine.loadHomeGridLayout).toBe(homeGridState.loadHomeGridLayout)
    expect(homeGridEngine.syncHomeGridLayoutFromCloud).toBe(homeGridState.syncHomeGridLayoutFromCloud)
  })
})
