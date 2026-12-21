<script setup>
import { computed, ref, watchEffect } from 'vue'
import { isNationalDayHoliday } from '../utils/nationalDay'

const isNationalDay = computed(() => isNationalDayHoliday())

const defaultFlagPath = '/assets/icons/national-flag.svg'
const basePrefix = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/'
const flagIconUrl = basePrefix !== '/'
  ? `${basePrefix.replace(/\/$/, '')}/assets/icons/national-flag.svg`
  : defaultFlagPath

const BALLOON_COLORS = ['#ef4444', '#f59e0b', '#f43f5e', '#38bdf8', '#fb923c', '#c084fc', '#eab308', '#34d399', '#dc2626', '#fb7185']
const BALLOON_SVG_PATH = ref('')
const flags = ref([])
const balloons = ref([])

watchEffect(() => {
  if (!isNationalDay.value || BALLOON_SVG_PATH.value) return
  import('../utils/nationalDayAssets').then((mod) => {
    BALLOON_SVG_PATH.value = mod.BALLOON_SVG_PATH
    flags.value = mod.NATIONAL_DAY_FLAGS
    balloons.value = mod.buildNationalDayBalloons(BALLOON_COLORS)
  })
})
</script>

<template>
  <div v-if="isNationalDay" class="national-day-celebration-container" aria-hidden="true">
    <!-- 1. 红旗自上而下飘落 -->
    <div
      v-for="flag in flags"
      :key="`flag-${flag.id}`"
      class="national-flag-fall-track"
      :style="{
        left: `${flag.left}vw`,
        animationDuration: `${flag.fallDuration}s`,
        animationDelay: `${flag.delay}s`
      }"
    >
      <div
        class="national-flag-sway"
        :style="{
          animationDuration: `${flag.swayDuration}s`,
          animationDelay: `${flag.swayDelay}s`,
          '--sway-x': `${flag.swayRange}px`
        }"
      >
        <img
          :src="flagIconUrl"
          alt=""
          class="national-flag-img"
          draggable="false"
          :style="{
            width: `${flag.size}px`,
            height: `${flag.size}px`,
            opacity: flag.opacity
          }"
        />
      </div>
    </div>

    <!-- 2. 欢庆气球自下而上缓缓升空 -->
    <div
      v-for="balloon in balloons"
      :key="`balloon-${balloon.id}`"
      class="celebration-balloon-rise-track"
      :style="{
        left: `${balloon.left}vw`,
        animationDuration: `${balloon.riseDuration}s`,
        animationDelay: `${balloon.delay}s`
      }"
    >
      <div
        class="celebration-balloon-sway"
        :style="{
          animationDuration: `${balloon.swayDuration}s`,
          animationDelay: `${balloon.swayDelay}s`,
          '--sway-x': `${balloon.swayRange}px`
        }"
      >
        <svg
          viewBox="0 0 1024 1024"
          class="celebration-balloon-svg"
          draggable="false"
          aria-hidden="true"
          :style="{
            width: `${balloon.size}px`,
            height: `${balloon.size}px`,
            color: balloon.color,
            filter: `drop-shadow(0 4px 12px ${balloon.glow})`,
            opacity: balloon.opacity
          }"
        >
          <path :d="BALLOON_SVG_PATH" fill="currentColor" />
        </svg>
      </div>
    </div>
  </div>
</template>

<style scoped>
.national-day-celebration-container {
  position: fixed;
  inset: 0;
  pointer-events: none;
  user-select: none;
  z-index: 99;
  overflow: hidden;
}

/* 红旗飘落轨道与摆动 */
.national-flag-fall-track {
  position: absolute;
  top: -80px;
  animation-name: national-flag-fall;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  will-change: transform;
}

.national-flag-sway {
  animation-name: national-flag-sway-motion;
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
  animation-direction: alternate;
  will-change: transform;
}

.national-flag-img {
  display: block;
  user-select: none;
  pointer-events: none;
  filter: drop-shadow(0 4px 12px rgba(222, 41, 16, 0.45));
}

@keyframes national-flag-fall {
  0% {
    transform: translateY(-80px);
  }
  100% {
    transform: translateY(calc(100vh + 100px));
  }
}

@keyframes national-flag-sway-motion {
  0% {
    transform: translateX(calc(-1 * var(--sway-x, 22px))) rotate(-12deg);
  }
  100% {
    transform: translateX(var(--sway-x, 22px)) rotate(14deg);
  }
}

/* 气球升空轨道与轻盈微摇 */
.celebration-balloon-rise-track {
  position: absolute;
  bottom: -80px;
  animation-name: celebration-balloon-rise;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  will-change: transform;
}

.celebration-balloon-sway {
  animation-name: celebration-balloon-sway-motion;
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
  animation-direction: alternate;
  will-change: transform;
}

.celebration-balloon-svg {
  display: block;
  user-select: none;
  pointer-events: none;
}

@keyframes celebration-balloon-rise {
  0% {
    transform: translateY(0);
  }
  100% {
    transform: translateY(calc(-100vh - 160px));
  }
}

@keyframes celebration-balloon-sway-motion {
  0% {
    transform: translateX(calc(-1 * var(--sway-x, 18px))) rotate(-8deg);
  }
  100% {
    transform: translateX(var(--sway-x, 18px)) rotate(9deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .national-day-celebration-container {
    display: none;
  }
}
</style>
