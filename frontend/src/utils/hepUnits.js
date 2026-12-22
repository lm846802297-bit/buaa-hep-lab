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

  const modernMatch = text.match(/(?:(?:arxiv|alphaxiv)\.org\/(?:abs|pdf)\/|arXiv:)?(\d{4}\.\d{4,5})(v\d+)?/i)
  const legacyMatch = text.match(/(?:(?:arxiv|alphaxiv)\.org\/(?:abs|pdf)\/|arXiv:)?([a-z-]+(?:\.[A-Z]{2})?\/\d{7})(v\d+)?/i)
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
    alphaXivUrl: `https://www.alphaxiv.org/abs/${baseId}`,
    inspireSearchUrl: `https://inspirehep.net/literature?q=${encodeURIComponent(`eprint:${baseId}`)}`,
    bibtexStub: [
      `@article{${safeKey},`,
      `  eprint        = {${baseId}},`,
      `  archivePrefix = {arXiv},`,
      `  primaryClass  = {hep-ph},`,
      `  url           = {https://arxiv.org/abs/${baseId}}`,
      `}`,
    ].join('\n'),
    inspireLatexStub: [
      `%\\cite{${safeKey}}`,
      `\\bibitem{${safeKey}}`,
      `[arXiv:${baseId} [hep-ph]].`,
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

/**
 * Standard CEνNS nuclear targets (RELICS, COHERENT, CONUS+/CDEX, PandaX).
 */
export const CEVNS_NUCLEAR_TARGETS = Object.freeze([
  { id: 'Xe131', name: 'Xe-131', labelZh: '液氙 ¹³¹Xe (RELICS / PandaX)', labelEn: 'Liquid Xenon ¹³¹Xe (RELICS / PandaX)', Z: 54, N: 77, A: 131, massGeV: 121.97 },
  { id: 'Ar40', name: 'Ar-40', labelZh: '液氩 ⁴⁰Ar (COHERENT)', labelEn: 'Liquid Argon ⁴⁰Ar (COHERENT)', Z: 18, N: 22, A: 40, massGeV: 37.22 },
  { id: 'CsI', name: 'CsI (avg)', labelZh: '碘化铯 CsI (COHERENT)', labelEn: 'Cesium Iodide CsI (COHERENT)', Z: 54, N: 76, A: 130, massGeV: 121.0 },
  { id: 'Ge73', name: 'Ge-73', labelZh: '高纯锗 ⁷³Ge (CONUS+ / CDEX)', labelEn: 'Germanium ⁷³Ge (CONUS+ / CDEX)', Z: 32, N: 41, A: 73, massGeV: 67.95 },
])

/**
 * Helm nuclear form factor F_Helm(q) (Helm 1956; Lewin & Smith, Astropart. Phys. 6 (1996) 87).
 * @param {number} qGeV Momentum transfer q = sqrt(2 M E_R) in GeV.
 * @param {number} massNumber Nuclear mass number A = Z + N.
 */
export function computeHelmFormFactor(qGeV, massNumber) {
  const q = Number(qGeV)
  const A = Number(massNumber)
  if (!Number.isFinite(q) || q < 0 || !Number.isFinite(A) || A <= 0) return null
  if (q === 0) return 1
  const qFmInv = q / HEP_CONSTANTS.HBAR_C_GEV_FM
  const s = 0.9
  const a = 0.52
  const c = 1.23 * Math.cbrt(A) - 0.60
  const rnSq = c * c + (7 / 3) * Math.PI * Math.PI * a * a - 5 * s * s
  const rn = rnSq > 0.04 ? Math.sqrt(rnSq) : 1.14 * Math.cbrt(A)
  const x = qFmInv * rn
  const sphericalBesselTerm = x < 1e-4
    ? 1 - (x * x) / 10
    : (3 * (Math.sin(x) - x * Math.cos(x))) / (x * x * x)
  return sphericalBesselTerm * Math.exp(-0.5 * (qFmInv * s) * (qFmInv * s))
}

/**
 * Compute Coherent Elastic Neutrino-Nucleus Scattering (CEνNS) differential cross section
 * dσ/dE_R in the Standard Model (Freedman 1974; PDG low-energy sin²θ_W(0) = 0.23867)
 * and with a universal light vector mediator Z' benchmark
 * Q_eff(q²) = Q_W + 6√2 A g_Z'² / [G_F (q² + m_Z'²)].
 */
export function computeCevnsRecoil({
  neutrinoEnergyMeV = 3.5,
  targetId = 'Xe131',
  recoilKeV = 0.1,
  zPrimeMassMeV = 10,
  zPrimeCoupling = 1e-5,
} = {}) {
  const eNuMeV = Number(neutrinoEnergyMeV)
  const erKeV = Number(recoilKeV)
  const mZpMeV = Number(zPrimeMassMeV)
  const gZp = Number(zPrimeCoupling)
  const target = CEVNS_NUCLEAR_TARGETS.find(t => t.id === targetId) || CEVNS_NUCLEAR_TARGETS[0]

  if (
    !Number.isFinite(eNuMeV) || eNuMeV <= 0 ||
    !Number.isFinite(erKeV) || erKeV <= 0 ||
    !Number.isFinite(mZpMeV) || mZpMeV <= 0 ||
    !Number.isFinite(gZp) || gZp < 0
  ) {
    return null
  }

  const G_F = 1.1663788e-5 // GeV^-2 (PDG 2024)
  const SIN2_THETA_W_0 = 0.23867 // low-energy MS-bar (PDG 2024)
  const HBAR_C_CM = HEP_CONSTANTS.HBAR_C_GEV_FM * 1e-13
  const HBAR_C2_CM2 = HBAR_C_CM * HBAR_C_CM

  const M = target.massGeV
  const eNuGeV = eNuMeV * 1e-3
  const erMaxGeV = (2 * eNuGeV * eNuGeV) / (M + 2 * eNuGeV)
  const erMaxKeV = erMaxGeV * 1e6
  const qW = target.N - (1 - 4 * SIN2_THETA_W_0) * target.Z
  const mZpGeV = mZpMeV * 1e-3

  function evalPoint(erValGeV) {
    const qGeV = Math.sqrt(2 * M * erValGeV)
    const formFactor = computeHelmFormFactor(qGeV, target.A)
    const kinFactor = Math.max(0, 1 - (M * erValGeV) / (2 * eNuGeV * eNuGeV))
    const smGeV3 = ((G_F * G_F * M) / (4 * Math.PI)) * (qW * qW) * kinFactor * (formFactor * formFactor)
    const deltaQw = gZp > 0
      ? (6 * Math.SQRT2 * target.A * gZp * gZp) / (G_F * (qGeV * qGeV + mZpGeV * mZpGeV))
      : 0
    const qEff = qW + deltaQw
    const ratio = qW !== 0 ? (qEff / qW) * (qEff / qW) : 1
    const smCm2PerKeV = smGeV3 * HBAR_C2_CM2 * 1e-6
    const bsmCm2PerKeV = smCm2PerKeV * ratio
    return { qGeV, formFactor, deltaQw, qEff, ratio, smCm2PerKeV, bsmCm2PerKeV }
  }

  const allowed = erKeV < erMaxKeV
  const erGeV = erKeV * 1e-6
  const pt = allowed ? evalPoint(erGeV) : null

  // 80-point midpoint integral for total SM & BSM cross sections across (0, E_R,max)
  const steps = 80
  const dERGeV = erMaxGeV / steps
  const dERKeV = dERGeV * 1e6
  let totalSmCm2 = 0
  let totalBsmCm2 = 0
  for (let i = 0; i < steps; i += 1) {
    const mid = (i + 0.5) * dERGeV
    const r = evalPoint(mid)
    totalSmCm2 += r.smCm2PerKeV * dERKeV
    totalBsmCm2 += r.bsmCm2PerKeV * dERKeV
  }

  const totalEnhancement = totalSmCm2 > 0 ? totalBsmCm2 / totalSmCm2 : 1

  let regimeLabelEn = 'Near-coherent regime (F² > 0.85)'
  let regimeLabelZh = '高相干区（形状因子压低极小，F² > 0.85）'
  if (!allowed) {
    regimeLabelEn = 'Kinematically forbidden (E_R ≥ E_R,max)'
    regimeLabelZh = '运动学禁戒（反冲能超过最大端点 E_R,max）'
  } else if (pt.formFactor * pt.formFactor < 0.5) {
    regimeLabelEn = 'Strong nuclear form-factor suppression (F² < 0.5)'
    regimeLabelZh = '显著核形状因子压低区（F² < 0.5，进入非相干过渡）'
  } else if (pt.formFactor * pt.formFactor < 0.85) {
    regimeLabelEn = 'Moderate form-factor suppression (0.5 ≤ F² ≤ 0.85)'
    regimeLabelZh = '中等形状因子压低区（0.5 ≤ F² ≤ 0.85）'
  }

  return {
    target,
    allowed,
    qW,
    erMaxKeV,
    qMeV: pt ? pt.qGeV * 1e3 : Math.sqrt(2 * M * erGeV) * 1e3,
    formFactor: pt ? pt.formFactor : 0,
    formFactorSq: pt ? pt.formFactor * pt.formFactor : 0,
    dsdErSmCm2KeV: pt ? pt.smCm2PerKeV : 0,
    dsdErBsmCm2KeV: pt ? pt.bsmCm2PerKeV : 0,
    bsmRatio: pt ? pt.ratio : 1,
    totalSmCm2,
    totalBsmCm2,
    totalEnhancement,
    regimeLabelEn,
    regimeLabelZh,
  }
}

/**
 * Compute wave-like axion / ALP ultralight dark matter coherence properties,
 * canonical QCD axion KSVZ/DFSZ photon couplings, and Sikivie microwave haloscope
 * signal power (critical coupling β = 1, PDG Axions Review).
 */
export function computeAxionHaloscope({
  massEv = 1e-5,
  localRhoGeVCm3 = 0.45,
  virialVelKmS = 220,
  bFieldTesla = 8,
  cavityVolL = 100,
  cavityQ = 1e5,
  formFactorC = 0.5,
} = {}) {
  const mEv = Number(massEv)
  const rho = Number(localRhoGeVCm3)
  const v0KmS = Number(virialVelKmS)
  const B = Number(bFieldTesla)
  const volL = Number(cavityVolL)
  const QL = Number(cavityQ)
  const C = Number(formFactorC)

  if (
    !Number.isFinite(mEv) || mEv <= 0 ||
    !Number.isFinite(rho) || rho <= 0 ||
    !Number.isFinite(v0KmS) || v0KmS <= 0 ||
    !Number.isFinite(B) || B <= 0 ||
    !Number.isFinite(volL) || volL <= 0 ||
    !Number.isFinite(QL) || QL <= 0 ||
    !Number.isFinite(C) || C <= 0 || C > 1
  ) {
    return null
  }

  const hbarEvS = HEP_CONSTANTS.HBAR_GEV_S * 1e9
  const hEvS = 2 * Math.PI * hbarEvS
  const cKmS = HEP_CONSTANTS.C_M_PER_S / 1000
  const beta0 = v0KmS / cKmS
  const alphaEm = 1 / 137.035999084
  const eChargeC = 1.602176634e-19
  const mu0 = 4 * Math.PI * 1e-7
  const GeVToJ = 1e9 * eChargeC
  const hbarCM = HEP_CONSTANTS.HBAR_C_GEV_FM * 1e-15
  const hbarCCm = HEP_CONSTANTS.HBAR_C_GEV_FM * 1e-13

  const freqHz = mEv / hEvS
  const freqGHz = freqHz * 1e-9
  const comptonWaveM = HEP_CONSTANTS.C_M_PER_S / freqHz
  const deBroglieWaveM = comptonWaveM / beta0
  const qAxion = 1 / (beta0 * beta0)
  const coherenceTimeS = qAxion / (2 * Math.PI * freqHz)
  const linewidthHz = freqHz / qAxion

  const mGeV = mEv * 1e-9
  const rhoGeV4 = rho * hbarCCm * hbarCCm * hbarCCm
  const fieldAmpGeV = Math.sqrt(2 * rhoGeV4) / mGeV

  // Lattice QCD relation (Borsanyi et al. 2016 / PDG): m_a = 5.691 ueV * (10^12 GeV / f_a)
  const faGeV = 5.691e6 / mEv
  const gKsvzGeVInv = (alphaEm / (2 * Math.PI * faGeV)) * 1.92
  const gDfszGeVInv = (alphaEm / (2 * Math.PI * faGeV)) * Math.abs(8 / 3 - 1.92)

  // Sikivie cavity power at critical coupling beta = 1 (beta / (1 + beta) = 0.5)
  const b1TGeV2 = Math.sqrt((1 / mu0) / GeVToJ * (hbarCM * hbarCM * hbarCM))
  const bGeV2 = B * b1TGeV2
  const volGeVInv3 = (volL * 1e-3) / (hbarCM * hbarCM * hbarCM)
  const qEff = Math.min(QL, qAxion)
  const powerScale = (rhoGeV4 / mGeV) * (bGeV2 * bGeV2) * volGeVInv3 * C * qEff * 0.5 * (GeVToJ / HEP_CONSTANTS.HBAR_GEV_S)
  const powerKsvzW = gKsvzGeVInv * gKsvzGeVInv * powerScale
  const powerDfszW = gDfszGeVInv * gDfszGeVInv * powerScale

  let regimeId = 'cavity'
  let regimeLabelEn = 'Microwave Cavity Haloscope (ADMX / HAYSTAC / CAPP)'
  let regimeLabelZh = '微波谐振腔 Haloscope 窗口（ADMX / HAYSTAC / CAPP）'
  if (mEv < 1e-12) {
    regimeId = 'ultralight'
    regimeLabelEn = 'Fuzzy / Ultralight Cosmological & Atomic-Clock Regime'
    regimeLabelZh = '超轻波状暗物质窗口（原子钟 / 干涉仪 / 脉冲星计时）'
  } else if (mEv < 1e-6) {
    regimeId = 'lc'
    regimeLabelEn = 'Lumped-Element LC / NMR / Magnetometer Regime (ABRACADABRA / DMRadio / CASPEr)'
    regimeLabelZh = '集总电路 LC / 磁力计与核磁共振窗口（DMRadio / CASPEr）'
  } else if (mEv > 1e-4 && mEv <= 1e-2) {
    regimeId = 'dielectric'
    regimeLabelEn = 'Dielectric / Dish Haloscope & Dish Antenna Regime (MADMAX / BREAD)'
    regimeLabelZh = '介质层叠与碟形天线窗口（MADMAX / BREAD）'
  } else if (mEv > 1e-2) {
    regimeId = 'optical'
    regimeLabelEn = 'Infrared / Optical / Astrophysical Line Regime (JWST / LAMPOST / Helioscope)'
    regimeLabelZh = '红外 / 光学与天体谱线窗口（JWST / 太阳轴子望远镜）'
  }

  return {
    massEv: mEv,
    freqHz,
    freqGHz,
    comptonWaveM,
    deBroglieWaveM,
    qAxion,
    qEff,
    coherenceTimeS,
    linewidthHz,
    fieldAmpGeV,
    faGeV,
    gKsvzGeVInv,
    gDfszGeVInv,
    powerKsvzW,
    powerDfszW,
    regimeId,
    regimeLabelEn,
    regimeLabelZh,
  }
}
