import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (rel) => readFileSync(resolve(process.cwd(), rel), 'utf-8')

describe('Wave 84: HomeView & SeminarView dead scoped CSS cleanup and mobile layout penetration', () => {
  const homeView = read('src/views/HomeView.vue')
  const seminarView = read('src/views/SeminarView.vue')

  it('prunes extracted child component scoped CSS fossils from HomeView.vue', () => {
    for (const deadSelector of [
      '.edit-bar-info',
      '.edit-pill',
      '.edit-hint',
      '.edit-bar-actions',
      '.edit-btn.add-btn',
      '.home-week-summary',
      '.home-week-slider-wrapper',
      '.home-week-mobile-rail',
      '.mobile-rail-track',
      '.rail-item',
      '.past-days-toggle-btn',
      '.forecast-week-grid',
      '.home-week-drag-indicator',
      '.home-arxiv-badge',
    ]) {
      expect(homeView).not.toContain(deadSelector)
    }
  })

  it('preserves live dynamic/transition selectors and restores mobile :deep() card ordering in HomeView.vue', () => {
    expect(homeView).toContain('.edit-bar-slide-enter-active')
    expect(homeView).toContain('.bento-reorder-move')
    expect(homeView).toContain('.home-conf-grid.grid-cols-4')
    expect(homeView).toContain('.home-week {')
    expect(homeView).toContain(':deep(.next-meeting)')
    expect(homeView).toContain(':deep(.weather-card)')
    expect(homeView).toContain(':deep(.quick-destination)')
    expect(homeView).toContain(':deep(.secondary-quick-links)')
  })

  it('prunes extracted drawer/dialog/legacy scoped CSS fossils from SeminarView.vue while keeping live classes', () => {
    for (const deadSelector of [
      '.presentation-detail',
      '.next-card',
      '.next-card-inner',
      '.detail-meta',
      '.detail-block',
      '.paper-block',
      '.detail-grid',
      '.change-list',
      '.conflict-note',
      '.badge.cyan-subtle',
      '.badge.gray-subtle',
      '.detail-interest-btn',
      '@keyframes calendar-wobble',
      '.add-calendar-btn',
    ]) {
      expect(seminarView).not.toContain(deadSelector)
    }
    expect(seminarView).toContain('.preview-content')
    expect(seminarView).toContain('.duplicate-warning-box')
  })
})
