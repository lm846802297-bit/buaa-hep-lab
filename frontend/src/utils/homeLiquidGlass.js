export const HOME_LIQUID_GLASS_DEFAULTS = {
  blurAmount: 0.28,
  cornerRadius: 20,
  zRadius: 20,
  refraction: 0.35,
  chromAberration: 0.05,
  edgeHighlight: 0.08,
  specular: 0.0,
  fresnel: 1.0,
  brightness: -0.05,
  shadowOpacity: 0.0,
  shadowSpread: 0,
  shadowOffsetY: 0,
  button: true
}

export function initHomeLiquidGlass({ LiquidGlass, root, isValid }) {
  if (!isValid() || !root) return null
  const latestCards = root.querySelectorAll('.liquid-glass-card')
  if (!latestCards.length) return null
  return LiquidGlass.init({
    root,
    glassElements: latestCards,
    defaults: HOME_LIQUID_GLASS_DEFAULTS,
  })
}
