<script setup lang="ts">
/* Посилання між лекціями й лабораторними: у лекції — де застосувати тему, у лабораторній — що прочитати перед роботою.
   Файл однаковий у чотирьох курсах; зв'язки — у lablinks.json. */
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import labs from '../../labs.json'
import links from '../../lablinks.json'

const props = defineProps<{ lecture?: string; lab?: number }>()
const { theme } = useData()
const map = links as Record<string, string[]>
/* «05 · Глибоке навчання: від DQN до PPO» у меню → «5. Глибоке навчання» */
const names = computed<Record<string, string>>(() => Object.fromEntries((Object.values(theme.value.sidebar).flat() as any[])
  .flatMap(g => g.items).filter((i: any) => i.link?.startsWith('/lectures/'))
  .map((i: any) => [i.link.slice(-2), i.text.replace(/^0?(\d+) · ([^:]+).*$/, '$1. $2')])))
const items = computed(() => props.lab
  ? (map[props.lab] ?? []).map(n => ({ to: `/lectures/${n}`, text: names.value[n] }))
  : labs.filter(l => map[l.n]?.includes(props.lecture!)).map(l => ({ to: `/labs/0${l.n}`, text: `${l.n}. ${l.title}` })))
</script>

<template>
  <nav v-if="items.length" class="uk-rel" :aria-label="lab ? 'Лекції до роботи' : 'Лабораторні до лекції'">
    <p><span>{{ lab ? 'Спочатку прочитайте' : 'Лабораторна за темою' }}</span>
      <a v-for="i in items" :key="i.to" :href="withBase(i.to)">{{ i.text }}</a></p>
  </nav>
</template>
