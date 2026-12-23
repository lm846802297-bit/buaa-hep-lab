import { afterEach, describe, expect, it, vi } from 'vitest'
import { getFocusableElements, trapDialogTabKey } from './focusTrap.js'

function makeEl({ ariaHidden = null, hidden = false } = {}) {
  return {
    focus: vi.fn(),
    getAttribute: (name) => (name === 'aria-hidden' ? ariaHidden : null),
    hasAttribute: (name) => (name === 'hidden' ? hidden : false),
  }
}

describe('focusTrap', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('filters out null, aria-hidden, and hidden elements safely', () => {
    expect(getFocusableElements(null)).toEqual([])
    expect(getFocusableElements({})).toEqual([])

    const visible = makeEl()
    const ariaHidden = makeEl({ ariaHidden: 'true' })
    const hidden = makeEl({ hidden: true })
    const container = {
      querySelectorAll: () => [null, visible, ariaHidden, hidden, {}],
    }
    expect(getFocusableElements(container)).toEqual([visible])
  })

  it('traps Tab and Shift+Tab within dialog boundaries and guards null events', () => {
    const first = makeEl()
    const last = makeEl()
    const container = {
      querySelectorAll: () => [first, last],
      contains: (node) => node === first || node === last,
    }

    expect(trapDialogTabKey(null, container)).toBe(false)
    expect(trapDialogTabKey({ key: 'Enter' }, container)).toBe(false)

    vi.stubGlobal('document', { activeElement: last })
    const evForward = { key: 'Tab', shiftKey: false, preventDefault: vi.fn() }
    expect(trapDialogTabKey(evForward, container)).toBe(true)
    expect(evForward.preventDefault).toHaveBeenCalledTimes(1)
    expect(first.focus).toHaveBeenCalledTimes(1)

    vi.stubGlobal('document', { activeElement: first })
    const evBack = { key: 'Tab', shiftKey: true, preventDefault: vi.fn() }
    expect(trapDialogTabKey(evBack, container)).toBe(true)
    expect(evBack.preventDefault).toHaveBeenCalledTimes(1)
    expect(last.focus).toHaveBeenCalledTimes(1)

    // Active element inside and not on boundary should not intercept
    const mid = makeEl()
    const container3 = {
      querySelectorAll: () => [first, mid, last],
      contains: (node) => [first, mid, last].includes(node),
    }
    vi.stubGlobal('document', { activeElement: mid })
    const evMid = { key: 'Tab', shiftKey: false, preventDefault: vi.fn() }
    expect(trapDialogTabKey(evMid, container3)).toBe(false)
    expect(evMid.preventDefault).not.toHaveBeenCalled()
  })
})
