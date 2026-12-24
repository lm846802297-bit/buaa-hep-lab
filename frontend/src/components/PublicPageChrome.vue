<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import PublicBrand from './PublicBrand.vue'
import PublicLocaleToggle from './PublicLocaleToggle.vue'
import { usePublicLocale } from '../composables/usePublicLocale'
import { isHubEnabled, getHubExternalUrl } from '../utils/siteMode'

const props = defineProps({
  active: {
    type: String,
    default: '',
  },
})

const { isEn, t, openPublicSearch } = usePublicLocale()
const menuOpen = ref(false)
const hubEnabled = computed(() => isHubEnabled())
const hubExternalUrl = computed(() => getHubExternalUrl())

const showBackTop = ref(false)
const readProgress = ref(0)
const headerRef = ref(null)
const menuToggleRef = ref(null)

function closeMenu(restoreFocus = false) {
  if (!menuOpen.value) return
  menuOpen.value = false
  if (restoreFocus === true) menuToggleRef.value?.focus?.()
}

function onDocumentKeydown(event) {
  if (event.key === 'Escape' && menuOpen.value) {
    closeMenu(true)
  }
}

function onDocumentPointerDown(event) {
  if (!menuOpen.value) return
  if (headerRef.value && !headerRef.value.contains(event.target)) {
    closeMenu(false)
  }
}

function onScroll() {
  if (typeof window === 'undefined') return
  const y = window.scrollY || 0
  showBackTop.value = y > 420
  if (typeof document !== 'undefined') {
    const doc = document.documentElement
    const maxScroll = Math.max(1, (doc?.scrollHeight || 0) - window.innerHeight)
    readProgress.value = Math.min(100, Math.max(0, Math.round((y / maxScroll) * 100)))
  }
}

function skipToMainHeading() {
  if (typeof document === 'undefined') return
  const target = document.getElementById('main-heading') || document.querySelector('main h1, .page-hero, .topic-hero')
  if (!target) return
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
  target.focus?.()
  target.scrollIntoView?.({ block: 'start' })
}

function scrollToTop() {
  if (typeof window === 'undefined') return
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
}

onMounted(() => {
  if (typeof window === 'undefined') return
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  document.addEventListener('keydown', onDocumentKeydown)
  document.addEventListener('pointerdown', onDocumentPointerDown)
})

onBeforeUnmount(() => {
  if (typeof window === 'undefined') return
  window.removeEventListener('scroll', onScroll)
  document.removeEventListener('keydown', onDocumentKeydown)
  document.removeEventListener('pointerdown', onDocumentPointerDown)
})
</script>

<template>
  <div class="subpage-read-progress" aria-hidden="true">
    <span class="subpage-read-progress-bar" :style="{ width: `${readProgress}%` }" />
  </div>
  <a href="#main-heading" class="subpage-skip-link" @click.prevent="skipToMainHeading">
    {{ isEn ? 'Skip to main content' : '跳至正文内容' }}
  </a>
  <header ref="headerRef" class="public-subpage-header">
    <PublicBrand href="/" variant="worldline" @click="closeMenu(false)" />

    <button
      ref="menuToggleRef"
      type="button"
      class="subpage-menu-toggle"
      :aria-expanded="menuOpen"
      aria-controls="public-subpage-nav"
      @click="menuOpen = !menuOpen"
    >
      {{ menuOpen ? t('nav.menuClose') : t('nav.menuOpen') }}
    </button>

    <nav
      id="public-subpage-nav"
      class="subpage-nav"
      :class="{ open: menuOpen }"
      :aria-label="t('nav.ariaLabel')"
    >
      <router-link to="/" :class="{ active: props.active === 'home' }" :aria-current="props.active === 'home' ? 'page' : undefined" @click="closeMenu(false)">{{ t('nav.home') }}</router-link>
      <a href="/#research-guides" :class="{ active: props.active === 'research' }" :aria-current="props.active === 'research' ? 'page' : undefined" @click="closeMenu(false)">{{ t('nav.guides') }}</a>
      <router-link to="/publications" :class="{ active: props.active === 'publications' }" :aria-current="props.active === 'publications' ? 'page' : undefined" @click="closeMenu(false)">{{ t('nav.publicationsFull') }}</router-link>
      <router-link to="/people" :class="{ active: props.active === 'people' }" :aria-current="props.active === 'people' ? 'page' : undefined" @click="closeMenu(false)">{{ t('nav.people') }}</router-link>
      <router-link to="/events" :class="{ active: props.active === 'events' }" :aria-current="props.active === 'events' ? 'page' : undefined" @click="closeMenu(false)">{{ t('nav.events') }}</router-link>
      <router-link to="/tools" :class="{ active: props.active === 'tools' }" :aria-current="props.active === 'tools' ? 'page' : undefined" @click="closeMenu(false)">{{ t('nav.tools') }}</router-link>
      <router-link to="/guide" :class="{ active: props.active === 'guide' }" :aria-current="props.active === 'guide' ? 'page' : undefined" @click="closeMenu(false)">{{ t('nav.projectGuide') }}</router-link>
      <router-link to="/join" :class="{ active: props.active === 'join' }" :aria-current="props.active === 'join' ? 'page' : undefined" @click="closeMenu(false)">{{ t('nav.join') }}</router-link>
      <router-link v-if="hubEnabled" to="/hub" class="subpage-hub-link" @click="closeMenu(false)">
        {{ t('nav.hub') }} <span aria-hidden="true">↗</span>
      </router-link>
      <a
        v-else-if="hubExternalUrl"
        :href="hubExternalUrl"
        class="subpage-hub-link"
        target="_blank"
        rel="noopener noreferrer"
        @click="closeMenu(false)"
      >
        {{ t('nav.hub') }} <span aria-hidden="true">↗</span>
      </a>
    </nav>

    <div class="subpage-tools">
      <button
        type="button"
        class="subpage-search-btn"
        :aria-label="t('nav.searchShortcut')"
        :title="t('nav.searchShortcut')"
        @click="openPublicSearch"
      >
        <span aria-hidden="true">⌕</span>
        <span class="search-btn-label">{{ t('nav.search') }}</span>
        <kbd aria-hidden="true">⌘K</kbd>
      </button>
      <PublicLocaleToggle />
    </div>
  </header>
  <button
    v-show="showBackTop"
    type="button"
    class="subpage-back-top"
    :aria-label="isEn ? 'Back to top' : '返回顶部'"
    :title="isEn ? 'Back to top' : '返回顶部'"
    @click="scrollToTop"
  >
    <span aria-hidden="true">↑</span>
    <span class="back-top-label">{{ isEn ? 'Top' : '顶部' }}</span>
  </button>
