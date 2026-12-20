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
  M_PL_GEV: 1.220890e19,                // Planck mass M_Pl = (hbar*c/G)^(1/2) in GeV (PDG)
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

/**
 * Estimate cosmological first-order phase transition (FOPT) gravitational wave
 * peak frequencies using the standard LISA Cosmology Working Group benchmark
 * (Caprini et al., JCAP 04 (2016) 001; JCAP 03 (2020) 024).
 */
export function estimateFoptGwPeak({
  tempGeV,
  betaOverH,
  wallVelocity = 0.9,
  gStar = 106.75,
}) {
  const T = Number(tempGeV)
  const bH = Number(betaOverH)
  const vw = Number(wallVelocity)
  const g = Number(gStar)
  if (
    !Number.isFinite(T) || T <= 0 ||
    !Number.isFinite(bH) || bH <= 0 ||
    !Number.isFinite(vw) || vw <= 0 || vw > 1 ||
    !Number.isFinite(g) || g <= 0
  ) {
    return null
  }

  const scaleFactor = (1 / vw) * bH * (T / 100) * Math.pow(g / 100, 1 / 6)
  const fSwHz = 1.9e-5 * scaleFactor
  const fTurbHz = 2.7e-5 * scaleFactor
  // Radiation-dominated Hubble scale H_* = sqrt(8*pi^3*g_*/90) * T_*^2 / M_Pl
  const hubbleGeV = Math.sqrt((8 * Math.pow(Math.PI, 3) * g) / 90) * (T * T) / HEP_CONSTANTS.M_PL_GEV
  const hubbleHz = hubbleGeV / HEP_CONSTANTS.HBAR_GEV_S

  let detectorBandId = 'high-freq'
  let detectorBandLabel = 'High-Frequency GW (>10 kHz)'
  let detectorBandLabelZh = '高频引力波探测（>10 kHz 谐振腔）'
  if (fSwHz < 1e-6) {
    detectorBandId = 'pta'
    detectorBandLabel = 'PTA (NANOGrav / EPTA / CPTA / SKA)'
    detectorBandLabelZh = '脉冲星计时阵列（NANOGrav / CPTA / SKA）'
  } else if (fSwHz < 1e-4) {
    detectorBandId = 'microhz'
    detectorBandLabel = 'μHz Space Band (μAres / LISA low-f tail)'
    detectorBandLabelZh = '微赫兹空间频段（μAres / LISA 低频翼）'
  } else if (fSwHz < 1e-1) {
    detectorBandId = 'lisa'
    detectorBandLabel = 'Space Interferometer (LISA / Taiji / TianQin)'
    detectorBandLabelZh = '空间干涉仪（LISA / 太极 / 天琴）'
  } else if (fSwHz < 10) {
    detectorBandId = 'decigo'
    detectorBandLabel = 'Mid-Band Space (DECIGO / BBO)'
    detectorBandLabelZh = '中频空间干涉仪（DECIGO / BBO）'
  } else if (fSwHz <= 1e4) {
    detectorBandId = 'ground'
    detectorBandLabel = 'Ground Interferometer (LIGO / Virgo / ET / CE)'
    detectorBandLabelZh = '地面干涉仪（LIGO / Virgo / ET / CE）'
  }

  return {
    fSwHz,
    fSwMHz: fSwHz * 1e3,
    fTurbHz,
    fTurbMHz: fTurbHz * 1e3,
    hubbleGeV,
    hubbleHz,
    detectorBandId,
    detectorBandLabel,
    detectorBandLabelZh,
  }
}

/**
 * Compute collider expected signal/background yields and exact Asimov
 * discovery significance Z_A (Cowan, Cranmer, Gross & Vitells, EPJC 71 (2011) 1554),
 * with optional relative background systematic uncertainty delta_B = sigma_B / B.
 */
