import { describe, expect, it, vi } from 'vitest'
import {
  buildHomeBentoDragController,
  applyHomeWidgetAddition,
  applyHomeLayoutReset,
} from './homeBentoEditHelper.js'

describe('homeBentoEditHelper', () => {
  it('wires engine methods into buildHomeBentoDragController', () => {
    const createBentoDragController = vi.fn((cfg) => cfg)
    const engine = {
      startDragSession: vi.fn(),
      previewDragOver: vi.fn(),
      commitDragSession: vi.fn(),
      cancelDragSession: vi.fn(),
      clearDragSnapshot: vi.fn(),
      removeWidgetFromLayout: vi.fn(),
      saveHomeGridLayout: vi.fn(),
    }
    const onAfterLayoutMutation = vi.fn()
    const result = buildHomeBentoDragController({
      createBentoDragController,
      engine,
      state: { isHomeEditMode: { value: true } },
      onAfterLayoutMutation,
    })
    expect(createBentoDragController).toHaveBeenCalledTimes(1)
    expect(result.startDragSession).toBe(engine.startDragSession)
    expect(result.onAfterLayoutMutation).toBe(onAfterLayoutMutation)
  })

  it('dispatches widget addition for medium-wide and grid placements and resets targets', () => {
    const engine = {
      addWidgetToLayout: vi.fn(),
      resetHomeGridLayout: vi.fn(),
    }
    const targetPlacementCell = { value: { col: 2, row: 3 } }
    const targetSlot1Index = { value: 0 }
    const onAfterMutation = vi.fn()

    applyHomeWidgetAddition({
      engine,
      widgetId: 'weather',
      size: 'medium-wide',
      targetPlacementCell,
      targetSlot1Index,
      onAfterMutation,
    })
    expect(engine.addWidgetToLayout).toHaveBeenCalledWith('weather', 'medium-wide', { slot1Index: 0 })
    expect(targetPlacementCell.value).toBeNull()
    expect(targetSlot1Index.value).toBeNull()

    targetPlacementCell.value = { col: 1, row: 2 }
    applyHomeWidgetAddition({
      engine,
      widgetId: 'arxiv',
      size: 'small',
      targetPlacementCell,
      targetSlot1Index,
      onAfterMutation,
    })
    expect(engine.addWidgetToLayout).toHaveBeenLastCalledWith('arxiv', 'small', { col: 1, row: 2 })

    applyHomeLayoutReset({ engine, onAfterMutation })
    expect(engine.resetHomeGridLayout).toHaveBeenCalledTimes(1)
    expect(onAfterMutation).toHaveBeenCalledTimes(3)
  })
})
