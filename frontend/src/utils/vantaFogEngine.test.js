import { afterEach, describe, expect, it, vi } from 'vitest'

const setOptionsSpy = vi.fn()
const destroySpy = vi.fn()
const renderSpy = vi.fn()
const fogFactorySpy = vi.fn()

vi.mock('three', () => ({
  WebGLRenderer: class {
    constructor(params) {
      this.params = params
    }
    setClearColor() {}
  },
}))

vi.mock('vanta/dist/vanta.fog.min', () => ({
  default: (...args) => fogFactorySpy(...args),
}))

import { createVantaFogBackground } from './vantaFogEngine.js'

describe('vantaFogEngine', () => {
  afterEach(() => {
    vi.clearAllMocks()
    vi.unstubAllGlobals()
  })

  it('returns null when inactive or missing container', async () => {
    expect(await createVantaFogBackground(null)).toBeNull()
    expect(await createVantaFogBackground({}, { isStillActive: () => false })).toBeNull()
  })

  it('initializes fog controller, updates route speed, pauses/resumes, and destroys cleanly', async () => {
    vi.stubGlobal('window', {})
    const classes = new Set()
    const canvas = {
      classList: {
        contains: (c) => classes.has(c),
        add: (c) => classes.add(c),
      },
    }
    const container = {
      innerHTML: 'canvas',
      querySelector: vi.fn(() => canvas),
    }

    fogFactorySpy.mockImplementation((opts) => {
      opts.onUpdate?.()
      return {
        renderer: { render: renderSpy },
        scene: {},
        camera: {},
        setOptions: setOptionsSpy,
        destroy: destroySpy,
      }
    })

    const ctrl = await createVantaFogBackground(container, { isLogin: true })
    expect(ctrl).not.toBeNull()
    expect(renderSpy).toHaveBeenCalledTimes(1)
    expect(classes.has('is-rendered')).toBe(true)

    ctrl.setRoutePath('/login')
    expect(setOptionsSpy).toHaveBeenCalledWith({ speed: 2.0 })
    ctrl.setRoutePath('/hub')
    expect(setOptionsSpy).toHaveBeenCalledWith({ speed: 0.4 })
    ctrl.pause()
    expect(setOptionsSpy).toHaveBeenCalledWith({ speed: 0 })
    ctrl.resume(true)
    expect(setOptionsSpy).toHaveBeenCalledWith({ speed: 2.0 })

    ctrl.destroy()
    expect(destroySpy).toHaveBeenCalledTimes(1)
    expect(container.innerHTML).toBe('')
  })
})
