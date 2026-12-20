import {
  computeInelasticDmRecoil,
  estimateColliderSignificance,
  estimateFoptGwPeak,
  formatSci,
  HEP_CONSTANTS,
} from './hepUnits.js'

/**
 * Sample v_min(E_R) curve for elastic or inelastic dark-matter nuclear recoil
 * and solve the exact accessible recoil window [E_R,min, E_R,max] where
 * v_min(E_R) <= v_esc + v_E.
 */
export function sampleDmRecoilCurve({
  dmMassGeV = 100,
  targetMassGeV = 122.0,
  recoilKeV = 25,
  deltaKeV = 100,
  vEscKmS = 544,
  vEarthKmS = 232,
  steps = 90,
} = {}) {
  const current = computeInelasticDmRecoil({
    dmMassGeV,
    targetMassGeV,
    recoilKeV,
    deltaKeV,
    vEscKmS,
    vEarthKmS,
  })
  if (!current) return null

  const mChi = Number(dmMassGeV)
  const mN = Number(targetMassGeV)
  const erCur = Number(recoilKeV)
  const dKeV = Number(deltaKeV)
  const vMaxKmS = current.vMaxKmS
  const cKmS = HEP_CONSTANTS.C_M_PER_S / 1000
  const muGeV = current.muGeV

  // Exact analytical roots of (mN/mu)*E_R - sqrt(2*mN*E_R)*v_max + delta = 0
  // Let u = sqrt(E_R_GeV) > 0: (mN/mu) u^2 - sqrt(2*mN)*(v_max/c)*u + delta_GeV = 0
  let windowMinKeV = null
  let windowMaxKeV = null
  const a = mN / muGeV
  const b = -Math.sqrt(2 * mN) * (vMaxKmS / cKmS)
  const c = dKeV * 1e-6
  const disc = b * b - 4 * a * c
  if (disc >= 0) {
    const sqrtD = Math.sqrt(disc)
    const u1 = (-b - sqrtD) / (2 * a)
    const u2 = (-b + sqrtD) / (2 * a)
    if (u2 > 0) {
      windowMinKeV = u1 > 0 ? u1 * u1 * 1e6 : 0
      windowMaxKeV = u2 * u2 * 1e6
    }
  }

  const maxCandidate = Math.max(
    100,
    erCur * 1.45,
    current.optimalRecoilKeV * 2.2,
    windowMaxKeV ? Math.min(windowMaxKeV * 1.3, 500) : 100,
  )
  const erMin = 1
  const erMax = Math.ceil(maxCandidate / 10) * 10
  const n = Math.max(20, Math.min(180, Number(steps) || 90))
  const points = []
  for (let i = 0; i <= n; i += 1) {
    const er = erMin + ((erMax - erMin) * i) / n
    const r = computeInelasticDmRecoil({
      dmMassGeV: mChi,
      targetMassGeV: mN,
      recoilKeV: er,
      deltaKeV: dKeV,
      vEscKmS,
      vEarthKmS,
    })
    if (r) points.push({ x: er, y: r.vMinKmS })
  }

  const yCap = Math.max(vMaxKmS * 1.45, Math.min(current.vMinKmS * 1.25, 2200), 1000)

  return {
    points,
    xMin: erMin,
    xMax: erMax,
    yMin: 0,
    yMax: Math.ceil(yCap / 100) * 100,
    vMaxKmS,
    currentPoint: { x: erCur, y: current.vMinKmS },
    optimalPoint: dKeV > 0 ? { x: current.optimalRecoilKeV, y: current.vMinOptKmS } : null,
    windowMinKeV,
    windowMaxKeV,
    summary: current,
  }
}

/**
 * Sample Caprini et al. (2016/2020) normalized sound-wave spectral shape
 * S_sw(f) = (f / f_sw)^3 * [7 / (4 + 3 (f / f_sw)^2)]^(7/2)
 * across log10(f / Hz) in [-10, 4] with standard detector frequency bands.
 */
