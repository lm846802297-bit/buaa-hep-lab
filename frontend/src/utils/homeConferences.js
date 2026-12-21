export function deduplicateTalks(talks) {
  const result = []
  const seen = []
  for (const t of (talks || [])) {
    const isConference = t.event_type === 'conference' || (t.end_date && t.end_date !== t.date)
    const normTitle = (t.title || '').replace(/^[【\[](?:学术报告|通知|讲座|报告|天体物理中心)[\]】]\s*/i, '').replace(/[\s\W_]/g, '').toLowerCase()
    const normSpeaker = (t.speaker || '').replace(/[\s\W_]/g, '').toLowerCase()
    const isDup = seen.some(st => {
      if (st.date !== t.date) return false
      if (st.isConference !== isConference) return false
      if (normTitle && st.normTitle && (normTitle === st.normTitle || normTitle.includes(st.normTitle) || st.normTitle.includes(normTitle))) return true
      if (normSpeaker && st.normSpeaker && (normSpeaker === st.normSpeaker || (normSpeaker.length >= 2 && (normSpeaker.includes(st.normSpeaker) || st.normSpeaker.includes(normSpeaker))))) return true
      return false
    })
    if (!isDup) {
      seen.push({ date: t.date, isConference, normTitle, normSpeaker })
      result.push({
        ...t,
        type: isConference ? 'conference' : 'talk',
        is_conference: isConference
      })
    }
  }
  return result
}

export function getConferencePriorityInfo(conf, todayVal) {
  const candidates = []

  if (conf.abstract_deadline && conf.abstract_deadline >= todayVal) {
    candidates.push({
      date: conf.abstract_deadline,
      type: 'abstract',
      label: '摘要投递',
      badgeLabel: '摘要'
    })
  }

  const regDates = []
  if (conf.early_bird_deadline && conf.early_bird_deadline >= todayVal) {
    regDates.push({
      date: conf.early_bird_deadline,
      type: 'early_bird',
      label: '早鸟优惠',
      badgeLabel: '早鸟'
    })
  }
  if (conf.registration_deadline && conf.registration_deadline >= todayVal) {
    regDates.push({
      date: conf.registration_deadline,
      type: 'registration',
      label: '注册报名',
      badgeLabel: '报名'
    })
  }
  if (regDates.length > 0) {
    regDates.sort((a, b) => a.date.localeCompare(b.date))
    candidates.push(regDates[0])
  }

  if (conf.date && conf.date >= todayVal) {
    candidates.push({
      date: conf.date,
      type: 'start',
      label: '会议开幕',
      badgeLabel: '开幕'
    })
  } else if ((conf.end_date || conf.date) && (conf.end_date || conf.date) >= todayVal) {
    candidates.push({
      date: conf.end_date || conf.date,
      type: 'ongoing',
      label: '进行中',
      badgeLabel: '进行中'
    })
  }

  if (candidates.length === 0) return null

  candidates.sort((a, b) => a.date.localeCompare(b.date))
  const earliest = candidates[0]

  return {
    priorityDate: earliest.date,
    priorityType: earliest.type,
    priorityLabel: earliest.label,
    badgeLabel: earliest.badgeLabel
  }
}

export function computeUpcomingConferences(dedupedTalks, todayVal) {
  const list = []
  for (const t of (dedupedTalks || [])) {
    const isConf = t.event_type === 'conference' || (t.end_date && t.end_date !== t.date)
    if (!isConf) continue
    const priorityInfo = getConferencePriorityInfo(t, todayVal)
    if (!priorityInfo) continue
    list.push({ ...t, _priority: priorityInfo })
  }
  list.sort((a, b) => {
    const pComp = a._priority.priorityDate.localeCompare(b._priority.priorityDate)
    if (pComp !== 0) return pComp
    const dComp = (a.date || '').localeCompare(b.date || '')
    if (dComp !== 0) return dComp
    return a.id - b.id
  })
  return list
}

export function formatHomeConfDateValue(conf, todayVal) {
  if (!conf?.date) return ''
  const todayYear = String(todayVal || '').slice(0, 4)
  const start = conf.date
  const end = conf.end_date || conf.date
  const [sy, sm, sd] = start.split('-')
  const [ey, em, ed] = end.split('-')
  const yearPrefix = sy !== todayYear ? `'${sy.slice(2)}.` : ''
  if (start === end) return `${yearPrefix}${sm}.${sd}`
  if (sy === ey && sm === em) return `${yearPrefix}${sm}.${sd} - ${ed}`
  return `${yearPrefix}${sm}.${sd} - ${em}.${ed}`
}

export function getHomeConfDeadlineBadgeValue(conf, todayVal) {
  const priority = conf._priority || getConferencePriorityInfo(conf, todayVal)
  if (!priority) return null

  const targetDate = priority.priorityDate
  const [y1, m1, d1] = targetDate.split('-').map(Number)
  const [y2, m2, d2] = todayVal.split('-').map(Number)
  const diff = Math.round((Date.UTC(y1, m1 - 1, d1) - Date.UTC(y2, m2 - 1, d2)) / (1000 * 60 * 60 * 24))

  if (priority.priorityType === 'abstract' || priority.priorityType === 'early_bird' || priority.priorityType === 'registration') {
    const prefix = priority.badgeLabel
    if (diff <= 7) {
      return {
        text: diff === 0 ? `${prefix}今天截止` : diff === 1 ? `${prefix}明天截止` : `${prefix}仅剩 ${diff} 天`,
        isUrgent: true
      }
    }
    const shortDate = `${targetDate.slice(5, 7)}.${targetDate.slice(8, 10)}`
    return {
      text: `${prefix} ${shortDate} 截止`,
      isUrgent: false
    }
  }

  if (priority.priorityType === 'start') {
    if (diff <= 7) {
      return {
        text: diff === 0 ? '今天开幕' : diff === 1 ? '明天开幕' : `${diff} 天后开幕`,
        isUrgent: true
      }
    }
  } else if (priority.priorityType === 'ongoing') {
    return {
      text: '正在举行',
      isUrgent: true
    }
  }

  return null
}
