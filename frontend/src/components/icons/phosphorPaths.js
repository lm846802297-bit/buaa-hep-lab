// Exact Phosphor Icons (viewBox="0 0 256 256") SVG path data extracted from @phosphor-icons/vue.
// Keeps core boot icons eager and loads sub-view icons lazily via phosphorExtraPaths.
import { PHOSPHOR_CORE_PATHS, PHOSPHOR_FILL_PATHS } from './phosphorCorePaths'
import { PHOSPHOR_EXTRA_PATHS } from './phosphorExtraPaths'

export { PHOSPHOR_CORE_PATHS, PHOSPHOR_FILL_PATHS }
export const PHOSPHOR_REGULAR_PATHS = /*#__PURE__*/ Object.assign({}, PHOSPHOR_CORE_PATHS, PHOSPHOR_EXTRA_PATHS)
