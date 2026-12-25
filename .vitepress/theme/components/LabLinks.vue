<script setup lang="ts">
/* На сторінці «Лабораторні роботи»: відкрити роботу або її методичку PDF. Файл однаковий у чотирьох курсах. */
import { withBase } from 'vitepress'
defineProps<{ n: number }>()
</script>

<template>
  <div class="lb-btns">
    <a class="lb-btn is-main" :href="withBase(`/labs/0${n}`)" :aria-label="`Відкрити роботу ${n}`">Відкрити роботу</a>
    <a class="lb-btn" :href="withBase(`/labs/lab-0${n}.pdf`)" target="_blank" :aria-label="`Методичка PDF до роботи ${n}`">Методичка PDF</a>
  </div>
</template>
