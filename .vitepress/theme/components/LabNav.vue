<script setup lang="ts">
/* Внизу лабораторної: попередня й наступна робота. Файл однаковий у чотирьох курсах. */
import { computed } from 'vue'
import { withBase } from 'vitepress'
import labs from '../../labs.json'
const props = defineProps<{ n: number }>()
const near = computed(() => [[props.n - 1, 'Попередня робота'], [props.n + 1, 'Наступна робота']]
  .map(([n, t]) => ({ lab: labs.find(l => l.n === n), t })).filter(x => x.lab))
</script>

<template>
  <nav class="lb-nav" aria-label="Сусідні лабораторні роботи">
    <a v-for="x in near" :key="x.lab!.n" :href="withBase(`/labs/0${x.lab!.n}`)" :class="{ next: x.lab!.n > n }">
      <span>{{ x.t }}</span><b>{{ x.lab!.n }} · {{ x.lab!.title }}</b>
    </a>
  </nav>
</template>
