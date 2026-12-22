// Pure client-side academic search across verified public portal content.
// Imports only from ../content/* to satisfy LAYER-001 and CONTENT-001 boundaries.

import { directions, publications, publicPeople, publicResources } from '../content/lab'
import { hepEvents } from '../content/hepEvents'
import { localizeHepEventEn } from '../content/hepEventsEn'
import {
  directionTranslationsEn,
  peopleTranslationsEn,
  resourceCategoryLabelsEn,
  resourceDescriptionsEn,
} from '../content/publicI18n'
import { researchTopicBenchmarks } from '../content/researchTopicBenchmarks'
import { researchProjectTracks } from '../content/researchProjectGuide'

const EVENT_TYPE_BADGES = {
  zh: {
    conference: '会议',
    workshop: '研讨会',
    school: '学校',
    talk: '报告',
  },
  en: {
    conference: 'CONFERENCE',
    workshop: 'WORKSHOP',
    school: 'SCHOOL',
    talk: 'TALK',
  },
}

function normalizeText(value) {
  return String(value || '').trim().toLowerCase()
}

function normalizeQuery(value) {
  return normalizeText(value).replace(/\barxiv:/g, '')
}

const corpusCache = new Map()
const preparedIndexCache = new Map()

export function buildPublicSearchCorpus(locale = 'zh') {
  const key = locale === 'en' ? 'en' : 'zh'
  if (corpusCache.has(key)) return corpusCache.get(key)

  const isEn = key === 'en'
  const items = []

  for (const d of directions) {
    const en = directionTranslationsEn[d.id] || {}
    items.push({
      id: `direction:${d.id}`,
      group: 'direction',
      title: isEn ? (en.title || d.title) : d.title,
      subtitle: isEn ? (en.question || d.en) : d.en,
      snippet: isEn ? (en.text || d.text) : d.text,
      to: `/research/${d.id}`,
      external: false,
      badge: `${d.number} · ${d.symbol}`,
      keywords: [
        d.id, d.title, d.en, d.text, d.question, d.methods, d.probes,
        ...(d.tags || []),
        en.title, en.text, en.question, ...(en.tags || []),
      ].filter(Boolean).join(' '),
    })
  }

  for (const paper of publications) {
    items.push({
      id: `publication:${paper.id}`,
      group: 'publication',
      title: paper.title,
      subtitle: `${paper.authors.join(', ')} · arXiv:${paper.id}`,
      snippet: isEn ? (paper.summaryEn || paper.journal || 'Preprint') : (paper.summary || paper.journal || '预印本'),
      to: `/publications?q=${encodeURIComponent(paper.id)}`,
      externalUrl: paper.source_url,
      external: false,
      badge: paper.year,
      paper,
      keywords: [
        paper.id, paper.title, paper.citation_title, paper.year,
        paper.journal, paper.doi, paper.summary, paper.summaryEn, paper.inspire_url, paper.tag,
        ...(paper.authors || []), ...(paper.tags || []), ...(paper.categories || []),
      ].filter(Boolean).join(' '),
    })
  }

  for (const person of publicPeople.filter(p => p.visibility === 'public')) {
    const en = peopleTranslationsEn[person.id] || {}
    items.push({
      id: `person:${person.id}`,
      group: 'person',
      title: isEn ? `${person.english} (${person.name})` : `${person.name} / ${person.english}`,
      subtitle: isEn ? `${en.title || person.title} · ${en.institution || person.institution}` : `${person.title} · ${person.institution}`,
      snippet: isEn ? (en.intro || person.intro) : person.intro,
      to: '/people',
      external: false,
      badge: isEn ? (en.groupRole || person.groupRole) : person.groupRole,
      keywords: [
        person.name, person.english, person.institution, person.title, person.field, person.intro,
        person.orcid, person.inspire_url,
        ...(person.topics || []),
        en.institution, en.title, en.field, en.intro, ...(en.topics || []),
      ].filter(Boolean).join(' '),
    })
  }

  for (const resource of publicResources) {
    const enCat = resourceCategoryLabelsEn[resource.category] || resource.category
    items.push({
      id: `resource:${resource.id}`,
      group: 'resource',
      title: resource.name,
      subtitle: resource.url,
      snippet: isEn ? (resourceDescriptionsEn[resource.id] || resource.description) : resource.description,
      to: resource.url,
      external: true,
      badge: isEn ? enCat : resource.category,
      keywords: [
        resource.id, resource.name, resource.category, enCat, resource.description,
        resourceDescriptionsEn[resource.id],
      ].filter(Boolean).join(' '),
    })
  }

  for (const ev of hepEvents) {
    const enEv = localizeHepEventEn(ev)
    const displayEv = isEn ? enEv : ev
    const typeBadges = isEn ? EVENT_TYPE_BADGES.en : EVENT_TYPE_BADGES.zh
    items.push({
      id: `event:${ev.id}`,
      group: 'event',
      title: displayEv.name,
      subtitle: `${ev.start}${ev.end && ev.end !== ev.start ? ` – ${ev.end}` : ''} · ${displayEv.city}`,
      snippet: (displayEv.topics || []).join(' · '),
      to: `/events?q=${encodeURIComponent(displayEv.name)}`,
      externalUrl: ev.url,
      external: false,
      badge: typeBadges[ev.type] || ev.type,
      keywords: [
        ev.id, ev.name, ev.city, ev.type, ev.region, ev.speaker, ev.start,
        ...(ev.topics || []),
        enEv.name, enEv.city, enEv.speaker,
        ...(enEv.topics || []),
      ].filter(Boolean).join(' '),
    })
  }

  for (const [topicId, bench] of Object.entries(researchTopicBenchmarks)) {
    const dir = directions.find(d => d.id === topicId)
    const dirEn = directionTranslationsEn[topicId] || {}
    const topicLabel = dir ? (isEn ? (dirEn.title || dir.title) : dir.title) : topicId
    for (const exp of bench.experiments || []) {
      const expTitleEn = exp.nameEn || String(exp.name || '').replace(/\s*[（(][^()（）]*[\u4e00-\u9fff][^()（）]*[）)]/g, '').trim()
      items.push({
        id: `facility:${topicId}:${exp.name}`,
        group: 'facility',
        title: isEn ? expTitleEn : exp.name,
        subtitle: `${topicLabel} · ${isEn ? exp.locationEn : exp.locationZh}`,
        snippet: isEn ? `${exp.mediumEn} — ${exp.channelEn}` : `${exp.mediumZh} — ${exp.channelZh}`,
        to: `/research/${topicId}#topic-experiments`,
        external: false,
        badge: isEn ? 'FACILITY' : '实验装置',
        keywords: [
          topicId, exp.name, exp.nameEn, exp.locationZh, exp.locationEn,
          exp.mediumZh, exp.mediumEn, exp.channelZh, exp.channelEn,
          exp.regimeZh, exp.regimeEn,
        ].filter(Boolean).join(' '),
      })
    }
    for (const term of bench.glossary || []) {
      items.push({
        id: `glossary:${topicId}:${term.termEn}`,
        group: 'glossary',
        title: isEn ? `${term.termEn} (${term.symbol})` : `${term.termZh} / ${term.termEn}`,
        subtitle: `${topicLabel} · ${term.symbol}`,
        snippet: isEn ? term.defEn : term.defZh,
        to: `/research/${topicId}#topic-glossary`,
        external: false,
        badge: isEn ? 'TERM' : '术语',
        keywords: [
          topicId, term.termZh, term.termEn, term.symbol, term.defZh, term.defEn,
        ].filter(Boolean).join(' '),
      })
    }
  }

  for (const track of researchProjectTracks) {
    const stageKeywords = (track.stages || []).flatMap(s => [s.titleZh, s.titleEn, s.goalZh, s.goalEn])
    items.push({
      id: `guide:${track.id}`,
      group: 'guide',
      title: isEn ? track.titleEn : track.titleZh,
      subtitle: `/guide?track=${track.id} · ${isEn ? track.durationEn : track.durationZh}`,
      snippet: isEn ? track.summaryEn : track.summaryZh,
      to: `/guide?track=${track.id}`,
      external: false,
      badge: `TRACK ${track.code}`,
      keywords: [
        'guide', 'track', 'project', 'sandbox', '科研导航', '实战路线',
        track.id, track.code, track.directionId, track.sandboxType, track.toolTab,
        track.titleZh, track.titleEn, track.badgeZh, track.badgeEn,
        track.summaryZh, track.summaryEn, track.outcomeZh, track.outcomeEn,
        ...stageKeywords,
      ].filter(Boolean).join(' '),
    })
  }

  items.push(
    {
      id: 'page:project-guide',
      group: 'page',
      title: isEn ? 'Guided HEP Research Project Navigator (5 Tracks · 6 Stages)' : '科研项目研究导航教学（5 条高能唯象实战路线 · 6 阶段沙盒）',
      subtitle: '/guide',
      snippet: isEn
        ? 'Complete an end-to-end HEP phenomenology project across all 5 group directions (Dark Matter, Collider LLP, FOPT GW, CEνNS & Light Mediators, Axion/ULDM Precision) with live sandbox plots, group anchor citations, and Markdown dossier export.'
        : '完整覆盖课题组五个方向（暗物质探测、对撞机 LLP、一阶相变引力波、CEνNS 相干中微子散射、轴子/超轻暗物质精密测量）：分阶段勾选、嵌入式离线计算校验、组内锚点文献速引与一键导出 Markdown 研究档案。',
      to: '/guide',
      external: false,
      badge: 'GUIDE',
      keywords: 'guide project tutorial research workflow sandbox dark matter collider llp phase transition gw cevns neutrino axion uldm haloscope markdown dossier 科研 项目 导航 教学 实战 路线 沙盒 报告 中微子 轴子',
    },
    {
      id: 'page:hep-calculator',
      group: 'page',
      title: isEn ? 'HEP Natural Units, LLP cτ & arXiv BibTeX Calculator' : '高能物理自然单位、LLP 衰变长度与 arXiv BibTeX 计算器',
      subtitle: '/tools#hep-calculator',
      snippet: isEn
        ? 'Offline CODATA/PDG converter for energy/length/temperature, decay width Γ → τ & cτ, cross-sections, and arXiv BibTeX stubs.'
        : '内置 CODATA/PDG 常数的离线换算器：能标/波长/温度、衰变宽度 Γ → 寿命 τ 与 cτ、散射截面与 arXiv BibTeX 速查。',
      to: '/tools#hep-calculator',
      external: false,
      badge: 'CALC',
      keywords: 'calculator unit converter natural units gev mev tev ev fm pb fb barn llp ctau decay width lifetime bibtex arxiv 换算 计算器 自然单位 衰变 寿命 截面',
    },
    {
      id: 'page:kinematics-calculator',
      group: 'page',
      title: isEn ? 'Two-Body Decay Kinematics & Inelastic DM Recoil (v_min) Calculator' : '两体衰变运动学与非弹性暗物质核反冲（v_min）计算器',
      subtitle: '/tools?tab=kinematics#hep-calculator',
      snippet: isEn
        ? 'Compute exact Källén CM momentum p*, LLP lab decay length βγcτ, and elastic/inelastic dark-matter v_min on Xe/Ar/Ge/Si targets.'
        : '计算精确 Källén 质心系动量 p*、长寿命粒子实验室衰变长度 βγcτ，以及氙/氩/锗/硅靶核上的弹性与非弹性暗物质最小速度 v_min。',
      to: '/tools?tab=kinematics#hep-calculator',
      external: false,
      badge: 'KIN',
      keywords: 'kinematics two body decay kallen llp dark matter inelastic recoil vmin xenon argon germanium escape velocity 运动学 衰变 暗物质 非弹性 反冲 最小速度 逃逸速度',
    },
    {
      id: 'page:gw-calculator',
      group: 'page',
      title: isEn ? 'FOPT Gravitational Wave Peak Frequency Calculator' : '一阶相变引力波峰频估算器（LISA / 太极 / 天琴 / PTA）',
      subtitle: '/tools?tab=gw#hep-calculator',
      snippet: isEn
        ? 'Estimate sound-wave (f_sw) and turbulence (f_turb) GW peak frequencies from T*, β/H*, vw, and g* with detector band matching.'
        : '基于 Caprini et al. LISA 基准公式，输入 T*、β/H*、vw、g* 估算声波与湍流引力波峰频并自动匹配探测频段。',
      to: '/tools?tab=gw#hep-calculator',
      external: false,
      badge: 'GW',
      keywords: 'gravitational wave fopt phase transition peak frequency lisa taiji tianqin decigo pta nanograv cpta ewpt caprini 引力波 相变 峰频 空间干涉仪 脉冲星',
    },
    {
      id: 'page:collider-calculator',
      group: 'page',
      title: isEn ? 'Collider Event Yield & Asimov Significance (Z_A) Calculator' : '对撞机事例产额与 Asimov 显著性（Z_A）计算器',
      subtitle: '/tools?tab=collider#hep-calculator',
      snippet: isEn
        ? 'Compute expected S/B yields and exact Cowan–Cranmer–Gross–Vitells Asimov discovery significance with background systematics.'
        : '基于 Cowan–Cranmer–Gross–Vitells 精确计数统计公式，计算 LHC / HL-LHC / CEPC 信号本底产额与含系统误差显著性 Z_A。',
      to: '/tools?tab=collider#hep-calculator',
      external: false,
      badge: 'Z_A',
      keywords: 'collider significance asimov cowan lhc hl-lhc cepc fcc luminosity cross section systematic sigma discovery 对撞机 显著性 亮度 截面 系统误差 发现阈值',
    },
    {
      id: 'page:cevns-calculator',
      group: 'page',
      title: isEn ? 'CEνNS Nuclear Recoil & Light Z′ Mediator Calculator' : 'CEνNS 相干中微子散射与轻 Z′ 媒介计算器',
      subtitle: '/tools?tab=cevns#hep-calculator',
      snippet: isEn
        ? 'Compute Freedman SM CEνNS differential recoil spectrum with Helm nuclear form factor and light vector Z′ enhancement on Xe/Ar/CsI/Ge.'
        : '计算液氙/液氩/碘化铯/锗靶上的标准模型 CEνNS 微分截面谱（含 Helm 核形状因子）与轻矢量媒介 Z′ 增强，支持导出 SVG 与 Python 脚本。',
      to: '/tools?tab=cevns#hep-calculator',
      external: false,
      badge: 'CEνNS',
      keywords: 'cevns coherent elastic neutrino nucleus scattering helm form factor relics coherent reactor solar zprime mediator xenon argon germanium 中微子 相干散射 形状因子 反应堆 液氙 媒介',
    },
    {
      id: 'page:axion-calculator',
      group: 'page',
      title: isEn ? 'Axion / Ultralight DM Coherence & Haloscope Power Calculator' : '轴子 / 超轻暗物质相干尺度与微波腔 Haloscope 计算器',
      subtitle: '/tools?tab=axion#hep-calculator',
      snippet: isEn
        ? 'Compute axion Compton frequency, de Broglie wavelength, coherence time, KSVZ/DFSZ photon coupling, and Sikivie haloscope signal power.'
        : '计算轴子/超轻暗物质康普顿频率、德布罗意波长、相干时间、KSVZ/DFSZ 光子耦合与 Sikivie 谐振腔信号功率，绘制多波段探测图谱。',
      to: '/tools?tab=axion#hep-calculator',
      external: false,
      badge: 'AXION',
      keywords: 'axion alp ultralight dark matter ksvz dfsz sikivie haloscope admx haystac cavity compton frequency de broglie coherence time 轴子 超轻暗物质 谐振腔 相干时间 光子耦合',
    },
    {
      id: 'page:tools',
      group: 'page',
      title: isEn ? 'HEP Toolkits & Reproducibility Checklist' : '高能物理工具与可复现研究清单',
      subtitle: '/tools',
      snippet: isEn
        ? 'Curated HEP databases, simulation frameworks, offline calculator, and an 8-item reproducibility checklist.'
        : '高能物理常用数据库、计算框架、离线物理计算器与 8 项科研计算可复现检查清单。',
      to: '/tools',
      external: false,
      badge: 'TOOLS',
      keywords: 'tools toolkit madgraph feyncalc root hepdata pdg checklist reproducible 工具 清单 复现',
    },
    {
      id: 'page:join',
      group: 'page',
      title: isEn ? 'Join Us & Academic Exchange' : '加入我们与学术交流指南',
      subtitle: '/join',
      snippet: isEn
        ? 'Preparation tracks for undergraduates, MSc/PhD applicants, and visiting scholars.'
        : '面向本科生科研训练、硕博申请及访问交流的阅读路线与官方联系渠道。',
      to: '/join',
      external: false,
      badge: 'JOIN',
      keywords: 'join us prospective students phd master undergraduate visiting collaboration 加入 招生 推免 交流 合作',
    },
  )

  corpusCache.set(key, items)
  return items
}

