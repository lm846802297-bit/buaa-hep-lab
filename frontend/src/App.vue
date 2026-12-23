<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch, defineAsyncComponent } from 'vue'
import { useRoute } from 'vue-router'
import { useTutorialState } from './composables/tutorialState'
const Navbar = defineAsyncComponent(() => import('./components/Navbar.vue'))
const MobileHeader = defineAsyncComponent(() => import('./components/MobileHeader.vue'))
const MobileNavBar = defineAsyncComponent(() => import('./components/MobileNavBar.vue'))
const FeedbackHost = defineAsyncComponent(() => import('./components/FeedbackHost.vue'))
const NoticeScanBanner = defineAsyncComponent(() => import('./components/NoticeScanBanner.vue'))
const PublicSearchModal = defineAsyncComponent(() => import('./components/PublicSearchModal.vue'))
const WorldlineEffects = defineAsyncComponent(() => import('./components/WorldlineEffects.vue'))
const ForecastAtmosphere = defineAsyncComponent(() => import('./components/ForecastAtmosphere.vue'))
const MidAutumnMooncakes = defineAsyncComponent(() => import('./components/MidAutumnMooncakes.vue'))
const NationalDayCelebration = defineAsyncComponent(() => import('./components/NationalDayCelebration.vue'))
const SystemTutorialModal = defineAsyncComponent(() => import('./components/SystemTutorialModal.vue'))
const DemoModeBanner = defineAsyncComponent(() => import('./components/DemoModeBanner.vue'))
const runMotion = (fn, el, done) => import('./composables/motion').then((m) => m[fn](el, done)).catch(() => done?.())
const enterPage = (el, done) => runMotion('enterPage', el, done)
const leavePage = (el, done) => runMotion('leavePage', el, done)
import { usePublicLocaleState } from './composables/publicLocaleState'
import { isDemoMode } from './mock/isDemoFlag'
import { applyThemeToDOM, currentBgType, currentColorScheme } from './composables/themeRuntime'

const WorkspaceSession = defineAsyncComponent(() => import('./components/WorkspaceSession.vue'))
const WorkspaceCommandPalette = defineAsyncComponent(() => import('./components/WorkspaceCommandPalette.vue'))
const HepUtilityDrawer = defineAsyncComponent(() => import('./components/HepUtilityDrawer.vue'))

const route = useRoute()
const { isEn, searchModalOpen, openPublicSearch, closePublicSearch } = usePublicLocaleState()
const searchModalLoaded = ref(false)
watch(searchModalOpen, open => { if (open) searchModalLoaded.value = true }, { immediate: true })
const isPublic = computed(() => !!route.meta.public)
// These public views own their main landmark so they can also be prerendered alone.
const publicPageOwnsMain = computed(() => isPublic.value && ['PublicPeople', 'PublicEvents', 'PublicPublications', 'PublicTools', 'PublicGuide', 'PublicJoin', 'ResearchTopic'].includes(route.name))
watch(isPublic, value => {
  document.documentElement.dataset.publicPage = String(value)
  // Keep the public site on its brand theme, then restore the user's selected
  // workspace theme automatically when navigating back into the collaboration area.
  applyThemeToDOM(currentColorScheme.value, currentBgType.value)
}, { immediate: true })
const isExcludedRoute = computed(() => isPublic.value || ['/login', '/quick-share', '/setup'].includes(route.path))
const showNavbar = computed(() => !isExcludedRoute.value)
const isHome = computed(() => route.path === '/hub')
const isAssistant = computed(() => route.path === '/assistant')
const isDemo = computed(() => isDemoMode())
const shouldMountWorldlineEffects = computed(() => isPublic.value || (!isExcludedRoute.value && (currentColorScheme.value === 'worldline-console' || route.path === '/style')))
const worldlineEffectsLoaded = ref(false)
watch(shouldMountWorldlineEffects, active => {
  if (active) worldlineEffectsLoaded.value = true
}, { immediate: true })

function safeGetStorage(key) {
  try { return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null } catch { return null }
}

function safeSetStorage(key, value) {
  try { if (typeof localStorage !== 'undefined') localStorage.setItem(key, value) } catch {}
}

const isPinned = ref(safeGetStorage('sidebar_pinned') === 'true')

const { showTutorial, openTutorial, closeTutorial } = useTutorialState()
async function checkTutorialEligibility() {
  const token = safeGetStorage('labhub_token') || safeGetStorage('laborbit_token')
  if (!token || isExcludedRoute.value) return
  const { runTutorialEligibilityCheck } = await import('./utils/tutorialEligibility')
  return runTutorialEligibilityCheck(token, openTutorial)
}

