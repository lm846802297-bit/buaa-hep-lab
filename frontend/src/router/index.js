import { createRouter, createWebHistory } from 'vue-router'

const pub = (path, name, component, props) => ({ path, name, component, ...(props ? { props } : {}), meta: { public: true } })
const auth = (path, name, component) => ({ path, ...(name ? { name } : {}), component, meta: { requiresAuth: true } })

const routes = [
  pub('/', 'PublicHome', () => import('../views/PublicHomeView.vue')),
  pub('/research/:topic', 'ResearchTopic', () => import('../views/ResearchTopicView.vue'), true),
  pub('/publications', 'PublicPublications', () => import('../views/PublicationsView.vue')),
  pub('/people', 'PublicPeople', () => import('../views/PeopleView.vue')),
  pub('/events', 'PublicEvents', () => import('../views/EventsView.vue')),
  pub('/tools', 'PublicTools', () => import('../views/ToolsView.vue')),
  pub('/guide', 'PublicGuide', () => import('../views/ResearchProjectGuideView.vue')),
  pub('/join', 'PublicJoin', () => import('../views/JoinUsView.vue')),
  auth('/learning/:topic?', 'Learning', () => import('../views/LearningView.vue')),
  auth('/feedback', null, () => import('../views/FeedbackView.vue')),
  auth('/account', null, () => import('../views/AccountView.vue')),
  auth('/hub', 'Home', () => import('../views/HomeView.vue')),
  auth('/library', 'Library', () => import('../views/LibraryView.vue')),
  auth('/favorites', 'Favorites', () => import('../views/FavoritesView.vue')),
  auth('/admin/feedback', 'AdminFeedback', () => import('../views/AdminFeedbackView.vue')),
  { path: '/login', name: 'Login', component: () => import('../views/LoginView.vue') },
  auth('/arxiv', 'ArxivFeed', () => import('../views/ArxivFeedView.vue')),
  auth('/seminars', 'Seminars', () => import('../views/SeminarView.vue')),
  auth('/resources', 'Resources', () => import('../views/ResourceHubView.vue')),
  auth('/mailbox', 'Mailbox', () => import('../views/MailboxView.vue')),
  auth('/notices', 'Notices', () => import('../views/NoticesView.vue')),
  { path: '/quick-share', name: 'QuickShare', component: () => import('../views/QuickShareView.vue') },
  { path: '/setup', name: 'Setup', component: () => import('../views/SetupView.vue') },
  auth('/assistant', 'Assistant', () => import('../views/AssistantView.vue')),
  auth('/style', 'Style', () => import('../views/StyleView.vue')),
]

import { isDemoMode } from '../mock/isDemoFlag'
import { isHubEnabled } from '../utils/siteMode'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) {
      const reducedMotion = typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      return {
        el: to.hash,
        top: 96,
        behavior: reducedMotion ? 'auto' : 'smooth',
      }
    }
    return { left: 0, top: 0 }
  },
})


router.beforeEach(async (to, from, next) => {
  // The public website must remain available before setup and without a backend.
  if (to.meta.public) return next()
  // Pure static public-site mode (VITE_ENABLE_HUB=false): keep internal hub routes decoupled.
  if (!isHubEnabled()) return next({ path: '/' })
  if (to.query?.demo === '1' || to.query?.demo === 'true') {
    localStorage.setItem('labhub_force_demo', '1')
  } else if (to.query?.demo === '0' || to.query?.demo === 'false') {
    localStorage.removeItem('labhub_force_demo')
    for (const [tokenKey, userKey] of [['labhub_token', 'labhub_user'], ['laborbit_token', 'laborbit_user']]) {
      if (localStorage.getItem(tokenKey)?.startsWith('demo_')) {
        localStorage.removeItem(tokenKey)
        localStorage.removeItem(userKey)
      }
    }
  }

  if (isDemoMode()) {
    const { initDemoAuth } = await import('../mock/isDemo')
    initDemoAuth()
  }

  const { useSiteConfig } = await import('../composables/useSiteConfig')
  const { siteConfig, fetchSiteStatus } = useSiteConfig()

  if (siteConfig.initialized === null) {
    await fetchSiteStatus()
  }

  // 1. 系统未初始化：强制重定向至 /setup
  if (siteConfig.initialized === false) {
    if (to.path !== '/setup') {
      return next({ path: '/setup' })
    }
    return next()
  }

  // 2. 系统已初始化：禁止重入 /setup
  if (to.path === '/setup') {
    return next({ path: '/' })
  }

  // 3. 身份认证权限校验
  const token = localStorage.getItem('labhub_token') || localStorage.getItem('laborbit_token')
  if (to.meta.requiresAuth && !token) {
    next({ path: '/login', query: { redirect: to.fullPath } })
  } else {
    next()
  }
})

router.afterEach(to => {
  const isPublic = !!to.meta.public
  let robots = document.querySelector('meta[name="robots"]')
  if (!robots) { robots = document.createElement('meta'); robots.name = 'robots'; document.head.append(robots) }
  robots.content = isPublic ? 'index,follow' : 'noindex,nofollow'
  if (isPublic) {
    const activeLang = document.documentElement?.dataset?.publicLocale || 'zh'
    import('../utils/publicHeadMeta')
      .then(({ syncPublicHeadMeta }) => syncPublicHeadMeta({ path: to.path, locale: activeLang }))
      .catch(() => {})
  } else {
    document.title = '组内科研协作 | BUAA HEP Hub'
  }
})

export default router
