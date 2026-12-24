// Safe, v-html-free physics subscript/superscript tokenizer for publication titles and short physics phrases.
// Converts patterns like U_A(1)_{Lμ−Lτ}, Z′_eμ, and (g-2)_μ into structured tokens for Vue v-for rendering.

const PHYSICS_SCRIPT_RE = /(_|\^)(?:\{([^}]+)\}|([A-Za-z][\u0370-\u03FF]|[\u0370-\u03FF][A-Za-z]|[A-Za-z0-9\u0370-\u03FF\u2212\u00B1+-]))/g

export function formatPhysicsTitleTokens(text) {
  const raw = String(text ?? '')
  const tokens = []
  let last = 0
  let match
  PHYSICS_SCRIPT_RE.lastIndex = 0
  while ((match = PHYSICS_SCRIPT_RE.exec(raw)) !== null) {
    // Avoid false positives inside snake_case identifiers or URLs (preceded by alnum + followed by multi-letter ASCII word)
    const prevChar = match.index > 0 ? raw[match.index - 1] : ''
    const nextIdx = PHYSICS_SCRIPT_RE.lastIndex
    const nextChar = nextIdx < raw.length ? raw[nextIdx] : ''
    const isBraced = match[2] !== undefined
    if (!isBraced && /[a-z]/.test(prevChar) && /[a-z]/.test(match[3]) && /[a-z]/.test(nextChar)) {
      continue
    }
    if (match.index > last) {
      tokens.push({ tag: 'span', text: raw.slice(last, match.index) })
    }
    tokens.push({ tag: match[1] === '_' ? 'sub' : 'sup', text: match[2] ?? match[3] })
    last = nextIdx
  }
  if (last < raw.length) {
    tokens.push({ tag: 'span', text: raw.slice(last) })
  }
  return tokens.length ? tokens : [{ tag: 'span', text: raw }]
}
