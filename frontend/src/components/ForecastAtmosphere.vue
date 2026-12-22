<script setup>
import { ref, computed, nextTick, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute } from 'vue-router'
import { currentBgType, currentBgDim, isBgVideoPaused } from '../composables/themeRuntime'

const route = useRoute()
const containerRef = ref(null)
const defaultVideoRef = ref(null)
const localVideoRef = ref(null)
const isLogin = computed(() => route.path === '/login')
const localMedia = ref(null)
const frozenBackgroundFrame = ref(null)
const rawOrbitUrl = ref('')
const isOrbitPlaying = ref(false)

const basePrefix = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/'
const orbitFallbackPosterSrc = `${basePrefix.endsWith('/') ? basePrefix : `${basePrefix}/`}assets/forecast/earth-orbit-poster.jpg`

let galaxyController = null
let galaxyInitToken = 0
let vantaController = null
let vantaInitToken = 0
let orbitLoadToken = 0

const getDynamicCtrl = () => (currentBgType.value === 'galaxy' ? galaxyController : currentBgType.value === 'vanta-fog' ? vantaController : null)
const clearCanvasIfOther = (otherType) => {
  if (containerRef.value && currentBgType.value !== otherType) containerRef.value.innerHTML = ''
}

async function mountDynamicBg(type, isCurrent, loadFactory, assignCtrl) {
  const create = await loadFactory()
  if (!isCurrent() || !containerRef.value || currentBgType.value !== type) return
  const controller = await create(containerRef.value, {
    isLogin: route.path === '/login',
    isStillActive: () => isCurrent() && Boolean(containerRef.value) && currentBgType.value === type,
  })
  if (!controller) return
  if (!isCurrent() || currentBgType.value !== type) return controller.destroy()
  assignCtrl(controller)
}

function destroyGalaxy() {
  galaxyInitToken += 1
  if (galaxyController) {
    galaxyController.destroy()
    galaxyController = null
  } else {
    clearCanvasIfOther('vanta-fog')
  }
}

async function initGalaxy() {
  destroyGalaxy()
  const token = ++galaxyInitToken
  await mountDynamicBg(
    'galaxy',
    () => token === galaxyInitToken,
    async () => (await import('../utils/galaxyBackgroundEngine')).createGalaxyBackground,
    (ctrl) => { galaxyController = ctrl },
  )
}

function destroyVantaFog() {
  vantaInitToken += 1
  if (vantaController) {
    vantaController.destroy()
    vantaController = null
  } else {
    clearCanvasIfOther('galaxy')
  }
}

async function initVantaFog() {
  destroyVantaFog()
  const token = ++vantaInitToken
  await mountDynamicBg(
    'vanta-fog',
    () => token === vantaInitToken,
    () => import('../utils/vantaFogEngine').then((m) => m.createVantaFogBackground),
    (ctrl) => { vantaController = ctrl },
  )
}

function freezeDynamicBackground() {
  if (!isBgVideoPaused.value) return
  try {
    frozenBackgroundFrame.value = containerRef.value?.querySelector('canvas')?.toDataURL() || null
  } catch {}
  getDynamicCtrl()?.pause?.()
}

function resumeDynamicBackground() {
  frozenBackgroundFrame.value = null
  const type = currentBgType.value
  if (type === 'galaxy') galaxyController?.resume?.()
  else if (type === 'vanta-fog') vantaController?.resume?.(route.path === '/login')
}

async function refreshLocalMedia() {
  const { syncLocalBackgroundMedia } = await import('../utils/localBgStorage')
  localMedia.value = await syncLocalBackgroundMedia(localMedia.value)
}

const handleLocalBgChanged = () => {
  if (currentBgType.value === 'custom-local') refreshLocalMedia()
}

function onOrbitPlaying() {
  isOrbitPlaying.value = true
  if (isBgVideoPaused.value) defaultVideoRef.value?.pause()
  onMediaLoaded()
}

function onLocalVideoPlaying() {
  if (isBgVideoPaused.value) localVideoRef.value?.pause()
  onMediaLoaded()
}

// 3 分钟无用户操作自动暂停视频，释放操作系统 PreventUserIdleDisplaySleep 断言
const IDLE_TIMEOUT_MS = 3 * 60 * 1000
let idleTimer = null
let lastActivityTime = 0
const isUserIdle = ref(false)

