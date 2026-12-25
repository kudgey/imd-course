<script setup lang="ts">
/* Кнопка у верхній смузі: згортає меню лекцій (left) або зміст сторінки (right).
   Стан — клас на <html> і запис у localStorage; до першого малювання клас ставить скрипт у <head>
   (config.mts), тож згорнуте меню не блимає. Де кнопка видна й як змінюється ширина — common.css. */
import { computed, onMounted, ref } from 'vue'

const props = defineProps<{ side: 'left' | 'right' }>()
const cls = `uk-no${props.side}`
const hidden = ref(false)
const label = computed(() => `${hidden.value ? 'Показати' : 'Сховати'} ${props.side === 'left' ? 'меню лекцій' : 'зміст сторінки'}`)
onMounted(() => { hidden.value = document.documentElement.classList.contains(cls) })

function toggle() {
  // Ширина тексту зміниться: запам’ятовуємо верхній видимий блок, щоб читач лишився на тому самому місці.
  const at = scrollY > 0 ? [...document.querySelectorAll('.vp-doc > div > *')].find(e => e.getBoundingClientRect().bottom > 90) : undefined
  const y = at?.getBoundingClientRect().top ?? 0
  hidden.value = !hidden.value
  document.documentElement.classList.toggle(cls, hidden.value)
  try { localStorage.setItem(cls, hidden.value ? '1' : '') } catch { /* сховище вимкнене — діє до перезавантаження */ }
  if (at) scrollBy({ top: at.getBoundingClientRect().top - y, behavior: 'instant' })
  dispatchEvent(new Event('resize'))      // схеми міряють свою ширину за цією подією
}
</script>

<template>
  <button type="button" class="uk-panel-btn" :class="side" :title="label" :aria-label="label" :aria-expanded="!hidden" @click="toggle">
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <path :d="side === 'left' ? 'M9 4v16' : 'M15 4v16'" />
      <path :d="(side === 'left') === hidden ? 'M13.5 9.5 16 12l-2.5 2.5' : 'M16 9.5 13.5 12l2.5 2.5'" :transform="side === 'right' ? 'translate(-6 0)' : undefined" />
    </svg>
    {{ side === 'left' ? 'Меню' : 'Зміст' }}
  </button>
</template>
