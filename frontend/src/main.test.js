import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

describe('main.js application bootstrap contract', () => {
  const content = fs.readFileSync(path.resolve(__dirname, 'main.js'), 'utf8')

  it('applies theme, guards custom font localStorage access, and mounts after router readiness', () => {
    expect(content).toContain("import { createApp } from 'vue'")
    expect(content).toContain("import App from './App.vue'")
    expect(content).toContain("import router from './router'")
    expect(content).toContain('applyThemeToDOM(')
    expect(content).toContain("typeof localStorage !== 'undefined'")
    expect(content).toContain("router.isReady().then(() => app.mount('#app'))")
  })
})
