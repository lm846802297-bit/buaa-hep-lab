import { describe, expect, it } from 'vitest'
import {
  HEP_CONSTANTS,
  convertCrossSection,
  convertDecayWidth,
  DM_NUCLEAR_TARGETS,
  computeInelasticDmRecoil,
  computeTwoBodyKinematics,
  convertEnergyScale,
  estimateColliderSignificance,
  estimateFoptGwPeak,
  formatSci,
  parseArxivInput,
} from './hepUnits'

describe('HEP natural unit conversions (PDG/CODATA)', () => {
  it('converts 1 GeV to inverse fm, frequency, and temperature accurately', () => {
    const res = convertEnergyScale(1, 'GeV')
    expect(res).not.toBeNull()
    expect(res.MeV).toBeCloseTo(1000, 6)
    expect(res.eV).toBeCloseTo(1e9, 0)
    expect(res.invFm).toBeCloseTo(1 / HEP_CONSTANTS.HBAR_C_GEV_FM, 5)
    expect(res.wavelengthFm).toBeCloseTo(0.1973269804, 8)
    expect(res.tempK).toBeCloseTo(1.1604518e13, -6)
  })

  it('converts decay width to proper lifetime and decay length', () => {
    // 1 GeV width => tau = hbar = 6.582119569e-25 s, c*tau = 0.1973269804 fm
    const res = convertDecayWidth(1, 'GeV')
    expect(res).not.toBeNull()
    expect(res.lifetimeSec).toBeCloseTo(6.582119569e-25, 30)
    expect(res.ctauFm).toBeCloseTo(0.1973269804, 6)
  })

  it('converts cross sections between GeV^-2, pb, fb, and cm^2', () => {
    const res = convertCrossSection(1, 'GeV^-2')
    expect(res).not.toBeNull()
    expect(res.pb).toBeCloseTo(3.893793721e8, -2)
    expect(res.fb).toBeCloseTo(3.893793721e11, -5)
    expect(res.cm2).toBeCloseTo(3.893793721e-28, 34)

    const roundtrip = convertCrossSection(res.pb, 'pb')
    expect(roundtrip.gevInv2).toBeCloseTo(1, 8)
  })

  it('rejects non-positive or invalid inputs cleanly', () => {
    expect(convertEnergyScale(0, 'GeV')).toBeNull()
    expect(convertEnergyScale(-5, 'MeV')).toBeNull()
    expect(convertDecayWidth('abc', 'GeV')).toBeNull()
    expect(convertCrossSection(NaN, 'pb')).toBeNull()
    expect(formatSci(NaN)).toBe('—')
  })

  it('parses modern and legacy arXiv identifiers and builds links + BibTeX stub', () => {
    const modern = parseArxivInput('https://arxiv.org/abs/2506.10673v2')
    expect(modern.baseId).toBe('2506.10673')
    expect(modern.id).toBe('2506.10673v2')
    expect(modern.pdfUrl).toBe('https://arxiv.org/pdf/2506.10673v2.pdf')
    expect(modern.bibtexStub).toContain('eprint        = {2506.10673}')

    const legacy = parseArxivInput('arXiv:hep-ph/0404175')
    expect(legacy.baseId).toBe('hep-ph/0404175')
    expect(parseArxivInput('not-an-id')).toBeNull()
  })
})

describe('FOPT gravitational wave peak frequency estimator', () => {
  it('places an electroweak phase transition benchmark in the LISA / Taiji / TianQin band', () => {
    const ewpt = estimateFoptGwPeak({ tempGeV: 100, betaOverH: 100, wallVelocity: 0.9, gStar: 106.75 })
    expect(ewpt).not.toBeNull()
    // f_sw = 1.9e-5 * (1/0.9) * 100 * 1 * (1.0675)^(1/6) ~= 2.134e-3 Hz
    expect(ewpt.fSwHz).toBeCloseTo(2.1342e-3, 5)
    expect(ewpt.fTurbHz).toBeGreaterThan(ewpt.fSwHz)
    expect(ewpt.detectorBandId).toBe('lisa')
    expect(ewpt.hubbleGeV).toBeCloseTo(1.404e-14, 16)
  })

  it('classifies QCD/dark-sector PT in PTA band and TeV PT in DECIGO band', () => {
    const pta = estimateFoptGwPeak({ tempGeV: 0.15, betaOverH: 10, wallVelocity: 0.9, gStar: 15 })
    expect(pta.detectorBandId).toBe('pta')
    const decigo = estimateFoptGwPeak({ tempGeV: 2000, betaOverH: 300, wallVelocity: 0.9, gStar: 106.75 })
    expect(decigo.detectorBandId).toBe('decigo')
  })

  it('rejects unphysical parameters such as v_w > 1 or T <= 0', () => {
    expect(estimateFoptGwPeak({ tempGeV: 0, betaOverH: 100 })).toBeNull()
    expect(estimateFoptGwPeak({ tempGeV: 100, betaOverH: 100, wallVelocity: 1.2 })).toBeNull()
    expect(estimateFoptGwPeak({ tempGeV: 100, betaOverH: -10 })).toBeNull()
  })
})

