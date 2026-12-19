const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

export function getFocusableElements(container) {
  if (!container || typeof container.querySelectorAll !== 'function') return []
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(el => {
    if (el.getAttribute('aria-hidden') === 'true') return false
    if (el.hasAttribute('hidden')) return false
    return true
  })
}

export function trapDialogTabKey(event, container) {
  if (event.key !== 'Tab' || !container) return false
  const focusables = getFocusableElements(container)
  if (!focusables.length) return false
  const first = focusables[0]
  const last = focusables[focusables.length - 1]
  const active = typeof document !== 'undefined' ? document.activeElement : null
  if (event.shiftKey) {
    if (!active || active === first || !container.contains(active)) {
      event.preventDefault()
      last.focus()
      return true
    }
  } else if (!active || active === last || !container.contains(active)) {
    event.preventDefault()
    first.focus()
    return true
  }
  return false
}
