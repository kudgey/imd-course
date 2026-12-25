<script setup lang="ts">
/* Кнопка «Презентація на весь екран» над заголовком лекції і клавіша P: відкривають /slides/NN.
   Перехід усередині сайту не скидає повноекранний режим, тож вмикаємо його тут, за кліком.
   Файл однаковий у чотирьох курсах (AI-агенти, машинне навчання, рої БПЛА, медичні зображення). */
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { useData, useRouter, withBase } from 'vitepress'
import { goFull } from '../deck/state'

const { page, theme } = useData()
const router = useRouter()
const n = computed(() => /^lectures\/(\d\d)\.md$/.exec(page.value.relativePath)?.[1])
const has = computed(() => !!n.value && (theme.value.slides || []).includes(n.value))
const url = computed(() => withBase(`/slides/${n.value}`))

function show() {
  goFull()
  router.go(url.value)
}
function open(e: MouseEvent) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return     // нова вкладка — звичайне посилання
  e.preventDefault()
  show()
}
function key(e: KeyboardEvent) {
  if (!has.value || e.repeat || e.code !== 'KeyP' || e.metaKey || e.ctrlKey || e.altKey) return
  const t = e.target as HTMLElement | null
  if (t?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName ?? '')) return
  show()
}
onMounted(() => addEventListener('keydown', key))
onBeforeUnmount(() => removeEventListener('keydown', key))
</script>

<template>
  <a v-if="has" :href="url" class="uk-pres-btn" title="Клавіша P" @click="open">
    <span class="t">Презентація на весь екран</span>
  </a>
</template>
