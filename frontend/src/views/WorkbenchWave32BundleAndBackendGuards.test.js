import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const SRC_ROOT = path.resolve(__dirname, '..')
const FN_ROOT = path.resolve(__dirname, '../../functions/api')

describe('Wave 32: Bundle slimming & backend parameter/port hardening guards', () => {
  it('prunes unused Phosphor icon imports from AppIcon.vue', () => {
    const iconSrc = fs.readFileSync(path.join(SRC_ROOT, 'components/AppIcon.vue'), 'utf-8')
    for (const dead of ['PhCalendarBlank', 'PhRobot', 'PhChats', 'PhMegaphone', 'PhMoonStars', 'PhPlanet', 'PhShootingStar']) {
      expect(iconSrc, `AppIcon.vue should not import unused ${dead}`).not.toContain(dead)
    }
  })

  it('lazy-loads heavy modal/settings subcomponents in ArxivFeedView and AccountView', () => {
    const arxivSrc = fs.readFileSync(path.join(SRC_ROOT, 'views/ArxivFeedView.vue'), 'utf-8')
    expect(arxivSrc).toMatch(/RecommendationAudience\s*=\s*defineAsyncComponent\(/)
    expect(arxivSrc).toMatch(/JournalPaperForm\s*=\s*defineAsyncComponent\(/)

    const accountSrc = fs.readFileSync(path.join(SRC_ROOT, 'views/AccountView.vue'), 'utf-8')
    expect(accountSrc).toMatch(/ZoteroCollectionTree\s*=\s*defineAsyncComponent\(/)
  })

  it('enforces strict integer/port/protocol parsing in auth, favorites, mailbox, and seminars backend routes', () => {
    const authSrc = fs.readFileSync(path.join(FN_ROOT, 'middleware/auth.ts'), 'utf-8')
    expect(authSrc).toContain('parsePositiveIntId(payload.sub)')
    expect(authSrc).not.toContain('parseInt(payload.sub')

    const favSrc = fs.readFileSync(path.join(FN_ROOT, 'routes/favorites.ts'), 'utf-8')
    expect(favSrc).toContain('parsePositiveIntId(target)')
    expect(favSrc).not.toContain('parseInt(target')

    const mbSrc = fs.readFileSync(path.join(FN_ROOT, 'routes/mailbox.ts'), 'utf-8')
    expect(mbSrc).toContain("protocol !== 'imap' && protocol !== 'pop3'")
    expect(mbSrc).toContain('parsePort(body.server_port')
    expect(mbSrc).toContain('parsePort(body.port ?? body.server_port')

    const semSrc = fs.readFileSync(path.join(FN_ROOT, 'routes/seminars.ts'), 'utf-8')
    expect(semSrc).toContain('parseBoundedInt(body.abstract_reminder_days')
    expect(semSrc).toContain('parseBoundedInt(abs?.value, 0, 365)')
  })
})
