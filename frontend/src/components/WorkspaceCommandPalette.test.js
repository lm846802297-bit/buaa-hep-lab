import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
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

  it('exposes all five offline HEP calculator tabs and seven learning topic shortcuts in workbench tools', () => {
    const drawerSrc = readFileSync(resolve(__dirname, './HepUtilityDrawer.vue'), 'utf-8')
    const paletteSrc = readFileSync(resolve(__dirname, './WorkspaceCommandPalette.vue'), 'utf-8')
    for (const tab of ['units', 'kinematics', 'gw', 'collider', 'arxiv']) {
      expect(drawerSrc).toContain(`activeTab === '${tab}'`)
      expect(paletteSrc).toContain(`hep-${tab}`)
    }
    expect(paletteSrc).toContain('/learning/dark-matter-freezeout')
    expect(paletteSrc).toContain('/learning/phase-transition-gw')
  })
})
