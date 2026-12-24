<script setup>
defineProps({
  mode: { type: String, required: true },
})
</script>

<template>
  <template v-if="mode === 'layer'">
    <svg class="worldline-gear worldline-gear-left" viewBox="0 0 240 240" fill="none" aria-hidden="true"><g stroke="currentColor" stroke-width="1"><circle cx="120" cy="120" r="82"/><circle cx="120" cy="120" r="63"/><circle cx="120" cy="120" r="25"/><circle cx="120" cy="120" r="8"/><path d="M120 2v236M2 120h236M36 36l168 168M204 36L36 204M76 2v28M164 210v28M2 76h28M210 164h28"/></g></svg>
    <svg class="worldline-detector-plan" viewBox="0 0 700 600" fill="none" aria-hidden="true"><g stroke="currentColor" stroke-width="1"><circle cx="350" cy="280" r="230"/><circle cx="350" cy="280" r="205"/><circle cx="350" cy="280" r="160"/><circle cx="350" cy="280" r="118"/><circle cx="350" cy="280" r="65"/><ellipse cx="350" cy="280" rx="280" ry="110" transform="rotate(-26 350 280)"/><ellipse cx="350" cy="280" rx="275" ry="130" transform="rotate(28 350 280)"/><path d="M25 280h650M350 5v550M110 40l480 480M590 40L110 520" stroke-dasharray="3 7"/></g></svg>
    <svg class="worldline-map" viewBox="0 0 800 180" fill="none" aria-hidden="true"><g stroke="currentColor" stroke-width="1"><path d="M18 90C120 30 170 150 280 92S450 32 548 92 680 142 782 76"/><path d="M20 112C130 52 190 170 290 112S450 54 550 112 690 160 780 96" stroke-dasharray="2 6"/><circle cx="75" cy="77" r="4"/><circle cx="280" cy="92" r="4"/><circle cx="548" cy="92" r="4"/><circle cx="730" cy="94" r="4"/></g></svg>
  </template>
  <svg v-else-if="mode === 'curves'" class="worldline-field-curves" viewBox="0 0 1440 860" preserveAspectRatio="xMinYMid slice" fill="none" aria-hidden="true">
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
</template>

<style scoped>
.worldline-gear { position: absolute; width: clamp(180px, 24vw, 380px); height: auto; }
.worldline-gear-left { top: -5%; left: -7%; }
.worldline-detector-plan { position: absolute; top: -4%; left: 30%; width: min(48vw, 720px); opacity: .42; }
.worldline-map { position: absolute; bottom: 1%; left: 1%; width: min(55vw, 800px); opacity: .68; }
.worldline-field-curves {
  position: absolute;
  inset: 0;
  z-index: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: visible;
}
@media (max-width: 820px) {
  .worldline-field-curves { display: none; }
  .worldline-gear-left { top: 6%; left: -18%; width: 58vw; }
  .worldline-detector-plan { top: 14%; left: 32%; width: 78vw; }
  .worldline-map { bottom: 2%; left: -10%; width: 90vw; }
}
</style>
