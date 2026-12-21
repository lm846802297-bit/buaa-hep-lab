export function createBentoDragController({
  isHomeEditMode,
  isPointerDragging,
  dragItem,
  dragStartPos,
  dragPointerPos,
  dragCardRect,
  isOverDeleteZone,
  deleteZoneRef,
  forecastRightRef,
  totalGridRows,
  slot1Config,
  rightGridConfig,
  startDragSession,
  previewDragOver,
  commitDragSession,
  cancelDragSession,
  clearDragSnapshot,
  removeWidgetFromLayout,
  saveHomeGridLayout,
  onAfterLayoutMutation,
}) {
  function onGlobalPointerMove(e) {
    if (!dragItem.value) return

    if (!isPointerDragging.value) {
      const dist = Math.hypot(e.clientX - dragStartPos.value.x, e.clientY - dragStartPos.value.y)
      if (dist > 4) {
        window.getSelection()?.removeAllRanges()
        isPointerDragging.value = true
        if (!dragItem.value.isSlot1) {
          startDragSession(dragItem.value.id)
        }
      }
    }

    if (isPointerDragging.value) {
      e.preventDefault()
      window.getSelection()?.removeAllRanges()
      dragPointerPos.value = { x: e.clientX, y: e.clientY }

      // 1. 双重检测屏幕底部“移到此处删除”碰撞
      let inDz = false
      if (deleteZoneRef.value) {
        const dzRect = deleteZoneRef.value.getBoundingClientRect()
        inDz = (
          e.clientX >= dzRect.left - 45 &&
          e.clientX <= dzRect.right + 45 &&
          e.clientY >= dzRect.top - 45 &&
          e.clientY <= dzRect.bottom + 45
        )
      }
      // 视口底部兜底：光标接近屏幕底部中央时自动激活删除区
      if (!inDz && e.clientY >= window.innerHeight - 100 && Math.abs(e.clientX - window.innerWidth / 2) < 220) {
        inDz = true
      }
      isOverDeleteZone.value = inDz
      if (inDz) {
        return
      }

      // 2. 检测右侧 Bento 网格碰撞并灵敏磁吸（仅当拖拽的不是 1 号位时）
      if (!dragItem.value.isSlot1) {
        const gridEl = forecastRightRef.value?.$el || forecastRightRef.value
        if (gridEl) {
          const gridRect = gridEl.getBoundingClientRect()
          if (
            e.clientX >= gridRect.left - 60 &&
            e.clientX <= gridRect.right + 60 &&
            e.clientY >= gridRect.top - 60 &&
            e.clientY <= gridRect.bottom + 60
          ) {
            let targetCol = 1
            if (dragItem.value.colSpan === 1) {
              const cardCenterX = (e.clientX - dragCardRect.value.offsetX + dragCardRect.value.width / 2) - gridRect.left
              targetCol = cardCenterX < gridRect.width / 2 ? 1 : 2
            }

            const cardTopY = (e.clientY - dragCardRect.value.offsetY) - gridRect.top
            const rowStride = gridRect.height / totalGridRows.value
            const maxTargetRow = Math.max(1, totalGridRows.value - (dragItem.value.rowSpan || 1) + 1)
            const targetRow = Math.min(
              maxTargetRow,
              Math.max(1, Math.round(cardTopY / rowStride) + 1),
            )

            previewDragOver(dragItem.value.id, targetCol, targetRow)
          }
        }
      } else if (dragItem.value.isSlot1 && slot1Config.value.type === 'medium-wide') {
        const slot1El = document.querySelector('.home-custom-slot1-wrapper')
        if (slot1El) {
          const rect = slot1El.getBoundingClientRect()
          if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
            const hoveredIdx = e.clientX < rect.left + rect.width / 2 ? 0 : 1
            if (slot1Config.value.items.length === 2) {
              const curIdx = slot1Config.value.items.findIndex((it) => it.id === dragItem.value.id)
              if (curIdx !== -1) {
                const curSlotIdx = typeof slot1Config.value.items[curIdx].slot1Index === 'number'
                  ? slot1Config.value.items[curIdx].slot1Index
                  : curIdx
                if (curSlotIdx !== hoveredIdx) {
                  const otherIdx = curIdx === 0 ? 1 : 0
                  slot1Config.value.items[curIdx].slot1Index = hoveredIdx
                  slot1Config.value.items[otherIdx].slot1Index = curSlotIdx
                  slot1Config.value.items.sort((a, b) => (a.slot1Index ?? 0) - (b.slot1Index ?? 0))
                  slot1Config.value = {
                    type: 'medium-wide',
                    items: [...slot1Config.value.items],
                  }
                }
              }
            } else if (slot1Config.value.items.length === 1) {
              const singleItem = slot1Config.value.items[0]
              const curSlotIdx = typeof singleItem.slot1Index === 'number' ? singleItem.slot1Index : 0
              if (curSlotIdx !== hoveredIdx) {
                singleItem.slot1Index = hoveredIdx
                slot1Config.value = {
                  type: 'medium-wide',
                  items: [{ ...singleItem, slot1Index: hoveredIdx }],
                }
              }
            }
          }
        }
      }
    }
  }

  function cleanupDragListeners() {
    window.removeEventListener('pointermove', onGlobalPointerMove)
    window.removeEventListener('pointerup', onGlobalPointerUp)
    window.removeEventListener('pointercancel', onGlobalPointerCancel)
    window.removeEventListener('keydown', onGlobalKeyDown)
    document.body.classList.remove('is-bento-dragging')
  }

  function onGlobalPointerUp() {
    cleanupDragListeners()

    if (isPointerDragging.value && dragItem.value) {
      if (isOverDeleteZone.value) {
        removeWidgetFromLayout(dragItem.value.id, !!dragItem.value.isSlot1)
        clearDragSnapshot()
      } else if (!dragItem.value.isSlot1) {
        commitDragSession()
      } else {
        saveHomeGridLayout(slot1Config.value, rightGridConfig.value)
        cancelDragSession()
      }
      onAfterLayoutMutation?.()
    }

    isPointerDragging.value = false
    dragItem.value = null
    isOverDeleteZone.value = false
  }

  function onGlobalPointerCancel() {
    cleanupDragListeners()
    if (isPointerDragging.value) {
      cancelDragSession()
      onAfterLayoutMutation?.()
    }
    isPointerDragging.value = false
    dragItem.value = null
    isOverDeleteZone.value = false
  }

  function onGlobalKeyDown(e) {
    if (e.key === 'Escape') {
      onGlobalPointerCancel()
    }
  }

  function onCardPointerDown(e, item, isSlot1 = false) {
    if (!isHomeEditMode.value || e.button !== 0) return
    if (e.target.closest('button')) return

    window.getSelection()?.removeAllRanges()
    e.preventDefault()

    const cardEl = e.currentTarget
    const rect = cardEl.getBoundingClientRect()

    dragItem.value = { ...item, isSlot1 }
    dragStartPos.value = { x: e.clientX, y: e.clientY }
    dragPointerPos.value = { x: e.clientX, y: e.clientY }
    dragCardRect.value = {
      width: rect.width,
      height: rect.height,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
    }

    window.addEventListener('pointermove', onGlobalPointerMove, { passive: false })
    window.addEventListener('pointerup', onGlobalPointerUp)
    window.addEventListener('pointercancel', onGlobalPointerCancel)
    window.addEventListener('keydown', onGlobalKeyDown)
  }

  return {
    onCardPointerDown,
    cleanupDragListeners,
  }
}
