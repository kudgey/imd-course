<script setup lang="ts">
/* Кнопка «Презентація» на сторінці лекції: відкриває /slides/NN на весь екран.
   Перехід усередині сайту не скидає повноекранний режим, тож вмикаємо його тут, за кліком. */
import { computed } from 'vue'
import { useData, useRouter, withBase } from 'vitepress'
import { goFull } from '../deck/state'

defineProps<{ float?: boolean }>()
const { page, theme } = useData()
const router = useRouter()
const n = computed(() => /^lectures\/(\d\d)\.md$/.exec(page.value.relativePath)?.[1])
const has = computed(() => !!n.value && (theme.value.slides || []).includes(n.value))
const url = computed(() => withBase(`/slides/${n.value}`))

function open(e: MouseEvent) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return     // нова вкладка — звичайне посилання
  e.preventDefault()
  goFull()
  router.go(url.value)
}
</script>

<template>
  <a v-if="has" :href="url" class="uk-pres-btn" :class="{ float }" :title="float ? 'Презентація' : undefined" @click="open">
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M3 4h18v12H3zM12 16v4M8 20h8M10 7.5v5l4-2.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" /></svg>
    <span class="t">Презентація<template v-if="!float"> на весь екран</template></span>
  </a>
</template>
