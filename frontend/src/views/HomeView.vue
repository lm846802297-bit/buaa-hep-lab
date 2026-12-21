<script setup>
import { computed, effectScope, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch, watchEffect, defineAsyncComponent } from 'vue'
import { useRouter } from 'vue-router'
import AppIcon from '../components/AppIcon.vue'
import SilentLizardButton from '../components/SilentLizardButton.vue'

import { arxivApi, libraryApi, mailboxApi, resourceApi, seminarApi, talkApi } from '../api/client'
import { refreshArxivUnread, getCachedArxivUnread, markArxivFeedViewed, ARXIV_UNREAD_EVENT } from '../utils/arxivUnread'
import { addDays, monday, nextSeminar, shanghaiToday, sortSeminars, DEMO_FROZEN_TIME_MS } from '../utils/scheduleCore'
import { isMidAutumnFestival } from '../utils/midAutumn'
import { isNationalDayHoliday } from '../utils/nationalDay'
import { currentBgType, currentColorScheme, currentGlassStyle } from '../composables/themeRuntime'
const HomeWidgetRenderer = defineAsyncComponent(() => import('../components/widgets/HomeWidgetRenderer.vue'))
const HomeWidgetAddDrawer = defineAsyncComponent(() => import('../components/HomeWidgetAddDrawer.vue'))
const HomeBentoSlot1 = defineAsyncComponent(() => import('../components/HomeBentoSlot1.vue'))
const HomeBentoDragOverlay = defineAsyncComponent(() => import('../components/HomeBentoDragOverlay.vue'))
const HomeFrontierSection = defineAsyncComponent(() => import('../components/HomeFrontierSection.vue'))
const HomeWeekSection = defineAsyncComponent(() => import('../components/HomeWeekSection.vue'))
const HomeClassicRightCards = defineAsyncComponent(() => import('../components/HomeClassicRightCards.vue'))
const HomeEditModeBarActions = defineAsyncComponent(() => import('../components/HomeEditModeBarActions.vue'))
const PersonalAgenda = defineAsyncComponent(() => import('../components/PersonalAgenda.vue'))
const SeminarReminders = defineAsyncComponent(() => import('../components/SeminarReminders.vue'))
const NoticeMarquee = defineAsyncComponent(() => import('../components/NoticeMarquee.vue'))
import { useHomeGridState } from '../composables/homeGridState'
import { useSiteConfig } from '../composables/useSiteConfig'
import { isDemoMode } from '../mock/isDemo'

const router = useRouter()
const { siteConfig } = useSiteConfig()
const isMidAutumn = computed(() => isMidAutumnFestival())
const isNationalDay = computed(() => isNationalDayHoliday())
const holidayLookup = ref(null)
const homeConferencesMod = ref(null)
function getHoliday(dateStr) {
  return holidayLookup.value ? holidayLookup.value(dateStr) : ''
}
const weatherLocation = computed(() => siteConfig.institution ? siteConfig.institution : '学术园区')
const today = ref(shanghaiToday()), focus = ref(today.value), now = ref(isDemoMode() ? DEMO_FROZEN_TIME_MS : Date.now())
const forecastDashboardRef = ref(null)
const forecastRightRef = ref(null)
const liquidGlassActive = ref(false)
let liquidGlassInstance = null
let liquidGlassModulePromise = null
let liquidGlassGen = 0

function loadLiquidGlassModule() {
  if (!liquidGlassModulePromise) {
    liquidGlassModulePromise = import('../libs/liquidglass')
  }
  return liquidGlassModulePromise
}

function destroyLiquidGlass() {
  liquidGlassGen += 1
  if (liquidGlassInstance) {
    try { liquidGlassInstance.destroy() } catch (e) {}
    liquidGlassInstance = null
  }
  liquidGlassActive.value = false
}

function createLazyWeekDrag(options) {
  const containerRef = ref(null)
  const trackRef = ref(null)
  const isDragging = ref(false)
  const dragOffset = ref(0)
  const dragDirection = ref(null)
  const isThresholdMet = ref(false)
  const trackStyle = ref({})

  let realInst = null
  let loadPromise = null
  let dragScope = null
  let disposed = false

  function ensureLoaded() {
    if (disposed) return Promise.resolve(null)
    if (realInst) return Promise.resolve(realInst)
    if (!loadPromise) {
      loadPromise = import('../composables/useWeekDrag')
        .then(({ useWeekDrag }) => {
          if (disposed) return null
          dragScope = effectScope(true)
          realInst = dragScope.run(() => {
            const inst = useWeekDrag(options)
            watchEffect(() => { inst.containerRef.value = containerRef.value })
            watchEffect(() => { inst.trackRef.value = trackRef.value })
            watchEffect(() => {
              isDragging.value = inst.isDragging.value
              dragOffset.value = inst.dragOffset.value
              dragDirection.value = inst.dragDirection.value
              isThresholdMet.value = inst.isThresholdMet.value
              trackStyle.value = inst.trackStyle.value
            })
            return inst
          })
          return realInst
        })
        .catch(() => {
          loadPromise = null
          return null
        })
    }
    return loadPromise
  }

  function onPointerDown(e) {
    if (realInst) {
      realInst.onPointerDown(e)
      return
    }
    if (typeof window === 'undefined') return
    let releasedBeforeLoad = false
    const markReleased = () => { releasedBeforeLoad = true }
    window.addEventListener('pointerup', markReleased, { once: true })
    window.addEventListener('pointercancel', markReleased, { once: true })
    ensureLoaded().then((inst) => {
      window.removeEventListener('pointerup', markReleased)
      window.removeEventListener('pointercancel', markReleased)
      if (inst && !disposed && !releasedBeforeLoad) {
        inst.onPointerDown(e)
      }
    })
  }

  function onWheel(e) {
    if (realInst) {
      realInst.onWheel(e)
      return
    }
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 4) return
    ensureLoaded().then((inst) => {
      if (inst && !disposed) inst.onWheel(e)
    })
  }

  function handleCaptureClick(e) {
    realInst?.handleCaptureClick(e)
  }

  function slidePrev() {
    if (realInst) return realInst.slidePrev()
    ensureLoaded().then((inst) => {
      if (inst && !disposed) inst.slidePrev()
    })
  }

  function slideNext() {
    if (realInst) return realInst.slideNext()
    ensureLoaded().then((inst) => {
      if (inst && !disposed) inst.slideNext()
    })
  }

  function slideTransition(direction, callback) {
    if (realInst) return realInst.slideTransition(direction, callback)
    ensureLoaded().then((inst) => {
      if (inst && !disposed) inst.slideTransition(direction, callback)
      else if (!disposed) callback?.()
    })
  }

  function dispose() {
    disposed = true
    dragScope?.stop()
    dragScope = null
    realInst = null
  }

  return {
    containerRef,
    trackRef,
    isDragging,
    dragOffset,
    dragDirection,
    isThresholdMet,
    trackStyle,
    onPointerDown,
    onWheel,
    handleCaptureClick,
    slidePrev,
    slideNext,
    slideTransition,
    dispose,
  }
}

const homeWeekDrag = createLazyWeekDrag({
  onPrev: () => { focus.value = addDays(focus.value, -7) },
  onNext: () => { focus.value = addDays(focus.value, 7) },
  threshold: 45
})

