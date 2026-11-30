// Run against a local frontend production build served by Vite preview.
// npm --prefix frontend run preview -- --host 127.0.0.1 --port 4178 --strictPort
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const origin = 'http://127.0.0.1:4178'
const browser = await chromium.launch({
  executablePath: process.env.HUB_SMOKE_CHROMIUM || undefined,
})
const user = { id: 1, name: 'QA member', nickname: 'QA', role: 'member', tutorial_completed: true }
const seminar = { id: 42, topic: 'QA seminar', date: '2026-11-30', time: '15:00', status: 'upcoming', presenter_name: 'QA', presentations: [] }
try {
  for (const scenario of ['empty', 'scheduled', 'unavailable']) {
    const page = await browser.newPage({ viewport: scenario === 'scheduled' ? { width: 1440, height: 900 } : { width: 390, height: 844 }, serviceWorkers: 'block' })
    page.setDefaultTimeout(7000)
    await page.clock.setFixedTime(new Date('2026-11-30T01:00:00Z'))
    await page.addInitScript(user => {
      localStorage.setItem('labhub_token', 'local-fixture-token')
      localStorage.setItem('labhub_user', JSON.stringify(user))
    }, user)
    await page.route('**/*', async route => {
      const url = new URL(route.request().url())
      if (url.origin !== origin) return route.abort()
      if (!url.pathname.startsWith('/api/')) return route.continue()
      const data = {
        '/api/system/status': { initialized: true },
        '/api/auth/me': user,
        '/api/account/home-layout': { layout: null },
        '/api/seminars': scenario === 'scheduled' ? [seminar] : [],
        '/api/seminars/mine/upcoming': { main: scenario === 'scheduled' ? { id: seminar.id, days_until: 0 } : null, arxiv: null },
        '/api/feedback/unread': { count: 0 },
      }
      const failed = scenario === 'unavailable' && ['/api/talks', '/api/seminars/mine/upcoming'].includes(url.pathname)
      return route.fulfill({ status: failed ? 503 : 200, json: failed ? { detail: 'Fixture service unavailable' } : data[url.pathname] ?? [] })
    })
    const errors = []
    page.on('pageerror', err => errors.push(err.message))
    await page.goto(origin + '/hub')
    const days = page.locator('#home-week-days')
    const meeting = page.locator('.next-meeting')
    await meeting.getByText('下一场组会', { exact: true }).waitFor()
    if (scenario === 'empty') {
      await page.getByText('我的汇报：暂无主讲或 arXiv 分享安排').waitFor()
      await meeting.getByText('暂无已排定的组会').waitFor()
      await days.waitFor({ state: 'hidden' })
      await page.getByRole('button', { name: '展开七天日历' }).click()
      await days.waitFor()
      assert.equal(await days.locator('.forecast-week-grid a').count(), 7)
      await page.getByRole('button', { name: '下一周', exact: true }).click()
      await page.getByText('2026-12-07 — 2026-12-13 · 北京时间').waitFor()
      await days.waitFor({ state: 'hidden' })
    } else if (scenario === 'scheduled') {
      await meeting.getByText(seminar.topic).waitFor()
      await page.getByText('下一次主讲', { exact: true }).waitFor()
      assert.equal(await page.getByText('下一次 arXiv 分享', { exact: true }).count(), 0)
      await days.waitFor()
      assert.equal(await days.locator('.forecast-week-grid a.scheduled').count(), 1)
    } else {
      await page.getByText('部分日程暂时无法读取，请打开完整日程查看。').waitFor()
      await page.getByText('个人汇报安排暂时无法读取').waitFor()
      await days.waitFor()
      assert.equal(await page.getByText('所选周暂无安排。').count(), 0)
    }
    assert.deepEqual(errors, [], scenario + ' page errors')
    await page.close()
    console.log('PASS dashboard agenda: ' + scenario)
  }
} finally {
  await browser.close()
}
