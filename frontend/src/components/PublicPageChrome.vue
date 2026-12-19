<script setup>
import { computed, ref } from 'vue'
import PublicBrand from './PublicBrand.vue'
import PublicLocaleToggle from './PublicLocaleToggle.vue'
import PublicThemeSwitcher from './PublicThemeSwitcher.vue'
import { usePublicLocale } from '../composables/usePublicLocale'
import { isHubEnabled, getHubExternalUrl } from '../utils/siteMode'

const props = defineProps({
  active: {
    type: String,
    default: '',
  },
})

const { t, openPublicSearch } = usePublicLocale()
const menuOpen = ref(false)
const hubEnabled = computed(() => isHubEnabled())
const hubExternalUrl = computed(() => getHubExternalUrl())

function closeMenu() {
  menuOpen.value = false
}
</script>

<template>
  <header class="public-subpage-header">
    <PublicBrand href="/" variant="worldline" @click="closeMenu" />

    <button
      type="button"
      class="subpage-menu-toggle"
      :aria-expanded="menuOpen"
      aria-controls="public-subpage-nav"
      @click="menuOpen = !menuOpen"
    >
      {{ menuOpen ? t('nav.menuClose') : t('nav.menuOpen') }}
    </button>

    <nav
      id="public-subpage-nav"
      class="subpage-nav"
      :class="{ open: menuOpen }"
      :aria-label="t('nav.ariaLabel')"
    >
      <router-link to="/" :class="{ active: props.active === 'home' }" @click="closeMenu">{{ t('nav.home') }}</router-link>
      <a href="/#research-guides" :class="{ active: props.active === 'research' }" @click="closeMenu">{{ t('nav.guides') }}</a>
      <router-link to="/publications" :class="{ active: props.active === 'publications' }" @click="closeMenu">{{ t('nav.publicationsFull') }}</router-link>
      <router-link to="/people" :class="{ active: props.active === 'people' }" @click="closeMenu">{{ t('nav.people') }}</router-link>
      <router-link to="/events" :class="{ active: props.active === 'events' }" @click="closeMenu">{{ t('nav.events') }}</router-link>
      <router-link to="/tools" :class="{ active: props.active === 'tools' }" @click="closeMenu">{{ t('nav.tools') }}</router-link>
      <router-link to="/join" :class="{ active: props.active === 'join' }" @click="closeMenu">{{ t('nav.join') }}</router-link>
      <router-link v-if="hubEnabled" to="/hub" class="subpage-hub-link" @click="closeMenu">
        {{ t('nav.hub') }} <span aria-hidden="true">↗</span>
      </router-link>
      <a
        v-else-if="hubExternalUrl"
        :href="hubExternalUrl"
        class="subpage-hub-link"
        target="_blank"
        rel="noopener noreferrer"
        @click="closeMenu"
      >
        {{ t('nav.hub') }} <span aria-hidden="true">↗</span>
      </a>
    </nav>

    <div class="subpage-tools">
      <button
        type="button"
        class="subpage-search-btn"
        :aria-label="t('nav.searchShortcut')"
        :title="t('nav.searchShortcut')"
        @click="openPublicSearch"
      >
        <span aria-hidden="true">⌕</span>
        <span class="search-btn-label">{{ t('nav.search') }}</span>
        <kbd aria-hidden="true">⌘K</kbd>
      </button>
      <PublicLocaleToggle />
      <PublicThemeSwitcher inline />
    </div>
  </header>
</template>

<style scoped>
.public-subpage-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 20px;
  min-height: 64px;
  margin-bottom: 24px;
  padding: 10px 0 14px;
  border-bottom: 1px solid var(--line, rgba(41, 65, 93, 0.2));
}

.subpage-nav {
  display: flex;
  align-items: center;
  gap: 18px;
  margin-inline: auto;
}

.subpage-nav a {
  position: relative;
  padding: 6px 0;
  color: var(--soft, var(--text));
  font-size: 13px;
  text-decoration: none;
  white-space: nowrap;
}

.subpage-nav a:hover,
.subpage-nav a.active {
  color: var(--accent);
}

.subpage-nav a.active::after {
  content: '';
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 2px;
  background: var(--accent);
}

.subpage-nav .subpage-hub-link {
  padding: 7px 12px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.24));
  border-radius: 8px;
  background: var(--surface);
  color: var(--text);
}

.subpage-nav .subpage-hub-link:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.subpage-tools {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.subpage-search-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 38px;
  padding: 0 11px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.22));
  border-radius: 10px;
  background: var(--surface);
  color: var(--soft, var(--text));
  font-size: 12px;
  cursor: pointer;
}

.subpage-search-btn:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.subpage-search-btn kbd {
  padding: 1px 5px;
  border: 1px solid var(--line);
  border-radius: 5px;
  font-size: 10px;
  color: var(--muted);
}

.subpage-menu-toggle {
  display: none;
  min-height: 38px;
  padding: 6px 12px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--surface);
  color: var(--text);
  font-size: 13px;
  cursor: pointer;
}

@media (max-width: 900px) {
  .subpage-menu-toggle {
    display: inline-flex;
    align-items: center;
    margin-left: auto;
  }
  .subpage-tools {
    order: 3;
  }
  .subpage-nav {
    display: none;
    order: 5;
    width: 100%;
    flex-wrap: wrap;
    gap: 10px 18px;
    padding-top: 8px;
    margin-inline: 0;
  }
  .subpage-nav.open {
    display: flex;
  }
}

@media (max-width: 520px) {
  .search-btn-label,
  .subpage-search-btn kbd {
    display: none;
  }
}
@media print { .public-subpage-chrome { display: none !important; } }
</style>
