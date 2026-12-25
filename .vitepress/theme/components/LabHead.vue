<script setup lang="ts">
/* Під заголовком лабораторної: що це за робота, кнопка методички PDF і посилання на список робіт.
   Файл однаковий у чотирьох курсах. */
import { computed } from 'vue'
import { withBase } from 'vitepress'
import labs from '../../labs.json'

const props = defineProps<{ n: number }>()
const lab = computed(() => labs.find(l => l.n === props.n)!)
/* 1 крок, 2 кроки, 5 кроків */
const plural = (n: number, one: string, few: string, many: string) => {
  const d = n % 10, t = n % 100
  return `${n} ${d === 1 && t !== 11 ? one : d > 1 && d < 5 && (t < 12 || t > 14) ? few : many}`
}
const facts = computed(() => [
  `Лабораторна робота ${props.n}`,
  ...(lab.value.team ? ['бригада з трьох осіб'] : []),
  plural(lab.value.steps, 'крок', 'кроки', 'кроків'),
  plural(lab.value.questions, 'контрольне запитання', 'контрольні запитання', 'контрольних запитань'),
])
</script>

<template>
  <div class="lb-head">
    <div class="lb-facts">{{ facts.join(' · ') }}</div>
    <div class="lb-btns">
      <a class="lb-btn is-main" :href="withBase(`/labs/lab-0${n}.pdf`)" target="_blank">Методичка PDF</a>
      <a class="lb-btn" :href="withBase('/labs')">Усі лабораторні</a>
    </div>
  </div>
</template>