export function estimateColliderSignificance({
  signalFb,
  backgroundFb,
  luminosityFbInv,
  efficiency = 1,
  bgSystPercent = 0,
}) {
  const sig = Number(signalFb)
  const bkg = Number(backgroundFb)
  const lumi = Number(luminosityFbInv)
  const eff = Number(efficiency)
  const systPct = Number(bgSystPercent)
  if (
    !Number.isFinite(sig) || sig <= 0 ||
    !Number.isFinite(bkg) || bkg < 0 ||
    !Number.isFinite(lumi) || lumi <= 0 ||
    !Number.isFinite(eff) || eff <= 0 || eff > 1 ||
    !Number.isFinite(systPct) || systPct < 0 || systPct >= 100
  ) {
    return null
  }

  const S = sig * eff * lumi
  const B = bkg * lumi
  const sOverB = B > 0 ? S / B : Infinity
  const zGauss = B > 0 ? S / Math.sqrt(B) : Infinity

  let zAsimov = Infinity
  let zAsimovSyst = Infinity
  if (B > 0) {
    const q0 = 2 * ((S + B) * Math.log1p(S / B) - S)
    zAsimov = Math.sqrt(Math.max(0, q0))

    const relSyst = systPct / 100
    if (relSyst <= 0) {
      zAsimovSyst = zAsimov
    } else {
      const sigmaB2 = Math.pow(relSyst * B, 2)
      const bPlusVar = B + sigmaB2
      const term1 = (S + B) * Math.log(((S + B) * bPlusVar) / (B * B + (S + B) * sigmaB2))
      const term2 = ((B * B) / sigmaB2) * Math.log1p((sigmaB2 * S) / (B * bPlusVar))
      zAsimovSyst = Math.sqrt(Math.max(0, 2 * (term1 - term2)))
    }
  }

  const effectiveZ = systPct > 0 ? zAsimovSyst : zAsimov
  let tierId = 'below'
  let tierLabel = '< 2σ Sub-threshold'
  let tierLabelZh = '< 2σ 尚未达到灵敏度阈值'
  if (effectiveZ >= 5) {
    tierId = 'discovery'
    tierLabel = '≥ 5σ Discovery Sensitivity'
    tierLabelZh = '≥ 5σ 达到发现阈值'
  } else if (effectiveZ >= 3) {
    tierId = 'evidence'
    tierLabel = '≥ 3σ Evidence Sensitivity'
    tierLabelZh = '≥ 3σ 达到证据阈值'
  } else if (effectiveZ >= 2) {
    tierId = 'exclusion'
    tierLabel = '≥ 2σ Exclusion (95% CL)'
    tierLabelZh = '≥ 2σ 达到 95% CL 排除灵敏度'
  }

  return {
    signalEvents: S,
    backgroundEvents: B,
    sOverB,
    zGauss,
    zAsimov,
    zAsimovSyst,
    tierId,
    tierLabel,
    tierLabelZh,
  }
}
/**
 * Standard direct-detection nuclear targets (PDG / IUPAC atomic mass unit u = 0.93149410242 GeV/c^2).
 */
export const DM_NUCLEAR_TARGETS = Object.freeze([
  { id: 'Xe', label: 'Xe-131 (122.0 GeV)', labelZh: '氙 Xe-131 (122.0 GeV)', massGeV: 122.0, A: 131 },
  { id: 'Ar', label: 'Ar-40 (37.2 GeV)', labelZh: '氩 Ar-40 (37.2 GeV)', massGeV: 37.2, A: 40 },
  { id: 'Ge', label: 'Ge-73 (68.0 GeV)', labelZh: '锗 Ge-73 (68.0 GeV)', massGeV: 68.0, A: 73 },
  { id: 'Si', label: 'Si-28 (26.1 GeV)', labelZh: '硅 Si-28 (26.1 GeV)', massGeV: 26.1, A: 28 },
  { id: 'Na', label: 'Na-23 (21.4 GeV)', labelZh: '钠 Na-23 (21.4 GeV)', massGeV: 21.4, A: 23 },
])

/**
 * Exact relativistic two-body decay kinematics M -> m1 + m2 (PDG Kinematics §49.4)
 * plus lab-frame displaced decay length L_lab = beta * gamma * c * tau for LLPs.
 */