function getActiveVideo() {
  if (currentBgType.value === 'earth-orbit') return defaultVideoRef.value
  if (currentBgType.value === 'custom-local' && localMedia.value?.type === 'video') return localVideoRef.value
  return null
}

function pauseVideoForPowerSaving() {
  const vid = getActiveVideo()
  if (vid && !vid.paused) vid.pause()
}

function resumeVideoPlayback() {
  if ((typeof document !== 'undefined' && document.hidden) || isUserIdle.value || isBgVideoPaused.value) return
  const vid = getActiveVideo()
  if (vid && vid.paused) vid.play().catch(() => {})
}

function handleVisibilityChange() {
  if (document.hidden) {
    pauseVideoForPowerSaving()
  } else {
    resetUserActivity()
    resumeVideoPlayback()
  }
}

function resetUserActivity() {
  const now = Date.now()
  if (isUserIdle.value) {
    isUserIdle.value = false
    resumeVideoPlayback()
  }
  if (now - lastActivityTime > 1000 || !idleTimer) {
    lastActivityTime = now
    if (idleTimer) clearTimeout(idleTimer)
    idleTimer = setTimeout(() => {
      isUserIdle.value = true
      pauseVideoForPowerSaving()
    }, IDLE_TIMEOUT_MS)
  }
}

const USER_EVENTS = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll']

async function loadRawOrbit() {
  const token = ++orbitLoadToken
  try {
    const { getImmediateRawOrbitVideoUrl, getOrLoadRawOrbitVideoUrl } = await import('../utils/rawOrbitBackground')
    if (token !== orbitLoadToken || currentBgType.value !== 'earth-orbit') return
    const immediate = getImmediateRawOrbitVideoUrl()
    if (immediate && rawOrbitUrl.value !== immediate) rawOrbitUrl.value = immediate
    const url = await getOrLoadRawOrbitVideoUrl()
    if (token === orbitLoadToken && currentBgType.value === 'earth-orbit' && url && rawOrbitUrl.value !== url) {
      rawOrbitUrl.value = url
    }
  } catch (e) {
    console.warn('Failed to load raw orbit video:', e)
    if (token === orbitLoadToken && !rawOrbitUrl.value) rawOrbitUrl.value = '/api/video/earth-orbit'
  }
}

function startAtmosphere(bgType) {
  if (bgType === 'earth-orbit') {
    destroyGalaxy()
    destroyVantaFog()
    if (containerRef.value) containerRef.value.innerHTML = ''
    if (defaultVideoRef.value && !isUserIdle.value && (typeof document === 'undefined' || !document.hidden)) {
      if (isBgVideoPaused.value) defaultVideoRef.value.pause()
      else defaultVideoRef.value.play().catch(() => {})
    }
    loadRawOrbit()
    return
  }
  orbitLoadToken += 1
  defaultVideoRef.value?.pause()
  if (bgType !== 'custom-local') localVideoRef.value?.pause()
  if (!containerRef.value) return
  if (bgType === 'vanta-fog') {
    destroyGalaxy()
    initVantaFog().then(freezeDynamicBackground).catch(onMediaLoaded)
  } else if (bgType === 'galaxy') {
    destroyVantaFog()
    initGalaxy().then(freezeDynamicBackground).catch(onMediaLoaded)
  } else {
    destroyGalaxy()
    destroyVantaFog()
    containerRef.value.innerHTML = ''
    if (bgType === 'custom-local') refreshLocalMedia()
  }
}

function stopAtmosphere() {
  orbitLoadToken += 1
  destroyGalaxy()
  destroyVantaFog()
  defaultVideoRef.value?.pause()
  localVideoRef.value?.pause()
  if (localMedia.value?.url) {
    try { URL.revokeObjectURL(localMedia.value.url) } catch {}
    localMedia.value = null
  }
}

watch(currentBgType, (newBg) => {
  frozenBackgroundFrame.value = null
  startAtmosphere(newBg)
  nextTick(onMediaLoaded)
})

watch(isBgVideoPaused, (paused) => {
  if (paused) {
    pauseVideoForPowerSaving()
    freezeDynamicBackground()
  } else {
    resumeVideoPlayback()
    resumeDynamicBackground()
  }
})

watch(() => route.path, (newPath) => {
  getDynamicCtrl()?.setRoutePath?.(newPath)
}, { immediate: true })

function onMediaLoaded() {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('atmosphere-media-ready'))
}

function handleRawOrbitReady(e) {
  if (e?.detail?.url && rawOrbitUrl.value !== e.detail.url) rawOrbitUrl.value = e.detail.url
}

