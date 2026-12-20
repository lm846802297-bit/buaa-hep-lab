<script setup>
import { ref, computed, nextTick, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute } from 'vue-router'
import { currentThemeStyle, currentBgType, currentBgDim, isBgVideoPaused } from '../composables/themeRuntime'
import {
  getOrLoadRawOrbitVideoUrl,
  getImmediateRawOrbitVideoUrl,
  preloadRawOrbitVideo
} from '../utils/rawOrbitBackground'

const route = useRoute()
const containerRef = ref(null)
const defaultVideoRef = ref(null)
const localVideoRef = ref(null)
const isLogin = computed(() => route.path === '/login')
const localMedia = ref(null)
const frozenBackgroundFrame = ref(null)
const rawOrbitUrl = ref(getImmediateRawOrbitVideoUrl())
const isOrbitPlaying = ref(false)

const basePrefix = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/'
const formattedBase = basePrefix.endsWith('/') ? basePrefix : (basePrefix + '/')
const orbitFallbackPosterSrc = `${formattedBase}assets/forecast/earth-orbit-poster.jpg`

// 1. Galaxy WebGL Engine（按需懒加载 GLSL 着色器与 OGL，默认静态云端/深空轨道背景零首屏开销）
let galaxyController = null
let galaxyInitToken = 0

watch(() => route.path, (newPath) => {
  galaxyController?.setRoutePath?.(newPath)
}, { immediate: true })

async function initGalaxy() {
  destroyGalaxy()
  const token = ++galaxyInitToken
  const { createGalaxyBackground } = await import('../utils/galaxyBackgroundEngine')
  if (token !== galaxyInitToken || !containerRef.value || currentBgType.value !== 'galaxy') return
  const controller = await createGalaxyBackground(containerRef.value, {
    isLogin: route.path === '/login',
    isStillActive: () => token === galaxyInitToken && Boolean(containerRef.value) && currentBgType.value === 'galaxy',
  })
  if (!controller) return
  if (token !== galaxyInitToken || currentBgType.value !== 'galaxy') {
    controller.destroy()
    return
  }
  galaxyController = controller
}

function destroyGalaxy() {
  galaxyInitToken += 1
  if (galaxyController) {
    galaxyController.destroy()
    galaxyController = null
  } else if (containerRef.value && currentBgType.value !== 'vanta-fog') {
    containerRef.value.innerHTML = ''
  }
}

// ==========================================
// 2. Vanta Fog Engine (Three.js / Vanta)
// ==========================================
let vantaEffect = null

async function initVantaFog() {
  const THREE = await import('three')
  const { default: FOG } = await import('vanta/dist/vanta.fog.min')
  if (!containerRef.value || currentBgType.value !== 'vanta-fog') return
  destroyVantaFog()

  const customThree = {
    ...THREE,
    WebGLRenderer: class extends THREE.WebGLRenderer {
      constructor(params = {}) {
        super({ ...params, preserveDrawingBuffer: true })
        try {
          this.setClearColor(0x081f28, 1.0)
        } catch (e) {}
      }
    }
  }

  if (typeof window !== 'undefined') {
    window.THREE = customThree
  }

  const markVantaRendered = () => {
    if (containerRef.value) {
      const cvs = containerRef.value.querySelector('canvas')
      if (cvs && !cvs.classList.contains('is-rendered')) {
        cvs.classList.add('is-rendered')
      }
    }
  }

  const fogFn = typeof FOG === 'function' ? FOG : (FOG?.default?.default || FOG?.default || window.VANTA?.FOG)
  if (fogFn && containerRef.value) {
    try {
      vantaEffect = fogFn({
        el: containerRef.value,
        THREE: customThree,
        mouseControls: true,
        touchControls: true,
        gyroControls: false,
        minHeight: 200.0,
        minWidth: 200.0,
        scale: 2.0,
        scaleMobile: 4.0,
        backgroundAlpha: 1.0,
        backgroundColor: 0x081f28,
        highlightColor: 0xc5e6df, // 团组标志性浅青高光 (#c5e6df)
        midtoneColor: 0x164e63,   // 宇宙星云深青 (#164e63)
        lowlightColor: 0x071e27,  // 团组深邃暗青底色 (#071e27)
        baseColor: 0x05161c,      // 极夜黑蓝底色 (#05161c)
        blurFactor: 0.55,
        speed: route.path === '/login' ? 2.0 : 0.4,
        zoom: 1.0,
        forceAnimate: true,
        onUpdate: markVantaRendered
      })
      // 立即触发首帧渲染并点亮，彻底消除首屏暗色空档
      if (vantaEffect?.renderer && vantaEffect?.scene && vantaEffect?.camera) {
        try {
          vantaEffect.renderer.render(vantaEffect.scene, vantaEffect.camera)
        } catch (e) {}
      }
      markVantaRendered()
    } catch (err) {
      console.warn('Vanta Fog initialization failed:', err)
    }
  }
}

