// Pure progress & Markdown research-dossier exporter for the Guided Research Project Navigator.
// Zero Vue or browser dependencies so it is 100% SSR- and unit-test-safe.

import { reproductionChecklist } from '../content/learning'

export const GUIDE_STORAGE_KEY = 'buaa_hep_project_guide_v1'
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])
const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/g

function cleanSingleLine(val, maxLen) {
  return String(val ?? '').replace(CONTROL_CHAR_RE, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen)
}

function isSafeHttpUrl(url) {
  if (typeof url !== 'string' || /[\u0000-\u001f\u007f]/.test(url)) return false
  try {
    const parsed = new URL(url.trim())
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

const CHECKLIST_EN = [
  'Research question, model definition, field content, and parameter normalizations',
  'Assumptions, approximations, perturbative order, and validity energy scale',
  'Code version or git commit, software stack, and dependency versions',
  'Input parameters, dataset DOI/version, license, and retrieval date',
  'Execution commands, random seeds (where applicable), and compute requirements',
  'Expected outputs, physical units, numerical tolerances, and execution logs',
  'Independent analytic limits or cross-check evidence from a second implementation',
  'Unfinished checks, known caveats, maintainer, and revision history',
]

export function normalizeGuideState(raw) {
  const safe = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  const checkedByTrack = {}
  const notesByTrack = {}
  const metaByTrack = {}

  if (safe.checkedByTrack && typeof safe.checkedByTrack === 'object' && !Array.isArray(safe.checkedByTrack)) {
    for (const [k, list] of Object.entries(safe.checkedByTrack)) {
      if (FORBIDDEN_KEYS.has(k)) continue
      if (Array.isArray(list)) {
        checkedByTrack[k] = [...new Set(list.filter(x => typeof x === 'string' && x.trim().length > 0))]
      }
    }
  }
  if (safe.notesByTrack && typeof safe.notesByTrack === 'object' && !Array.isArray(safe.notesByTrack)) {
    for (const [k, obj] of Object.entries(safe.notesByTrack)) {
      if (FORBIDDEN_KEYS.has(k)) continue
      if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
        notesByTrack[k] = Object.fromEntries(
          Object.entries(obj)
            .filter(([sk, sv]) => !FORBIDDEN_KEYS.has(sk) && typeof sk === 'string' && typeof sv === 'string')
            .map(([sk, sv]) => [sk, sv.slice(0, 8000)])
        )
      }
    }
  }
  if (safe.metaByTrack && typeof safe.metaByTrack === 'object' && !Array.isArray(safe.metaByTrack)) {
    for (const [k, obj] of Object.entries(safe.metaByTrack)) {
      if (FORBIDDEN_KEYS.has(k)) continue
      if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
        metaByTrack[k] = {
          projectTitle: typeof obj.projectTitle === 'string' ? cleanSingleLine(obj.projectTitle, 160) : '',
          researcherName: typeof obj.researcherName === 'string' ? cleanSingleLine(obj.researcherName, 80) : '',
        }
      }
    }
  }

  return { checkedByTrack, notesByTrack, metaByTrack }
}

export function computeGuideProgress(track, checkedTaskIds = []) {
  if (!track || !Array.isArray(track.stages)) {
    return { completed: 0, total: 0, percent: 0, stageStats: [] }
  }
  const checkedSet = new Set(Array.isArray(checkedTaskIds) ? checkedTaskIds : [])
  let completed = 0
  let total = 0
  const stageStats = track.stages.map(stage => {
    const stageTasks = Array.isArray(stage.tasks) ? stage.tasks : []
    const stageDone = stageTasks.filter(t => checkedSet.has(t.id)).length
    completed += stageDone
    total += stageTasks.length
    return {
      id: stage.id,
      number: stage.number,
      completed: stageDone,
      total: stageTasks.length,
      isComplete: stageTasks.length > 0 && stageDone === stageTasks.length,
    }
  })
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0
  return { completed, total, percent, stageStats }
}

