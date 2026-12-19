import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import WorkspaceCommandPalette from './WorkspaceCommandPalette.vue'
import HepUtilityDrawer from './HepUtilityDrawer.vue'

describe('Internal workspace command palette and HEP utility drawer', () => {
  it('renders cleanly in SSR without window/document errors', async () => {
    const paletteHtml = await renderToString(createSSRApp({ render: () => h(WorkspaceCommandPalette) }))
    const drawerHtml = await renderToString(createSSRApp({ render: () => h(HepUtilityDrawer) }))
    expect(paletteHtml).not.toContain('ws-palette-dialog')
    expect(drawerHtml).not.toContain('hep-drawer-backdrop')
  })
})
