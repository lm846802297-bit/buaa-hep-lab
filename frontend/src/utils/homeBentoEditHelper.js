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
