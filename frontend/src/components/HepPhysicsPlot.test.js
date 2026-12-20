import { describe, expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import HepPhysicsPlot from './HepPhysicsPlot.vue'

async function renderPlot(props) {
  const app = createSSRApp({
    render: () => h(HepPhysicsPlot, props),
  })
  return renderToString(app)
}

describe('HepPhysicsPlot.vue', () => {
  it('renders dm-recoil curve with accessible window and export actions', async () => {
    const html = await renderPlot({
      mode: 'dm-recoil',
      locale: 'zh',
      params: { dmMassGeV: 100, targetMassGeV: 122.0, recoilKeV: 50, deltaKeV: 100 },
    })
    expect(html).toContain('<svg')
    expect(html).toContain('<path')
    expect(html).toContain('v_min')
    expect(html).toContain('SVG')
    expect(html).toContain('Python')
  })

  it('renders fopt-gw Caprini spectrum with detector bands in English', async () => {
    const html = await renderPlot({
      mode: 'fopt-gw',
      locale: 'en',
      params: { tempGeV: 100, betaOverH: 100, wallVelocity: 0.9, gStar: 106.75 },
    })
    expect(html).toContain('<svg')
    expect(html).toContain('PTA')
    expect(html).toContain('LISA')
    expect(html).toContain('LIGO')
  })

  it('renders collider-za stat vs syst saturation curve in compact mode', async () => {
    const html = await renderPlot({
      mode: 'collider-za',
      locale: 'zh',
      compact: true,
      params: { signalFb: 0.25, backgroundFb: 2.0, luminosityFbInv: 300, efficiency: 0.65, bgSystPercent: 5 },
    })
    expect(html).toContain('<svg')
    expect(html).toContain('hep-plot-shell compact')
    expect(html).toContain('5σ')
  })
  it('renders cevns-recoil and axion-dm SVG plots cleanly', async () => {
    const htmlCevns = await renderPlot({
      mode: 'cevns-recoil',
      locale: 'zh',
      params: { neutrinoEnergyMeV: 3.5, targetId: 'Xe131', recoilKeV: 0.1, zPrimeMassMeV: 10, zPrimeCoupling: 1e-5 },
    })
    expect(htmlCevns).toContain('<svg')
    expect(htmlCevns).toContain('CEνNS')

    const htmlAxion = await renderPlot({
      mode: 'axion-dm',
      locale: 'en',
      params: { massEv: 1e-5, localRhoGeVCm3: 0.45, bFieldTesla: 8 },
    })
    expect(htmlAxion).toContain('<svg')
    expect(htmlAxion).toContain('Cavity (GHz)')
    expect(htmlAxion).toContain('Axion Mass')
  })
})

