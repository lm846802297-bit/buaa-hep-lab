import { afterEach, describe, expect, it, vi } from 'vitest'
import { ref, nextTick } from 'vue'
import { mountLazyWeekDragScope, dispatchLazyPointerDown } from './homeWeekDragRuntime.js'

describe('homeWeekDragRuntime', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('bridges reactive refs between lazy week drag scope and host refs', async () => {
    const inst = {
      containerRef: ref(null),
      trackRef: ref(null),
      isDragging: ref(false),
      dragOffset: ref(0),
      dragDirection: ref(0),
      isThresholdMet: ref(false),
      trackStyle: ref({}),
    }
    const refs = {
      containerRef: ref({ id: 'c1' }),
      trackRef: ref({ id: 't1' }),
      isDragging: ref(false),
      dragOffset: ref(0),
      dragDirection: ref(0),
      isThresholdMet: ref(false),
      trackStyle: ref({}),
    }

    const { dragScope } = mountLazyWeekDragScope({
      useWeekDrag: () => inst,
      options: {},
      refs,
    })

    expect(inst.containerRef.value).toEqual({ id: 'c1' })
    inst.isDragging.value = true
    inst.dragOffset.value = 42
    await nextTick()
    expect(refs.isDragging.value).toBe(true)
    expect(refs.dragOffset.value).toBe(42)
    dragScope.stop()
  })

  it('forwards pointer down after lazy load unless released or disposed first', async () => {
    const listeners = new Map()
    vi.stubGlobal('window', {
      addEventListener: vi.fn((t, fn) => listeners.set(t, fn)),
      removeEventListener: vi.fn((t) => listeners.delete(t)),
    })

    const onPointerDown = vi.fn()
    let resolveInst
    dispatchLazyPointerDown({ clientX: 50 }, {
      ensureLoaded: () => new Promise((r) => { resolveInst = r }),
      isDisposed: () => false,
    })
    resolveInst({ onPointerDown })
    await new Promise((r) => setTimeout(r, 10))
    expect(onPointerDown).toHaveBeenCalledWith({ clientX: 50 })

    // Released before load resolves
    const onPointerDown2 = vi.fn()
    let resolveInst2
    dispatchLazyPointerDown({ clientX: 80 }, {
      ensureLoaded: () => new Promise((r) => { resolveInst2 = r }),
      isDisposed: () => false,
    })
    listeners.get('pointerup')?.()
    resolveInst2({ onPointerDown: onPointerDown2 })
    await new Promise((r) => setTimeout(r, 10))
    expect(onPointerDown2).not.toHaveBeenCalled()
  })
})
