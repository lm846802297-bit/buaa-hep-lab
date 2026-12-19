// Pure offline High-Energy Physics natural unit conversion & arXiv helper utilities.
// Constants from CODATA 2018/2022 and PDG Review of Particle Physics (hbar = c = k_B = 1).
// Zero browser/Vue imports so this module is 100% SSR- and unit-test-safe.

export const HEP_CONSTANTS = Object.freeze({
  HBAR_C_GEV_FM: 0.1973269804,          // GeV · fm
  HBAR_C_GEV_CM: 1.973269804e-14,       // GeV · cm
  HBAR_GEV_S: 6.582119569e-25,          // GeV · s
  KB_GEV_PER_K: 8.617333262e-14,        // GeV / K
  HBAR_C_SQ_GEV2_PB: 3.893793721e8,     // GeV^2 · pb  (0.3893793721 GeV^2 · mbarn = 3.893793721e8 GeV^2 · pb)
  C_M_PER_S: 2.99792458e8,              // m / s
})

const ENERGY_TO_GEV = Object.freeze({
  eV: 1e-9,
  keV: 1e-6,
  MeV: 1e-3,
  GeV: 1,
  TeV: 1e3,
})

const XSEC_TO_GEV_INV2 = Object.freeze({
  'GeV^-2': 1,
  pb: 1 / HEP_CONSTANTS.HBAR_C_SQ_GEV2_PB,
  fb: 1e-3 / HEP_CONSTANTS.HBAR_C_SQ_GEV2_PB,
  mb: 1e9 / HEP_CONSTANTS.HBAR_C_SQ_GEV2_PB,
  'cm^2': 1e36 / HEP_CONSTANTS.HBAR_C_SQ_GEV2_PB, // 1 barn = 1e-24 cm^2 => 1 pb = 1e-36 cm^2
})

export function formatSci(value, digits = 4) {
  if (!Number.isFinite(value)) return '—'
  if (value === 0) return '0'
  const abs = Math.abs(value)
  if (abs >= 1e-3 && abs < 1e5) {
    return Number(value.toPrecision(digits)).toString()
  }
  return value.toExponential(digits - 1)
}

export function convertEnergyScale(amount, unit = 'GeV') {
  const num = Number(amount)
  const factor = ENERGY_TO_GEV[unit]
  if (!Number.isFinite(num) || num <= 0 || !factor) return null

  const gev = num * factor
  const invFm = gev / HEP_CONSTANTS.HBAR_C_GEV_FM
  const invCm = gev / HEP_CONSTANTS.HBAR_C_GEV_CM
  const wavelengthFm = HEP_CONSTANTS.HBAR_C_GEV_FM / gev
  const freqPerSec = gev / HEP_CONSTANTS.HBAR_GEV_S
  const tempK = gev / HEP_CONSTANTS.KB_GEV_PER_K

  return {
    eV: gev / ENERGY_TO_GEV.eV,
    keV: gev / ENERGY_TO_GEV.keV,
    MeV: gev / ENERGY_TO_GEV.MeV,
    GeV: gev,
    TeV: gev / ENERGY_TO_GEV.TeV,
    invFm,
    invCm,
    wavelengthFm,
    wavelengthM: wavelengthFm * 1e-15,
    freqPerSec,
    tempK,
  }
}

export function convertDecayWidth(widthAmount, unit = 'GeV') {
  const num = Number(widthAmount)
  const factor = ENERGY_TO_GEV[unit]
  if (!Number.isFinite(num) || num <= 0 || !factor) return null

  const widthGeV = num * factor
  const lifetimeSec = HEP_CONSTANTS.HBAR_GEV_S / widthGeV
  const ctauM = lifetimeSec * HEP_CONSTANTS.C_M_PER_S

  return {
    widthGeV,
    lifetimeSec,
    ctauM,
    ctauMm: ctauM * 1e3,
    ctauFm: ctauM * 1e15,
  }
}

export function convertCrossSection(amount, unit = 'pb') {
  const num = Number(amount)
  const factor = XSEC_TO_GEV_INV2[unit]
  if (!Number.isFinite(num) || num <= 0 || !factor) return null

  const gevInv2 = num * factor
  const pb = gevInv2 * HEP_CONSTANTS.HBAR_C_SQ_GEV2_PB

  return {
    gevInv2,
    pb,
    fb: pb * 1e3,
    mb: pb * 1e-9,
    cm2: pb * 1e-36,
  }
}

export function parseArxivInput(rawInput) {
  const text = String(rawInput || '').trim()
  if (!text) return null

  const modernMatch = text.match(/(?:arxiv\.org\/(?:abs|pdf)\/|arXiv:)?(\d{4}\.\d{4,5})(v\d+)?/i)
  const legacyMatch = text.match(/(?:arxiv\.org\/(?:abs|pdf)\/|arXiv:)?([a-z-]+(?:\.[A-Z]{2})?\/\d{7})(v\d+)?/i)
  const match = modernMatch || legacyMatch
  if (!match) return null

  const baseId = match[1]
  const version = match[2] || ''
  const fullId = `${baseId}${version}`
  const safeKey = `arxiv_${baseId.replace(/[^a-zA-Z0-9]/g, '_')}`

  return {
    id: fullId,
    baseId,
    absUrl: `https://arxiv.org/abs/${fullId}`,
    pdfUrl: `https://arxiv.org/pdf/${fullId}.pdf`,
    inspireSearchUrl: `https://inspirehep.net/literature?q=${encodeURIComponent(`eprint:${baseId}`)}`,
    bibtexStub: [
      `@article{${safeKey},`,
      `  eprint        = {${baseId}},`,
      `  archivePrefix = {arXiv},`,
      `  primaryClass  = {hep-ph},`,
      `  url           = {https://arxiv.org/abs/${baseId}}`,
      `}`,
    ].join('\n'),
  }
}
