<script setup lang="ts">
/* Один екран повноекранного показу. Сторінки будує tools/build_slides.py з decks/slides/NN.md.
   Екран відкривається одразу цілим: покрокові схеми — лише на сторінці лекції (рішення користувача 24.12.2026). */
import { computed, inject, onMounted, useSlots, type VNode } from 'vue'
import { useData } from 'vitepress'
import { deckKey } from './state'

const props = defineProps<{ n: number; total: number; kind: string; t: string; part?: string; lazy?: boolean; side?: boolean; w?: number; dense?: boolean }>()
const deck = inject(deckKey)!
const { frontmatter } = useData()
const active = computed(() => deck.cur === props.n)
// довгий заголовок — дрібніший, щоб лишатися одним рядком і не забирати висоту в схеми
const size = computed(() => props.t.length > 64 ? 'xlong' : props.t.length > 50 ? 'long' : '')
const live = computed(() => !props.lazy || deck.print || deck.seen[props.n])
// код інтерактивної схеми — наперед: під час друку браузер його не чекає, і екран виходить порожнім
const slots = useSlots()
const warm = (v?: VNode[]) => v?.forEach(x => { (x.type as any)?.__asyncLoader?.(); if (Array.isArray(x.children)) warm(x.children as VNode[]) })
onMounted(() => { if (props.lazy) setTimeout(() => warm(slots.default?.()), 1500) })
</script>

<template>
  <section :id="`s${n}`" class="dk-cell" :class="{ cur: active }" :aria-hidden="!active && !deck.all" :aria-label="t">
    <div class="dk-slide" :class="[`k-${kind}`, { side, dense }]" :inert="deck.over || undefined">
      <header v-if="kind !== 'title'"><p>{{ part }}</p><h2 :class="size">{{ t }}</h2></header>
      <div class="dk-body vp-doc" :style="w ? { '--w': `${w}px` } : undefined">
        <p v-if="kind === 'title'" class="dk-num">Лекція {{ +frontmatter.lecture }}</p>
        <slot v-if="live" />
        <p v-else class="dk-later">Інтерактивна схема</p>
      </div>
      <footer v-if="kind !== 'title'">{{ n }}<span> / {{ total }}</span></footer>
    </div>
  </section>
</template>
