import { describe, expect, it } from 'vitest'
import {
  HEP_CONSTANTS,
  convertCrossSection,
  convertDecayWidth,
  convertEnergyScale,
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
