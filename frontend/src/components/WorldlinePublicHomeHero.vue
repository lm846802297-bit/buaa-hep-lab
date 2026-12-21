<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import PublicSectionNav from './PublicSectionNav.vue'
import PublicLocaleToggle from './PublicLocaleToggle.vue'
import { usePublicHeroVisual } from '../composables/usePublicHeroVisual'
import { usePublicHomeLocale } from '../composables/usePublicHomeLocale'
import { lab } from '../content/labProfile'
import PublicBrand from './PublicBrand.vue'
import { publicBrandIdentity } from '../content/brandIdentity'
import { isHubEnabled, getHubExternalUrl } from '../utils/siteMode'

const menuOpen = ref(false)
const showBackTop = ref(false)
const readProgress = ref(0)
const headerRef = ref(null)
const menuToggleRef = ref(null)

function closeMenu(restoreFocus = false) {
  if (!menuOpen.value) return
  menuOpen.value = false
  if (restoreFocus === true) menuToggleRef.value?.focus?.()
}

function onHomeScroll() {
  if (typeof window === 'undefined') return
  const y = window.scrollY || 0
  showBackTop.value = y > 520
  if (typeof document !== 'undefined') {
    const doc = document.documentElement
    const maxScroll = Math.max(1, (doc?.scrollHeight || 0) - window.innerHeight)
    readProgress.value = Math.min(100, Math.max(0, Math.round((y / maxScroll) * 100)))
  }
}

function scrollHomeToTop() {
  if (typeof window === 'undefined') return
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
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

function skipToMainContent() {
  if (typeof document === 'undefined') return
  const target = document.getElementById('research') || document.getElementById('worldline-hero-title')
  if (!target) return
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
  target.focus?.()
  target.scrollIntoView?.({ block: 'start' })
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    onHomeScroll()
    window.addEventListener('scroll', onHomeScroll, { passive: true })
  }
  if (typeof document === 'undefined') return
  document.addEventListener('keydown', onDocumentKeydown)
  document.addEventListener('pointerdown', onDocumentPointerDown)
})

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('scroll', onHomeScroll)
  }
  if (typeof document === 'undefined') return
  document.removeEventListener('keydown', onDocumentKeydown)
  document.removeEventListener('pointerdown', onDocumentPointerDown)
})
const { heroVisualModes, heroVisualMode, activeHeroVisual } = usePublicHeroVisual()
const { isEn, t, openPublicSearch } = usePublicHomeLocale()
const hubEnabled = computed(() => isHubEnabled())
const hubExternalUrl = computed(() => getHubExternalUrl())
</script>

