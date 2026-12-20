import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import { parse, compileScript } from '@vue/compiler-sfc'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createMemoryHistory, createRouter } from 'vue-router'
import AssistantView from './AssistantView.vue'

describe('AssistantView SFC bindings & SSR web-only integrity', () => {
  it('ensures all reactive ref (.value) variables in script setup are declared', () => {
    const filePath = path.resolve(__dirname, 'AssistantView.vue')
    const content = fs.readFileSync(filePath, 'utf8')
    const parsed = parse(content)
    const compiled = compileScript(parsed.descriptor, { id: 'test-assistant-view' })
    const bindings = compiled.bindings || {}

    const excludedProperties = new Set(['target'])
    const refUsage = new Set()
    for (const m of parsed.descriptor.scriptSetup.content.matchAll(/(?:^|[^.])\b([a-zA-Z0-9_$]+)\.value\b/g)) {
      if (!excludedProperties.has(m[1])) {
        refUsage.add(m[1])
      }
    }

    const missing = []
    for (const name of refUsage) {
      if (!(name in bindings)) missing.push(name)
    }

    expect(missing).toEqual([])
    expect('promptText' in bindings).toBe(true)
    expect('arxivInput' in bindings).toBe(true)
    expect('activeTemplateTab' in bindings).toBe(true)
  })

  it('renders ChatGPT and alphaXiv web cards via SSR without API config UI', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/assistant', component: AssistantView }]
    })
    await router.push('/assistant')
    await router.isReady()

    const app = createSSRApp(AssistantView)
    app.use(router)
    const html = await renderToString(app)

    expect(html).toContain('ChatGPT 网页版')
    expect(html).toContain('alphaXiv 网页版')
    expect(html).toContain('https://chatgpt.com/')
    expect(html).toContain('https://www.alphaxiv.org/')
    expect(html.toLowerCase()).not.toContain('codex')
    expect(html).toContain('alphaxiv-embed-frame')
    expect(html).toContain('ChatGPT 伴随小窗')
    expect(html).not.toContain('立即配置大模型')
    expect(html).not.toContain('DeepSeek')
    expect(html).not.toContain('测试连通性')
  })
})
