import { computed, getCurrentInstance, onMounted, ref, watch } from 'vue'
import { usePublicLocaleState } from './publicLocaleState'

export const HERO_VISUAL_MODE_KEY = 'labhub_public_hero_visual_mode'

// Only the blueprint composition is published. The former "ATLAS 实景" and "碰撞事件"
// modes pointed at Wikimedia Commons files that do not resolve for visitors, so the hero
// rendered an empty 950x836 grey box while still showing the borrowed attribution. The
// owner rejected both images, so they are removed rather than re-hosted. Keeping the list
// as the single source of truth makes the mode switcher disappear on its own, because the
// templates render one button per entry.
export const publicHeroVisualModes = [
  {
    id: 'blueprint',
    label: '蓝图叠加',
    labelEn: 'Blueprint Overlay',
    src: '/images/particle-accelerator-blueprint.avif',
    alt: '暖白工程蓝图、机械齿轮、粒子加速器与碰撞轨迹组成的概念插画；并非真实实验事件显示图。',
    altEn: 'Conceptual illustration combining warm-white engineering blueprints, mechanical gears, a particle accelerator, and collision tracks; not an experimental event display.',
    photoPage: null,
    photoCredit: 'Scientific Atelier · 粒子加速器蓝图概念插画',
    photoCreditEn: 'Scientific Atelier · Conceptual Particle Accelerator Blueprint',
    licenseLabel: null,
    licenseUrl: null,
    photoNote: '课题组提供的视觉参考图 · 非实验数据',
    photoNoteEn: 'Conceptual visual reference provided by the group · Non-experimental illustration',
    caption: 'SCIENTIFIC ATELIER · BLUEPRINT'
  }
]

const VALID_HERO_VISUAL_IDS = new Set(publicHeroVisualModes.map(m => m.id))

export function usePublicHeroVisual() {
  const { isEn } = usePublicLocaleState()
  const heroVisualMode = ref('blueprint')
  const activeHeroVisual = computed(() => {
    const mode = publicHeroVisualModes.find(item => item.id === heroVisualMode.value) || publicHeroVisualModes[0]
    if (!isEn.value) return mode
    return {
      ...mode,
      label: mode.labelEn || mode.label,
      alt: mode.altEn || mode.alt,
      photoCredit: mode.photoCreditEn || mode.photoCredit,
      photoNote: mode.photoNoteEn || mode.photoNote,
    }
  })

  watch(heroVisualMode, mode => {
    const safeMode = VALID_HERO_VISUAL_IDS.has(mode) ? mode : 'blueprint'
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(HERO_VISUAL_MODE_KEY, safeMode)
      }
    } catch {}
  })

  if (getCurrentInstance()) onMounted(() => {
    try {
      if (typeof localStorage === 'undefined') return
      const savedMode = localStorage.getItem(HERO_VISUAL_MODE_KEY)
      if (VALID_HERO_VISUAL_IDS.has(savedMode)) heroVisualMode.value = savedMode
      // A visitor who previously selected a removed mode keeps a stale value in storage;
      // reset it so the class list and the stored state cannot drift apart.
      else localStorage.setItem(HERO_VISUAL_MODE_KEY, 'blueprint')
    } catch {}
  })

  return { heroVisualModes: publicHeroVisualModes, heroVisualMode, activeHeroVisual }
}