export const GW_DETECTOR_BANDS = Object.freeze([
  { id: 'pta', labelEn: 'PTA', labelZh: 'PTA 脉冲星', fMinHz: 1e-9, fMaxHz: 1e-6, color: '#8b5cf6' },
  { id: 'lisa', labelEn: 'LISA / Taiji / TianQin', labelZh: 'LISA / 太极 / 天琴', fMinHz: 1e-4, fMaxHz: 1e-1, color: '#0ea5e9' },
  { id: 'decigo', labelEn: 'DECIGO', labelZh: 'DECIGO', fMinHz: 1e-1, fMaxHz: 10, color: '#10b981' },
  { id: 'ground', labelEn: 'LIGO / ET', labelZh: 'LIGO / ET', fMinHz: 10, fMaxHz: 3e3, color: '#f59e0b' },
])

export function soundWaveSpectralShape(freqHz, fSwHz) {
  const f = Number(freqHz)
  const fp = Number(fSwHz)
  if (!Number.isFinite(f) || f <= 0 || !Number.isFinite(fp) || fp <= 0) return 0
  const r = f / fp
  return Math.pow(r, 3) * Math.pow(7 / (4 + 3 * r * r), 3.5)
}

export function sampleFoptGwSpectrum({
  tempGeV = 150,
  betaOverH = 100,
  wallVelocity,
  vw = 0.9,
  gStar = 106.75,
  steps = 120,
} = {}) {
  const resolvedVw = wallVelocity ?? vw ?? 0.9
  const peak = estimateFoptGwPeak({ tempGeV, betaOverH, wallVelocity: resolvedVw, gStar })
  if (!peak) return null

  const logMin = -10
  const logMax = 4
  const n = Math.max(40, Math.min(240, Number(steps) || 120))
  const points = []
  for (let i = 0; i <= n; i += 1) {
    const logF = logMin + ((logMax - logMin) * i) / n
    const fHz = Math.pow(10, logF)
    const shape = soundWaveSpectralShape(fHz, peak.fSwHz)
    const logS = Math.max(-6, Math.log10(Math.max(shape, 1e-12)))
    points.push({ x: logF, y: logS, fHz, shape })
  }

  return {
    points,
    xMin: logMin,
    xMax: logMax,
    yMin: -6,
    yMax: 0.4,
    peakPoint: { x: Math.log10(peak.fSwHz), y: 0, fHz: peak.fSwHz },
    turbPoint: { x: Math.log10(peak.fTurbHz), y: Math.max(-6, Math.log10(Math.max(soundWaveSpectralShape(peak.fTurbHz, peak.fSwHz), 1e-12))), fHz: peak.fTurbHz },
    bands: GW_DETECTOR_BANDS,
    summary: peak,
  }
}

/**
 * Sample Asimov discovery significance Z_A(L) as a function of integrated luminosity L
 * both with user systematic uncertainty delta_B and stat-only (delta_B = 0).
 */
export function sampleColliderSignificanceCurve({
  signalFb = 0.8,
  backgroundFb = 12,
  luminosityFbInv = 300,
  efficiency = 0.45,
  bgSystPercent = 5,
  steps = 75,
} = {}) {
  const current = estimateColliderSignificance({
    signalFb,
    backgroundFb,
    luminosityFbInv,
    efficiency,
    bgSystPercent,
  })
  if (!current) return null

  const lumiCur = Number(luminosityFbInv)
  const xMin = 0
  const xMax = Math.ceil(Math.max(3000, lumiCur * 1.6) / 100) * 100
  const n = Math.max(25, Math.min(160, Number(steps) || 75))

  const statPoints = []
  const systPoints = []
  let maxZ = 6
  for (let i = 1; i <= n; i += 1) {
    const L = (xMax * i) / n
    const r = estimateColliderSignificance({
      signalFb,
      backgroundFb,
      luminosityFbInv: L,
      efficiency,
      bgSystPercent,
    })
    if (!r) continue
    const zs = Number.isFinite(r.zAsimov) ? r.zAsimov : 12
    const zy = Number.isFinite(r.zAsimovSyst) ? r.zAsimovSyst : 12
    statPoints.push({ x: L, y: zs })
    systPoints.push({ x: L, y: zy })
    if (zy > maxZ) maxZ = zy
    if (zs > maxZ) maxZ = Math.min(zs, Math.max(12, zy * 2.4))
  }

  const yMax = Math.min(25, Math.ceil((maxZ * 1.15) / 2) * 2)

  return {
    statPoints,
    systPoints,
    xMin,
    xMax,
    yMin: 0,
    yMax: Math.max(6, yMax),
    currentStat: { x: lumiCur, y: Number.isFinite(current.zAsimov) ? current.zAsimov : yMax },
    currentSyst: { x: lumiCur, y: Number.isFinite(current.zAsimovSyst) ? current.zAsimovSyst : yMax },
    hasSyst: Number(bgSystPercent) > 0,
    summary: current,
  }
}