function destroyVantaFog() {
  if (vantaEffect && typeof vantaEffect.destroy === 'function') {
    try {
      vantaEffect.destroy()
    } catch (e) {
      console.warn('Vanta Fog destroy warning:', e)
    }
    vantaEffect = null
  }
  if (containerRef.value) {
    containerRef.value.innerHTML = ''
  }
}

// Keep the last visible frame locally while stopping the expensive animation loop.
function freezeDynamicBackground() {
  if (!isBgVideoPaused.value) return
  const type = currentBgType.value

  try {
    frozenBackgroundFrame.value = containerRef.value?.querySelector('canvas')?.toDataURL() || null
  } catch {}

  if (type === 'galaxy') {
    galaxyController?.pause?.()
  } else if (type === 'vanta-fog') {
    if (typeof vantaEffect?.setOptions === 'function') vantaEffect.setOptions({ speed: 0 })
    else vantaEffect?.pause?.()
  }
}

function resumeDynamicBackground() {
  frozenBackgroundFrame.value = null
  const type = currentBgType.value
  if (type === 'galaxy') {
    galaxyController?.resume?.()
  } else if (type === 'vanta-fog') {
    if (typeof vantaEffect?.setOptions === 'function') {
      vantaEffect.setOptions({ speed: route.path === '/login' ? 2.0 : 0.4 })
    } else {
      vantaEffect?.play?.()
    }
  }
}

// ==========================================
// 3. 统一调度与生命周期
// ==========================================
async function refreshLocalMedia() {
  const { getLocalBackground } = await import('../utils/localBgStorage')
  const result = await getLocalBackground()
  if (!result) {
    if (localMedia.value?.url) {
      try {
        URL.revokeObjectURL(localMedia.value.url)
      } catch (e) {}
    }
    localMedia.value = null
    return
  }

  // 守卫：如果已载入相同的本地媒体，立即释放新生成的 objectURL 并保持原引用，避免触发 Vue 重新挂载与死循环
  if (
    localMedia.value &&
    localMedia.value.name === result.name &&
    localMedia.value.size === result.size &&
    localMedia.value.type === result.type
  ) {
    try {
      URL.revokeObjectURL(result.url)
    } catch (e) {}
    return
  }

  if (localMedia.value?.url) {
    try {
      URL.revokeObjectURL(localMedia.value.url)
    } catch (e) {}
  }
  localMedia.value = result
}

function handleLocalBgChanged() {
  if (currentBgType.value === 'custom-local') {
    refreshLocalMedia()
  }
}

function onOrbitPlaying() {
  isOrbitPlaying.value = true
  if (isBgVideoPaused.value) {
    defaultVideoRef.value?.pause()
  }
  onMediaLoaded()
}

function onLocalVideoPlaying() {
  if (isBgVideoPaused.value) {
    localVideoRef.value?.pause()
  }
  onMediaLoaded()
}

// ==========================================
// 电源与休眠保护管理（Power & Sleep Assertion Release）
// ==========================================
const IDLE_TIMEOUT_MS = 3 * 60 * 1000 // 3 分钟无用户操作自动暂停视频，释放操作系统 PreventUserIdleDisplaySleep 断言
let idleTimer = null
let lastActivityTime = 0
const isUserIdle = ref(false)

function getActiveVideo() {
  if (currentBgType.value === 'earth-orbit') {
    return defaultVideoRef.value
  }
  if (currentBgType.value === 'custom-local' && localMedia.value?.type === 'video') {
    return localVideoRef.value
  }
  return null
}

