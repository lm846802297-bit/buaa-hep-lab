<script setup>
import { usePublicHomeLocale } from '../composables/usePublicHomeLocale'

const props = defineProps({
  variant: {
    type: String,
    default: 'standard',
    validator: value => ['standard', 'worldline'].includes(value),
  },
})

const { locale, toggleLocale, t } = usePublicHomeLocale()
</script>

<template>
  <button
    type="button"
    class="public-locale-toggle"
    :class="`public-locale-toggle--${props.variant}`"
    :aria-label="t('nav.langSwitchAria')"
    :title="t('nav.langSwitchAria')"
    @click="toggleLocale"
  >
    <span :class="{ active: locale === 'zh' }">中</span>
    <span class="locale-sep" aria-hidden="true">/</span>
    <span :class="{ active: locale === 'en' }">EN</span>
  </button>
</template>

<style scoped>
.public-locale-toggle {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-height: 38px;
  padding: 0 11px;
  border: 1px solid var(--line, rgba(41, 65, 93, 0.22));
  border-radius: 10px;
  background: color-mix(in srgb, var(--surface, #fffefa) 88%, transparent);
  color: var(--muted, #5d6874);
  font-family: var(--font, Inter, Arial, sans-serif);
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.04em;
  line-height: 1;
  cursor: pointer;
  transition: border-color 0.18s ease, color 0.18s ease, background 0.18s ease, transform 0.18s ease;
}

.public-locale-toggle--worldline {
  border-color: var(--wl-line, rgba(41, 65, 93, 0.22));
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.68);
  color: var(--wl-muted, #5d6874);
}

.public-locale-toggle .active {
  color: var(--text, #202b38);
  font-weight: 700;
}

.public-locale-toggle--worldline .active {
  color: var(--wl-ink, #202b38);
}

.locale-sep {
  opacity: 0.45;
}

.public-locale-toggle:hover {
  border-color: var(--accent, #254e7a);
  color: var(--accent, #254e7a);
  transform: translateY(-1px);
}

.public-locale-toggle:focus-visible {
  outline: 2px solid var(--focus, var(--accent, #254e7a));
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .public-locale-toggle {
    transition: none;
  }
  .public-locale-toggle:hover {
    transform: none;
  }
}
</style>