function bindWindowListeners(active) {
  if (typeof window === 'undefined') return
  const m = active ? 'addEventListener' : 'removeEventListener'
  window[m]('local-bg-changed', handleLocalBgChanged)
  window[m]('laborbit-raw-orbit-ready', handleRawOrbitReady)
  USER_EVENTS.forEach((ev) => window[m](ev, resetUserActivity, active ? { passive: true } : undefined))
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    bindWindowListeners(true)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    resetUserActivity()
  }
  startAtmosphere(currentBgType.value)
})

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    bindWindowListeners(false)
    document.removeEventListener('visibilitychange', handleVisibilityChange)
    if (idleTimer) {
      clearTimeout(idleTimer)
      idleTimer = null
    }
  }
  stopAtmosphere()
})
</script>

<template>
  <div class="forecast-atmosphere" aria-hidden="true">
    <!-- 默认深空轨道 4K 视频背景（原版无损，持久保活，秒切秒播） -->
    <div
      v-if="currentBgType === 'earth-orbit'"
      class="earth-orbit-media-layer"
      :class="{ 'is-active': currentBgType === 'earth-orbit' }"
    >
      <video
        ref="defaultVideoRef"
        class="default-bg-video"
        :class="{ 'custom-bg-media': currentBgType === 'earth-orbit' }"
        :src="rawOrbitUrl || '/api/video/earth-orbit'"
        poster="/assets/forecast/earth-orbit-poster.jpg"
        autoplay
        loop
        muted
        playsinline
        disablepictureinpicture
        @loadeddata="onMediaLoaded"
        @playing="onOrbitPlaying"
      ></video>
      <img
        v-if="!isOrbitPlaying && currentBgType === 'earth-orbit'"
        class="custom-bg-media default-bg-video earth-orbit-poster-fallback"
        :src="orbitFallbackPosterSrc"
        alt=""
        decoding="async"
        @load="onMediaLoaded"
      />
    </div>

    <!-- 本地自定义图片/视频背景（纯本地加载，绝不上云） -->
    <template v-if="currentBgType === 'custom-local' && localMedia">
      <video
        v-if="localMedia.type === 'video'"
        ref="localVideoRef"
        :src="localMedia.url"
        class="custom-bg-media"
        autoplay
        loop
        muted
        playsinline
        disablepictureinpicture
        @loadeddata="onMediaLoaded"
        @playing="onLocalVideoPlaying"
      ></video>
      <img
        v-else
        :src="localMedia.url"
        class="custom-bg-media"
        alt=""
        decoding="async"
        @load="onMediaLoaded"
      />
    </template>
    <div
      v-show="currentBgType === 'galaxy' || currentBgType === 'vanta-fog'"
      ref="containerRef"
      class="galaxy-atmosphere-canvas vanta-atmosphere-canvas atmosphere-canvas"
    ></div>
    <img
      v-if="frozenBackgroundFrame && (currentBgType === 'galaxy' || currentBgType === 'vanta-fog')"
      :src="frozenBackgroundFrame"
      class="custom-bg-media frozen-atmosphere-frame"
      alt=""
      decoding="async"
    />
    <div class="atmosphere-shade" :class="{ 'is-login': isLogin }" :style="{ opacity: isLogin ? 0 : currentBgDim / 100 }"></div>
  </div>
</template>

<style scoped>
.earth-orbit-media-layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.35s ease-out, visibility 0.35s ease-out;
  z-index: 0;
}

.earth-orbit-media-layer.is-active {
  opacity: 1;
  visibility: visible;
}

.default-bg-video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
}

.earth-orbit-poster-fallback {
  transition: opacity 0.3s ease-out;
}

.galaxy-atmosphere-canvas,
.vanta-atmosphere-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 0;
}

.galaxy-atmosphere-canvas :deep(canvas),
.vanta-atmosphere-canvas :deep(canvas) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}

.galaxy-atmosphere-canvas :deep(canvas:not(.is-rendered)),
.vanta-atmosphere-canvas :deep(canvas:not(.is-rendered)) {
  opacity: 0;
}

.atmosphere-shade.is-login {
  opacity: 0;
}
</style>
<style>
/* Wave 94: Workbench custom local background media styling */
.custom-bg-media {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
  z-index: 0;
  transform: translate3d(0, 0, 0);
  -webkit-transform: translate3d(0, 0, 0);
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  will-change: transform;
}
</style>
