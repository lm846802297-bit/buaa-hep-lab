export async function createVantaFogBackground(container, { isLogin = false, isStillActive = () => true } = {}) {
  const [THREE, fogModule] = await Promise.all([
    import('three'),
    import('vanta/dist/vanta.fog.min'),
  ])
  if (!isStillActive() || !container) return null

  const FOG = fogModule?.default ?? fogModule
  const customThree = {
    ...THREE,
    WebGLRenderer: class extends THREE.WebGLRenderer {
      constructor(params = {}) {
        super({ ...params, preserveDrawingBuffer: true })
        try {
          this.setClearColor(0x081f28, 1.0)
        } catch {}
      }
    },
  }

  if (typeof window !== 'undefined') {
    window.THREE = customThree
  }

  const markVantaRendered = () => {
    const cvs = container?.querySelector?.('canvas')
    if (cvs && !cvs.classList.contains('is-rendered')) {
      cvs.classList.add('is-rendered')
    }
  }

  const fogFn = typeof FOG === 'function' ? FOG : (FOG?.default?.default || FOG?.default || (typeof window !== 'undefined' ? window.VANTA?.FOG : null))
  if (!fogFn) return null

  let vantaEffect = null
  try {
    vantaEffect = fogFn({
      el: container,
      THREE: customThree,
      mouseControls: true,
      touchControls: true,
      gyroControls: false,
      minHeight: 200.0,
      minWidth: 200.0,
      scale: 2.0,
      scaleMobile: 4.0,
      backgroundAlpha: 1.0,
      backgroundColor: 0x081f28,
      highlightColor: 0xc5e6df,
      midtoneColor: 0x164e63,
      lowlightColor: 0x071e27,
      baseColor: 0x05161c,
      blurFactor: 0.55,
      speed: isLogin ? 2.0 : 0.4,
      zoom: 1.0,
      forceAnimate: true,
      onUpdate: markVantaRendered,
    })
    if (vantaEffect?.renderer && vantaEffect?.scene && vantaEffect?.camera) {
      try {
        vantaEffect.renderer.render(vantaEffect.scene, vantaEffect.camera)
      } catch {}
    }
    markVantaRendered()
  } catch (err) {
    console.warn('Vanta Fog initialization failed:', err)
    return null
  }

  return {
    setRoutePath(path) {
      if (vantaEffect && typeof vantaEffect.setOptions === 'function') {
        vantaEffect.setOptions({ speed: path === '/login' ? 2.0 : 0.4 })
      }
    },
    pause() {
      if (typeof vantaEffect?.setOptions === 'function') vantaEffect.setOptions({ speed: 0 })
      else vantaEffect?.pause?.()
    },
    resume(loginRoute = false) {
      if (typeof vantaEffect?.setOptions === 'function') {
        vantaEffect.setOptions({ speed: loginRoute ? 2.0 : 0.4 })
      } else {
        vantaEffect?.play?.()
      }
    },
    destroy() {
      if (vantaEffect && typeof vantaEffect.destroy === 'function') {
        try {
          vantaEffect.destroy()
        } catch (e) {
          console.warn('Vanta Fog destroy warning:', e)
        }
        vantaEffect = null
      }
      if (container) {
        container.innerHTML = ''
      }
    },
  }
}
