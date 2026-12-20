const vertexShader = `
attribute vec2 uv;
attribute vec2 position;

varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position, 0, 1);
}
`

const fragmentShader = `
precision highp float;

uniform float uTime;
uniform vec3 uResolution;
uniform vec2 uFocal;
uniform vec2 uRotation;
uniform float uStarSpeed;
uniform float uDensity;
uniform float uHueShift;
uniform float uSpeed;
uniform vec2 uMouse;
uniform float uGlowIntensity;
uniform float uSaturation;
uniform bool uMouseRepulsion;
uniform float uTwinkleIntensity;
uniform float uRotationSpeed;
uniform float uRepulsionStrength;
uniform float uMouseActiveFactor;
uniform float uAutoCenterRepulsion;
uniform bool uTransparent;
uniform float uLightMode;

varying vec2 vUv;

#define NUM_LAYER 4.0
#define STAR_COLOR_CUTOFF 0.2
#define MAT45 mat2(0.7071, -0.7071, 0.7071, 0.7071)
#define PERIOD 3.0

float Hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float tri(float x) {
  return abs(fract(x) * 2.0 - 1.0);
}

float tris(float x) {
  float t = fract(x);
  return 1.0 - smoothstep(0.0, 1.0, abs(2.0 * t - 1.0));
}

float trisn(float x) {
  float t = fract(x);
  return 2.0 * (1.0 - smoothstep(0.0, 1.0, abs(2.0 * t - 1.0))) - 1.0;
}

vec3 hsv2rgb(vec3 c) {
  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}

float Star(vec2 uv, float flare) {
  float d = length(uv);
  float m = (0.05 * uGlowIntensity) / d;
  float rays = smoothstep(0.0, 1.0, 1.0 - abs(uv.x * uv.y * 1000.0));
  m += rays * flare * uGlowIntensity;
  uv *= MAT45;
  rays = smoothstep(0.0, 1.0, 1.0 - abs(uv.x * uv.y * 1000.0));
  m += rays * 0.3 * flare * uGlowIntensity;
  m *= smoothstep(1.0, 0.2, d);
  return m;
}

vec3 StarLayer(vec2 uv) {
  vec3 col = vec3(0.0);

  vec2 gv = fract(uv) - 0.5;
  vec2 id = floor(uv);

  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 offset = vec2(float(x), float(y));
      vec2 si = id + vec2(float(x), float(y));
      float seed = Hash21(si);
      float size = fract(seed * 345.32);
      float glossLocal = tri(uStarSpeed / (PERIOD * seed + 1.0));
      float flareSize = smoothstep(0.9, 1.0, size) * glossLocal;

      float red = smoothstep(STAR_COLOR_CUTOFF, 1.0, Hash21(si + 1.0)) + STAR_COLOR_CUTOFF;
      float blu = smoothstep(STAR_COLOR_CUTOFF, 1.0, Hash21(si + 3.0)) + STAR_COLOR_CUTOFF;
      float grn = min(red, blu) * seed;
      vec3 base = vec3(red, grn, blu);

      float hue = atan(base.g - base.r, base.b - base.r) / (2.0 * 3.14159) + 0.5;
      hue = fract(hue + uHueShift / 360.0);
      float sat = length(base - vec3(dot(base, vec3(0.299, 0.587, 0.114)))) * uSaturation;
      float val = max(max(base.r, base.g), base.b);
      base = hsv2rgb(vec3(hue, sat, val));

      vec2 pad = vec2(tris(seed * 34.0 + uTime * uSpeed / 10.0), tris(seed * 38.0 + uTime * uSpeed / 30.0)) - 0.5;

      float star = Star(gv - offset - pad, flareSize);
      vec3 color = base;

      float twinkle = trisn(uTime * uSpeed + seed * 6.2831) * 0.5 + 1.0;
      twinkle = mix(1.0, twinkle, uTwinkleIntensity);
      star *= twinkle;

      col += star * size * color;
    }
  }

  return col;
}

void main() {
  vec2 focalPx = uFocal * uResolution.xy;
  vec2 uv = ((vUv * uResolution.xy - focalPx) / uResolution.y) * 1.35;

  vec2 mouseNorm = uMouse - vec2(0.5);

  if (uAutoCenterRepulsion > 0.0) {
    vec2 centerUV = vec2(0.0, 0.0);
    float centerDist = length(uv - centerUV);
    vec2 repulsion = normalize(uv - centerUV) * (uAutoCenterRepulsion / (centerDist + 0.1));
    uv += repulsion * 0.05;
  } else if (uMouseRepulsion) {
    vec2 mousePosUV = ((uMouse * uResolution.xy - focalPx) / uResolution.y) * 1.35;
    vec2 delta = uv - mousePosUV;
    float mouseDist = max(length(delta), 0.0001);
    float influence = smoothstep(0.48, 0.02, mouseDist);
    vec2 repulsion = (delta / mouseDist) * (uRepulsionStrength / (mouseDist + 0.08)) * influence;
    uv += repulsion * 0.055 * uMouseActiveFactor;
  } else {
    vec2 mouseOffset = mouseNorm * 0.1 * uMouseActiveFactor;
    uv += mouseOffset;
  }

  float autoRotAngle = uTime * uRotationSpeed;
  mat2 autoRot = mat2(cos(autoRotAngle), -sin(autoRotAngle), sin(autoRotAngle), cos(autoRotAngle));
  uv = autoRot * uv;

  uv = mat2(uRotation.x, -uRotation.y, uRotation.y, uRotation.x) * uv;

  vec3 col = vec3(0.0);

  for (float i = 0.0; i < 1.0; i += 1.0 / NUM_LAYER) {
    float depth = fract(i + uStarSpeed * uSpeed);
    float scale = mix(20.0 * uDensity, 0.5 * uDensity, depth);
    float fade = depth * smoothstep(1.0, 0.9, depth);
    col += StarLayer(uv * scale + i * 453.32) * fade;
  }

  if (uLightMode > 0.5) {
    float energy = max(max(col.r, col.g), col.b);
    float coverage = clamp(smoothstep(0.0, 0.42, energy) * 0.92, 0.0, 0.92);
    vec3 ink = clamp(col * 0.48, 0.0, 0.82);
    gl_FragColor = vec4(mix(vec3(1.0), ink, coverage), 1.0);
  } else if (uTransparent) {
    float alpha = length(col);
    alpha = smoothstep(0.0, 0.3, alpha);
    alpha = min(alpha, 1.0);
    gl_FragColor = vec4(col, alpha);
  } else {
    gl_FragColor = vec4(col, 1.0);
  }
}
`

