import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  matchesDiscoveryTagFilter,
  isWithinRecencyWindow,
  DEMO_DISCOVERY_CANDIDATES,
} from '../utils/arxivDiscoveryPresets'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '../../..')

function readText(relPath) {
  return fs.readFileSync(path.join(repoRoot, relPath), 'utf8')
}

describe('Wave 49 guards: discovery tag/recency filters, atomic resource category migration, and atmosphere lazy split', () => {
  it('filters discovery papers accurately by direction, category, keyword, and recency window', () => {
    const samplePaper = {
      ...DEMO_DISCOVERY_CANDIDATES[0],
      matched_directions: ['暗物质物理'],
      matched_keywords: ['dark photon', 'axion'],
      matched_categories: ['hep-ph', 'astro-ph.CO'],
    }

    expect(matchesDiscoveryTagFilter(samplePaper, { kind: 'direction', value: '暗物质物理' })).toBe(true)
    expect(matchesDiscoveryTagFilter(samplePaper, { kind: 'direction', value: '中微子物理' })).toBe(false)
    expect(matchesDiscoveryTagFilter(samplePaper, { kind: 'category', value: 'astro-ph.CO' })).toBe(true)
    expect(matchesDiscoveryTagFilter(samplePaper, { kind: 'category', value: 'hep-th' })).toBe(false)
    expect(matchesDiscoveryTagFilter(samplePaper, { kind: 'keyword', value: 'axion' })).toBe(true)
    expect(matchesDiscoveryTagFilter(samplePaper, { kind: 'keyword', value: 'cryogenic' })).toBe(true)
    expect(matchesDiscoveryTagFilter(samplePaper, { kind: 'keyword', value: 'swampland' })).toBe(false)

    const refMs = Date.UTC(2026, 8, 20, 12, 0, 0) // 2026-09-20
    expect(isWithinRecencyWindow('2026-09-19', 7, refMs)).toBe(true)
    expect(isWithinRecencyWindow('2026-09-10', 7, refMs)).toBe(false)
    expect(isWithinRecencyWindow('2026-09-10', 30, refMs)).toBe(true)
    expect(isWithinRecencyWindow('2026-07-01', 30, refMs)).toBe(false)
    expect(isWithinRecencyWindow('', 7, refMs)).toBe(false)
    expect(isWithinRecencyWindow('', 0, refMs)).toBe(true)
  })

  it('wires interactive interest tag pills with hit counts and recency window controls in ArxivDiscoveryPanel.vue', () => {
    const panel = readText('frontend/src/components/ArxivDiscoveryPanel.vue')
    expect(panel).toContain('activeSummaryTagsWithCounts')
    expect(panel).toContain('toggleTagFilter')
    expect(panel).toContain('isTagFilterActive')
    expect(panel).toContain('RECENCY_OPTIONS')
    expect(panel).toContain('recencyDays')
    expect(panel).toContain('matchesDiscoveryTagFilter')
    expect(panel).toContain('isWithinRecencyWindow')
    expect(panel).toContain('查看全部标签')
  })

  it('atomically migrates resource_books to default category on DELETE /categories/:name and mirrors in demoAdapter', () => {
    const resourcesRoute = readText('frontend/functions/api/routes/resources.ts')
    expect(resourcesRoute).toContain('await ensureResourceUpdatedAtColumn(c.env.DB);')
    expect(resourcesRoute).toContain('c.env.DB.batch([')
    expect(resourcesRoute).toContain("UPDATE resource_books SET category = '教材', updated_at = datetime('now') WHERE category = ?")
    expect(resourcesRoute).toContain("DELETE FROM resource_categories WHERE name = ?")
    expect(resourcesRoute).toContain('reassigned_count')

    const demoAdapter = readText('frontend/src/mock/demoAdapter.js')
    expect(demoAdapter).toContain("if (targetCat.is_default) return respond({ detail: '系统内置分类不允许删除' }, 400)")
    expect(demoAdapter).toContain("return { ...b, category: '教材' }")
    expect(demoAdapter).toContain('setStored(STORAGE_KEYS.BOOKS, books)')

    const resourceHub = readText('frontend/src/views/ResourceHubView.vue')
    expect(resourceHub).toContain('归入默认分类「教材」')
  })

  it('removes dangling updateSpeedTargets call, guards Vanta/orbit async races, and lazy-splits Vanta Fog & rawOrbitBackground', () => {
    const atmosphere = readText('frontend/src/components/ForecastAtmosphere.vue')
    expect(atmosphere).not.toContain('updateSpeedTargets(')
    expect(atmosphere).not.toMatch(/from\s+['"]\.\.\/utils\/rawOrbitBackground['"]/)
    expect(atmosphere).toContain("import('../utils/vantaFogEngine')")
    expect(atmosphere).toContain("import('../utils/rawOrbitBackground')")
    expect(atmosphere).toMatch(/destroyVantaFog\(\)\s*\n\s*const token = \+\+vantaInitToken/)
    expect(atmosphere).toContain('orbitLoadToken += 1')

    const vantaEngine = readText('frontend/src/utils/vantaFogEngine.js')
    expect(vantaEngine).toContain('export async function createVantaFogBackground')
    expect(vantaEngine).toContain("import('three')")
    expect(vantaEngine).toContain("import('vanta/dist/vanta.fog.min')")
  })
})
