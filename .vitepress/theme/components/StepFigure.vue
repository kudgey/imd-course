<script setup lang="ts">
/* Покрокова схема: у слоті — <svg class="dg"> з елементами data-s="номер кроку" (можна "2 3")
   і <ol class="sf-steps"> з підписами кроків. Крок 0 — уся схема. Без JavaScript і під час
   друку видно всю схему й усі підписи списком. */
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

const root = ref<HTMLElement | null>(null)
const caps = ref<string[]>([])
const step = ref(0)
const wide = ref(false)   // схема ширша за екран (телефон)
const total = computed(() => caps.value.length)
let parts: Element[] = []

function paint() {
  root.value?.classList.toggle('live', step.value > 0)
  for (const p of parts) {
    const on = (p.getAttribute('data-s') || '').split(' ').includes(String(step.value))
    p.classList.toggle('on', step.value > 0 && on)
  }
  follow()
}
/* На вузькому екрані схема ширша за вікно: зсунути її так, щоб було видно частину поточного кроку. */
function follow() {
  const wrap = root.value?.querySelector<HTMLElement>('.dg-wrap')
  if (!wrap || wrap.scrollWidth <= wrap.clientWidth) return
  const on = parts.filter(p => p.classList.contains('on')).map(p => p.getBoundingClientRect())
  const box = wrap.getBoundingClientRect()
  const left = on.length ? Math.min(...on.map(r => r.left)) : box.left - wrap.scrollLeft
  const right = on.length ? Math.max(...on.map(r => r.right)) : left
  const wide = right - left > wrap.clientWidth
  // ширший за вікно крок показуємо з правого краю: там результат кроку
  const target = wrap.scrollLeft + (wide ? right - box.right + 12 : (left + right) / 2 - (box.left + box.right) / 2)
  wrap.scrollTo({ left: Math.max(0, target), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}
function go(k: number) {
  step.value = Math.max(0, Math.min(total.value, k))
  nextTick(paint)
}
function key(e: KeyboardEvent) {
  if (e.key === 'ArrowRight') { go(step.value + 1); e.preventDefault() }
  if (e.key === 'ArrowLeft') { go(step.value - 1); e.preventDefault() }
}
function measure() {
  const w = root.value?.querySelector<HTMLElement>('.dg-wrap')
  wide.value = !!w && w.scrollWidth > w.clientWidth + 4
}
onBeforeUnmount(() => removeEventListener('resize', measure))
onMounted(() => {
  if (!root.value) return
  parts = Array.from(root.value.querySelectorAll('[data-s]'))
  caps.value = Array.from(root.value.querySelectorAll('ol.sf-steps > li')).map(li => li.innerHTML)
  measure()
  addEventListener('resize', measure)
})
</script>

<template>
  <figure ref="root" class="uk-sf" :class="{ ready: total > 0 }">
    <slot />
    <p v-if="wide" class="sf-wide">Схема ширша за екран — її можна гортати вбік.</p>
    <div v-if="total" class="sf-bar" role="group" aria-label="Кроки схеми" @keydown="key">
      <button type="button" class="sf-btn" :disabled="step === 0" @click="go(step - 1)">← Назад</button>
      <span class="sf-n">{{ step }} / {{ total }}</span>
      <button type="button" class="sf-btn primary" :disabled="step === total" @click="go(step + 1)">Далі →</button>
      <button type="button" class="sf-btn" :disabled="step === 0" @click="go(0)">Уся схема</button>
      <span class="sf-dots" aria-hidden="true"><i v-for="k in total" :key="k" :class="{ on: k === step, done: k < step }" @click="go(k)" /></span>
    </div>
    <div v-if="total" class="sf-cap" aria-live="polite">
      <template v-if="step === 0">Натисніть «Далі», щоб пройти схему по кроках.</template>
      <template v-else><b class="sf-h">Крок {{ step }}.</b> <span v-html="caps[step - 1]" /></template>
    </div>
    <figcaption v-if="$slots.caption"><slot name="caption" /></figcaption>
  </figure>
</template>