/**
 * Lazy-loaded OGL WebGL galaxy starfield controller for ForecastAtmosphere.
 * Loaded on demand only when currentBgType === 'galaxy'.
 */
export async function createGalaxyBackground(container, options = {}) {
  const { Renderer, Program, Mesh, Color, Triangle } = await import('ogl')
  if (typeof options.isStillActive === 'function' && !options.isStillActive()) {
    return null
  }

  let targetSpeed = options.isLogin ? 0.6 : 0.3
  let targetStarSpeed = options.isLogin ? 0.4 : 0.2
  let currentSpeed = targetSpeed
  let currentStarSpeed = targetStarSpeed

  let renderer = null
  let program = null
  let mesh = null
  let animateId = null
  let resizeObserver = null
  let destroyed = false

  const targetMousePos = { x: 0.5, y: 0.5 }
  const smoothMousePos = { x: 0.5, y: 0.5 }
  let targetMouseActive = 0.0
  let smoothMouseActive = 0.0

  let accumulatedTime = 0
  let accumulatedStarTime = 0
  let lastTimestamp = 0

  function setRoutePath(path) {
    if (path === '/login') {
      targetSpeed = 0.6
      targetStarSpeed = 0.4
    } else {
      targetSpeed = 0.3
      targetStarSpeed = 0.2
    }
  }

  function handleMouseMove(e) {
    const w = window.innerWidth || 1
    const h = window.innerHeight || 1
    targetMousePos.x = e.clientX / w
    targetMousePos.y = 1.0 - (e.clientY / h)
    targetMouseActive = 1.0
  }

  function handleMouseLeave() {
    targetMouseActive = 0.0
  }

  function handleTouchMove(e) {
    if (e.touches && e.touches.length > 0) {
      const t = e.touches[0]
      const w = window.innerWidth || 1
      const h = window.innerHeight || 1
      targetMousePos.x = t.clientX / w
      targetMousePos.y = 1.0 - (t.clientY / h)
      targetMouseActive = 1.0
    }
  }

  function handleTouchEnd() {
    targetMouseActive = 0.0
  }

  function resize() {
    if (!container || !renderer || destroyed) return
    const w = container.offsetWidth || window.innerWidth
    const h = container.offsetHeight || window.innerHeight
    renderer.setSize(w, h)
    if (program && program.uniforms && program.uniforms.uResolution) {
      const gl = renderer.gl
      program.uniforms.uResolution.value[0] = gl.canvas.width
      program.uniforms.uResolution.value[1] = gl.canvas.height
      program.uniforms.uResolution.value[2] = gl.canvas.width / (gl.canvas.height || 1)
    }
  }

  function update(now) {
    if (destroyed) return
    animateId = requestAnimationFrame(update)
    if (!lastTimestamp) lastTimestamp = now
    const dt = Math.min((now - lastTimestamp) / 1000, 0.1)
    lastTimestamp = now

    currentSpeed += (targetSpeed - currentSpeed) * 0.05
    currentStarSpeed += (targetStarSpeed - currentStarSpeed) * 0.05

    accumulatedTime += dt * currentSpeed
    accumulatedStarTime += dt * (currentStarSpeed * currentStarSpeed) / 10.0

    const posLerp = 0.22
    smoothMousePos.x += (targetMousePos.x - smoothMousePos.x) * posLerp
    smoothMousePos.y += (targetMousePos.y - smoothMousePos.y) * posLerp

    const activeLerp = targetMouseActive > smoothMouseActive ? 0.35 : 0.05
    smoothMouseActive += (targetMouseActive - smoothMouseActive) * activeLerp

    if (program && program.uniforms) {
      program.uniforms.uTime.value = accumulatedTime
      program.uniforms.uStarSpeed.value = accumulatedStarTime
      program.uniforms.uSpeed.value = 1.0
      program.uniforms.uMouse.value[0] = smoothMousePos.x
      program.uniforms.uMouse.value[1] = smoothMousePos.y
      program.uniforms.uMouseActiveFactor.value = smoothMouseActive
    }

    if (renderer && mesh) {
      renderer.render({ scene: mesh })
      const glCvs = renderer?.gl?.canvas
      if (glCvs && !glCvs.classList.contains('is-rendered')) {
        glCvs.classList.add('is-rendered')
      }
    }
  }

  renderer = new Renderer({
    dpr: Math.min(window.devicePixelRatio || 1, 1.5),
    alpha: false,
    preserveDrawingBuffer: true,
    premultipliedAlpha: false,
  })
  const gl = renderer.gl
  gl.clearColor(0.012, 0.008, 0.039, 1.0)
  gl.clear(gl.COLOR_BUFFER_BIT)

  const geometry = new Triangle(gl)
  program = new Program(gl, {
    vertex: vertexShader,
    fragment: fragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uResolution: {
        value: new Color(gl.canvas.width, gl.canvas.height, gl.canvas.width / (gl.canvas.height || 1)),
      },
      uFocal: { value: new Float32Array([0.5, 0.5]) },
      uRotation: { value: new Float32Array([1.0, 0.0]) },
      uStarSpeed: { value: 0.0 },
      uDensity: { value: 2.5 },
      uHueShift: { value: 180.0 },
      uSpeed: { value: 1.0 },
      uMouse: { value: new Float32Array([0.5, 0.5]) },
      uGlowIntensity: { value: 0.32 },
      uSaturation: { value: 0.2 },
      uMouseRepulsion: { value: true },
      uTwinkleIntensity: { value: 0.7 },
      uRotationSpeed: { value: 0.05 },
      uRepulsionStrength: { value: 0.22 },
      uMouseActiveFactor: { value: 0.0 },
      uAutoCenterRepulsion: { value: 0.0 },
      uTransparent: { value: false },
      uLightMode: { value: 0.0 },
    },
  })

  mesh = new Mesh(gl, { geometry, program })
  container.appendChild(gl.canvas)
  resize()

  try {
    renderer.render({ scene: mesh })
    gl.canvas.classList.add('is-rendered')
  } catch (e) {}

  window.addEventListener('resize', resize, { passive: true })
  if (window.ResizeObserver) {
    resizeObserver = new ResizeObserver(() => resize())
    resizeObserver.observe(container)
  }
  window.addEventListener('mousemove', handleMouseMove, { passive: true })
  window.addEventListener('mouseout', handleMouseLeave, { passive: true })
  window.addEventListener('touchmove', handleTouchMove, { passive: true })
  window.addEventListener('touchend', handleTouchEnd, { passive: true })

  lastTimestamp = performance.now()
  animateId = requestAnimationFrame(update)

  return {
    setRoutePath,
    pause() {
      if (animateId) {
        cancelAnimationFrame(animateId)
        animateId = null
      }
    },
    resume() {
      if (!destroyed && !animateId && renderer && mesh) {
        lastTimestamp = performance.now()
        animateId = requestAnimationFrame(update)
      }
    },
    destroy() {
      destroyed = true
      if (animateId) {
        cancelAnimationFrame(animateId)
        animateId = null
      }
      window.removeEventListener('resize', resize)
      if (resizeObserver) {
        resizeObserver.disconnect()
        resizeObserver = null
      }
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseout', handleMouseLeave)
      window.removeEventListener('touchmove', handleTouchMove)
      window.removeEventListener('touchend', handleTouchEnd)
      if (renderer) {
        try {
          const glCtx = renderer.gl
          if (glCtx?.canvas && glCtx.canvas.parentNode) {
            glCtx.canvas.parentNode.removeChild(glCtx.canvas)
          }
          glCtx?.getExtension('WEBGL_lose_context')?.loseContext()
        } catch (err) {
          console.warn('Galaxy context cleanup warning:', err)
        }
        renderer = null
      }
      program = null
      mesh = null
      lastTimestamp = 0
      if (container) {
        container.innerHTML = ''
      }
    },
  }
}
