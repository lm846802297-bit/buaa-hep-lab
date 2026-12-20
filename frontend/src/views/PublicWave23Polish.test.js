import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import HepPhysicsPlot from '../components/HepPhysicsPlot.vue'
import PublicationStatsCharts from '../components/PublicationStatsCharts.vue'
import { buildPhysicsCurveCsv } from '../utils/hepPlots'
import { publicationCategories as publicCategories, publications as publicPublications } from '../content/lab'

function readSrc(rel) {
  return readFileSync(resolve(process.cwd(), 'src', rel), 'utf-8')
}

describe('Wave 23 interactive plots CSV export, charts a11y, and keyboard polish', () => {
  it('buildPhysicsCurveCsv generates valid headers and numeric rows for all 5 physics plot modes', () => {
    const cases = [
      ['dm-recoil', { dmMassGeV: 100, targetMassGeV: 122, recoilKeV: 20, deltaKeV: 0 }, 'E_R_keV,v_min_km_s'],
      ['fopt-gw', { tempGeV: 100, betaOverH: 100, wallVelocity: 0.7, gStar: 106.75 }, 'f_Hz,log10_f_Hz,S_sw_norm,log10_S_sw'],
      ['collider-za', { sigmaSignalFb: 10, sigmaBkgFb: 200, acceptance: 0.5, sysFrac: 0.05, lumiFbInv: 300 }, 'L_fb_inv,Z_A_stat_sigma,Z_A_syst_sigma'],
      ['cevns-recoil', { neutrinoEnergyMeV: 30, targetId: 'CsI', epsEE: 0 }, 'E_R_keV,dSigma_dER_SM_cm2_per_keV,dSigma_dER_BSM_cm2_per_keV,F_q_sq,BSM_over_SM'],
      ['axion-dm', { massMicroEv: 10 }, 'm_a_eV,freq_Hz,g_agamma_KSVZ_GeV_inv,g_agamma_DFSZ_GeV_inv'],
    ]

    for (const [mode, params, expectedHeader] of cases) {
      const csv = buildPhysicsCurveCsv(mode, params)
      const lines = csv.trim().split('\n')
      expect(lines[0]).toBe(expectedHeader)
      expect(lines.length).toBeGreaterThan(10)
      const cols = expectedHeader.split(',').length
      expect(lines[1].split(',').length).toBe(cols)
    }

    expect(buildPhysicsCurveCsv('unknown-mode', {})).toBe('')
  })

  it('HepPhysicsPlot SSR renders CSV export button and polite live readout in ZH and EN', async () => {
    const zhHtml = await renderToString(createSSRApp({
      render: () => h(HepPhysicsPlot, {
        mode: 'dm-recoil',
        locale: 'zh',
        params: { dmMassGeV: 100, targetMassGeV: 122, recoilKeV: 20, deltaKeV: 0 },
      }),
    }))
    expect(zhHtml).toContain('plot-csv-btn')
    expect(zhHtml).toContain('导出 CSV')
    expect(zhHtml).toContain('aria-live="polite"')

    const enHtml = await renderToString(createSSRApp({
      render: () => h(HepPhysicsPlot, {
        mode: 'axion-dm',
        locale: 'en',
        params: { massMicroEv: 10 },
      }),
    }))
    expect(enHtml).toContain('CSV ↓')
    expect(enHtml).toContain('aria-live="polite"')
  })

  it('PublicationStatsCharts uses semantic role="group" with labels instead of bare role="list" around buttons', async () => {
    const html = await renderToString(createSSRApp({
      render: () => h(PublicationStatsCharts, {
        publications: publicPublications,
        categories: publicCategories,
        selectedYear: 'all',
        selectedCategory: 'all',
        activeQuery: '',
      }),
    }))
    expect(html).toContain('role="group"')
    expect(html).not.toContain('role="list"')

    const src = readSrc('components/PublicationStatsCharts.vue')
    expect(src).toContain(':focus-visible')
    expect(src).toContain('@media (prefers-reduced-motion: reduce)')
    expect(src).toContain('@media print')
  })

  it('search inputs across public pages support Escape-to-clear and live result announcements', () => {
    for (const rel of [
      'views/PublicHomeView.vue',
      'views/EventsView.vue',
      'views/ToolsView.vue',
      'views/LearningView.vue',
    ]) {
      const src = readSrc(rel)
      expect(src).toContain('@keydown.escape=')
      expect(src).toContain('aria-live="polite"')
    }
    const homeSrc = readSrc('views/PublicHomeView.vue')
    expect(homeSrc).toContain("visiblePapers.length && (filter !== 'all' || selectedYear !== 'all' || query.trim())")
    const topicSrc = readSrc('views/ResearchTopicView.vue')
    expect(topicSrc).toContain('aria-live="polite"')
  })

  it('workbench navigation components enforce explicit button types, focus rings, reduced motion, and print hiding', () => {
    const navbar = readSrc('components/Navbar.vue')
    expect(navbar).toContain('type="button"\n          class="sidebar-tool iso-pro"')
    expect(navbar).toContain('.sidebar-link:focus-visible')
    expect(navbar).toContain('@media (prefers-reduced-motion: reduce)')
    expect(navbar).toContain('@media print')

    for (const rel of ['components/MobileHeader.vue', 'components/MobileNavBar.vue', 'components/HepPhysicsPlot.vue']) {
      const src = readSrc(rel)
      expect(src).toContain(':focus-visible')
      expect(src).toContain('@media (prefers-reduced-motion: reduce)')
      expect(src).toContain('@media print')
    }
  })
})