const weekSectionRef = ref(null)
function goToThisWeek() {
  const todayVal = today.value
  const todayMon = monday(todayVal)
  const currentMon = monday(focus.value)
  if (todayMon === currentMon) {
    weekSectionRef.value?.focusDay(todayVal)
    return
  }
  const diff = new Date(`${todayMon}T00:00:00Z`).getTime() - new Date(`${currentMon}T00:00:00Z`).getTime()
  homeWeekDrag.slideTransition(diff > 0 ? 1 : -1, () => {
    focus.value = todayVal
    weekSectionRef.value?.selectRailDay(todayVal)
  })
}
const weather = ref({ loading: true, temperature: null, high: null, low: null, feels: null, humidity: null, wind: null, rain: null, label: '正在获取实时天气' })
let weatherAbortCtrl = null
const data = reactive({ papers: [], seminars: [], library: [], books: [], talks: [] })
const mailboxEmails = ref([])
const state = reactive(Object.fromEntries(Object.keys(data).map(key => [key, 'loading'])))
const api = { papers: () => arxivApi.getFeed('all'), seminars: seminarApi.getSeminars, library: () => libraryApi.list('', 'all'), books: resourceApi.getBooks, talks: talkApi.list }
let alive = true, clock
async function load() {
  await Promise.all(Object.keys(api).map(async key => {
    state[key] = 'loading'
    try {
      const res = await api[key]()
      if (!alive) return
      if (!Array.isArray(res)) throw new Error('Invalid response')
      data[key] = res; state[key] = 'ready'
    } catch { if (alive) state[key] = 'error' }
  }))
  nextTick(() => {
    liquidGlassInstance?.markChanged()
  })
}
// Initialize ybouane/liquidglass on demand: Desktop liquid mode loads the WebGL engine lazily; mobile/frosted modes never download it
const setupLiquidGlass = () => {
  if (!alive || currentGlassStyle.value !== 'liquid' || window.innerWidth <= 768) {
    destroyLiquidGlass()
    return
  }
  if (!forecastDashboardRef.value) return
  const glassCards = forecastDashboardRef.value.querySelectorAll('.liquid-glass-card')
  if (liquidGlassInstance && liquidGlassInstance.glassSet.size === glassCards.length) {
    liquidGlassInstance.markChanged()
    return
  }
  destroyLiquidGlass()
  if (!glassCards.length) return
  const gen = ++liquidGlassGen
  loadLiquidGlassModule()
    .then(({ LiquidGlass }) => {
      if (!alive || gen !== liquidGlassGen || currentGlassStyle.value !== 'liquid' || window.innerWidth <= 768 || !forecastDashboardRef.value) {
        return null
      }
      const latestCards = forecastDashboardRef.value.querySelectorAll('.liquid-glass-card')
      if (!latestCards.length) return null
      return LiquidGlass.init({
        root: forecastDashboardRef.value,
        glassElements: latestCards,
        defaults: {
          blurAmount: 0.28,
          cornerRadius: 20,
          zRadius: 20,
          refraction: 0.35,
          chromAberration: 0.05,
          edgeHighlight: 0.08,
          specular: 0.0,
          fresnel: 1.0,
          brightness: -0.05,
          shadowOpacity: 0.0,
          shadowSpread: 0,
          shadowOffsetY: 0,
          button: true
        }
      })
    })
    .then(inst => {
      if (!inst) return
      if (!alive || gen !== liquidGlassGen || currentGlassStyle.value !== 'liquid' || window.innerWidth <= 768) {
        try { inst.destroy() } catch (e) {}
        return
      }
      liquidGlassInstance = inst
      liquidGlassActive.value = true
    })
    .catch(err => {
      console.warn('LiquidGlass init failed, falling back to CSS glass:', err)
    })
}

const onAgendaUpdated = () => {
  nextTick(() => {
    setupLiquidGlass()
    liquidGlassInstance?.markChanged()
  })
}

const onLocalBgChanged = () => {
  nextTick(() => {
    liquidGlassInstance?.markChanged()
  })
}

const onAtmosphereMediaReady = () => {
  nextTick(() => {
    liquidGlassInstance?.markChanged()
  })
}

const onBgDimChanged = () => {
  nextTick(() => {
    liquidGlassInstance?.markChanged()
  })
}

watch([currentBgType, currentColorScheme], () => {
  nextTick(() => {
    liquidGlassInstance?.markChanged()
  })
})

const onGlassStyleChanged = (e) => {
  const style = e?.detail?.style || currentGlassStyle.value
  if (style === 'liquid') {
    nextTick(() => {
      setupLiquidGlass()
    })
  } else {
    destroyLiquidGlass()
  }
}

watch(currentGlassStyle, (val) => {
  if (val === 'liquid') {
    nextTick(() => {
      setupLiquidGlass()
    })
  } else {
    destroyLiquidGlass()
  }
})

const unreadArxivCount = ref(0)
const hasDirectArxiv = ref(false)

function handleArxivUnreadState(e) {
  const summary = e?.detail || getCachedArxivUnread()
  unreadArxivCount.value = Number(summary.unreadCount || 0)
  hasDirectArxiv.value = Boolean(summary.hasDirect)
}

