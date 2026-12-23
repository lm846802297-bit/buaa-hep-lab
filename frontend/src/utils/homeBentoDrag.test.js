import { afterEach, describe, expect, it, vi } from 'vitest'
import { createBentoDragController } from './homeBentoDrag.js'

function makeRef(value) {
  return { value }
}

describe('homeBentoDrag', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('tracks drag lifecycle across grid preview, commit, delete zone, and Escape cancel', () => {
    const listeners = new Map()
    const removeAllRanges = vi.fn()
    const bodyClasses = new Set(['is-bento-dragging'])

    vi.stubGlobal('window', {
      innerWidth: 1200,
      innerHeight: 800,
      getSelection: () => ({ removeAllRanges }),
      addEventListener: vi.fn((type, fn) => listeners.set(type, fn)),
      removeEventListener: vi.fn((type) => listeners.delete(type)),
    })
    vi.stubGlobal('document', {
      body: { classList: { remove: (c) => bodyClasses.delete(c) } },
      querySelector: () => null,
    })

    const isHomeEditMode = makeRef(true)
    const isPointerDragging = makeRef(false)
    const dragItem = makeRef(null)
    const dragStartPos = makeRef({ x: 0, y: 0 })
    const dragPointerPos = makeRef({ x: 0, y: 0 })
    const dragCardRect = makeRef({ width: 0, height: 0, offsetX: 0, offsetY: 0 })
    const isOverDeleteZone = makeRef(false)
    const deleteZoneRef = makeRef({
      getBoundingClientRect: () => ({ left: 500, right: 700, top: 720, bottom: 780 }),
    })
    const forecastRightRef = makeRef({
      getBoundingClientRect: () => ({ left: 100, right: 500, top: 100, bottom: 500, width: 400, height: 400 }),
    })

    const deps = {
      isHomeEditMode,
      isPointerDragging,
      dragItem,
      dragStartPos,
      dragPointerPos,
      dragCardRect,
      isOverDeleteZone,
      deleteZoneRef,
      forecastRightRef,
      totalGridRows: makeRef(4),
      slot1Config: makeRef({ type: 'medium-wide', items: [{ id: 's1', slot1Index: 0 }] }),
      rightGridConfig: makeRef([]),
      startDragSession: vi.fn(),
      previewDragOver: vi.fn(),
      commitDragSession: vi.fn(),
      cancelDragSession: vi.fn(),
      clearDragSnapshot: vi.fn(),
      removeWidgetFromLayout: vi.fn(),
      saveHomeGridLayout: vi.fn(),
      onAfterLayoutMutation: vi.fn(),
    }

    const { onCardPointerDown } = createBentoDragController(deps)

    // Ignored when button click or right-click
    onCardPointerDown({ button: 2, target: { closest: () => null } }, { id: 'w1' })
    expect(dragItem.value).toBeNull()
    onCardPointerDown({ button: 0, target: { closest: () => ({}) } }, { id: 'w1' })
    expect(dragItem.value).toBeNull()

    // Normal drag and commit
    const downEvt = {
      button: 0,
      clientX: 150,
      clientY: 150,
      target: { closest: () => null },
      currentTarget: { getBoundingClientRect: () => ({ left: 120, top: 120, width: 160, height: 80 }) },
      preventDefault: vi.fn(),
    }
    onCardPointerDown(downEvt, { id: 'w1', colSpan: 1, rowSpan: 1 }, false)
    expect(dragItem.value.id).toBe('w1')

    listeners.get('pointermove')({ clientX: 380, clientY: 260, preventDefault: vi.fn() })
    expect(isPointerDragging.value).toBe(true)
    expect(deps.startDragSession).toHaveBeenCalledWith('w1')
    expect(deps.previewDragOver).toHaveBeenCalledWith('w1', 2, 2)

    listeners.get('pointerup')()
    expect(deps.commitDragSession).toHaveBeenCalledTimes(1)
    expect(deps.onAfterLayoutMutation).toHaveBeenCalledTimes(1)
    expect(isPointerDragging.value).toBe(false)
    expect(dragItem.value).toBeNull()

    // Drag into delete zone
    onCardPointerDown(downEvt, { id: 'w2', colSpan: 1, rowSpan: 1 }, false)
    listeners.get('pointermove')({ clientX: 600, clientY: 750, preventDefault: vi.fn() })
    expect(isOverDeleteZone.value).toBe(true)
    listeners.get('pointerup')()
    expect(deps.removeWidgetFromLayout).toHaveBeenCalledWith('w2', false)
    expect(deps.clearDragSnapshot).toHaveBeenCalledTimes(1)

    // Escape key cancels active drag
    onCardPointerDown(downEvt, { id: 'w3', colSpan: 1, rowSpan: 1 }, false)
    listeners.get('pointermove')({ clientX: 250, clientY: 250, preventDefault: vi.fn() })
    listeners.get('keydown')({ key: 'Escape' })
    expect(deps.cancelDragSession).toHaveBeenCalledTimes(1)
    expect(dragItem.value).toBeNull()
  })
})
