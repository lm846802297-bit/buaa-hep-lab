import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './index.css'

import { applyThemeToDOM, currentColorScheme, currentBgType } from './composables/themeRuntime'

applyThemeToDOM(currentColorScheme.value, currentBgType.value)
try {
  if (typeof localStorage !== 'undefined' && localStorage.getItem('labhub_custom_font_active') === 'true') {
    import('./composables/useCustomFont').then(({ initCustomFont }) => initCustomFont())
  }
} catch {}

const app = createApp(App)
app.use(router)
// Resolve the public/private route before mounting sidebar and account effects.
router.isReady().then(() => app.mount('#app'))