function pauseVideoForPowerSaving() {
  const vid = getActiveVideo()
  if (vid && !vid.paused) {
    vid.pause()
  }
}

function resumeVideoPlayback() {
  if (typeof document !== 'undefined' && document.hidden) return
  if (isUserIdle.value) return
  if (isBgVideoPaused.value) return
  const vid = getActiveVideo()
  if (vid && vid.paused) {
    vid.play().catch(() => {})
  }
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
  // 节流定时器重置（每秒最多重新安排一次定时器）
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
  try {
    const url = await getOrLoadRawOrbitVideoUrl()
    if (url && rawOrbitUrl.value !== url) {
      rawOrbitUrl.value = url
    }
  } catch (e) {
    console.warn('Failed to load raw orbit video:', e)
    if (!rawOrbitUrl.value) {
      rawOrbitUrl.value = '/api/video/earth-orbit'
    }
  }
}

function startAtmosphere(bgType) {
  if (bgType === 'earth-orbit') {
    destroyGalaxy()
    destroyVantaFog()
    if (containerRef.value) {
      containerRef.value.innerHTML = ''
    }
    if (defaultVideoRef.value && !isUserIdle.value && (typeof document === 'undefined' || !document.hidden)) {
      if (isBgVideoPaused.value) {
        defaultVideoRef.value.pause()
      } else {
        defaultVideoRef.value.play().catch(() => {})
      }
    }
    loadRawOrbit()
  } else {
    if (defaultVideoRef.value) {
      defaultVideoRef.value.pause()
    }
    if (localVideoRef.value && bgType !== 'custom-local') {
      localVideoRef.value.pause()
    }
    if (!containerRef.value) return
    if (bgType === 'clouds-static') {
      destroyGalaxy()
      destroyVantaFog()
      containerRef.value.innerHTML = ''
    } else if (bgType === 'vanta-fog') {
      destroyGalaxy()
      initVantaFog()
        .then(freezeDynamicBackground)
        .catch(onMediaLoaded)
    } else if (bgType === 'galaxy') {
      destroyVantaFog()
      initGalaxy()
        .then(freezeDynamicBackground)
        .catch(onMediaLoaded)
    } else if (bgType === 'custom-local') {
      destroyGalaxy()
      destroyVantaFog()
      containerRef.value.innerHTML = ''
      refreshLocalMedia()
    }
  }
}

function stopAtmosphere() {
  destroyGalaxy()
  destroyVantaFog()
  if (defaultVideoRef.value) {
    defaultVideoRef.value.pause()
  }
  if (localVideoRef.value) {
    localVideoRef.value.pause()
  }
  if (localMedia.value?.url) {
    try {
      URL.revokeObjectURL(localMedia.value.url)
    } catch (e) {}
    localMedia.value = null
  }
}

watch(currentBgType, (newBg) => {
  frozenBackgroundFrame.value = null
  startAtmosphere(newBg)
  nextTick(() => {
    onMediaLoaded()
  })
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
  if (currentBgType.value === 'vanta-fog') {
    if (vantaEffect && typeof vantaEffect.setOptions === 'function') {
      vantaEffect.setOptions({
        speed: newPath === '/login' ? 2.0 : 0.4
      })
    }
  } else if (currentBgType.value === 'galaxy') {
    updateSpeedTargets(newPath)
  }
})

function onMediaLoaded() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('atmosphere-media-ready'))
  }
}

function handleRawOrbitReady(e) {
  if (e?.detail?.url && rawOrbitUrl.value !== e.detail.url) {
    rawOrbitUrl.value = e.detail.url
  }
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    window.addEventListener('local-bg-changed', handleLocalBgChanged)
    window.addEventListener('laborbit-raw-orbit-ready', handleRawOrbitReady)
    USER_EVENTS.forEach(ev => {
      window.addEventListener(ev, resetUserActivity, { passive: true })
    })
    document.addEventListener('visibilitychange', handleVisibilityChange)
    resetUserActivity()
  }
  startAtmosphere(currentBgType.value)
})

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('local-bg-changed', handleLocalBgChanged)
    window.removeEventListener('laborbit-raw-orbit-ready', handleRawOrbitReady)
    USER_EVENTS.forEach(ev => {
      window.removeEventListener(ev, resetUserActivity)
    })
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