function getPreparedIndex(locale = 'zh') {
  const key = locale === 'en' ? 'en' : 'zh'
  if (preparedIndexCache.has(key)) return preparedIndexCache.get(key)
  const prepared = buildPublicSearchCorpus(key).map(item => ({
    item,
    idSuffix: normalizeText(item.id.includes(':') ? item.id.slice(item.id.indexOf(':') + 1) : item.id),
    titleNorm: normalizeText(item.title),
    haystack: normalizeText(`${item.title} ${item.subtitle} ${item.snippet} ${item.keywords}`),
  }))
  preparedIndexCache.set(key, prepared)
  return prepared
}

export function splitSearchHighlights(text, query) {
  const source = String(text ?? '')
  const trimmed = normalizeQuery(query)
  if (!source || !trimmed) return [{ text: source, match: false }]
  const tokens = [...new Set(trimmed.split(/\s+/).filter(t => t.length > 0))]
    .sort((a, b) => b.length - a.length)
  if (!tokens.length) return [{ text: source, match: false }]
  const escaped = tokens.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const re = new RegExp(`(${escaped.join('|')})`, 'gi')
  const parts = source.split(re).filter(Boolean)
  const lowerSet = new Set(tokens.map(t => t.toLowerCase()))
  return parts.map(part => ({
    text: part,
    match: lowerSet.has(part.toLowerCase()),
  }))
}

