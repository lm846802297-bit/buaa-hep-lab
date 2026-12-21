import { effectScope, watchEffect } from 'vue'

export function mountLazyWeekDragScope({ useWeekDrag, options, refs }) {
  const dragScope = effectScope(true)
  const realInst = dragScope.run(() => {
    const inst = useWeekDrag(options)
    watchEffect(() => { inst.containerRef.value = refs.containerRef.value })
    watchEffect(() => { inst.trackRef.value = refs.trackRef.value })
    watchEffect(() => {
      refs.isDragging.value = inst.isDragging.value
      refs.dragOffset.value = inst.dragOffset.value
      refs.dragDirection.value = inst.dragDirection.value
      refs.isThresholdMet.value = inst.isThresholdMet.value
      refs.trackStyle.value = inst.trackStyle.value
    })
    return inst
  })
  return { dragScope, realInst }
}

export function dispatchLazyPointerDown(e, { ensureLoaded, isDisposed }) {
  if (typeof window === 'undefined') return
  let releasedBeforeLoad = false
  const markReleased = () => { releasedBeforeLoad = true }
  window.addEventListener('pointerup', markReleased, { once: true })
  window.addEventListener('pointercancel', markReleased, { once: true })
  ensureLoaded().then((inst) => {
    window.removeEventListener('pointerup', markReleased)
    window.removeEventListener('pointercancel', markReleased)
    if (inst && !isDisposed() && !releasedBeforeLoad) {
      inst.onPointerDown(e)
    }
  })
}
