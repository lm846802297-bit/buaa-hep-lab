import { describe, expect, it } from 'vitest'
import {
  buildPhysicsReproductionPython,
  sampleAxionCouplingCurve,
  sampleCevnsSpectrum,
  sampleColliderSignificanceCurve,
  sampleDmRecoilCurve,
  sampleFoptGwSpectrum,
  soundWaveSpectralShape,
} from './hepPlots'

describe('hepPlots curve samplers and Python reproduction generators', () => {
  it('samples inelastic dark-matter recoil curve and solves exact kinematic window', () => {
    const curve = sampleDmRecoilCurve({
      dmMassGeV: 100,
      targetMassGeV: 122.0,
      recoilKeV: 45,
      deltaKeV: 100,
    })
    expect(curve).not.toBeNull()
    expect(curve.points.length).toBeGreaterThan(20)
    expect(curve.vMaxKmS).toBe(776)
    expect(curve.windowMinKeV).toBeGreaterThan(0)
    expect(curve.windowMaxKeV).toBeGreaterThan(curve.windowMinKeV)
    expect(curve.optimalPoint.x).toBeGreaterThan(curve.windowMinKeV)
    expect(curve.optimalPoint.x).toBeLessThan(curve.windowMaxKeV)
  })

  it('samples Caprini FOPT GW sound-wave spectral shape normalized to 1 at f_sw', () => {
    expect(soundWaveSpectralShape(1e-2, 1e-2)).toBeCloseTo(1, 10)
    const spec = sampleFoptGwSpectrum({ tempGeV: 150, betaOverH: 100, vw: 0.7, gStar: 106.75 })
    expect(spec).not.toBeNull()
    expect(spec.points.length).toBeGreaterThan(40)
    expect(spec.peakPoint.y).toBe(0)
    expect(spec.bands.length).toBe(4)
  })

  it('samples collider Asimov Z_A curve showing systematic saturation below stat-only curve', () => {
    const reach = sampleColliderSignificanceCurve({
      signalFb: 0.8,
      backgroundFb: 12,
      luminosityFbInv: 300,
      efficiency: 0.45,
      bgSystPercent: 5,
    })
    expect(reach).not.toBeNull()
    expect(reach.statPoints.length).toBe(reach.systPoints.length)
    const lastIdx = reach.statPoints.length - 1
    expect(reach.systPoints[lastIdx].y).toBeLessThan(reach.statPoints[lastIdx].y)
  })

  it('generates runnable Python reproduction scripts for all three physics modes', () => {
    const pyDm = buildPhysicsReproductionPython('dm-recoil', { dmMassGeV: 100, deltaKeV: 100 })
    const pyGw = buildPhysicsReproductionPython('fopt-gw', { tempGeV: 150, betaOverH: 100 })
    const pyCol = buildPhysicsReproductionPython('collider-za', { signalFb: 0.8, backgroundFb: 12 })
    expect(pyDm).toContain('def v_min_km_s')
    expect(pyDm).toContain('dm_recoil_vmin.svg')
    expect(pyGw).toContain('f_sw_Hz = 1.9e-5')
    expect(pyGw).toContain('fopt_gw_template.svg')
    expect(pyCol).toContain('def asimov_z')
    expect(pyCol).toContain('collider_asimov_reach.svg')
  })

  it('scales FOPT GW peak frequency inversely with wallVelocity and vw', () => {
    const fast = sampleFoptGwSpectrum({ tempGeV: 100, betaOverH: 100, wallVelocity: 0.9, gStar: 106.75 })
    const slow = sampleFoptGwSpectrum({ tempGeV: 100, betaOverH: 100, wallVelocity: 0.45, gStar: 106.75 })
    const alias = sampleFoptGwSpectrum({ tempGeV: 100, betaOverH: 100, vw: 0.45, gStar: 106.75 })
    expect(slow.summary.fSwHz / fast.summary.fSwHz).toBeCloseTo(2.0, 5)
    expect(alias.summary.fSwHz).toBeCloseTo(slow.summary.fSwHz, 8)
  })
  it('samples CEνNS differential recoil spectrum and Axion coupling band with runnable Python generators', () => {
    const cevns = sampleCevnsSpectrum({ neutrinoEnergyMeV: 3.5, targetId: 'Xe131', recoilKeV: 0.1, zPrimeMassMeV: 10, zPrimeCoupling: 1e-5 })
    expect(cevns).not.toBeNull()
    expect(cevns.smPoints.length).toBeGreaterThan(30)
    expect(cevns.bsmPoints.length).toBe(cevns.smPoints.length)
    expect(cevns.bsmPoints[0].val).toBeGreaterThan(cevns.smPoints[0].val)

    const axion = sampleAxionCouplingCurve({ massEv: 1e-5 })
    expect(axion).not.toBeNull()
    expect(axion.ksvzPoints.length).toBeGreaterThan(30)
    expect(axion.bands.length).toBe(4)

    const pyCevns = buildPhysicsReproductionPython('cevns-recoil', { neutrinoEnergyMeV: 3.5, targetId: 'Xe131' })
    const pyAxion = buildPhysicsReproductionPython('axion-dm', { massEv: 1e-5 })
    expect(pyCevns).toContain('def helm_form_factor')
    expect(pyCevns).toContain('cevns_recoil_spectrum.svg')
    expect(pyAxion).toContain('g_ksvz')
    expect(pyAxion).toContain('axion_coupling_band.svg')
  })
})