export function computeTwoBodyKinematics({
  parentGeV,
  child1GeV = 0,
  child2GeV = 0,
  boostGamma = 1,
  properCtauMm = 0,
}) {
  const M = Number(parentGeV)
  const m1 = Number(child1GeV)
  const m2 = Number(child2GeV)
  const gamma = Number(boostGamma)
  const ctauMm = Number(properCtauMm)

  if (
    !Number.isFinite(M) || M <= 0 ||
    !Number.isFinite(m1) || m1 < 0 ||
    !Number.isFinite(m2) || m2 < 0 ||
    !Number.isFinite(gamma) || gamma < 1 ||
    !Number.isFinite(ctauMm) || ctauMm < 0
  ) {
    return null
  }

  const thresholdGeV = m1 + m2
  if (M <= thresholdGeV) {
    return {
      allowed: false,
      thresholdGeV,
      deficitGeV: thresholdGeV - M,
    }
  }

  const mSq = M * M
  const sumSq = thresholdGeV * thresholdGeV
  const diffSq = (m1 - m2) * (m1 - m2)
  const kallen = (mSq - sumSq) * (mSq - diffSq)
  const pStarGeV = Math.sqrt(Math.max(0, kallen)) / (2 * M)
  const e1GeV = (mSq + m1 * m1 - m2 * m2) / (2 * M)
  const e2GeV = (mSq + m2 * m2 - m1 * m1) / (2 * M)
  const beta1 = e1GeV > 0 ? pStarGeV / e1GeV : 0
  const beta2 = e2GeV > 0 ? pStarGeV / e2GeV : 0
  const gamma1 = m1 > 0 ? e1GeV / m1 : Infinity
  const gamma2 = m2 > 0 ? e2GeV / m2 : Infinity

  const parentBeta = Math.sqrt(Math.max(0, 1 - 1 / (gamma * gamma)))
  const labDecayMm = parentBeta * gamma * ctauMm

  return {
    allowed: true,
    thresholdGeV,
    kallen,
    pStarGeV,
    e1GeV,
    e2GeV,
    beta1,
    beta2,
    gamma1,
    gamma2,
    parentBeta,
    labDecayMm,
    labDecayM: labDecayMm * 1e-3,
  }
}

/**
 * Compute minimum dark-matter velocity v_min for elastic (delta = 0) or
 * inelastic (delta != 0) nuclear recoil scattering chi + N -> chi' + N
 * (Bramante et al., PRD 94 (2016) 115026; Baudis et al., arXiv:1309.0825).
 */
export function computeInelasticDmRecoil({
  dmMassGeV,
  targetMassGeV = 122.0,
  recoilKeV = 20,
  deltaKeV = 0,
  vEscKmS = 544,
  vEarthKmS = 232,
}) {
  const mChi = Number(dmMassGeV)
  const mN = Number(targetMassGeV)
  const erKeV = Number(recoilKeV)
  const dKeV = Number(deltaKeV)
  const vEsc = Number(vEscKmS)
  const vEarth = Number(vEarthKmS)

  if (
    !Number.isFinite(mChi) || mChi <= 0 ||
    !Number.isFinite(mN) || mN <= 0 ||
    !Number.isFinite(erKeV) || erKeV <= 0 ||
    !Number.isFinite(dKeV) ||
    !Number.isFinite(vEsc) || vEsc <= 0 ||
    !Number.isFinite(vEarth) || vEarth < 0
  ) {
    return null
  }

  const cKmS = HEP_CONSTANTS.C_M_PER_S / 1000
  const muGeV = (mChi * mN) / (mChi + mN)
  const erGeV = erKeV * 1e-6
  const deltaGeV = dKeV * 1e-6
  const qGeV = Math.sqrt(2 * mN * erGeV)
  const qMeV = qGeV * 1e3

  const vMinC = Math.abs((mN * erGeV) / muGeV + deltaGeV) / qGeV
  const vMinKmS = vMinC * cKmS
  const vMaxKmS = vEsc + vEarth
  const vMaxC = vMaxKmS / cKmS
  const deltaMaxKeV = 0.5 * muGeV * vMaxC * vMaxC * 1e6
  const optimalRecoilKeV = dKeV > 0 ? (muGeV / mN) * dKeV : 0
  const vMinOptKmS = dKeV > 0 ? Math.sqrt((2 * deltaGeV) / muGeV) * cKmS : 0

  let statusId = 'accessible'
  let statusLabel = 'Accessible in Galactic Halo (v_min < v_esc + v_E)'
  let statusLabelZh = '银河系暗晕运动学可达（v_min < v_esc + v_E）'
  if (vMinKmS > vMaxKmS) {
    statusId = 'blocked'
    statusLabel = 'Above Galactic Escape Cutoff (v_min > v_esc + v_E)'
    statusLabelZh = '超出银河系逃逸速度上限（运动学禁戒）'
  } else if (vMinKmS > vEarth + vEsc * 0.75) {
    statusId = 'tail'
    statusLabel = 'High-Velocity Halo Tail (Strong Suppression)'
    statusLabelZh = '落入高速尾部（受暗晕速度分布显著压低）'
  }

  return {
    muGeV,
    qMeV,
    vMinC,
    vMinKmS,
    vMaxKmS,
    deltaMaxKeV,
    optimalRecoilKeV,
    vMinOptKmS,
    statusId,
    statusLabel,
    statusLabelZh,
  }
}
