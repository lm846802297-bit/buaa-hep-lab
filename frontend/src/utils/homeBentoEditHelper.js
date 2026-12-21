export function buildHomeBentoDragController({
  createBentoDragController,
  engine,
  state,
  onAfterLayoutMutation,
}) {
  return createBentoDragController({
    ...state,
    startDragSession: engine.startDragSession,
    previewDragOver: engine.previewDragOver,
    commitDragSession: engine.commitDragSession,
    cancelDragSession: engine.cancelDragSession,
    clearDragSnapshot: engine.clearDragSnapshot,
    removeWidgetFromLayout: engine.removeWidgetFromLayout,
    saveHomeGridLayout: engine.saveHomeGridLayout,
    onAfterLayoutMutation,
  })
}

export function applyHomeWidgetAddition({
  engine,
  widgetId,
  size,
  targetPlacementCell,
  targetSlot1Index,
  onAfterMutation,
}) {
  let preferredPos = null
  if (size === 'medium-wide') {
    preferredPos = { slot1Index: targetSlot1Index.value ?? 1 }
  } else if (targetPlacementCell.value) {
    preferredPos = targetPlacementCell.value
  }
  engine?.addWidgetToLayout(widgetId, size, preferredPos)
  targetPlacementCell.value = null
  targetSlot1Index.value = null
  onAfterMutation?.()
}

export function applyHomeLayoutReset({ engine, onAfterMutation }) {
  engine?.resetHomeGridLayout()
  onAfterMutation?.()
}