onMounted(() => {
  load()
  import('../utils/holidays').then(({ getHoliday: lookup }) => { if (alive) holidayLookup.value = lookup }).catch(() => {})
  import('../utils/homeConferences').then((mod) => { if (alive) homeConferencesMod.value = mod }).catch(() => {})
  syncHomeGridLayoutFromCloud()
  const initialArxiv = getCachedArxivUnread()
  unreadArxivCount.value = initialArxiv.unreadCount
  hasDirectArxiv.value = initialArxiv.hasDirect
  window.addEventListener(ARXIV_UNREAD_EVENT, handleArxivUnreadState)
  refreshArxivUnread().then(s => {
    unreadArxivCount.value = s.unreadCount
    hasDirectArxiv.value = s.hasDirect
  })

  mailboxApi.getEmails({ refresh: false })
    .then(res => {
      if (Array.isArray(res)) mailboxEmails.value = res
    })
    .catch(() => {})

  weatherAbortCtrl = new AbortController()
  import('../utils/homeWeather')
    .then(({ fetchHomeWeather }) => fetchHomeWeather({
      institution: siteConfig.institution,
      todayStr: shanghaiToday(),
      signal: weatherAbortCtrl?.signal,
    }))
    .then((result) => {
      if (!alive || !result) return
      weather.value = result
      nextTick(() => {
        liquidGlassInstance?.markChanged()
      })
    })
    .catch(() => {})
  clock = setInterval(() => {
    if (typeof document !== 'undefined' && document.hidden) return
    now.value = Date.now()
    today.value = shanghaiToday()
  }, 60000)

  nextTick(() => {
    setupLiquidGlass()
  })
  window.addEventListener('resize', setupLiquidGlass)
  window.addEventListener('agenda-updated', onAgendaUpdated)
  window.addEventListener('local-bg-changed', onLocalBgChanged)
  window.addEventListener('atmosphere-media-ready', onAtmosphereMediaReady)
  window.addEventListener('glass-style-changed', onGlassStyleChanged)
  window.addEventListener('bg-dim-changed', onBgDimChanged)
  document.addEventListener('visibilitychange', handleClockVisibilityChange)
})
function handleClockVisibilityChange() {
  if (!alive || typeof document === 'undefined' || document.hidden) return
  now.value = Date.now()
  today.value = shanghaiToday()
}
onBeforeUnmount(() => {
  alive = false
  weatherAbortCtrl?.abort()
  weatherAbortCtrl = null
  clearInterval(clock)
  window.removeEventListener('resize', setupLiquidGlass)
  window.removeEventListener(ARXIV_UNREAD_EVENT, handleArxivUnreadState)
  window.removeEventListener('agenda-updated', onAgendaUpdated)
  window.removeEventListener('local-bg-changed', onLocalBgChanged)
  window.removeEventListener('atmosphere-media-ready', onAtmosphereMediaReady)
  window.removeEventListener('glass-style-changed', onGlassStyleChanged)
  window.removeEventListener('bg-dim-changed', onBgDimChanged)
  document.removeEventListener('visibilitychange', handleClockVisibilityChange)
  homeWeekDrag.dispose()
  cleanupDragListeners()
  destroyLiquidGlass()
})
const hasError = computed(() => Object.values(state).includes('error'))
const loading = computed(() => Object.values(state).includes('loading'))
const next = computed(() => nextSeminar(data.seminars, now.value))
const upcomingSeminars = computed(() => {
  const todayVal = today.value || shanghaiToday()
  return sortSeminars(data.seminars || [])
    .filter(item => item.status !== 'cancelled' && item.date >= todayVal)
    .slice(0, 4)
})
const week = computed(() => Array.from({ length: 7 }, (_, i) => addDays(monday(focus.value), i)))
const weekReady = computed(() => state.seminars === 'ready' && state.talks === 'ready')
const deduplicatedTalks = computed(() => {
  const mod = homeConferencesMod.value
  return mod ? mod.deduplicateTalks(data.talks) : []
})
const daysEvents = day => {
  const daySeminars = (data.seminars || []).filter(s => s.status !== 'cancelled' && s.date === day).map(s => ({ ...s, type: 'seminar', title: s.topic }))
  const dayTalks = deduplicatedTalks.value.filter(t => {
    const start = t.date
    const end = t.end_date || t.date
    return day >= start && day <= end
  })
  return [...daySeminars, ...dayTalks].sort((a, b) => (a.time || '').localeCompare(b.time || ''))
}
const upcomingConferences = computed(() => {
  const mod = homeConferencesMod.value
  if (!mod) return []
  const todayVal = today.value || shanghaiToday()
  return mod.computeUpcomingConferences(deduplicatedTalks.value, todayVal).slice(0, 4)
})
function formatHomeConfDate(conf) {
  const mod = homeConferencesMod.value
  return mod ? mod.formatHomeConfDateValue(conf, today.value || shanghaiToday()) : ''
}
function getHomeConfDeadlineBadge(conf) {
  const mod = homeConferencesMod.value
  return mod ? mod.getHomeConfDeadlineBadgeValue(conf, today.value || shanghaiToday()) : null
}
const weekEvents = computed(() => week.value.flatMap(day => daysEvents(day)))
const weekUnavailable = computed(() => state.seminars === 'error' || state.talks === 'error')
const weekTalks = computed(() => weekEvents.value.filter(e => e.type === 'talk' || e.type === 'conference').length)
const weekday = value => new Intl.DateTimeFormat('zh-CN', { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`))

const prettyDate = computed(() => new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long', timeZone: 'UTC' }).format(new Date(`${today.value}T12:00:00Z`)))
const count = (key, unit) => state[key] === 'ready' ? `${data[key].length} ${unit}` : state[key] === 'error' ? '暂不可用' : '读取中…'
function openHepDrawer(tab = 'units') {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('labhub:open-hep-tools', { detail: { tab } }))
  }
}
const calendarLink = date => ({ path: '/seminars', query: { view: 'week', date } })

// 首页 7 大业务卡片与 6 级几何尺寸系统网格排布状态（只读首屏轻量化；进入编辑或变更排布时再按需加载完整拖拽引擎）
const {
  isHomeEditMode,
  hasCustomLayout,
  isCustomLayoutActive,
  slot1Config,
  rightGridConfig,
  totalGridRows,
  toggleHomeEditMode,
  syncHomeGridLayoutFromCloud,
} = useHomeGridState()

const gridEditEngine = ref(null)
let gridEditEnginePromise = null

function ensureGridEditEngine() {
  if (gridEditEngine.value) return Promise.resolve(gridEditEngine.value)
  if (!gridEditEnginePromise) {
    gridEditEnginePromise = import('../composables/useHomeGridEngine')
      .then((mod) => {
        gridEditEngine.value = mod
        return mod
      })
      .catch(() => {
        gridEditEnginePromise = null
        return null
      })
  }
  return gridEditEnginePromise
}

const gridMatrixData = computed(() => {
  if (!isHomeEditMode.value || !gridEditEngine.value) {
    return { matrix: [], emptyCells: [] }
  }
  return gridEditEngine.value.generateGridMatrix(rightGridConfig.value, totalGridRows.value)
})

const widgetCommonProps = computed(() => ({
  conferences: upcomingConferences.value,
  formatConfDate: formatHomeConfDate,
  getConfBadge: getHomeConfDeadlineBadge,
  nextSeminar: next.value,
  upcomingSeminars: upcomingSeminars.value,
  seminarsState: state.seminars,
  weekdayFn: weekday,
  weatherData: weather.value,
  weatherLocation: weatherLocation.value,
  libraryCount: count('library', '篇'),
  libraryItems: data.library,
  resourcesCount: count('books', '册'),
  resourcesItems: data.books,
  arxivCount: count('papers', '篇'),
  unreadArxivCount: unreadArxivCount.value,
  hasDirectArxiv: hasDirectArxiv.value,
  arxivItems: data.papers,
  mailboxEmails: mailboxEmails.value,
}))

const showAddDrawer = ref(false)

// Pointer 真实跟手拖拽引擎与悬浮删除条状态
const isPointerDragging = ref(false)
const dragItem = ref(null)
const dragStartPos = ref({ x: 0, y: 0 })
const dragPointerPos = ref({ x: 0, y: 0 })
const dragCardRect = ref({ width: 0, height: 0, offsetX: 0, offsetY: 0 })
const isOverDeleteZone = ref(false)
const deleteZoneRef = ref(null)

let bentoDragController = null
let bentoDragPromise = null

function ensureBentoDragController() {
  if (bentoDragController) return Promise.resolve(bentoDragController)
  if (!bentoDragPromise) {
    bentoDragPromise = Promise.all([
      import('../utils/homeBentoDrag'),
      ensureGridEditEngine(),
    ])
      .then(([{ createBentoDragController }, engine]) => {
        if (!engine) {
          bentoDragPromise = null
          return null
        }
        bentoDragController = createBentoDragController({
          isHomeEditMode,
          isPointerDragging,
          dragItem,
          dragStartPos,
          dragPointerPos,
          dragCardRect,
          isOverDeleteZone,
          deleteZoneRef,
          forecastRightRef,
          totalGridRows,
          slot1Config,
          rightGridConfig,
          startDragSession: engine.startDragSession,
          previewDragOver: engine.previewDragOver,
          commitDragSession: engine.commitDragSession,
          cancelDragSession: engine.cancelDragSession,
          clearDragSnapshot: engine.clearDragSnapshot,
          removeWidgetFromLayout: engine.removeWidgetFromLayout,
          saveHomeGridLayout: engine.saveHomeGridLayout,
          onAfterLayoutMutation: () => {
            nextTick(() => {
              setupLiquidGlass()
              liquidGlassInstance?.markChanged()
            })
          },
        })
        return bentoDragController
      })
      .catch(() => {
        bentoDragPromise = null
        return null
      })
  }
  return bentoDragPromise
}

watch(isHomeEditMode, (editing) => {
  if (editing) {
    ensureGridEditEngine()
    ensureBentoDragController()
  }
}, { immediate: true })

function onCardPointerDown(e, item, isSlot1 = false) {
  if (!isHomeEditMode.value || e.button !== 0) return
  if (bentoDragController) {
    bentoDragController.onCardPointerDown(e, item, isSlot1)
    return
  }
  if (e.target.closest('button')) return
  let releasedBeforeLoad = false
  const markReleased = () => { releasedBeforeLoad = true }
  window.addEventListener('pointerup', markReleased, { once: true })
  window.addEventListener('pointercancel', markReleased, { once: true })
  const currentTarget = e.currentTarget
  const snapshotEvent = {
    button: e.button,
    target: e.target,
    currentTarget,
    clientX: e.clientX,
    clientY: e.clientY,
    preventDefault: () => e.preventDefault(),
  }
  ensureBentoDragController()
    .then((ctrl) => {
      if (alive && isHomeEditMode.value && !releasedBeforeLoad && ctrl) {
        ctrl.onCardPointerDown(snapshotEvent, item, isSlot1)
      }
    })
    .finally(() => {
      window.removeEventListener('pointerup', markReleased)
      window.removeEventListener('pointercancel', markReleased)
    })
}

function cleanupDragListeners() {
  bentoDragController?.cleanupDragListeners()
}

watch(isPointerDragging, (val) => {
  if (val) {
    document.body.classList.add('is-bento-dragging')
  } else {
    document.body.classList.remove('is-bento-dragging')
  }
})

const targetPlacementCell = ref(null)
const targetSlot1Index = ref(null)
const drawerInitialWidgetId = ref(null)
const drawerInitialSize = ref(null)

function openAddDrawerForSlot1(idx = 0) {
  targetSlot1Index.value = idx
  targetPlacementCell.value = null
  drawerInitialWidgetId.value = 'conferences'
  drawerInitialSize.value = slot1Config.value.type === 'medium-wide' ? 'medium-wide' : 'wide'
  showAddDrawer.value = true
}

function onEmptyCellClick(col, row) {
  if (!isHomeEditMode.value) return
  targetSlot1Index.value = null
  drawerInitialWidgetId.value = null
  drawerInitialSize.value = null
  targetPlacementCell.value = { col, row }
  showAddDrawer.value = true
}

async function handleAddWidget({ widgetId, size }) {
  let preferredPos = null
  if (size === 'medium-wide') {
    preferredPos = { slot1Index: targetSlot1Index.value ?? 1 }
  } else if (targetPlacementCell.value) {
    preferredPos = targetPlacementCell.value
  }
  const engine = await ensureGridEditEngine()
  engine?.addWidgetToLayout(widgetId, size, preferredPos)
  targetPlacementCell.value = null
  targetSlot1Index.value = null
  nextTick(() => {
    setupLiquidGlass()
    liquidGlassInstance?.markChanged()
  })
}

async function handleResetLayout() {
  const engine = await ensureGridEditEngine()
  engine?.resetHomeGridLayout()
  nextTick(() => {
    setupLiquidGlass()
    liquidGlassInstance?.markChanged()
  })
}

watch([isCustomLayoutActive, isHomeEditMode], () => {
  nextTick(() => {
    setupLiquidGlass()
    liquidGlassInstance?.markChanged()
  })
})
</script>
<template>
  <div class="forecast-home">
    <header class="forecast-topline">
      <NoticeMarquee />
      <div class="topline-right-group">
        <button
          type="button"
          class="home-layout-btn"
          :class="{ 'is-active': isHomeEditMode }"
          :title="isHomeEditMode ? '完成并保存排版' : '自定义桌面卡片与排版'"
          @click="toggleHomeEditMode"
        >
          <AppIcon :name="isHomeEditMode ? 'check' : 'layout'" :size="14" />
          <span>{{ isHomeEditMode ? '完成排版' : '自定义排版' }}</span>
        </button>
        <span class="home-date">{{ prettyDate }}</span>
      </div>
    </header>

    <!-- 桌面排版编辑工具栏 (浮动居顶) -->
    <transition name="edit-bar-slide">
      <div v-if="isHomeEditMode" class="home-edit-mode-bar">
        <HomeEditModeBarActions
          @open-add="showAddDrawer = true"
          @reset-layout="handleResetLayout"
          @finish="toggleHomeEditMode"
        />
      </div>
    </transition>

    <p v-if="hasError" class="home-error" role="status">部分数据暂时无法读取。<button type="button" :disabled="loading" @click="load">重新加载</button></p>
    <div
      ref="forecastDashboardRef"
      class="forecast-dashboard"
      :class="{ 'liquid-glass-active': liquidGlassActive }"
    >
      <section class="forecast-main">
        <div class="forecast-intro">
          <h1 class="group-title-heading">
            <span>{{ siteConfig.labName || '北航粒子物理研究组（暂定）' }}</span>
            <img
              v-if="isMidAutumn"
              src="/assets/icons/moon.svg"
              alt="中秋明月"
              class="mid-autumn-moon-badge"
              title="中秋快乐"
            />
            <img
              v-else-if="isNationalDay"
              src="/assets/icons/national-flag.svg"
              alt="国庆红旗"
              class="national-day-flag-badge"
              title="国庆快乐"
            />
          </h1>
          <p class="group-name-en">{{ siteConfig.siteSlogan || 'Astrophysics and Interdisciplinary Science Research Group' }}</p>
          <div class="forecast-actions">
            <router-link :to="calendarLink(today)" class="perfect-goat-btn">
              <span class="goat-text">打开学术日程</span>
              <div class="goat-icon">
                <svg
                  height="16"
                  width="16"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path d="M0 0h24v24H0z" fill="none"></path>
                  <path
                    d="M16.172 11l-5.364-5.364 1.414-1.414L20 12l-7.778 7.778-1.414-1.414L16.172 13H4v-2z"
                    fill="currentColor"
                  ></path>
                </svg>
              </div>
            </router-link>
            <SilentLizardButton label="推荐一篇文献" @click="router.push('/quick-share')" />
          </div>
        </div>
        <PersonalAgenda />
        <HomeWeekSection
          ref="weekSectionRef"
          :today="today"
          :focus="focus"
          :week="week"
          :week-ready="weekReady"
          :week-unavailable="weekUnavailable"
          :week-events="weekEvents"
          :week-talks="weekTalks"
          :days-events="daysEvents"
          :weekday="weekday"
          :get-holiday="getHoliday"
          :calendar-link="calendarLink"
          :home-week-drag="homeWeekDrag"
          @go-this-week="goToThisWeek"
        >
          <template #reminders>
            <SeminarReminders />
          </template>
        </HomeWeekSection>

        <!-- 近期学术会议模块（置于本周日程下侧） -->
        <!-- 模式 A：原生经典 1 号位 (34be100 近期学术会议) -->
        <section
          v-if="!isCustomLayoutActive"
          class="glass-card home-conf-section liquid-glass-card"
          aria-label="近期学术会议"
        >
          <div class="home-conf-heading">
            <div class="heading-left">
              <AppIcon name="calendar" :size="18" />
              <span>近期学术会议</span>
            </div>
            <router-link to="/seminars?tab=conferences" class="conf-top-link" title="进入学术会议专区">
              <span>查看全部会议</span>
              <AppIcon name="right" :size="15" />
            </router-link>
          </div>

          <div v-if="upcomingConferences.length > 0" class="home-conf-grid" :class="`grid-cols-${upcomingConferences.length}`">
            <router-link
              v-for="conf in upcomingConferences"
              :key="conf.id"
              :to="{ path: '/seminars', query: { tab: 'conferences', conferenceId: conf.id } }"
              class="home-conf-card-item"
              :title="conf.title"
            >
              <div class="home-conf-item-top">
                <span class="conf-item-date mono">{{ formatHomeConfDate(conf) }}</span>
                <span v-if="conf.city" class="conf-item-city">{{ conf.city }}</span>
                <span v-else-if="conf.sub_type" class="conf-item-badge">{{ conf.sub_type }}</span>
                <span
                  v-if="getHomeConfDeadlineBadge(conf)"
                  class="conf-item-urgent"
                  :class="{ 'is-urgent': getHomeConfDeadlineBadge(conf).isUrgent }"
                >
                  <AppIcon :name="getHomeConfDeadlineBadge(conf).isUrgent ? 'warning' : 'clock'" :size="11" />
                  <span>{{ getHomeConfDeadlineBadge(conf).text }}</span>
                </span>
              </div>
              <h3 class="home-conf-item-title">{{ conf.title }}</h3>
              <div class="home-conf-item-location" v-if="conf.location || conf.organizer || conf.speaker">
                <AppIcon name="location" :size="12" />
                <span>{{ conf.location || conf.organizer || conf.speaker }}</span>
              </div>
            </router-link>
          </div>

          <div v-else class="conf-mini-empty">
            <p>近期暂无即将举行的学术会议</p>
          </div>
        </section>

        <!-- 模式 B：自定义 Bento 网格 1 号位 (Slot 1，按需懒加载) -->
        <HomeBentoSlot1
          v-else
          :slot1-config="slot1Config"
          :is-home-edit-mode="isHomeEditMode"
          :is-pointer-dragging="isPointerDragging"
          :drag-item-id="dragItem?.id ?? null"
          :widget-common-props="widgetCommonProps"
          @card-pointer-down="onCardPointerDown"
          @open-add-drawer="openAddDrawerForSlot1"
          @mark-arxiv="markArxivFeedViewed"
        />

        <!-- 前沿学习讲义与离线物理工作台快览（经典模式，异步拆包） -->
        <HomeFrontierSection
          v-if="!isCustomLayoutActive"
          @open-hep-drawer="openHepDrawer"
        />
      </section>

      <!-- 模式 A：原生经典右栏 (34be100 静态 DOM) -->
      <aside
        v-if="!isCustomLayoutActive"
        ref="forecastRightRef"
        class="forecast-right"
        :class="{ 'liquid-glass-active': liquidGlassActive }"
        aria-label="近期组会与工作区入口"
      >
        <HomeClassicRightCards
          :next="next"
          :seminars-state="state.seminars"
          :weekday="weekday"
          :weather="weather"
          :weather-location="weatherLocation"
          :papers-count="count('papers', '篇')"
          :library-count="count('library', '篇')"
          :books-count="count('books', '册')"
          :unread-arxiv-count="unreadArxivCount"
          :has-direct-arxiv="hasDirectArxiv"
          @mark-arxiv="markArxivFeedViewed"
        />
      </aside>

      <!-- 模式 B：自定义 Bento 网格右栏 -->
      <TransitionGroup
        v-else
        tag="aside"
        name="bento-reorder"
        ref="forecastRightRef"
        class="forecast-right custom-bento-grid"
        :class="{ 'liquid-glass-active': liquidGlassActive, 'is-in-edit-mode': isHomeEditMode }"
        :style="{ '--grid-total-rows': totalGridRows }"
        aria-label="自定义工作区网格"
      >
        <!-- 编辑模式下的留空单元格背景插槽（辅助拖拽投放） -->
        <div
          v-for="cell in (isHomeEditMode ? gridMatrixData.emptyCells : [])"
          :key="`cell-${cell.col}-${cell.row}`"
          class="grid-empty-cell-slot"
          :style="{
            gridColumn: `${cell.col} / span 1`,
            gridRow: `${cell.row} / span 1`
          }"
          title="空位：按最小尺寸 1×1 绘制，可拖拽卡片至此处或点击添加"
          @click="onEmptyCellClick(cell.col, cell.row)"
        >
          <span class="empty-cell-plus">+</span>
        </div>

        <!-- 业务卡片项 -->
        <div
          v-for="item in rightGridConfig"
          :key="item.id"
          class="bento-grid-item"
          :class="[
            `grid-item-${item.widgetId}`,
            `size-${item.size}`,
            {
              'is-draggable': isHomeEditMode,
              'is-currently-dragged': isPointerDragging && dragItem?.id === item.id
            }
          ]"
          :style="{
            gridColumn: `${item.col} / span ${item.colSpan}`,
            gridRow: `${item.row} / span ${item.rowSpan}`
          }"
          @pointerdown="onCardPointerDown($event, item)"
        >
          <HomeWidgetRenderer
            :widget-id="item.widgetId"
            :size="item.size"
            :is-edit-mode="isHomeEditMode"
            v-bind="widgetCommonProps"
            @mark-arxiv="markArxivFeedViewed"
          />
        </div>
      </TransitionGroup>
    </div>

    <!-- 拖拽浮动跟手卡片与删除区（拖拽时按需懒加载） -->
    <HomeBentoDragOverlay
      v-if="isPointerDragging"
      :is-pointer-dragging="isPointerDragging"
      :drag-item="dragItem"
      :drag-pointer-pos="dragPointerPos"
      :drag-card-rect="dragCardRect"
      :is-over-delete-zone="isOverDeleteZone"
      :widget-common-props="widgetCommonProps"
      @delete-zone-el="(el) => { deleteZoneRef = el }"
    />

    <!-- 类似手机系统的添加小组件悬浮按钮 -->
    <transition name="fade">
      <button
        v-if="isHomeEditMode"
        type="button"
        class="floating-add-widget-fab"
        title="添加小组件至首页"
        @click="targetPlacementCell = null; targetSlot1Index = null; drawerInitialWidgetId = null; drawerInitialSize = null; showAddDrawer = true"
      >
        <AppIcon name="plus" :size="18" />
        <span>添加小组件</span>
      </button>
    </transition>

    <!-- 添加小组件抽屉 -->
    <HomeWidgetAddDrawer
      v-if="showAddDrawer"
      :open="showAddDrawer"
      :initial-widget-id="drawerInitialWidgetId"
      :initial-size="drawerInitialSize"
      @close="showAddDrawer = false"
      @add="handleAddWidget"
    />
  </div>
</template>

<style scoped>
/* 顶部右侧工具组与自定义排版按钮 */
.topline-right-group {
  display: flex;
  align-items: center;
  gap: 12px;
}

.home-layout-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  font-size: 12px;
  font-weight: 500;
  color: var(--text-secondary, #94a3b8);
  background: var(--bg-hover, rgba(255, 255, 255, 0.05));
  border: 1px solid var(--border-color, rgba(255, 255, 255, 0.1));
  border-radius: 20px;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

.home-layout-btn:hover {
  background: color-mix(in srgb, var(--accent) 12%, transparent);
  border-color: color-mix(in srgb, var(--accent) 35%, transparent);
  color: var(--text-primary, #f8fafc);
  transform: translateY(-1px);
}

.home-layout-btn.is-active {
  background: var(--accent);
  border-color: var(--accent);
  color: #ffffff;
  box-shadow: 0 0 12px color-mix(in srgb, var(--accent) 45%, transparent);
}

/* 浮动排版编辑工具栏 */
.home-edit-mode-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 18px;
  margin-bottom: 18px;
  background: rgba(15, 23, 42, 0.88);
  border: 1px solid color-mix(in srgb, var(--accent) 45%, transparent);
  border-radius: 14px;
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35), 0 0 20px color-mix(in srgb, var(--accent) 20%, transparent);
  z-index: 40;
}

.edit-bar-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.edit-pill {
  font-size: 12px;
  font-weight: 600;
  padding: 4px 10px;
  background: color-mix(in srgb, var(--accent) 20%, transparent);
  border: 1px solid color-mix(in srgb, var(--accent) 45%, transparent);
  color: var(--accent);
  border-radius: 20px;
}

.edit-hint {
  font-size: 12.5px;
  color: var(--text-secondary, #94a3b8);
}

.edit-bar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.edit-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  font-size: 12.5px;
  font-weight: 500;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.18s ease;
}

.edit-btn.add-btn {
  background: var(--bg-hover, rgba(255, 255, 255, 0.08));
  border: 1px solid var(--border-color, rgba(255, 255, 255, 0.15));
  color: var(--text-primary, #f8fafc);
}

.edit-btn.add-btn:hover {
  background: color-mix(in srgb, var(--accent) 15%, transparent);
  border-color: color-mix(in srgb, var(--accent) 40%, transparent);
}

.edit-btn.reset-btn {
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.25);
  color: #fca5a5;
}

.edit-btn.reset-btn:hover {
  background: rgba(239, 68, 68, 0.2);
  border-color: #ef4444;
}

.edit-btn.finish-btn {
  background: linear-gradient(135deg, var(--accent) 0%, var(--accent-strong, var(--accent)) 100%);
  border: none;
  color: #ffffff;
  font-weight: 600;
  box-shadow: 0 2px 10px color-mix(in srgb, var(--accent) 35%, transparent);
}

.edit-btn.finish-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 14px color-mix(in srgb, var(--accent) 45%, transparent);
}

/* 动效过渡 */
.edit-bar-slide-enter-active,
.edit-bar-slide-leave-active {
  transition: all 0.28s cubic-bezier(0.16, 1, 0.3, 1);
}

.edit-bar-slide-enter-from,
.edit-bar-slide-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

/* 自定义 Bento 网格容器：卡片尺寸严格复刻经典排版，通过间距自适应延展对齐左侧 1 号位底边 */
.forecast-right.custom-bento-grid {
  display: grid !important;
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  grid-template-rows: repeat(var(--grid-total-rows, 9), 70px) !important;
  row-gap: 12px !important;
  column-gap: 12px !important;
  align-content: space-between !important;
  height: 100% !important;
  min-height: 100% !important;
  box-sizing: border-box !important;
  position: relative !important;
}

.bento-grid-item {
  position: relative;
  min-width: 0;
  min-height: 0;
  box-sizing: border-box;
  transition: transform 0.28s cubic-bezier(0.2, 0, 0, 1), box-shadow 0.2s ease, opacity 0.2s ease;
  user-select: none;
  -webkit-user-select: none;
}

.bento-grid-item.is-draggable {
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}

.bento-grid-item.is-draggable:active {
  cursor: grabbing;
}

.bento-grid-item.is-draggable :deep(*),
.custom-slot1-item.is-draggable :deep(*) {
  user-select: none !important;
  -webkit-user-select: none !important;
  -webkit-user-drag: none !important;
}

/* 正在被拖拽的卡片在原槽位中的半透明吸附占位框 */
.bento-grid-item.is-currently-dragged {
  opacity: 0.35 !important;
  filter: grayscale(0.6);
  pointer-events: none;
  outline: 2px dashed var(--accent, #b89bf8);
  outline-offset: -2px;
  border-radius: 16px;
}

/* 拖拽重排平滑过渡动画 (Vue TransitionGroup FLIP) */
.bento-reorder-move {
  transition: transform 0.28s cubic-bezier(0.2, 0, 0, 1) !important;
  z-index: 10;
}

.grid-empty-cell-slot {
  border: 1px dashed rgba(255, 255, 255, 0.15);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.25);
  background: rgba(255, 255, 255, 0.015);
  transition: all 0.2s ease;
  height: 100%;
  min-height: 0;
  box-sizing: border-box;
}

.grid-empty-cell-slot:hover {
  background: color-mix(in srgb, var(--accent, #b89bf8) 12%, transparent);
  border-color: color-mix(in srgb, var(--accent, #b89bf8) 50%, transparent);
  color: var(--accent, #b89bf8);
}

.empty-cell-plus {
  font-size: 18px;
  font-weight: 300;
}

/* 类似手机桌面“添加小组件”的悬浮按钮 */
.floating-add-widget-fab {
  position: fixed;
  bottom: 28px;
  right: 28px;
  z-index: 50;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 22px;
  border-radius: 999px;
  background: linear-gradient(135deg, var(--accent, #b89bf8) 0%, var(--accent-strong, #8b5cf6) 100%);
  color: #ffffff;
  font-size: 14px;
  font-weight: 600;
  border: none;
  box-shadow: 0 4px 20px color-mix(in srgb, var(--accent, #b89bf8) 45%, transparent), 0 2px 8px rgba(0, 0, 0, 0.3);
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}

.floating-add-widget-fab:hover {
  transform: translateY(-2px) scale(1.03);
  box-shadow: 0 6px 24px color-mix(in srgb, var(--accent, #b89bf8) 55%, transparent), 0 3px 10px rgba(0, 0, 0, 0.4);
}

.floating-add-widget-fab:active {
  transform: translateY(0) scale(0.98);
}

@media (max-width: 768px) {
  .home-edit-mode-bar {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
    padding: 12px;
  }
  .edit-bar-actions {
    width: 100%;
    justify-content: flex-end;
  }
  .forecast-right.custom-bento-grid {
    display: flex !important;
    flex-direction: column !important;
    gap: 12px !important;
  }
}

.group-title-heading {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;
}
.mid-autumn-moon-badge {
  display: inline-block;
  width: clamp(34px, 3.8vw, 54px);
  height: clamp(34px, 3.8vw, 54px);
  flex-shrink: 0;
  vertical-align: middle;
  filter: drop-shadow(0 0 14px rgba(255, 240, 140, 0.65));
  animation: mid-autumn-moon-glow 4s ease-in-out infinite alternate;
  user-select: none;
  pointer-events: none;
}
@keyframes mid-autumn-moon-glow {
  0% {
    filter: drop-shadow(0 0 8px rgba(255, 230, 100, 0.45));
    transform: scale(1);
  }
  100% {
    filter: drop-shadow(0 0 18px rgba(255, 245, 160, 0.85));
    transform: scale(1.05);
  }
}
@media (prefers-reduced-motion: reduce) {
  .mid-autumn-moon-badge {
    animation: none;
  }
}
.national-day-flag-badge {
  display: inline-block;
  width: clamp(32px, 3.6vw, 50px);
  height: clamp(32px, 3.6vw, 50px);
  flex-shrink: 0;
  vertical-align: middle;
  filter: drop-shadow(0 0 12px rgba(222, 41, 16, 0.65));
  animation: national-day-flag-wave 3.5s ease-in-out infinite alternate;
  user-select: none;
  pointer-events: none;
}
@keyframes national-day-flag-wave {
  0% {
    filter: drop-shadow(0 0 8px rgba(222, 41, 16, 0.5));
    transform: scale(1) rotate(-3deg);
  }
  100% {
    filter: drop-shadow(0 0 16px rgba(255, 222, 0, 0.75));
    transform: scale(1.05) rotate(4deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .national-day-flag-badge {
    animation: none;
  }
}
.home-week-summary {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;
  padding: 8px 0;
}
.home-week-summary p {
  margin: 0;
  flex: 1 1 13rem;
  color: var(--muted);
  font-size: 14px;
}
.next-meeting.next-meeting-compact {
  min-height: 0;
  gap: 8px;
}
.next-empty-message {
  margin: 0;
  color: var(--muted);
  font-size: 14px;
}
.home-week-slider-wrapper {
  position: relative;
  overflow: hidden;
  touch-action: pan-y;
  cursor: grab;
  user-select: none;
  border-radius: 16px;
  padding: 4px 0;
}
.home-week-slider-wrapper.is-dragging {
  cursor: grabbing !important;
}
.home-week-slider-wrapper.is-dragging * {
  cursor: grabbing !important;
  user-select: none !important;
}
.home-week-slider-track {
  width: 100%;
}
.home-week-mobile-rail {
  display: none;
}
.past-days-toggle-btn {
  display: none;
}
.home-week-drag-indicator {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 20;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: 9999px;
  background: var(--panel-solid, rgba(12, 10, 26, 0.94));
  border: 1.5px solid var(--line, color-mix(in srgb, var(--accent, #b89bf8) 30%, transparent));
  color: var(--soft);
  font-size: 12.5px;
  font-weight: 600;
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  pointer-events: none;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
  transition: border-color 0.18s ease, color 0.18s ease, box-shadow 0.18s ease, transform 0.18s ease;
}
.home-week-drag-indicator.left {
  left: 20px;
}
.home-week-drag-indicator.right {
  right: 20px;
}
.home-week-drag-indicator.active {
  border-color: var(--accent);
  color: var(--accent);
  background: var(--raised, rgba(18, 14, 38, 0.98));
  box-shadow: 0 0 20px color-mix(in srgb, var(--accent, #b89bf8) 45%, transparent);
  transform: translateY(-50%) scale(1.08);
}

.home-conf-section {
  display: flex;
  flex-direction: column;
  padding: 12px 16px;
  gap: 10px;
  margin-top: 0;
}

.home-conf-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.home-conf-heading .heading-left {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14.5px;
  font-weight: 600;
  color: var(--text);
}

.conf-top-link {
  color: var(--soft);
  font-size: 12px;
  text-decoration: none;
  display: flex;
  align-items: center;
  gap: 4px;
  transition: color 0.2s ease;
}

.conf-top-link:hover {
  color: var(--accent);
}

.home-conf-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 8px;
}

.home-conf-grid.grid-cols-1 {
  grid-template-columns: 1fr;
}

.home-conf-grid.grid-cols-2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.home-conf-grid.grid-cols-3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.home-conf-grid.grid-cols-4 {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.home-conf-card-item {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 9px 11px;
  background: var(--surface, rgba(255, 255, 255, 0.03));
  border: 1px solid var(--border, rgba(255, 255, 255, 0.08));
  border-radius: 11px;
  text-decoration: none;
  color: inherit;
  min-width: 0;
  transition: all 0.2s ease;
}

.home-conf-card-item:hover {
  border-color: var(--accent);
  background: var(--surface-hover, rgba(255, 255, 255, 0.06));
  transform: translateY(-1px);
}

.home-conf-item-top {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  min-width: 0;
}

.conf-item-date {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--accent);
  white-space: nowrap;
}

.conf-item-city {
  font-size: 10px;
  font-weight: 500;
  padding: 1px 5px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--accent) 12%, transparent);
  color: var(--accent);
  border: 1px solid color-mix(in srgb, var(--accent) 25%, transparent);
  white-space: nowrap;
}

.conf-item-badge {
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--surface-hover, rgba(255, 255, 255, 0.08));
  color: var(--text-muted);
  white-space: nowrap;
}

.conf-item-urgent {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 10.5px;
  font-weight: 500;
  color: var(--soft);
  margin-left: auto;
  white-space: nowrap;
}

.conf-item-urgent.is-urgent {
  color: #f59e0b;
}

.home-conf-item-title {
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.36;
  margin: 0;
  color: var(--text);
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  min-height: 2.72em;
}

.home-conf-item-location {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--soft);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-top: auto;
}

.conf-mini-empty {
  padding: 12px 0;
  color: var(--soft);
  font-size: 12.5px;
  text-align: center;
}

.conf-mini-empty p {
  margin: 0;
}

@media (max-width: 768px) {
  .home-conf-grid.grid-cols-3,
  .home-conf-grid.grid-cols-4 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
}

@media (max-width: 480px) {
  .home-conf-grid,
  .home-conf-grid.grid-cols-2,
  .home-conf-grid.grid-cols-3,
  .home-conf-grid.grid-cols-4 {
    grid-template-columns: 1fr;
    gap: 8px;
  }
}

@media (max-width: 768px) {
  .forecast-dashboard {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  .forecast-main,
  .forecast-right {
    display: contents;
  }

  /* 聚焦日程流顺序重排：导言 -> 最近组会 -> 个人待办 -> 今日天气 -> 本周日程瀑布流 -> 近期学术会议 -> 快捷入口 */
  .forecast-intro {
    order: 1;
  }
  .next-meeting {
    order: 2;
    width: 100%;
  }
  :deep(.personal-agenda) {
    order: 3;
    width: 100%;
  }
  .weather-card {
    order: 4;
    width: 100%;
  }
  .home-week {
    order: 5;
    width: 100%;
  }
  .home-conf-section {
    order: 6;
    width: 100%;
    margin-top: 0;
  }
  .quick-destination,
  .secondary-quick-links {
    order: 7;
    width: 100%;
  }
  .secondary-quick-links {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  /* 周日程单列瀑布流 */
  .home-week-drag-indicator {
    padding: 6px 12px;
    font-size: 11.5px;
  }
  .home-week-drag-indicator.left {
    left: 8px;
  }
  .home-week-drag-indicator.right {
    right: 8px;
  }

  /* 手机端 7 日快捷横向导航条 */
  .home-week-mobile-rail {
    display: block;
    margin: 0 0 10px;
    padding: 5px;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 14px;
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
  }
  .mobile-rail-track {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 4px;
  }
  .rail-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 7px 2px;
    border-radius: 10px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--soft);
    cursor: pointer;
    position: relative;
    font-family: inherit;
    transition: all 0.18s ease;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
  }
  .rail-item:active {
    transform: scale(0.94);
  }
  .rail-item .r-name {
    font-size: 11.5px;
    font-weight: 500;
    line-height: 1.2;
    margin-bottom: 3px;
  }
  .rail-item .r-num {
    font-size: 14px;
    font-weight: 700;
    line-height: 1.1;
    color: var(--text);
  }
  .rail-item.is-today {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 14%, var(--panel));
  }
  .rail-item.is-today .r-name,
  .rail-item.is-today .r-num {
    color: var(--accent);
  }
  .rail-item.active:not(.is-today) {
    border-color: color-mix(in srgb, var(--accent) 35%, var(--line));
    background: color-mix(in srgb, var(--accent) 8%, var(--panel));
    color: var(--text);
  }
  .rail-item .r-dot {
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: var(--accent);
    margin-top: 3px;
  }

  /* 手机端 已过日程折叠按钮 */
  .past-days-toggle-btn {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding: 10px 14px;
    background: color-mix(in srgb, var(--panel) 85%, transparent);
    border: 1px dashed var(--line);
    border-radius: 12px;
    color: var(--soft);
    font-size: 12px;
    cursor: pointer;
    font-family: inherit;
    transition: all 0.2s ease;
    margin-bottom: 8px;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
  }
  .past-days-toggle-btn:active {
    background: var(--panel);
    border-color: var(--accent);
  }
  .past-days-toggle-btn .toggle-left {
    display: flex;
    align-items: center;
    gap: 7px;
  }
  .past-days-toggle-btn .toggle-arrow {
    transition: transform 0.25s ease;
    display: inline-flex;
  }
  .past-days-toggle-btn.expanded .toggle-arrow {
    transform: rotate(180deg);
  }

  /* 手机端 已过日程折叠与聚焦高亮 */
  .forecast-day.is-past-day {
    display: none;
  }
  .forecast-day.is-past-day.show-past {
    display: flex;
  }
  .forecast-day.is-focused {
    border-color: var(--accent) !important;
    box-shadow: 0 0 0 1px var(--accent), 0 4px 16px rgba(0, 0, 0, 0.15);
  }

  .forecast-week-grid {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .forecast-day {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    border-radius: 14px;
    background: var(--panel);
    border: 1px solid var(--line);
    min-height: 52px;
    text-decoration: none;
    transition: background 0.18s ease, border-color 0.18s ease;
  }
  .forecast-day:active {
    background: var(--raised);
  }
  .forecast-day.today {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 12%, var(--panel));
  }
  .forecast-day .day-name {
    font-size: 13.5px;
    font-weight: 600;
    min-width: 44px;
    color: var(--soft);
  }
  .forecast-day .day-number {
    font-size: 16px;
    font-weight: 700;
    margin-left: 8px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--text);
  }
  .forecast-day .today-dot {
    display: inline-block;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--accent);
    box-shadow: 0 0 8px var(--accent);
  }
  .forecast-day .day-markers {
    display: flex;
    align-items: center;
    gap: 5px;
    margin-left: auto;
    margin-right: 14px;
  }
  .forecast-day .day-summary {
    font-size: 12px;
    color: var(--soft);
    white-space: nowrap;
  }
  .forecast-day .day-summary.is-holiday {
    color: var(--accent);
    font-weight: 600;
  }

  /* 手机端专用：卡片边框与按钮质感深度适配 */
  .home-primary-links .glass-card,
  .forecast-right .glass-card,
  .personal-agenda .glass-card,
  .glass-card {
    border-color: var(--line) !important;
  }

  [data-color-scheme="obsidian-gray"] .forecast-actions .perfect-goat-btn,
  [data-color-scheme="obsidian-gray"] .forecast-actions :deep(.btn-silent-lizard) {
    background: linear-gradient(135deg, #a6b7cc 0%, #7d90a6 100%) !important;
    border-color: #b0c0d4 !important;
    color: #070e18 !important;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4), 0 0 16px rgba(166, 183, 204, 0.35) !important;
    font-weight: 600;
  }
  [data-color-scheme="obsidian-gray"] .forecast-actions .perfect-goat-btn .goat-text {
    color: #070e18 !important;
  }
  [data-color-scheme="obsidian-gray"] .forecast-actions .perfect-goat-btn .goat-icon {
    background: rgba(7, 14, 24, 0.18) !important;
    color: #070e18 !important;
  }

  [data-color-scheme="nebula-purple"] .forecast-actions .perfect-goat-btn,
  [data-color-scheme="nebula-purple"] .forecast-actions :deep(.btn-silent-lizard) {
    background: linear-gradient(135deg, #c084fc 0%, #9333ea 100%) !important;
    border-color: #c084fc !important;
    color: #070314 !important;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4), 0 0 18px rgba(192, 132, 252, 0.45) !important;
    font-weight: 600;
  }
  [data-color-scheme="nebula-purple"] .forecast-actions .perfect-goat-btn .goat-text {
    color: #070314 !important;
  }
  [data-color-scheme="nebula-purple"] .forecast-actions .perfect-goat-btn .goat-icon {
    background: rgba(7, 3, 20, 0.22) !important;
    color: #070314 !important;
  }

  [data-color-scheme="classic-cyan"] .forecast-actions .perfect-goat-btn,
  [data-color-scheme="classic-cyan"] .forecast-actions :deep(.btn-silent-lizard) {
    background: linear-gradient(135deg, #c5e6df 0%, #7dbfb3 100%) !important;
    border-color: #c5e6df !important;
    color: #081f28 !important;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4), 0 0 16px rgba(197, 230, 223, 0.35) !important;
    font-weight: 600;
  }
  [data-color-scheme="classic-cyan"] .forecast-actions .perfect-goat-btn .goat-text {
    color: #081f28 !important;
  }
  [data-color-scheme="classic-cyan"] .forecast-actions .perfect-goat-btn .goat-icon {
    background: rgba(8, 31, 40, 0.22) !important;
    color: #081f28 !important;
  }
}

/* perfect-goat-80 按钮方案 (From Uiverse.io by R1SH4BH81，未触发动效前与右侧推荐文献按钮外观保持一致) */
.perfect-goat-btn {
  background: var(--accent, #b89bf8);
  color: var(--accent-ink, #070314);
  font-family: inherit;
  border: 2px solid var(--accent, #b89bf8);
  text-align: center;
  font-size: 14px;
  font-weight: 600;
  border-radius: 12px;
  letter-spacing: 0.02em;
  display: inline-flex;
  align-items: center;
  overflow: hidden;
  position: relative;
  height: 46px;
  min-height: 46px;
  padding-left: 20px;
  padding-right: 48px;
  cursor: pointer;
  text-decoration: none;
  box-sizing: border-box;
  box-shadow: 0 0 14px color-mix(in srgb, var(--accent, #b89bf8) 35%, transparent);
  transition: all 0.3s cubic-bezier(0.2, 0.9, 0.3, 1);
  user-select: none;
  white-space: nowrap;
}
.perfect-goat-btn .goat-text {
  white-space: nowrap;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: var(--accent-ink, #070314);
  transition: color 0.3s ease;
}
.perfect-goat-btn .goat-icon {
  background: rgba(7, 3, 20, 0.16);
  color: var(--accent-ink, #070314);
  position: absolute;
  right: 6px;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  justify-content: center;
  height: 32px;
  width: 32px;
  border-radius: 8px;
  transition: all 0.3s cubic-bezier(0.2, 0.9, 0.3, 1);
  will-change: transform;
}
.perfect-goat-btn:hover {
  background-color: color-mix(in srgb, var(--accent, #b89bf8) 16%, transparent);
  color: var(--accent, #b89bf8);
  border-color: var(--accent, #b89bf8);
  box-shadow: 0 0 24px color-mix(in srgb, var(--accent, #b89bf8) 50%, transparent);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}
.perfect-goat-btn:hover .goat-text {
  color: var(--accent, #b89bf8);
}
.perfect-goat-btn:hover .goat-icon {
  background: var(--accent, #b89bf8);
  color: var(--accent-ink, #070314);
}
.perfect-goat-btn .goat-icon svg {
  width: 15px;
  height: 15px;
  transition: transform 0.3s ease-out;
  will-change: transform;
}
.perfect-goat-btn:hover .goat-icon svg {
  transform: translateX(1.5px) rotate(-25deg);
}
.perfect-goat-btn:active {
  transform: scale(0.97);
}
.perfect-goat-btn:active .goat-icon {
  transform: translateY(-50%) scale(0.92);
}

/* ==========================================================================
   水波云雾风格还原 (Vanta Fog / Clouds Static)
   ========================================================================== */
[data-theme-style="vanta-fog"] .home-week-drag-indicator {
  background: rgba(14, 36, 44, 0.94) !important;
  border: 1.5px solid rgba(197, 230, 223, 0.3) !important;
}

[data-theme-style="vanta-fog"] .home-week-drag-indicator.active {
  background: rgba(18, 48, 56, 0.98) !important;
  box-shadow: 0 0 20px rgba(197, 230, 223, 0.45) !important;
}

[data-theme-style="vanta-fog"] .forecast-day.today {
  background: rgba(197, 230, 223, 0.08) !important;
}

[data-theme-style="vanta-fog"] .perfect-goat-btn {
  background: var(--accent, #c5e6df) !important;
  color: #0e2b31 !important;
  border-color: var(--accent, #c5e6df) !important;
  box-shadow: 0 0 14px rgba(197, 230, 223, 0.3) !important;
}

[data-theme-style="vanta-fog"] .perfect-goat-btn .goat-text {
  color: #0e2b31 !important;
}

[data-theme-style="vanta-fog"] .perfect-goat-btn .goat-icon {
  background: rgba(14, 43, 49, 0.12) !important;
  color: #0e2b31 !important;
}

[data-theme-style="vanta-fog"] .perfect-goat-btn:hover {
  background-color: rgba(197, 230, 223, 0.16) !important;
  color: var(--accent, #c5e6df) !important;
  border-color: var(--accent, #c5e6df) !important;
  box-shadow: 0 0 24px rgba(197, 230, 223, 0.5) !important;
}

[data-theme-style="vanta-fog"] .perfect-goat-btn:hover .goat-text {
  color: var(--accent, #c5e6df) !important;
}

[data-theme-style="vanta-fog"] .perfect-goat-btn:hover .goat-icon {
  background: var(--accent, #c5e6df) !important;
  color: #0e2b31 !important;
}

.home-arxiv-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 17px;
  height: 17px;
  padding: 0 4px;
  border-radius: 9999px;
  font-size: 10px;
  font-weight: 700;
  line-height: 1;
  margin-right: 6px;
  vertical-align: middle;
}
.home-arxiv-badge.is-red {
  background: #ef4444;
  background: linear-gradient(135deg, #f43f5e 0%, #e11d48 100%);
  color: #ffffff;
  box-shadow: 0 2px 6px rgba(225, 29, 72, 0.45);
}
.home-arxiv-badge.is-gold {
  background: #f59e0b;
  background: linear-gradient(135deg, #fbbf24 0%, #d97706 100%);
  color: #1c1917;
  font-weight: 800;
  box-shadow: 0 2px 8px rgba(245, 158, 11, 0.6), 0 0 10px rgba(251, 191, 36, 0.4);
}
</style>

<style>
body.is-bento-dragging,
body.is-bento-dragging * {
  user-select: none !important;
  -webkit-user-select: none !important;
  -webkit-user-drag: none !important;
  cursor: grabbing !important;
}


button:focus-visible,
a:focus-visible,
input:focus-visible,
select:focus-visible,
textarea:focus-visible {
  outline: 2px solid var(--accent, #254e7a);
  outline-offset: 2px;
}

@media print {
  .home-layout-toolbar,
  .edit-mode-bar,
  button {
    display: none !important;
  }
}
</style>