<template>
  <div class="worldline-home" :class="'visual-' + heroVisualMode">
    <div class="home-read-progress" aria-hidden="true">
      <span class="home-read-progress-bar" :style="{ width: `${readProgress}%` }" />
    </div>
    <a href="#research" class="worldline-skip-link" @click.prevent="skipToMainContent">
      {{ isEn ? 'Skip to main content' : '跳至主要内容' }}
    </a>
    <button
      v-show="showBackTop"
      type="button"
      class="home-back-top"
      :aria-label="isEn ? 'Back to top' : '返回顶部'"
      :title="isEn ? 'Back to top' : '返回顶部'"
      @click="scrollHomeToTop"
    >
      <span aria-hidden="true">↑</span>
      <span class="home-back-top-label">{{ isEn ? 'Top' : '顶部' }}</span>
    </button>
    <PublicSectionNav keep-art-clear />
    <header ref="headerRef" class="worldline-header">
      <PublicBrand variant="worldline" @click="closeMenu(false)" />
      <button ref="menuToggleRef" class="worldline-menu-toggle" type="button" :aria-expanded="menuOpen" aria-controls="worldline-navigation" @click="menuOpen = !menuOpen">{{ menuOpen ? t('nav.menuClose') : t('nav.menuOpen') }}</button>
      <nav id="worldline-navigation" class="worldline-navigation" :class="{ open: menuOpen }" :aria-label="t('nav.ariaLabel')">
        <a href="#research" @click="menuOpen = false">{{ t('nav.research') }}</a>
        <a href="#research-guides" @click="menuOpen = false">{{ t('nav.guides') }}</a>
        <router-link to="/publications" @click="menuOpen = false">{{ t('nav.publications') }}</router-link>
        <a href="#physics-resources" @click="menuOpen = false">{{ t('nav.resources') }}</a>
        <a href="#about" @click="menuOpen = false">{{ t('nav.about') }}</a>
        <router-link to="/people" @click="menuOpen = false">{{ t('nav.people') }}</router-link>
        <router-link to="/events" @click="menuOpen = false">{{ t('nav.events') }}</router-link>
        <router-link to="/tools" @click="menuOpen = false">{{ t('nav.tools') }}</router-link>
        <router-link to="/guide" @click="menuOpen = false">{{ t('nav.projectGuide') }}</router-link>
        <router-link to="/join" @click="menuOpen = false">{{ t('nav.join') }}</router-link>
        <router-link v-if="hubEnabled" class="worldline-hub-link" to="/hub" @click="menuOpen = false">{{ t('nav.hub') }} <span aria-hidden="true">↗</span></router-link>
        <a v-else-if="hubExternalUrl" class="worldline-hub-link" :href="hubExternalUrl" target="_blank" rel="noopener noreferrer" @click="menuOpen = false">{{ t('nav.hub') }} <span aria-hidden="true">↗</span></a>
      </nav>
      <div class="worldline-header-tools">
        <button type="button" class="worldline-search-btn" :aria-label="t('nav.searchShortcut')" :title="t('nav.searchShortcut')" @click="openPublicSearch">
          <span aria-hidden="true">⌕</span>
          <kbd aria-hidden="true">⌘K</kbd>
        </button>
        <PublicLocaleToggle variant="worldline" />
      </div>
    </header>

    <section id="top" class="worldline-hero" aria-labelledby="worldline-hero-title">
      <div class="worldline-blueprint-layer" aria-hidden="true">
        <svg class="worldline-gear worldline-gear-left" viewBox="0 0 240 240" fill="none"><g stroke="currentColor" stroke-width="1"><circle cx="120" cy="120" r="82"/><circle cx="120" cy="120" r="63"/><circle cx="120" cy="120" r="25"/><circle cx="120" cy="120" r="8"/><path d="M120 2v236M2 120h236M36 36l168 168M204 36L36 204M76 2v28M164 210v28M2 76h28M210 164h28"/></g></svg>
        <svg class="worldline-detector-plan" viewBox="0 0 700 600" fill="none"><g stroke="currentColor" stroke-width="1"><circle cx="350" cy="280" r="230"/><circle cx="350" cy="280" r="205"/><circle cx="350" cy="280" r="160"/><circle cx="350" cy="280" r="118"/><circle cx="350" cy="280" r="65"/><ellipse cx="350" cy="280" rx="280" ry="110" transform="rotate(-26 350 280)"/><ellipse cx="350" cy="280" rx="275" ry="130" transform="rotate(28 350 280)"/><path d="M25 280h650M350 5v550M110 40l480 480M590 40L110 520" stroke-dasharray="3 7"/></g></svg>
        <svg class="worldline-map" viewBox="0 0 800 180" fill="none"><g stroke="currentColor" stroke-width="1"><path d="M18 90C120 30 170 150 280 92S450 32 548 92 680 142 782 76"/><path d="M20 112C130 52 190 170 290 112S450 54 550 112 690 160 780 96" stroke-dasharray="2 6"/><circle cx="75" cy="77" r="4"/><circle cx="280" cy="92" r="4"/><circle cx="548" cy="92" r="4"/><circle cx="730" cy="94" r="4"/></g></svg>
        <span class="worldline-equation equation-top">ℒ = −¼ FμνFμν + ψ̄ iγμDμψ + ⋯</span>
        <span class="worldline-equation equation-side">MATTER<br>ENERGY<br>SPACE<br>TIME<br>BEYOND</span>
        <span class="worldline-equation equation-bottom">E² = p²c² + m²c⁴</span>
        <span class="worldline-coordinate coordinate-left">QUARKS · LEPTONS</span>
        <span class="worldline-coordinate coordinate-affiliation">GAUGE BOSONS · HIGGS · BEIHANG UNIVERSITY · HIGH-ENERGY PHYSICS</span>
        <span class="worldline-coordinate coordinate-right">COLLISIONS / DETECTORS / DATA / DISCOVERY</span>
      </div>

      <div class="worldline-copy">
        <div class="worldline-eyebrow"><span aria-hidden="true"></span> {{ publicBrandIdentity.englishDescriptor.toUpperCase() }}</div>
        <h1 id="worldline-hero-title">Particle Physics<br><span>Research<br>Group</span></h1>
        <p class="worldline-intro">{{ isEn ? t('brand.intro') : lab.intro }}</p>
        <div class="worldline-actions">
          <a href="#research" class="worldline-primary-action">{{ t('hero.exploreResearch') }} <span aria-hidden="true">→</span></a>
          <a href="#about" class="worldline-secondary-action">{{ t('hero.aboutGroup') }} <span aria-hidden="true">→</span></a>
          <a href="#research-guides" class="worldline-text-action">{{ t('hero.topicGuides') }} <span aria-hidden="true">↓</span></a>
        </div>
        
      </div>

      <figure class="worldline-detector-figure" :aria-label="heroVisualMode === 'blueprint' ? activeHeroVisual.alt : undefined">
        <svg v-if="heroVisualMode === 'blueprint'" class="worldline-field-curves" viewBox="0 0 1440 860" preserveAspectRatio="xMinYMid slice" fill="none" aria-hidden="true">
          <g stroke-linecap="round">
            <path d="M-40 165 C280 235 620 170 1120 285" stroke="#456480" stroke-width="1.15" stroke-opacity="0.24"/>
            <path d="M-30 340 C310 290 660 395 1160 330" stroke="#7d99b0" stroke-width="0.95" stroke-opacity="0.22" stroke-dasharray="5 5"/>
            <path d="M-20 560 C340 470 690 535 1180 445" stroke="#c78e3e" stroke-width="1.2" stroke-opacity="0.3"/>
            <path d="M-40 720 C380 610 740 685 1140 565" stroke="#4c7882" stroke-width="1.05" stroke-opacity="0.23"/>
            <path d="M120 860 C420 590 780 360 1180 235" stroke="#456480" stroke-width="0.85" stroke-opacity="0.17" stroke-dasharray="2 5"/>
            <ellipse cx="330" cy="440" rx="210" ry="95" transform="rotate(-22 330 440)" stroke="#456480" stroke-width="0.85" stroke-opacity="0.18"/>
            <ellipse cx="330" cy="440" rx="270" ry="122" transform="rotate(-22 330 440)" stroke="#7d99b0" stroke-width="0.75" stroke-opacity="0.16" stroke-dasharray="4 5"/>
            <path d="M260 480 C248 442 276 410 314 416 C352 422 372 460 356 494 C341 524 304 532 282 512 C264 496 266 470 284 460 C298 452 314 462 312 478 C310 490 296 494 290 484" stroke="#26405c" stroke-width="1.0" stroke-opacity="0.26"/>
            <path d="M180 218 Q196 206 212 218 T244 218 T276 218" stroke="#4c7882" stroke-width="0.9" stroke-opacity="0.24"/>
          </g>
          <g>
            <circle cx="165" cy="205" r="2.6" fill="#456480" fill-opacity="0.34"/>
            <circle cx="165" cy="205" r="7.5" stroke="#456480" stroke-width="0.7" stroke-opacity="0.22"/>
            <circle cx="260" cy="480" r="2.8" fill="#26405c" fill-opacity="0.36"/>
            <circle cx="260" cy="480" r="8.2" stroke="#26405c" stroke-width="0.75" stroke-opacity="0.24"/>
            <circle cx="410" cy="330" r="2.4" fill="#c78e3e" fill-opacity="0.44"/>
            <circle cx="410" cy="330" r="6.5" fill="#d99f4c" fill-opacity="0.12"/>
            <circle cx="495" cy="512" r="2.8" fill="#c78e3e" fill-opacity="0.46"/>
            <circle cx="495" cy="512" r="7.8" stroke="#c78e3e" stroke-width="0.75" stroke-opacity="0.26"/>
            <circle cx="340" cy="625" r="2.3" fill="#4c7882" fill-opacity="0.34"/>
            <circle cx="590" cy="215" r="2.2" fill="#456480" fill-opacity="0.3"/>
            <circle cx="195" cy="680" r="2.4" fill="#4c7882" fill-opacity="0.32"/>
            <circle cx="195" cy="680" r="7" stroke="#4c7882" stroke-width="0.7" stroke-opacity="0.2"/>
            <circle cx="520" cy="665" r="2.1" fill="#7d99b0" fill-opacity="0.3"/>
            <circle cx="115" cy="365" r="2.0" fill="#c78e3e" fill-opacity="0.36"/>
            <circle cx="445" cy="190" r="2.0" fill="#4c7882" fill-opacity="0.28"/>
            <circle cx="670" cy="465" r="2.2" fill="#c78e3e" fill-opacity="0.38"/>
          </g>
        </svg>
        <div v-if="heroVisualMode === 'blueprint'" class="worldline-blueprint-window" aria-hidden="true">
          <div class="worldline-blueprint-content">
            <img class="worldline-blueprint-art" src="/images/particle-accelerator-blueprint-original.png"
              alt="" width="1672" height="941" fetchpriority="high" decoding="async">
          </div>
        </div>
        <Transition v-else name="worldline-image" mode="out-in">
          <img :key="activeHeroVisual.id" class="worldline-detector-photo" :src="activeHeroVisual.src" :alt="activeHeroVisual.alt" loading="eager" fetchpriority="high" decoding="async">
        </Transition>
        <figcaption class="worldline-image-credit">
          <a v-if="activeHeroVisual.photoPage" :href="activeHeroVisual.photoPage" target="_blank" rel="noopener noreferrer">{{ activeHeroVisual.photoCredit }}</a>
          <span v-else>{{ activeHeroVisual.photoCredit }}</span>
          <span v-if="activeHeroVisual.licenseUrl"><a :href="activeHeroVisual.licenseUrl" target="_blank" rel="noopener noreferrer">{{ activeHeroVisual.licenseLabel }}</a> · {{ activeHeroVisual.photoNote }}</span>
          <span v-else>{{ activeHeroVisual.photoNote }}</span>
          <span>{{ activeHeroVisual.caption }}</span>
          <span class="worldline-sr-only">The blueprint is conceptual artwork, not experimental event data. ATLAS detector photographs and event displays retain their original source and license attribution.</span>
        </figcaption>
      </figure>
      <div class="worldline-affiliation">{{ isEn ? t('brand.labName') : lab.name }}<template v-if="lab.provisional"> / {{ t('brand.provisional') }}</template></div>
    </section>
  </div>
