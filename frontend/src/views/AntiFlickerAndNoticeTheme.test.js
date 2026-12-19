import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { runInNewContext } from 'node:vm'

describe('Scroll Anti-Flicker Architecture & Theme Colors', () => {
  const indexCss = readFileSync(resolve(__dirname, '../index.css'), 'utf-8')
  const indexHtml = readFileSync(resolve(__dirname, '../../index.html'), 'utf-8')
  const baseDialogVue = readFileSync(resolve(__dirname, '../components/BaseDialog.vue'), 'utf-8')
  const noticesVue = readFileSync(resolve(__dirname, 'NoticesView.vue'), 'utf-8')
  const noticeMarqueeVue = readFileSync(resolve(__dirname, '../components/NoticeMarquee.vue'), 'utf-8')
  const assistantVue = readFileSync(resolve(__dirname, 'AssistantView.vue'), 'utf-8')
  const styleViewVue = readFileSync(resolve(__dirname, 'StyleView.vue'), 'utf-8')

  function renderFirstPaint(pathname, preferences = {}, base = '/') {
    const script = [...indexHtml.matchAll(/<script>\s*([\s\S]*?)<\/script>/g)]
      .map(match => match[1]).find(value => value.includes('savedPublicScheme'))
    expect(script, 'missing first-paint theme script').toBeTruthy()
    const attributes = {}
    const documentElement = {
      dataset: {},
      style: {},
      setAttribute(key, value) { attributes[key] = value },
    }
    // Execute the actual inline script, before Vue loads.
    runInNewContext(script.replaceAll('%BASE_URL%', base), {
      window: { location: { pathname } },
      document: { documentElement },
      localStorage: { getItem: key => preferences[key] ?? null },
    })
    return {
      public: documentElement.dataset.publicPage,
      color: attributes['data-color-scheme'],
      background: attributes['data-bg-style'],
      backgroundColor: documentElement.style.backgroundColor,
    }
  }

  it.each(['/','/people','/events/','/research/dark'])('matches the public SSR theme at first paint on %s', pathname => {
    expect(renderFirstPaint(pathname)).toEqual({ public: 'true', color: 'worldline-console', background: 'paper', backgroundColor: '#F4F1E9' })
  })

  it('defaults invalid public settings without inheriting workspace color or background', () => {
    expect(renderFirstPaint('/lab/people/', {
      labhub_public_color_scheme: 'invalid',
      laborbit_color_scheme: 'obsidian-gray',
      laborbit_bg_type: 'galaxy',
    }, '/lab/')).toEqual({ public: 'true', color: 'worldline-console', background: 'paper', backgroundColor: '#F4F1E9' })
  })

  it('keeps the stored visitor preference separate from the workspace setting', () => {
    const preferences = {
      labhub_public_color_scheme: 'classic-cyan',
      laborbit_color_scheme: 'nebula-purple',
      laborbit_bg_type: 'galaxy',
    }
    expect(renderFirstPaint('/', preferences)).toEqual({ public: 'true', color: 'classic-cyan', background: 'paper', backgroundColor: '#081f28' })
    expect(renderFirstPaint('/hub', preferences)).toEqual({ public: 'false', color: 'nebula-purple', background: 'galaxy', backgroundColor: '#03020a' })
    expect(renderFirstPaint('/hub')).toEqual({ public: 'false', color: 'quiet-research', background: 'paper', backgroundColor: '#F7F5F0' })
  })

  it('retains first-paint theme namespaces, route classification, and fallbacks', () => {
    expect(indexHtml).toContain("localStorage.getItem('laborbit_color_scheme')")
    expect(indexHtml).toContain("localStorage.getItem('labhub_color_scheme')")
    expect(indexHtml).toContain("var scheme = isPublicRoute ? publicScheme : (savedScheme ||")
    expect(indexHtml).toContain("routePath === '/'")
    expect(indexHtml).toContain("routePath === '/people'")
    expect(indexHtml).toContain("routePath === '/events'")
    expect(indexHtml).toContain("routePath.startsWith('/research/')")
    expect(indexHtml).toContain('doc.dataset.publicPage = String(isPublicRoute)')
    expect(indexHtml).toContain("var bgType = isPublicRoute ? 'paper' : (")
    expect(indexHtml).toContain("['paper', 'galaxy', 'vanta-fog', 'clouds-static', 'custom-local'].includes(savedBg)")
    expect(indexHtml).toContain("var bgHex = scheme === 'quiet-research' ? '#F7F5F0'")
    expect(indexHtml).toContain('name="theme-color" content="#F7F5F0"')
    expect(indexHtml).toContain('name="color-scheme" content="light dark"')
    expect(indexHtml).toContain("if (bgType === 'clouds-static' && doc.dataset.publicPage !== 'true')")
    expect(indexHtml).not.toContain('</script>ipt>')
  })

  it('labels Quiet Research as the workspace default while preserving user choice', () => {
    expect(styleViewVue).toContain('协作空间默认使用 Quiet Research（Claude 风格）')
    expect(styleViewVue).toContain('已有的个人主题偏好会保留')
    expect(styleViewVue).toContain('v-for="scheme in colorSchemes"')
    expect(styleViewVue).toContain("scheme.id === 'quiet-research'")
    expect(styleViewVue).toContain('class="theme-default-badge">默认风格</span>')
    expect(styleViewVue).toContain('handleColorSchemeSelect(scheme)')
  })

  it('keeps appearance anchor accents theme-token driven', () => {
    expect(styleViewVue).toContain('border-color: color-mix(in srgb, var(--accent) 40%, var(--line));')
    expect(styleViewVue).not.toContain('border-color: rgba(184, 155, 248, 0.4);')
  })

  it('exposes an independent public skin selector on every public route without duplicate switchers', () => {
    const appVue = readFileSync(resolve(__dirname, '../App.vue'), 'utf-8')
    const themeSwitcher = readFileSync(resolve(__dirname, '../components/PublicThemeSwitcher.vue'), 'utf-8')
    const pageChrome = readFileSync(resolve(__dirname, '../components/PublicPageChrome.vue'), 'utf-8')
    const publicI18n = readFileSync(resolve(__dirname, '../content/publicI18n.js'), 'utf-8')
    const publicHomeView = readFileSync(resolve(__dirname, 'PublicHomeView.vue'), 'utf-8')
    const publicHeroRouter = readFileSync(resolve(__dirname, '../components/PublicHomeHero.vue'), 'utf-8')
    const quietResearchHero = readFileSync(resolve(__dirname, '../components/QuietResearchPublicHomeHero.vue'), 'utf-8')
    const worldlineHero = readFileSync(resolve(__dirname, '../components/WorldlinePublicHomeHero.vue'), 'utf-8')
    const themeModule = readFileSync(resolve(__dirname, '../composables/useThemeStyle.js'), 'utf-8')
    expect(appVue).not.toContain('<PublicThemeSwitcher')
    expect(pageChrome).toContain('<PublicThemeSwitcher inline />')
    expect(publicHomeView).toContain('<PublicHomeHero />')
    expect(publicHeroRouter).toContain('WorldlinePublicHomeHero')
    expect(quietResearchHero).toContain('<PublicThemeSwitcher inline />')
    expect(worldlineHero).toContain('<PublicThemeSwitcher inline />')
    expect(themeSwitcher).toContain(":aria-label=\"t('theme.triggerLabel')\"")
    expect(themeSwitcher).toContain(":aria-label=\"t('theme.selectLabel')\"")
    expect(publicI18n).toContain("triggerLabel: '切换官网风格'")
    expect(publicI18n).toContain("selectLabel: '选择官网皮肤风格'")
    expect(themeSwitcher).toContain('v-for="scheme in colorSchemes"')
    expect(themeModule).toContain("export const PUBLIC_COLOR_SCHEME_KEY = 'labhub_public_color_scheme'")
    expect(themeModule).toContain('actualScheme = publicColorScheme.value')
    expect(themeModule).toContain('function setPublicColorScheme(scheme)')
  })

  it('preserves the original collapsed icon rail in Quiet Research', () => {
    expect(indexCss).toMatch(/:root\[data-color-scheme="quiet-research"\] \.app-shell\.has-sidebar\.sidebar-collapsed\s*\{\s*padding-left:\s*88px;/)
    expect(indexCss).toMatch(/:root\[data-color-scheme="quiet-research"\] \.forecast-sidebar\.is-collapsed\s*\{\s*width:\s*88px;/)
    expect(indexCss).toContain(':root[data-color-scheme="quiet-research"] .forecast-sidebar.is-floating,')
    expect(indexCss).toMatch(/:root\[data-color-scheme="quiet-research"\] \.forecast-sidebar\.is-collapsed \.iso-pro \.iso-text\s*\{\s*display:\s*none;/)
  })

  it('allows dynamic and local backgrounds when Quiet Research is selected', () => {
    const appVue = readFileSync(resolve(__dirname, '../App.vue'), 'utf-8')
    expect(appVue).toContain("currentBgType !== 'paper'")
    expect(appVue).not.toContain("currentColorScheme !== 'quiet-research'")
    expect(styleViewVue).toContain('{{ bg.description || bg.subtitle }}')
  })

  it('keeps the glass-style overlay active under Quiet Research theme specificity', () => {
    expect(indexCss).toContain(':root[data-color-scheme="quiet-research"][data-glass-style="frosted"] .app-shell .glass-card')
    expect(indexCss).toContain(':root[data-color-scheme="quiet-research"][data-glass-style="liquid"] .app-shell .glass-card')
    expect(indexCss).toContain(':root[data-color-scheme="quiet-research"][data-glass-style="solid"] .app-shell .glass-card')
  })

  it('uses BUAA HEP group branding in the font preview', () => {
    expect(styleViewVue).toContain('北航粒子物理研究组')
    expect(styleViewVue).toContain('Beihang University Particle Physics Phenomenology Group')
    expect(styleViewVue).not.toContain('天体物理与交叉科学课题组')
    expect(styleViewVue).not.toContain('Astrophysics and Interdisciplinary Science Research Group')
  })

  it('defines --panel-solid in :root and classic-cyan', () => {
    expect(indexCss).toContain('--panel-solid: #0c0a1a;')
    expect(indexCss).toContain('--panel-solid: #152f38;')
  })

  it('decouples .dialog-frame scrolling and removes backdrop-filter', () => {
    // .dialog-frame must NOT have backdrop-filter (flicker cause)
    const dialogFrameRegex = /\.dialog-frame\s*\{([^}]+)\}/
    const match = indexCss.match(dialogFrameRegex)
    expect(match).toBeTruthy()
    const content = match[1]
    expect(content).not.toContain('backdrop-filter:blur')
    expect(content).toContain('overflow:hidden')
    expect(content).toContain('isolation:isolate')
    expect(content).toContain('--panel-solid')
  })

  it('ensures .dialog-content is the dedicated scrolling container with overscroll-behavior: contain', () => {
    const dialogContentRegex = /\.dialog-content\s*\{([^}]+)\}/
    const match = indexCss.match(dialogContentRegex)
    expect(match).toBeTruthy()
    const content = match[1]
    expect(content).toContain('overflow-y:auto')
    expect(content).toContain('overscroll-behavior:contain')
  })

  it('ensures BaseDialog clears GSAP transform on animation completion', () => {
    expect(baseDialogVue).toContain("clearProps: 'transform'")
  })

  it('ensures Notices search input does not use hardcoded sky blue #06b6d4 for focus', () => {
    expect(noticesVue).not.toContain('border-bottom-color: var(--primary, #06b6d4)')
    expect(noticesVue).toContain('border-bottom-color: var(--accent) !important;')
    expect(noticesVue).toContain('color: var(--accent) !important;')
  })

  it('ensures modal cards in NoticesView, NoticeMarquee, and AssistantView have panel-solid and isolation', () => {
    expect(noticesVue).toContain('background: var(--panel-solid, #0c0a1a);')
    expect(noticesVue).toContain('isolation: isolate;')
    expect(noticeMarqueeVue).toContain('background: var(--panel-solid, #0c0a1a);')
    expect(noticeMarqueeVue).toContain('isolation: isolate;')
    expect(assistantVue).toContain('background: var(--panel-solid, #0c0a1a);')
    expect(assistantVue).toContain('isolation: isolate;')
  })

  it('ensures dialog window is unified with custom colors and not hardcoded to cyan', () => {
    // index.css should NOT have hardcoded #152f38 on dialog-frame under vanta-fog
    expect(indexCss).not.toContain('[data-theme-style="vanta-fog"] .dialog-frame { background: #152f38; }')
    expect(indexCss).not.toContain('[data-theme-style="vanta-fog"] .dialog-heading { background: #18323b; }')
    // custom scheme must explicitly bind dialog-frame to --panel-solid
    expect(indexCss).toContain('[data-color-scheme="custom"] .dialog-frame')
    // BaseDialog must support and bind frameStyle
    expect(baseDialogVue).toContain('frameStyle: [Object, String]')
    expect(baseDialogVue).toContain(':style="frameStyle"')
  })
  it('keeps the compact sidebar and background controls independent of Quiet Research', () => {
    expect(indexCss).toContain('--sidebar: 88px;')
    expect(indexCss).toContain(':root[data-color-scheme="quiet-research"][data-glass-style="solid"] .app-shell .glass-card')
    expect(indexCss).toContain(':root[data-color-scheme="quiet-research"][data-glass-style="frosted"] .app-shell .glass-card')
    expect(indexCss).not.toContain(':root[data-color-scheme="quiet-research"] .forecast-atmosphere {\\n  display: none !important;')
    expect(indexHtml).toContain("if (bgType === 'clouds-static' && doc.dataset.publicPage !== 'true')")
  })

  it('registers the optional Worldline Console skin and its accessible transition effect', () => {
    const themeModule = readFileSync(resolve(__dirname, '../composables/useThemeStyle.js'), 'utf-8')
    const worldlineEffects = readFileSync(resolve(__dirname, '../components/WorldlineEffects.vue'), 'utf-8')
    const appVue = readFileSync(resolve(__dirname, '../App.vue'), 'utf-8')
    expect(themeModule).toContain("id: 'worldline-console'")
    expect(indexHtml).toContain("'worldline-console'")
    expect(indexCss).toContain(':root[data-color-scheme="worldline-console"]')
    expect(indexCss).toContain(':root[data-color-scheme="worldline-console"][data-bg-style="paper"] body')
    expect(indexCss).toContain(':root[data-color-scheme="worldline-console"] button:active:not(:disabled)')
    expect(indexCss).toContain('worldline-card-signal')
    expect(indexCss).toContain(':root[data-color-scheme="worldline-console"] .lab-public .physics-resource-card:hover::after')
    expect(appVue).toContain('<WorldlineEffects />')
    expect(worldlineEffects).toContain('prefers-reduced-motion: reduce')
    expect(worldlineEffects).not.toContain('世界线变动')
    expect(worldlineEffects).not.toContain('worldline-shift-overlay__hud')
    const worldlinePaperPalette = indexCss.match(/:root\[data-color-scheme="worldline-console"\]\[data-bg-style="paper"\]\s*\{([^}]+)\}/)?.[1]
    expect(worldlinePaperPalette).toContain('color-scheme: light;')
    expect(worldlinePaperPalette).toContain('--bg: #F4F1E9;')
    expect(worldlinePaperPalette).toContain('--accent: #29415D;')
    expect(indexHtml).toContain("scheme === 'worldline-console' ? (bgType === 'paper' ? '#F4F1E9' : '#07111d')")
    expect(indexCss).toContain('mix-blend-mode: multiply')
    expect(worldlineEffects).toContain('stroke="var(--worldline-blue)"')
    expect(worldlineEffects).not.toContain('#83a9ff')
  })

})
