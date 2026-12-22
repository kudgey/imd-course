<script setup lang="ts">
/* Один екран повноекранного показу. Сторінки будує tools/build_slides.py з decks/slides/NN.md.
   Кроки: у схемах — data-s (як у StepFigure), у тексті — data-f. Поточний крок підсвічено,
   пройдені лишаються видимими, майбутні ледь видно (схема) або сховано (текст). */
import { computed, inject, onMounted, ref, watch } from 'vue'
import { deckKey } from './state'

const props = defineProps<{ n: number; total: number; kind: string; t: string; part?: string; steps?: number; lazy?: boolean; side?: boolean; w?: number; dense?: boolean }>()
const deck = inject(deckKey)!
const root = ref<HTMLElement | null>(null)
const caps = ref<string[]>([])
const active = computed(() => deck.cur === props.n)
const shown = computed(() => (active.value && !deck.all ? deck.step : props.steps || 0))
const live = computed(() => !props.lazy || deck.seen[props.n])
let parts: { el: Element; s: number[]; f: boolean }[] = []

function paint() {
  const k = shown.value, still = deck.all || !active.value
  for (const { el, s, f } of parts) {
    const on = s.includes(k), past = Math.min(...s) < k
    el.classList.toggle('is-next', !still && !on && !past)
    el.classList.toggle('is-on', !still && !f && on)
  }
}
function pick(e: MouseEvent) {
  const opt = (e.target as HTMLElement).closest('.dk-opt')
  if (props.kind !== 'quiz' || !opt || !active.value) return
  root.value?.querySelectorAll('.dk-opt.picked').forEach(o => o.classList.remove('picked'))
  opt.classList.add('picked')
  deck.reveal()
}
onMounted(() => {
  if (!root.value) return
  parts = Array.from(root.value.querySelectorAll('.dk-body [data-s], .dk-body [data-f]')).map(el => {
    const f = el.hasAttribute('data-f')
    return { el, f, s: (el.getAttribute(f ? 'data-f' : 'data-s') || '').split(' ').map(Number) }
  })
  caps.value = Array.from(root.value.querySelectorAll('ol.sf-steps > li')).map(li => li.innerHTML)
  paint()
})
watch([shown, active, () => deck.all], paint, { flush: 'post' })
</script>

<template>
  <section :id="`s${n}`" ref="root" class="dk-cell" :class="{ cur: active }" :aria-hidden="!active && !deck.all" :aria-label="t">
    <div class="dk-slide" :class="[`k-${kind}`, { side, dense, rev: kind === 'quiz' && shown > 0 }]" @click="pick">
      <header v-if="kind !== 'title' && kind !== 'part'"><p>{{ part }}</p><h2>{{ t }}</h2></header>
      <div class="dk-body vp-doc" :style="w ? { '--w': `${w}px` } : undefined">
        <slot v-if="live" />
        <p v-else class="dk-later">Інтерактивна схема</p>
      </div>
      <div v-if="kind === 'fig' && steps" class="dk-cap vp-doc" aria-live="polite">
        <div class="dk-dots" aria-hidden="true"><i v-for="k in steps" :key="k" :class="{ on: k === shown, done: k < shown }" /></div>
        <div class="uk-sf" v-html="caps[Math.max(0, shown - 1)] || ''" />
      </div>
      <footer v-if="kind !== 'title'">{{ n }}<span> / {{ total }}</span></footer>
    </div>
  </section>
</template>