</template>

<style scoped>
.worldline-home {
  --wl-ink: #202b38;
  --wl-muted: #5d6874;
  --wl-line: rgba(41, 65, 93, .2);
  --wl-paper: #f8f7f6;
  position: relative;
  isolation: isolate;
  overflow: clip;
  color: var(--wl-ink);
  background-color: var(--wl-paper);
  background-image: linear-gradient(180deg, #faf9f7 0%, #f7f6f3 100%);
  background-size: auto;
  font-family: var(--font, Inter, Arial, sans-serif);
}
.worldline-header { position: relative; z-index: 10; display: flex; align-items: center; gap: clamp(12px, 2vw, 34px); width: min(calc(100% - 64px), 1216px); min-height: 64px; margin-inline: auto; padding: 8px 0; border-bottom: 1px solid var(--wl-line); background: rgba(246,246,244,.9); }
.worldline-brand { display: inline-flex; align-items: center; gap: 10px; flex: 0 0 auto; color: var(--wl-ink); text-decoration: none; }
.worldline-brand-mark { width: 36px; height: 36px; stroke: currentColor; stroke-width: 1.2; }
.worldline-brand span { display: grid; gap: 2px; }
.worldline-brand strong { font: 500 15px/1.2 var(--serif, Georgia, serif); letter-spacing: .01em; }
.worldline-brand small { font-size: 10px; color: var(--wl-muted); white-space: nowrap; }
.worldline-navigation { display: flex; align-items: center; justify-content: center; gap: clamp(7px, 0.85vw, 14px); margin-inline: auto; }
.worldline-navigation a { position: relative; padding: 8px 0; color: var(--wl-ink); font-size: 12.5px; white-space: nowrap; text-decoration: none; white-space: nowrap; }
.worldline-navigation a:not(.worldline-hub-link)::after { position: absolute; right: 0; bottom: 2px; left: 0; height: 1px; background: currentColor; content: ''; transform: scaleX(0); transform-origin: left; transition: transform .18s ease; }
.worldline-navigation a:hover::after, .worldline-navigation a:focus-visible::after { transform: scaleX(1); }
.worldline-navigation .worldline-hub-link { padding: 10px 14px; border: 1px solid var(--wl-line); background: rgba(255,255,255,.64); }
.worldline-menu-toggle { display: none; }
.worldline-header-tools { display: inline-flex; align-items: center; gap: 6px; flex: 0 0 auto; }
.worldline-search-btn { display: inline-flex; align-items: center; gap: 6px; min-height: 36px; padding: 0 10px; border: 1px solid var(--wl-line); background: rgba(255,255,255,.68); color: var(--wl-ink); font-size: 12px; cursor: pointer; transition: border-color .18s ease, background-color .18s ease; }
.worldline-search-btn:hover { border-color: var(--wl-ink); background: rgba(255,255,255,.95); }
.worldline-search-btn kbd { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; color: var(--wl-muted); }
.worldline-hero { position: relative; display: grid; grid-template-columns: minmax(0, .96fr) minmax(0, 1.04fr); align-items: center; min-height: clamp(660px, calc(100svh - 64px), 860px); padding: clamp(44px, 5.3vw, 92px) clamp(24px, 5vw, 86px) 64px clamp(24px, calc(50vw - 512px), 640px); }
.worldline-blueprint-layer { position: absolute; inset: 0; z-index: -1; overflow: hidden; pointer-events: none; color: rgba(41,65,93,.32); }
.worldline-gear { position: absolute; width: clamp(180px, 24vw, 380px); height: auto; }
.worldline-gear-left { top: -5%; left: -7%; }
.worldline-detector-plan { position: absolute; top: -4%; left: 30%; width: min(48vw, 720px); opacity: .42; }
.worldline-map { position: absolute; bottom: 1%; left: 1%; width: min(55vw, 800px); opacity: .68; }
.worldline-equation { position: absolute; color: rgba(41,65,93,.62); font-family: var(--serif, Georgia, serif); font-style: italic; }
.equation-top { top: 3%; right: 3%; font-size: clamp(15px, 1.35vw, 24px); }
.equation-side { top: 16%; right: 1.5%; font: 500 10px/1.8 var(--font, Arial, sans-serif); letter-spacing: .2em; }
.equation-bottom { bottom: 21%; left: 8%; font-size: clamp(20px, 1.9vw, 32px); }
.worldline-coordinate { position: absolute; color: rgba(41,65,93,.66); font: 500 9px/1.8 var(--font, Arial, sans-serif); letter-spacing: .17em; }
.coordinate-left { bottom: 17%; left: 21%; }
.coordinate-affiliation { bottom: 14.5%; left: 21%; }
.worldline-affiliation { position: absolute; z-index: 3; left: clamp(24px, calc(50vw - 512px), 640px); bottom: clamp(48px, 12vh, 92px); color: #52606d; font: 500 10px/1.5 var(--font, Arial, sans-serif); letter-spacing: .06em; }
.coordinate-right { right: 2%; bottom: 10%; writing-mode: vertical-rl; }
.worldline-copy { position: relative; z-index: 3; width: min(600px, 100%); padding-block: 12px 26px; }
.worldline-eyebrow { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; max-width: 100%; margin-bottom: 16px; color: var(--wl-muted); font-size: 10px; line-height: 1.6; letter-spacing: .12em; }
.worldline-eyebrow span { width: 24px; height: 1px; background: #527a82; }
.worldline-copy h1 { max-width: 600px; margin: 0; color: #141a21; font: 400 clamp(52px, 4.2vw, 88px)/.98 var(--serif, Georgia, 'Times New Roman', serif); letter-spacing: -.055em; }
.worldline-copy h1 span { color: #1d3046; }
.worldline-intro { max-width: 430px; margin: 24px 0 0; color: #485463; font: 400 clamp(14px, 1vw, 17px)/1.75 var(--serif, Georgia, serif); }
.worldline-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 26px; }
.worldline-actions a { display: inline-flex; align-items: center; justify-content: space-between; gap: 14px; min-height: 46px; padding: 12px 14px; border: 1px solid var(--wl-line); color: var(--wl-ink); font-size: 13px; text-decoration: none; transition: transform .18s ease, background-color .18s ease; }
.worldline-actions a:hover { transform: translateY(-2px); }
.worldline-actions .worldline-primary-action { background: #202d3d; color: #fffdf7; border-color: #202d3d; }
.worldline-actions .worldline-secondary-action { background: rgba(255,255,255,.58); }
.worldline-actions .worldline-text-action { border-color: transparent; border-bottom-color: var(--wl-line); background: transparent; }
.worldline-detector-figure { position: absolute; z-index: 1; top: 0; right: 0; bottom: 0; width: 66%; margin: 0; overflow: hidden; background: #d9dfe0; }
.worldline-detector-figure::before { position: absolute; z-index: 2; inset: 0; background: linear-gradient(90deg, var(--wl-paper) 0%, rgba(245,245,243,.84) 8%, rgba(245,245,243,.25) 29%, transparent 50%), linear-gradient(0deg, rgba(245,245,243,.14), transparent 35%); content: ''; pointer-events: none; }
.worldline-home.visual-blueprint .worldline-blueprint-layer { display: none; }
.worldline-home.visual-blueprint .worldline-detector-figure {
  top: 0; right: 0; bottom: 0; left: 0; width: 100%;
  background-color: var(--wl-paper);
  background-image: none;
}
.worldline-field-curves {
  position: absolute;
  inset: 0;
  z-index: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: visible;
}
.worldline-home.visual-blueprint .worldline-detector-figure::before { display: none; }
/* The supplied 1672×941 design is a flattened mockup. The first 81 rows
   show a sample navbar; clip them, then mask only the mockup's headline and
   copy. The unmasked detector, structure, and annotations stay at full opacity. */
.worldline-blueprint-window {
  position: absolute;
  z-index: 1;
  top: 0;
  right: 0;
  width: auto;
  height: 100%;
  aspect-ratio: 1672 / 860;
  overflow: hidden;
  pointer-events: none;
  --wl-art-fade: linear-gradient(to right, transparent, #000 min(24%, 340px));
  -webkit-mask-image: var(--wl-art-fade);
  mask-image: var(--wl-art-fade);
}
.worldline-blueprint-content {
  position: absolute;
  top: -9.419%; /* -81 / 860: exclude the mockup header */
  right: 0;
  width: 100%;
  aspect-ratio: 1672 / 941;
  /* Source blueprint copy has been cleaned seamlessly onto drafting paper;
     keep a continuous mask while preserving detector protection geometry. */
  --wl-hide-title: linear-gradient(to right, #000 0%, #000 55%, #000 100%);
  -webkit-mask-image: var(--wl-hide-title);
  mask-image: var(--wl-hide-title);
}
.worldline-blueprint-art {
  display: block;
  width: 100%;
  height: auto;
  /* Cleaned archival blueprint canvas flows seamlessly behind live typography. */
  --wl-hide-copy:
    linear-gradient(to right, #000 0%, #000 48%, #000 100%),
    linear-gradient(to bottom, #000 0%, #000 100%);
  -webkit-mask-image: var(--wl-hide-copy);
  mask-image: var(--wl-hide-copy);
}
.worldline-home.visual-blueprint .worldline-image-credit {
  left: clamp(24px, calc(50vw - 512px), 640px);
  right: auto;
  bottom: 12px;
  max-width: min(38%, 450px);
  padding: 0;
  justify-content: flex-start;
  background: transparent;
}
.worldline-detector-photo { width: 100%; height: 100%; object-fit: cover; object-position: center; filter: saturate(.78) contrast(.96); transition: filter .25s ease, opacity .22s ease; }
.worldline-image-enter-active, .worldline-image-leave-active { transition: opacity .22s ease; }
.worldline-image-enter-from, .worldline-image-leave-to { opacity: 0; }
.visual-terminal .worldline-detector-photo { filter: saturate(.96) contrast(1.04); }
.visual-photo .worldline-detector-photo { filter: saturate(.84) contrast(.98); }
.worldline-visual-controls { position: absolute; z-index: 5; top: clamp(18px, 3vw, 42px); right: clamp(16px, 3vw, 42px); display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 4px; padding: 4px; border: 1px solid rgba(41,65,93,.22); background: rgba(255,254,250,.92); box-shadow: 0 4px 18px rgba(25,39,54,.08); }
.worldline-visual-controls button { min-height: 32px; padding: 7px 10px; border: 1px solid transparent; background: transparent; color: #354353; font-size: 11px; white-space: nowrap; cursor: pointer; }
.worldline-visual-controls button.active { background: #25384b; color: #fffdf7; }
.worldline-visual-controls button:focus-visible, .worldline-navigation a:focus-visible, .worldline-actions a:focus-visible { outline: 2px solid #527a82; outline-offset: 3px; }
.worldline-image-credit { position: absolute; z-index: 4; right: 22px; bottom: 12px; left: 20%; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 5px 16px; padding: 7px 10px; background: rgba(255,254,250,.88); color: #344252; font: 500 9px/1.5 var(--font, Arial, sans-serif); }
.worldline-image-credit a { color: inherit; text-underline-offset: 2px; }
.worldline-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
.visual-photo .worldline-detector-figure::before, .visual-terminal .worldline-detector-figure::before { background: linear-gradient(90deg, var(--wl-paper) 0%, rgba(245,245,243,.62) 8%, rgba(245,245,243,.08) 28%, transparent 45%), linear-gradient(0deg, rgba(245,245,243,.1), transparent 32%); }
@media (min-width: 1600px) {
  .worldline-hero { padding-left: clamp(24px, calc(50vw - 512px), 640px); }
  .worldline-copy { width: min(600px, 100%); }
  .worldline-copy h1 { font-size: clamp(76px, 4.2vw, 88px); }
}
@media (max-width: 1120px) {
  .worldline-header { width: calc(100% - 48px); gap: 16px; padding-inline: 0; }
  .worldline-navigation { gap: 12px; }
  .worldline-navigation a { font-size: 12px; }
  .worldline-brand small { display: none; }
  .worldline-hero { grid-template-columns: minmax(0, 1fr); min-height: 700px; }
  .worldline-copy { width: min(58%, 620px); }
  .worldline-copy h1 { font-size: clamp(50px, 6vw, 76px); }
  .worldline-detector-figure { width: 63%; }
  .worldline-detector-figure::before { background: linear-gradient(90deg, var(--wl-paper) 0%, rgba(245,245,243,.92) 9%, rgba(245,245,243,.48) 36%, transparent 70%); }
}
@media (max-width: 820px) {
  .worldline-field-curves { display: none; }
  .worldline-home.visual-blueprint .worldline-detector-figure { position: relative; inset: auto; width: calc(100% + 44px); height: auto; margin: 20px -22px 0; }
  .worldline-blueprint-window { position: relative; width: 100%; height: auto; --wl-art-fade: linear-gradient(to bottom, transparent, #000 min(20%, 76px)); }
  .worldline-home.visual-blueprint .worldline-image-credit { position: static; max-width: none; padding: 8px 14px; border-top: 1px solid var(--wl-line); }
  .worldline-header { width: calc(100% - 32px); min-height: 66px; padding: 10px 0; }
  .worldline-brand-mark { width: 30px; height: 30px; }
  .worldline-brand strong { font-size: 14px; }
  .worldline-menu-toggle { display: inline-flex; align-items: center; justify-content: center; min-height: 38px; margin-left: auto; padding: 8px 11px; border: 1px solid var(--wl-line); background: rgba(255,255,255,.75); color: var(--wl-ink); font-size: 12px; }
  .worldline-navigation { position: absolute; top: calc(100% - 1px); right: 12px; left: 12px; display: none; align-items: stretch; gap: 0; padding: 8px 14px; border: 1px solid var(--wl-line); background: #fffefa; box-shadow: 0 14px 28px rgba(32,43,56,.12); }
  .worldline-navigation.open { display: flex; flex-direction: column; }
  .worldline-navigation a { padding: 11px 0; font-size: 13px; }
  .worldline-hero { display: block; min-height: 760px; padding: 34px 22px 40px; }
  .worldline-copy { width: 100%; padding-top: 24px; }
  .worldline-copy h1 { max-width: 95%; font-size: clamp(43px, 10vw, 64px); line-height: 1.02; }
  .worldline-eyebrow { max-width: 80%; margin-bottom: 22px; font-size: 9px; letter-spacing: .14em; }
  .worldline-intro { max-width: 92%; margin-top: 20px; font-size: 14px; }
  .worldline-actions { max-width: 440px; margin-top: 22px; gap: 8px; }
  .worldline-actions a { min-height: 42px; padding: 10px 11px; gap: 12px; font-size: 12px; }
  .worldline-detector-figure { position: relative; top: auto; right: auto; bottom: auto; width: calc(100% + 44px); height: 360px; margin: 20px -22px 0; }
  .worldline-detector-figure::before { background: linear-gradient(180deg, var(--wl-paper) 0%, rgba(245,245,243,.9) 7%, rgba(245,245,243,.18) 28%, transparent 48%), linear-gradient(0deg, rgba(245,245,243,.12), transparent 24%); }
  .worldline-visual-controls { top: 14px; right: 12px; left: 12px; justify-content: center; gap: 2px; padding: 3px; }
  .worldline-visual-controls button { min-height: 30px; padding: 6px 8px; font-size: 10px; }
  .worldline-image-credit { right: 8px; bottom: 8px; left: 8px; justify-content: flex-start; font-size: 8px; }
  .worldline-equation.equation-top { top: 4%; right: 5%; font-size: 10px; }
  .worldline-equation.equation-side, .worldline-coordinate.coordinate-right { display: none; }
  .worldline-gear-left { top: 6%; left: -18%; width: 58vw; }
  .worldline-detector-plan { top: 14%; left: 32%; width: 78vw; }
  .worldline-map { bottom: 2%; left: -10%; width: 90vw; }
  .worldline-coordinate.coordinate-left { bottom: 8%; left: 8%; font-size: 7px; }
  .worldline-coordinate.coordinate-affiliation, .worldline-affiliation { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .worldline-navigation a::after, .worldline-actions a, .worldline-detector-photo, .worldline-image-enter-active, .worldline-image-leave-active { transition: none; }
}
.worldline-skip-link {
  position: fixed;
  top: -64px;
  left: 16px;
  z-index: 10100;
  padding: 10px 16px;
  border-radius: 10px;
  background: var(--wl-ink, #202b38);
  color: #f8f7f6;
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  box-shadow: 0 8px 24px rgba(18, 28, 42, 0.25);
  transition: top 0.16s ease;
}

.worldline-skip-link:focus {
  top: 12px;
  outline: 2px solid #c78e3e;
  outline-offset: 2px;
}

.home-read-progress {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  z-index: 10050;
  pointer-events: none;
  background: transparent;
}

.home-read-progress-bar {
  display: block;
  height: 100%;
  width: 0;
  background: linear-gradient(90deg, var(--wl-ink, #202b38), #c78e3e);
  transition: width 0.08s linear;
}

.home-back-top {
  position: fixed;
  left: 20px;
  bottom: 22px;
  z-index: 90;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 9px 13px;
  border: 1px solid rgba(32, 43, 56, 0.22);
  border-radius: 999px;
  background: rgba(248, 246, 239, 0.94);
  color: var(--wl-ink, #202b38);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  box-shadow: 0 6px 18px rgba(18, 28, 42, 0.12);
  backdrop-filter: blur(8px);
  transition: border-color 0.16s ease, transform 0.16s ease, background-color 0.16s ease;
}

.home-back-top:hover {
  border-color: var(--wl-ink, #202b38);
  transform: translateY(-2px);
}

.home-back-top:focus-visible,
.worldline-menu-toggle:focus-visible,
.worldline-search-btn:focus-visible,
.worldline-navigation a:focus-visible,
.worldline-actions a:focus-visible {
  outline: 2px solid #254e7a;
  outline-offset: 2px;
}

@media (max-width: 820px) {
  .home-back-top {
    left: 14px;
    bottom: 16px;
    padding: 8px 11px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .worldline-skip-link,
  .home-read-progress-bar,
  .home-back-top {
    transition: none;
  }
}

@media print {
  .home-read-progress,
  .home-back-top,
  .worldline-skip-link,
  .worldline-menu-toggle,
  .worldline-header-tools {
    display: none !important;
  }
}
</style>