/**
 * Generate a clean, standalone, runnable Python (numpy + matplotlib) reproduction script
 * pre-populated with the visitor's current calculator/sandbox parameters.
 */
export function buildPhysicsReproductionPython(mode, params = {}) {
  if (mode === 'dm-recoil') {
    const mChi = Number(params.dmMassGeV ?? 100)
    const mN = Number(params.targetMassGeV ?? 122.0)
    const er = Number(params.recoilKeV ?? 25)
    const delta = Number(params.deltaKeV ?? 100)
    const vEsc = Number(params.vEscKmS ?? 544)
    const vEarth = Number(params.vEarthKmS ?? 232)
    return [
      '#!/usr/bin/env python3',
      '"""',
      'Reproducible Dark Matter Nuclear Recoil Kinematics Script (BUAA HEP Hub)',
      'Ref: Bramante et al., PRD 94 (2016) 115026; Baudis et al., arXiv:1309.0825',
      '"""',
      'import numpy as np',
      'import matplotlib.pyplot as plt',
      '',
      'C_KM_S = 299792.458',
      `m_chi_GeV = ${mChi}`,
      `m_N_GeV = ${mN}`,
      `E_R_cur_keV = ${er}`,
      `delta_keV = ${delta}`,
      `v_esc_km_s = ${vEsc}`,
      `v_earth_km_s = ${vEarth}`,
      'v_max_km_s = v_esc_km_s + v_earth_km_s',
      '',
      'mu_GeV = (m_chi_GeV * m_N_GeV) / (m_chi_GeV + m_N_GeV)',
      'def v_min_km_s(E_R_keV):',
      '    E_R_GeV = np.asarray(E_R_keV) * 1e-6',
      '    delta_GeV = delta_keV * 1e-6',
      '    q_GeV = np.sqrt(2.0 * m_N_GeV * E_R_GeV)',
      '    return np.abs((m_N_GeV * E_R_GeV) / mu_GeV + delta_GeV) / q_GeV * C_KM_S',
      '',
      'E_grid = np.linspace(1.0, max(100.0, E_R_cur_keV * 1.5), 400)',
      'v_grid = v_min_km_s(E_grid)',
      'v_cur = float(v_min_km_s(E_R_cur_keV))',
      'print(f"mu = {mu_GeV:.4f} GeV, v_min({E_R_cur_keV} keV) = {v_cur:.2f} km/s (v_max = {v_max_km_s:.1f} km/s)")',
      '',
      'fig, ax = plt.subplots(figsize=(7, 4.2), dpi=160)',
      'ax.plot(E_grid, v_grid, lw=2.2, color="#29415d", label=r"$v_{\\min}(E_R)$")',
      'ax.axhline(v_max_km_s, ls="--", color="#b45309", label=fr"$v_{{\\max}} = {v_max_km_s:.0f}$ km/s")',
      'ax.fill_between(E_grid, v_grid, v_max_km_s, where=(v_grid <= v_max_km_s), alpha=0.18, color="#0ea5e9", label="Accessible window")',
      'ax.scatter([E_R_cur_keV], [v_cur], color="#dc2626", zorder=5, label=f"Current ({E_R_cur_keV} keV)")',
      'ax.set_xlabel(r"Nuclear Recoil Energy $E_R$ (keV)")',
      'ax.set_ylabel(r"Minimum DM Speed $v_{\\min}$ (km/s)")',
      'ax.set_ylim(0, max(v_max_km_s * 1.45, min(v_cur * 1.25, 2200)))',
      `ax.set_title("DM Recoil Kinematics (m_chi=${mChi} GeV, delta=${delta} keV)")`,
      'ax.legend(frameon=False)',
      'fig.tight_layout()',
      'fig.savefig("dm_recoil_vmin.png", dpi=180)',
      'fig.savefig("dm_recoil_vmin.svg")',
      'print("Saved dm_recoil_vmin.png and dm_recoil_vmin.svg")',
    ].join('\n')
  }

  if (mode === 'fopt-gw') {
    const T = Number(params.tempGeV ?? 150)
    const beta = Number(params.betaOverH ?? 100)
    const vw = Number(params.wallVelocity ?? params.vw ?? 0.9)
    const g = Number(params.gStar ?? 106.75)
    const peak = estimateFoptGwPeak({ tempGeV: T, betaOverH: beta, vw, gStar: g })
    const fSw = peak ? formatSci(peak.fSwHz) : '0'
    return [
      '#!/usr/bin/env python3',
      '"""',
      'Reproducible First-Order Phase Transition Sound-Wave GW Spectrum Template (BUAA HEP Hub)',
      'Ref: Caprini et al., JCAP 04 (2016) 001 [arXiv:1512.06239]; JCAP 03 (2020) 024',
      '"""',
      'import numpy as np',
      'import matplotlib.pyplot as plt',
      '',
      `T_star_GeV = ${T}`,
      `beta_over_H = ${beta}`,
      `v_w = ${vw}`,
      `g_star = ${g}`,
      '',
      'scale = (1.0 / v_w) * beta_over_H * (T_star_GeV / 100.0) * (g_star / 100.0) ** (1.0 / 6.0)',
      'f_sw_Hz = 1.9e-5 * scale',
      'f_turb_Hz = 2.7e-5 * scale',
      `print(f"f_sw = {f_sw_Hz:.4e} Hz (web check: ${fSw} Hz), f_turb = {f_turb_Hz:.4e} Hz")`,
      '',
      'f_grid = np.logspace(-10, 4, 600)',
      'r = f_grid / f_sw_Hz',
      'S_sw = (r ** 3) * (7.0 / (4.0 + 3.0 * r ** 2)) ** 3.5',
      '',
      'fig, ax = plt.subplots(figsize=(7.2, 4.3), dpi=160)',
      'bands = [("PTA", 1e-9, 1e-6, "#8b5cf6"), ("LISA/Taiji/TianQin", 1e-4, 1e-1, "#0ea5e9"), ("DECIGO", 1e-1, 10, "#10b981"), ("LIGO/ET", 10, 3e3, "#f59e0b")]',
      'for name, lo, hi, col in bands:',
      '    ax.axvspan(lo, hi, alpha=0.12, color=col, label=name)',
      'ax.loglog(f_grid, S_sw, lw=2.3, color="#29415d", label=r"Normalized $S_{\\rm sw}(f)$")',
      `ax.scatter([f_sw_Hz], [1.0], color="#dc2626", zorder=5, label="f_sw = ${fSw} Hz")`,
      'ax.set_xlim(1e-10, 1e4)',
      'ax.set_ylim(1e-6, 2.5)',
      'ax.set_xlabel("Frequency f (Hz)")',
      'ax.set_ylabel(r"Normalized Sound-Wave Shape $S_{\\rm sw}(f)$")',
      `ax.set_title("FOPT GW Spectral Template (T*=${T} GeV, beta/H*=${beta})")`,
      'ax.legend(ncol=2, fontsize=8, frameon=False)',
      'fig.tight_layout()',
      'fig.savefig("fopt_gw_template.png", dpi=180)',
      'fig.savefig("fopt_gw_template.svg")',
      'print("Saved fopt_gw_template.png and fopt_gw_template.svg")',
    ].join('\n')
  }

  if (mode === 'collider-za') {
    const sig = Number(params.signalFb ?? 0.8)
    const bkg = Number(params.backgroundFb ?? 12)
    const lumi = Number(params.luminosityFbInv ?? 300)
    const eff = Number(params.efficiency ?? 0.45)
    const syst = Number(params.bgSystPercent ?? 5)
    return [
      '#!/usr/bin/env python3',
      '"""',
      'Reproducible Collider Asimov Discovery Significance Script (BUAA HEP Hub)',
      'Ref: Cowan, Cranmer, Gross & Vitells, EPJC 71 (2011) 1554 [arXiv:1007.1727]',
      '"""',
      'import numpy as np',
      'import matplotlib.pyplot as plt',
      '',
      `sigma_S_fb = ${sig}`,
      `sigma_B_fb = ${bkg}`,
      `L_cur_fb_inv = ${lumi}`,
      `efficiency = ${eff}`,
      `delta_B_pct = ${syst}`,
      '',
      'def asimov_z(L_fb_inv, syst_pct):',
      '    S = sigma_S_fb * efficiency * L_fb_inv',
      '    B = sigma_B_fb * L_fb_inv',
      '    if syst_pct <= 0:',
      '        return np.sqrt(np.maximum(0.0, 2.0 * ((S + B) * np.log1p(S / B) - S)))',
      '    sigma_B2 = (syst_pct / 100.0 * B) ** 2',
      '    b_var = B + sigma_B2',
      '    t1 = (S + B) * np.log(((S + B) * b_var) / (B * B + (S + B) * sigma_B2))',
      '    t2 = (B * B / sigma_B2) * np.log1p((sigma_B2 * S) / (B * b_var))',
      '    return np.sqrt(np.maximum(0.0, 2.0 * (t1 - t2)))',
      '',
      'L_grid = np.linspace(10.0, max(3000.0, L_cur_fb_inv * 1.6), 300)',
      'Z_stat = asimov_z(L_grid, 0.0)',
      'Z_syst = asimov_z(L_grid, delta_B_pct)',
      'print(f"At L={L_cur_fb_inv} fb^-1: Z_stat={asimov_z(L_cur_fb_inv, 0.0):.3f} sigma, Z_syst={asimov_z(L_cur_fb_inv, delta_B_pct):.3f} sigma")',
      '',
      'fig, ax = plt.subplots(figsize=(7, 4.2), dpi=160)',
      'ax.plot(L_grid, Z_stat, ls="--", lw=1.6, color="#64748b", label=r"$Z_A$ (stat only)")',
      `ax.plot(L_grid, Z_syst, lw=2.3, color="#29415d", label="Z_A (delta_B = ${syst}%)")`,
      'for thr, col, lbl in [(2, "#0ea5e9", "2σ Exclusion"), (3, "#d97706", "3σ Evidence"), (5, "#dc2626", "5σ Discovery")]:',
      '    ax.axhline(thr, ls=":", lw=1.1, color=col, label=lbl)',
      'ax.scatter([L_cur_fb_inv], [asimov_z(L_cur_fb_inv, delta_B_pct)], color="#dc2626", zorder=5)',
      'ax.set_xlabel(r"Integrated Luminosity $\\mathcal{L}$ (fb$^{-1}$)")',
      'ax.set_ylabel(r"Asimov Significance $Z_A$ ($\\sigma$)")',
      'ax.set_title("Collider Sensitivity Scaling & Systematic Saturation")',
      'ax.legend(ncol=2, fontsize=8, frameon=False)',
      'fig.tight_layout()',
      'fig.savefig("collider_asimov_reach.png", dpi=180)',
      'fig.savefig("collider_asimov_reach.svg")',
      'print("Saved collider_asimov_reach.png and collider_asimov_reach.svg")',
    ].join('\n')
  }

  return ''
}