</template>

<style scoped>
.public-subpage-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 20px;
  min-height: 64px;
  margin-bottom: 24px;
  padding: 10px 0 14px;
  border-bottom: 1px solid var(--line, rgba(41, 65, 93, 0.2));
}

.subpage-nav {
  display: flex;
  align-items: center;
  gap: 18px;
  margin-inline: auto;
}

.subpage-nav a {
  position: relative;
  padding: 6px 0;
  color: var(--soft, var(--text));
  font-size: 13px;
  text-decoration: none;
  white-space: nowrap;
}

.subpage-nav a:hover,
.subpage-nav a.active {
  color: var(--accent);
}

.subpage-nav a.active::after {
  content: '';
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 2px;
  background: var(--accent);
}

.subpage-nav .subpage-hub-link {
  padding: 7px 12px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.24));
  border-radius: 8px;
  background: var(--surface);
  color: var(--text);
}

.subpage-nav .subpage-hub-link:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.subpage-tools {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.subpage-search-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 38px;
  padding: 0 11px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.22));
  border-radius: 10px;
  background: var(--surface);
  color: var(--soft, var(--text));
  font-size: 12px;
  cursor: pointer;
}

.subpage-search-btn:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.subpage-search-btn kbd {
  padding: 1px 5px;
  border: 1px solid var(--line);
  border-radius: 5px;
  font-size: 11px;
  color: var(--muted);
}

.subpage-menu-toggle {
  display: none;
  min-height: 38px;
  padding: 6px 12px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--surface);
  color: var(--text);
  font-size: 13px;
  cursor: pointer;
}

@media (max-width: 900px) {
  .subpage-menu-toggle {
    display: inline-flex;
    align-items: center;
    margin-left: auto;
  }
  .subpage-tools {
    order: 3;
  }
  .subpage-nav {
    display: none;
    order: 5;
    width: 100%;
    flex-wrap: wrap;
    gap: 10px 18px;
    padding-top: 8px;
    margin-inline: 0;
  }
  .subpage-nav.open {
    display: flex;
  }
}

@media (max-width: 520px) {
  .search-btn-label,
  .subpage-search-btn kbd {
    display: none;
  }
}
.subpage-back-top {
  position: fixed;
  right: 22px;
  bottom: 24px;
  z-index: 40;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 38px;
  padding: 0 13px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.24));
  border-radius: 999px;
  background: color-mix(in srgb, var(--panel-solid, var(--surface)) 94%, transparent);
  color: var(--text);
  font-family: var(--font-mono, monospace);
  font-size: 12px;
  font-weight: 600;
  box-shadow: 0 6px 20px rgba(24, 34, 48, 0.12);
  backdrop-filter: blur(8px);
  cursor: pointer;
  transition: border-color 160ms ease, color 160ms ease, transform 160ms ease;
}

.subpage-back-top:hover {
  border-color: var(--accent);
  color: var(--accent);
  transform: translateY(-2px);
}

.subpage-back-top:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

@media (max-width: 640px) {
  .subpage-back-top {
    right: 14px;
    bottom: 16px;
    padding: 0 11px;
  }
  .back-top-label {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .subpage-back-top {
    transition: none;
  }
  .subpage-back-top:hover {
    transform: none;
  }
}

.subpage-skip-link {
  position: fixed;
  top: -120px;
  left: 16px;
  z-index: 10100;
  padding: 9px 14px;
  border: 1px solid var(--accent);
  border-radius: 10px;
  background: var(--panel-solid, var(--surface));
  color: var(--accent);
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.16);
}

.subpage-skip-link:focus {
  top: 14px;
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

@media print {
  .subpage-skip-link,
  .public-subpage-chrome,
  .public-subpage-header,
  .subpage-back-top {
    display: none !important;
  }
}
.subpage-read-progress {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  z-index: 95;
  pointer-events: none;
  background: transparent;
}

.subpage-read-progress-bar {
  display: block;
  height: 100%;
  background: var(--accent, #254e7a);
  opacity: 0.72;
  transition: width 0.12s linear;
}

@media (prefers-reduced-motion: reduce) {
  .subpage-read-progress-bar {
    transition: none;
  }
}

@media print {
  .subpage-read-progress {
    display: none !important;
  }
}
</style>