describe('Collider event yield and Cowan-Cranmer-Gross-Vitells Asimov significance', () => {
  it('computes yields, exact Asimov Z_A, and systematic-degraded Z_A accurately', () => {
    const res = estimateColliderSignificance({
      signalFb: 0.25,
      backgroundFb: 2.0,
      luminosityFbInv: 300,
      efficiency: 0.65,
      bgSystPercent: 5,
    })
    expect(res).not.toBeNull()
    expect(res.signalEvents).toBeCloseTo(48.75, 6)
    expect(res.backgroundEvents).toBeCloseTo(600, 6)
    expect(res.zGauss).toBeCloseTo(48.75 / Math.sqrt(600), 6)
    // Exact Asimov is slightly smaller than S/sqrt(B) for S > 0
    expect(res.zAsimov).toBeGreaterThan(1.9)
    expect(res.zAsimov).toBeLessThan(res.zGauss)
    // Including 5% systematic uncertainty lowers significance
    expect(res.zAsimovSyst).toBeLessThan(res.zAsimov)
    expect(res.tierId).toBe('below')
  })

  it('reduces smoothly to statistical Asimov when background systematic is 0% and detects >=5sigma', () => {
    const res = estimateColliderSignificance({
      signalFb: 0.5,
      backgroundFb: 1.0,
      luminosityFbInv: 300,
      efficiency: 0.8,
      bgSystPercent: 0,
    })
    expect(res.zAsimovSyst).toBeCloseTo(res.zAsimov, 10)
    expect(res.zAsimov).toBeGreaterThan(5)
    expect(res.tierId).toBe('discovery')
  })

  it('rejects invalid collider parameters cleanly', () => {
    expect(estimateColliderSignificance({ signalFb: -1, backgroundFb: 1, luminosityFbInv: 300 })).toBeNull()
    expect(estimateColliderSignificance({ signalFb: 1, backgroundFb: 1, luminosityFbInv: 300, efficiency: 1.5 })).toBeNull()
    expect(estimateColliderSignificance({ signalFb: 1, backgroundFb: 1, luminosityFbInv: 300, bgSystPercent: 100 })).toBeNull()
  })
})
describe('Two-body relativistic decay kinematics and LLP lab decay length', () => {
  it('computes exact center-of-mass momentum and daughter energies for Higgs -> b bbar / W W*', () => {
    const res = computeTwoBodyKinematics({
      parentGeV: 125.1,
      child1GeV: 4.18,
      child2GeV: 4.18,
      boostGamma: 5,
      properCtauMm: 100,
    })
    expect(res).not.toBeNull()
    expect(res.allowed).toBe(true)
    expect(res.e1GeV).toBeCloseTo(62.55, 6)
    expect(res.e2GeV).toBeCloseTo(62.55, 6)
    expect(res.pStarGeV).toBeCloseTo(Math.sqrt(62.55 ** 2 - 4.18 ** 2), 6)
    expect(res.beta1).toBeLessThan(1)
    // Lab decay length = sqrt(1 - 1/25) * 5 * 100 mm = sqrt(24) * 100 mm ~= 489.898 mm
    expect(res.labDecayMm).toBeCloseTo(Math.sqrt(24) * 100, 4)
  })

  it('flags kinematically forbidden decays below threshold instead of taking negative square roots', () => {
    const forbidden = computeTwoBodyKinematics({ parentGeV: 125.1, child1GeV: 80.4, child2GeV: 80.4 })
    expect(forbidden).not.toBeNull()
    expect(forbidden.allowed).toBe(false)
    expect(forbidden.thresholdGeV).toBeCloseTo(160.8, 6)
    expect(forbidden.deficitGeV).toBeCloseTo(35.7, 6)
    expect(computeTwoBodyKinematics({ parentGeV: -10, child1GeV: 1, child2GeV: 1 })).toBeNull()
  })
})

describe('Elastic and inelastic dark matter nuclear recoil kinematics', () => {
  it('reduces cleanly to elastic v_min = sqrt(m_N E_R / (2 mu^2)) when delta = 0', () => {
    const xe = DM_NUCLEAR_TARGETS.find(t => t.id === 'Xe')
    const res = computeInelasticDmRecoil({
      dmMassGeV: 100,
      targetMassGeV: xe.massGeV,
      recoilKeV: 20,
      deltaKeV: 0,
    })
    expect(res).not.toBeNull()
    const mu = (100 * xe.massGeV) / (100 + xe.massGeV)
    const expectedVminKmS = Math.sqrt((xe.massGeV * 20e-6) / (2 * mu * mu)) * (HEP_CONSTANTS.C_M_PER_S / 1000)
    expect(res.muGeV).toBeCloseTo(mu, 6)
    expect(res.vMinKmS).toBeCloseTo(expectedVminKmS, 4)
    expect(res.statusId).toBe('accessible')
  })

  it('identifies endothermic inelastic optimal recoil energy and Galactic escape velocity cutoff', () => {
    const accessible = computeInelasticDmRecoil({
      dmMassGeV: 100,
      targetMassGeV: 122.0,
      recoilKeV: 50,
      deltaKeV: 100,
    })
    expect(accessible.optimalRecoilKeV).toBeCloseTo((accessible.muGeV / 122.0) * 100, 5)
    expect(accessible.vMinKmS).toBeLessThan(accessible.vMaxKmS)

    const blocked = computeInelasticDmRecoil({
      dmMassGeV: 100,
      targetMassGeV: 122.0,
      recoilKeV: 50,
      deltaKeV: 400,
    })
    expect(blocked.vMinKmS).toBeGreaterThan(blocked.vMaxKmS)
    expect(blocked.statusId).toBe('blocked')
    expect(computeInelasticDmRecoil({ dmMassGeV: 0, targetMassGeV: 122, recoilKeV: 20 })).toBeNull()
  })
})