export function searchPublicCorpus(query, { locale = 'zh', limit = 18, groups = null } = {}) {
  const trimmed = normalizeQuery(query)
  const prepared = getPreparedIndex(locale)
  const allowedGroups = Array.isArray(groups) && groups.length ? new Set(groups) : null
  if (!trimmed) {
    if (allowedGroups) {
      return prepared.filter(entry => allowedGroups.has(entry.item.group)).slice(0, limit).map(entry => entry.item)
    }
    return prepared.filter(entry => entry.item.group === 'direction').slice(0, 5).map(entry => entry.item)
  }

  const tokens = trimmed.split(/\s+/).filter(Boolean)
  const scored = []

  for (const entry of prepared) {
    if (allowedGroups && !allowedGroups.has(entry.item.group)) continue
    if (!tokens.every(token => entry.haystack.includes(token))) continue

    let score = 0
    if (entry.idSuffix === trimmed) score += 20
    if (entry.titleNorm.includes(trimmed)) score += 10
    for (const token of tokens) {
      if (entry.titleNorm.includes(token)) score += 4
      else score += 1
    }
    if (entry.item.group === 'direction') score += 2
    if (entry.item.group === 'publication') score += 1.5
    scored.push({ item: entry.item, score })
  }

  scored.sort((a, b) => b.score - a.score)
  return scored.slice(0, limit).map(entry => entry.item)
}
export function countPublicSearchByGroups(query, { locale = 'zh' } = {}) {
  const trimmed = normalizeQuery(query)
  const prepared = getPreparedIndex(locale)
  const byGroup = {}
  if (!trimmed) {
    for (const entry of prepared) {
      const g = entry.item.group
      byGroup[g] = (byGroup[g] || 0) + 1
    }
    return { total: prepared.length, byGroup }
  }
  const tokens = trimmed.split(/\s+/).filter(Boolean)
  let total = 0
  for (const entry of prepared) {
    if (!tokens.every(token => entry.haystack.includes(token))) continue
    const g = entry.item.group
    byGroup[g] = (byGroup[g] || 0) + 1
    total += 1
  }
  return { total, byGroup }
}