export function buildProjectReportMarkdown({
  track,
  checkedTaskIds = [],
  stageNotes = {},
  projectTitle = '',
  researcherName = '',
  locale = 'zh',
  generatedDate = new Date().toISOString().slice(0, 10),
}) {
  if (!track || !Array.isArray(track.stages)) return ''
  const isEn = locale === 'en'
  const checkedSet = new Set(Array.isArray(checkedTaskIds) ? checkedTaskIds : [])
  const progress = computeGuideProgress(track, checkedTaskIds)
  const title = cleanSingleLine(projectTitle, 160) || (isEn ? track.titleEn : track.titleZh)
  const author = cleanSingleLine(researcherName, 80) || (isEn ? 'Unassigned Researcher' : '待填写研究者姓名')
  const safeDate = cleanSingleLine(generatedDate, 32)

  const lines = [
    `# ${title}`,
    '',
    isEn
      ? `> Generated via Beyond Gravity · BUAA HEP Research Project Navigator (\`/guide?track=${track.id}\`)`
      : `> 由「引力之外 · 北航粒子物理研究组」科研项目研究导航教学（\`/guide?track=${track.id}\`）生成`,
    '',
    isEn ? '## Project Metadata' : '## 项目基本信息',
    `- **${isEn ? 'Track' : '实战路线'}**: ${isEn ? track.titleEn : track.titleZh} (${track.code})`,
    `- **${isEn ? 'Researcher' : '研究者'}**: ${author}`,
    `- **${isEn ? 'Date' : '导出日期'}**: ${safeDate}`,
    `- **${isEn ? 'Completion' : '完成进度'}**: ${progress.completed} / ${progress.total} (${progress.percent}%)`,
    `- **${isEn ? 'Target Deliverable' : '目标产出'}**: ${isEn ? track.deliverableEn : track.deliverableZh}`,
    '',
  ]

  for (const stage of track.stages) {
    lines.push(`## ${stage.number}. ${isEn ? stage.titleEn : stage.titleZh}`)
    lines.push('')
    lines.push(`**${isEn ? 'Objective' : '阶段目标'}**: ${isEn ? stage.goalEn : stage.goalZh}`)
    lines.push('')
    for (const task of stage.tasks || []) {
      const mark = checkedSet.has(task.id) ? 'x' : ' '
      lines.push(`- [${mark}] ${isEn ? task.en : task.zh}`)
    }
    const rawNote = stageNotes && Object.prototype.hasOwnProperty.call(stageNotes, stage.id) ? stageNotes[stage.id] : ''
    const note = typeof rawNote === 'string' ? rawNote.trim() : ''
    lines.push('')
    lines.push(`### ${isEn ? 'Research Notes & Verified Benchmarks' : '阶段研究笔记与数值检验记录'}`)
    lines.push(note || (isEn ? '_No notes recorded yet._' : '_暂未填写本阶段研究笔记。_'))
    lines.push('')
  }

  lines.push(isEn ? '## 8-Point HEP Phenomenology Reproducibility Checklist' : '## 高能物理唯象研究 8 项可复现检查清单')
  lines.push('')
  const checklist = isEn ? CHECKLIST_EN : reproductionChecklist
  for (const item of checklist) {
    lines.push(`- [ ] ${item}`)
  }

  const externalRefs = []
  const seenUrls = new Set()
  for (const stage of track.stages) {
    for (const link of stage.links || []) {
      if (isSafeHttpUrl(link?.href) && !seenUrls.has(link.href.trim())) {
        seenUrls.add(link.href.trim())
        externalRefs.push(`- ${isEn ? link.labelEn : link.labelZh}: ${link.href.trim()}`)
      }
    }
  }
  if (externalRefs.length) {
    lines.push('')
    lines.push(isEn ? '## Primary References & Databases' : '## 权威参考与原始数据库')
    lines.push('')
    lines.push(...externalRefs)
  }

  lines.push('')
  return lines.join('\n')
}
