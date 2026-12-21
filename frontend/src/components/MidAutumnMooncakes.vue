<script setup>
import { computed, ref, watchEffect } from 'vue'
import { isMidAutumnFestival } from '../utils/midAutumn'

const isMidAutumn = computed(() => isMidAutumnFestival())
const mooncakes = ref([])

watchEffect(() => {
  if (!isMidAutumn.value || mooncakes.value.length) return
  import('../utils/midAutumnAssets').then((mod) => {
    mooncakes.value = mod.MID_AUTUMN_MOONCAKES
  })
})
</script>

<template>
  <div v-if="isMidAutumn" class="mid-autumn-mooncakes-container" aria-hidden="true">
    <div
      v-for="cake in mooncakes"
      :key="cake.id"
      class="mooncake-fall-track"
      :style="{
        left: `${cake.left}vw`,
        animationDuration: `${cake.fallDuration}s`,
        animationDelay: `${cake.delay}s`
      }"
    >
      <div
        class="mooncake-sway"
        :style="{
          animationDuration: `${cake.swayDuration}s`,
          animationDelay: `${cake.swayDelay}s`,
          '--sway-x': `${cake.swayRange}px`
        }"
      >
        <img
          src="/assets/icons/mooncake.svg"
          alt=""
          class="mooncake-img"
          draggable="false"
          :style="{
            width: `${cake.size}px`,
            height: `${cake.size}px`,
            opacity: cake.opacity
          }"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.mid-autumn-mooncakes-container {
  position: fixed;
  inset: 0;
  pointer-events: none;
  user-select: none;
  z-index: 99;
  overflow: hidden;
}

.mooncake-fall-track {
  position: absolute;
  top: -80px;
  animation-name: mooncake-fall;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  will-change: transform;
}

.mooncake-sway {
  animation-name: mooncake-sway-motion;
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
  animation-direction: alternate;
  will-change: transform;
}

.mooncake-img {
  display: block;
  user-select: none;
  pointer-events: none;
  filter: drop-shadow(0 4px 10px rgba(180, 110, 30, 0.35));
}

@keyframes mooncake-fall {
  0% {
    transform: translateY(-80px);
  }
  100% {
    transform: translateY(calc(100vh + 100px));
  }
}

@keyframes mooncake-sway-motion {
  0% {
    transform: translateX(calc(-1 * var(--sway-x, 20px))) rotate(-14deg);
  }
  100% {
    transform: translateX(var(--sway-x, 20px)) rotate(16deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .mid-autumn-mooncakes-container {
    display: none;
  }
}
</style>
