<script setup>
import { computed, shallowRef } from 'vue'
import { PHOSPHOR_CORE_PATHS, PHOSPHOR_FILL_PATHS } from './icons/phosphorPaths'

const extraPhosphorPaths = shallowRef(null)
let extraPhosphorPromise = null

function ensureExtraPhosphorPaths() {
  if (extraPhosphorPaths.value) return
  if (!extraPhosphorPromise) {
    extraPhosphorPromise = import('./icons/phosphorExtraPaths')
      .then((mod) => {
        extraPhosphorPaths.value = mod.PHOSPHOR_EXTRA_PATHS || {}
      })
      .catch(() => {
        extraPhosphorPromise = null
      })
  }
}
import { CUSTOM_ICON_SPECS } from './icons/customIconSpecs'

const props = defineProps({
  name: String,
  size: { type: [Number, String], default: 20 },
  weight: { type: String, default: 'regular' }
})



const icons = {
  edit: 'PhPencilSimple',
  star: 'PhStar',
  left: 'PhArrowLeft',
  'arrow-left': 'PhArrowLeft',
  right: 'PhArrowRight',
  'arrow-right': 'PhArrowRight',
  external: 'PhArrowUpRight',
  'arrow-up-right': 'PhArrowUpRight',
  calendar: 'IconSchedule',
  check: 'PhCheck',
  close: 'PhX',
  menu: 'PhList',
  list: 'PhList',
  plus: 'PhPlus',
  minus: 'PhMinus',
  search: 'PhMagnifyingGlass',
  book: 'PhBookOpen',
  'book-open': 'PhBookOpen',
  article: 'PhArticle',
  'file-text': 'PhArticle',
  paper: 'PhArticle',
  drag: 'PhDotsSixVertical',
  undo: 'PhArrowCounterClockwise',
  refresh: 'PhArrowCounterClockwise',
  logout: 'PhSignOut',
  'sign-out': 'PhSignOut',
  bookmark: 'PhBookmarkSimple',
  warning: 'PhWarningCircle',
  'alert-circle': 'PhWarningCircle',
  down: 'PhCaretDown',
  clock: 'PhClock',
  location: 'PhMapPin',
  user: 'PhUser',
  save: 'PhFloppyDisk',
  trash: 'PhTrash',
  sparkle: 'PhSparkle',
  atom: 'PhAtom',
  compass: 'PhCompass',
  globe: 'PhGlobeHemisphereWest',
  cpu: 'PhCpu',
  database: 'PhDatabase',
  envelope: 'PhEnvelopeSimple',
  mail: 'PhEnvelopeSimple',
  'paper-plane': 'PhPaperPlaneTilt',
  send: 'PhPaperPlaneTilt',
  headphones: 'PhHeadphones',
  heart: 'PhHeart',
  robot: 'IconRobot',
  bot: 'IconRobot',
  style: 'IconStyle',
  '风格': 'IconStyle',
  clothes: 'IconStyle',
  '服饰': 'IconStyle',
  gear: 'PhGear',
  settings: 'PhGear',
  stop: 'PhStop',
  image: 'PhImage',
  chat: 'PhChatCircleDots',
  translate: 'PhTranslate',
  copy: 'PhCopy',
  download: 'PhDownloadSimple',
  bell: 'PhBell',
  notice: 'PhBell',
  workbench: 'IconWorkbench',
  'feed-paper': 'IconFeedPaper',
  'paper-library': 'IconPaperLibrary',
  'resource-db': 'IconResourceDb',
  schedule: 'IconSchedule',
  '工作台': 'IconWorkbench',
  '文献推荐': 'IconFeedPaper',
  '学术日程': 'IconSchedule',
  '文献库': 'IconPaperLibrary',
  '资料库': 'IconResourceDb',
  sparkles: 'PhSparkle',
  x: 'PhX',
  palette: 'IconStyle',
  layout: 'IconWorkbench',
  folder: 'IconResourceDb',
  users: 'PhUser',
  key: 'PhGear',
  shield: 'PhWarningCircle',
  info: 'PhWarningCircle',
  attachment: 'PhPaperclip',
  paperclip: 'PhPaperclip',
  link: 'PhLink',
  filter: 'PhFunnel',
  eye: 'PhEye',
  microphone: 'PhMicrophone',
  font: 'PhTextT'
}

const resolvedKey = computed(() => icons[props.name] || 'PhArticle')
const customSpec = computed(() => CUSTOM_ICON_SPECS[resolvedKey.value] || null)
const svgPath = computed(() => {
  const key = resolvedKey.value
  if (props.weight === 'fill' && PHOSPHOR_FILL_PATHS[key]) {
    return PHOSPHOR_FILL_PATHS[key]
  }
  if (PHOSPHOR_CORE_PATHS[key]) {
    return PHOSPHOR_CORE_PATHS[key]
  }
  const extra = extraPhosphorPaths.value
  if (extra && extra[key]) {
    return extra[key]
  }
  if (!extra) {
    ensureExtraPhosphorPaths()
  }
  return PHOSPHOR_CORE_PATHS.PhArticle
})
</script>
<template>
  <svg
    v-if="customSpec"
    xmlns="http://www.w3.org/2000/svg"
    :viewBox="customSpec.viewBox"
    :width="size"
    :height="size"
    :fill="customSpec.stroke ? 'none' : 'currentColor'"
    :stroke="customSpec.stroke ? 'currentColor' : undefined"
    :stroke-width="customSpec.sw"
    :stroke-linecap="customSpec.stroke ? 'round' : undefined"
    :stroke-linejoin="customSpec.stroke ? 'round' : undefined"
    aria-hidden="true"
    :class="['app-icon', customSpec.cls]"
  >
    <rect
      v-for="(r, idx) in customSpec.rects"
      :key="'r' + idx"
      :x="r[0]"
      :y="r[1]"
      :width="r[2]"
      :height="r[3]"
      :rx="r[4]"
      fill="none"
    />
    <path
      v-for="(p, idx) in customSpec.paths"
      :key="'p' + idx"
      :d="Array.isArray(p) ? p[0] : p"
      :stroke-width="Array.isArray(p) ? p[1] : undefined"
      :fill="customSpec.stroke ? 'none' : undefined"
    />
  </svg>
  <svg
    v-else
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 256 256"
    :width="size"
    :height="size"
    fill="currentColor"
    aria-hidden="true"
    class="app-icon"
  ><path :d="svgPath" /></svg>
</template>

<style scoped>
.icon-feed-paper,
.icon-feed-paper *,
.icon-robot,
.icon-robot * {
  fill: none !important;
  stroke: currentColor;
}
</style>
