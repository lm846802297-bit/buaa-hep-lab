import { computed, ref, shallowRef } from 'vue'

// Lightweight shared reactive tutorial state so workbench shell components
// (App, Navbar, DemoModeBanner, CommandPalette, AccountView, SetupView) can
// open/close/observe the tutorial without pulling the 45 kB step catalog in
// useTutorial.js into the initial workbench bundle.
export const showTutorial = ref(false)
export const currentStepIndex = ref(0)
export const currentSubStepIndex = ref(0)
export const isMandatory = ref(false)
export const userRole = ref('student')

const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/
const subStepResolver = shallowRef(null)

function normalizeTutorialRole(role) {
  if (typeof role !== 'string' || CONTROL_CHAR_RE.test(role)) return 'student'
  const trimmed = role.trim()
  return trimmed ? trimmed.slice(0, 32) : 'student'
}

export function registerTutorialSubStepResolver(resolver) {
  subStepResolver.value = typeof resolver === 'function' ? resolver : null
}

const currentSubStep = computed(() => {
  if (subStepResolver.value) {
    return subStepResolver.value()
  }
  if (currentStepIndex.value === 0 && currentSubStepIndex.value === 0) {
    return { id: 'home_pin_sidebar' }
  }
  return null
})

export function openTutorial(options = {}) {
  if (typeof window !== 'undefined') {
    const p = window.location?.pathname || ''
    const h = window.location?.hash || ''
    if (p.includes('/setup') || p.includes('/login') || h.includes('/setup') || h.includes('/login')) {
      return
    }
  }
  const opts = options && typeof options === 'object' ? options : {}
  userRole.value = normalizeTutorialRole(opts.role)
  isMandatory.value = !!opts.mandatory
  currentStepIndex.value = 0
  currentSubStepIndex.value = 0
  showTutorial.value = true
}

export function closeTutorial() {
  showTutorial.value = false
}

export function setUserRole(role) {
  userRole.value = normalizeTutorialRole(role)
}

export function useTutorialState() {
  return {
    showTutorial,
    currentStepIndex,
    currentSubStepIndex,
    currentSubStep,
    isMandatory,
    userRole,
    openTutorial,
    closeTutorial,
    setUserRole,
  }
}