watch(() => route.path, () => {
  isPinned.value = safeGetStorage('sidebar_pinned') === 'true'
  if (isExcludedRoute.value) closeTutorial()
  else checkTutorialEligibility()
}, { immediate: true })

function handlePublicSearchShortcut(event) {
  if (!isPublic.value) return
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    if (searchModalOpen.value) closePublicSearch()
    else openPublicSearch()
    return
  }
  if (
    event.key === '/' &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !searchModalOpen.value
  ) {
    const tag = event.target?.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target?.isContentEditable) {
      return
    }
    event.preventDefault()
    openPublicSearch()
  }
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', handlePublicSearchShortcut)
  }
})

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handlePublicSearchShortcut)
  }
})

function onUpdatePinned(val) {
  isPinned.value = val
  safeSetStorage('sidebar_pinned', String(val))
}
</script>

<template>
  <div class="app-shell" :class="{ 'is-home': isHome, 'has-sidebar': showNavbar, 'sidebar-collapsed': !isPinned && showNavbar }">
    <WorkspaceSession v-if="showNavbar" />
    <template v-if="worldlineEffectsLoaded"><WorldlineEffects /></template>
    <PublicSearchModal v-if="isPublic && searchModalLoaded" />
    <ForecastAtmosphere v-if="!isPublic && currentBgType !== 'paper'" />
    <MidAutumnMooncakes v-if="!isPublic" />
    <NationalDayCelebration v-if="!isPublic" />
    <a href="#main-content" class="skip-link">{{ isEn ? 'Skip to main content' : '跳到主要内容' }}</a>
    <MobileHeader v-if="showNavbar" />
    <Navbar v-if="showNavbar" :pinned="isPinned" @update:pinned="onUpdatePinned" />
    <component :is="publicPageOwnsMain ? 'div' : 'main'" :id="publicPageOwnsMain ? undefined : 'main-content'" :class="!showNavbar ? 'public-workspace' : (isHome ? 'home-workspace' : (isAssistant ? 'assistant-workspace' : 'workspace'))">
      <router-view v-slot="{ Component }">
        <component v-if="isPublic" :is="Component" :key="route.path" :id="publicPageOwnsMain ? 'main-content' : undefined" :tabindex="publicPageOwnsMain ? -1 : undefined" />
        <Transition v-else :css="false" mode="out-in" @enter="enterPage" @leave="leavePage">
          <KeepAlive include="AssistantView">
            <component :is="Component" :key="route.path" />
          </KeepAlive>
        </Transition>
      </router-view>
    </component>
    <MobileNavBar v-if="showNavbar" />
    <WorkspaceCommandPalette v-if="showNavbar" @toggle-pin="onUpdatePinned(!isPinned)" />
    <HepUtilityDrawer v-if="showNavbar" />
    <FeedbackHost v-if="!isPublic" />
    <NoticeScanBanner v-if="!isPublic" />
    <SystemTutorialModal v-if="!isPublic && showTutorial" />
    <DemoModeBanner v-if="isDemo && !isExcludedRoute" />
    <div v-if="isDemo && !isExcludedRoute" class="demo-watermark-overlay" aria-hidden="true"></div>
  </div>
</template>

<style>
.skip-link {
  position: fixed;
  top: -60px;
  left: 20px;
  background: var(--accent);
  color: var(--accent-ink);
  padding: 10px 20px;
  z-index: 200;
  border-radius: 9999px;
  font-weight: 500;
  font-size: 13px;
}
.skip-link:focus { top: 12px; }
.home-workspace { width: 100%; min-width: 0; }
.assistant-workspace {
  width: 100%;
  height: 100vh;
  max-width: none;
  margin: 0;
  padding: 0;
  overflow: hidden;
}

.demo-watermark-overlay {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 9980;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='480' height='340' viewBox='0 0 480 340'%3E%3Cg transform='rotate(-22 240 170)'%3E%3Ctext x='240' y='135' text-anchor='middle' dominant-baseline='central' fill='%23ffffff' fill-opacity='0.085' font-size='56' font-family='system-ui, -apple-system, sans-serif' font-weight='600' letter-spacing='4'%3E%E8%99%9A%E6%9E%84%E4%BF%A1%E6%81%AF%3C/text%3E%3Ctext x='240' y='205' text-anchor='middle' dominant-baseline='central' fill='%23ffffff' fill-opacity='0.085' font-size='56' font-family='system-ui, -apple-system, sans-serif' font-weight='600' letter-spacing='4'%3E%E4%BB%85%E4%BE%9B%E5%B1%95%E7%A4%BA%3C/text%3E%3C/g%3E%3C/svg%3E");
  background-size: 480px 340px;
}

@media (max-width: 640px) {
  .demo-watermark-overlay {
    background-size: 280px 198px;
  }
}
</style>
