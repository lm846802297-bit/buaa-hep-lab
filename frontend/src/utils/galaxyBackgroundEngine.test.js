import { afterEach, describe, expect, it, vi } from 'vitest'

const loseContext = vi.fn()
const renderSpy = vi.fn()
const setSizeSpy = vi.fn()

vi.mock('ogl', () => {
  class Renderer {
    constructor() {
      const classes = new Set()
      this.gl = {
        COLOR_BUFFER_BIT: 16384,
        clearColor: vi.fn(),
        clear: vi.fn(),
        getExtension: vi.fn(() => ({ loseContext })),
        canvas: {
          width: 800,
          height: 600,
          parentNode: null,
          classList: {
            add: (c) => classes.add(c),
            contains: (c) => classes.has(c),
          },
        },
      }
    }
    setSize(w, h) {
      setSizeSpy(w, h)
      this.gl.canvas.width = w
      this.gl.canvas.height = h
    }
    render(arg) {
      renderSpy(arg)
    }
  }
  class Triangle {}
  class Program {
    constructor(_gl, opts) {
      this.uniforms = opts.uniforms
    }
  }
  class Mesh {
    constructor(_gl, opts) {
      this.geometry = opts.geometry
      this.program = opts.program
    }
  }
  class Color extends Array {
    constructor(r, g, b) {
      super(r, g, b)
    }
  }
  return { Renderer, Program, Mesh, Color, Triangle }
})

import { createGalaxyBackground } from './galaxyBackgroundEngine.js'

describe('galaxyBackgroundEngine', () => {
  afterEach(() => {
    vi.clearAllMocks()
    vi.unstubAllGlobals()
  })

  it('returns null immediately if deactivated before mount completes', async () => {
    const res = await createGalaxyBackground({}, { isStillActive: () => false })
    expect(res).toBeNull()
  })

  it('mounts WebGL canvas, handles pointer/resize/pause/resume, and cleans up on destroy', async () => {
    const listeners = new Map()
    const rafCallbacks = []
    const disconnectSpy = vi.fn()
    const observeSpy = vi.fn()

    class MockResizeObserver {
      observe(el) { observeSpy(el) }
      disconnect() { disconnectSpy() }
    }
    vi.stubGlobal('ResizeObserver', MockResizeObserver)
    vi.stubGlobal('window', {
      devicePixelRatio: 2,
      innerWidth: 1024,
      innerHeight: 768,
      ResizeObserver: MockResizeObserver,
      addEventListener: vi.fn((type, fn) => listeners.set(type, fn)),
      removeEventListener: vi.fn((type) => listeners.delete(type)),
    })
    vi.stubGlobal('performance', { now: () => 1000 })
    vi.stubGlobal('requestAnimationFrame', vi.fn((cb) => {
      rafCallbacks.push(cb)
      return rafCallbacks.length
    }))
    vi.stubGlobal('cancelAnimationFrame', vi.fn())

    const container = {
      offsetWidth: 640,
      offsetHeight: 480,
      innerHTML: 'initial',
      appendChild(node) {
        node.parentNode = { removeChild: vi.fn() }
      },
    }

    const ctrl = await createGalaxyBackground(container, { isLogin: true })
    expect(ctrl).not.toBeNull()
    expect(setSizeSpy).toHaveBeenCalledWith(640, 480)
    expect(renderSpy).toHaveBeenCalledTimes(1)
    expect(observeSpy).toHaveBeenCalledWith(container)

    ctrl.setRoutePath('/login')
    ctrl.setRoutePath('/hub')
    listeners.get('mousemove')?.({ clientX: 320, clientY: 240 })
    listeners.get('mouseout')?.()
    listeners.get('touchmove')?.({ touches: [{ clientX: 100, clientY: 100 }] })
    listeners.get('touchend')?.()
    listeners.get('resize')?.()
    rafCallbacks[0]?.(1050)
    expect(renderSpy.mock.calls.length).toBeGreaterThanOrEqual(2)

    ctrl.pause()
    expect(globalThis.cancelAnimationFrame).toHaveBeenCalled()
    ctrl.resume()
    expect(globalThis.requestAnimationFrame).toHaveBeenCalledTimes(3)

    ctrl.destroy()
    expect(disconnectSpy).toHaveBeenCalledTimes(1)
    expect(loseContext).toHaveBeenCalledTimes(1)
    expect(container.innerHTML).toBe('')
  })
})
