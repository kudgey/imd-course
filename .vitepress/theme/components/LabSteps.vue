<script setup lang="ts">
/* Кроки лабораторної. Якщо роботу виконує бригада, кроки можна звузити до одного учасника: його власні та спільні.
   Файл однаковий у чотирьох курсах. */
import { ref } from 'vue'
defineProps<{ roles?: boolean }>()
const who = ref('')
const tabs = [['', 'Усі кроки'], ['a', 'Учасник A'], ['b', 'Учасник B'], ['c', 'Учасник C']]
</script>

<template>
  <div class="lb-steps" :data-who="who || null">
    <div v-if="roles" class="lb-who" role="group" aria-label="Чиї кроки показати">
      <button v-for="[k, t] in tabs" :key="k" type="button" :aria-pressed="who === k" @click="who = k">{{ t }}</button>
    </div>
    <p v-if="who" class="lb-who__note" role="status">Показано кроки учасника {{ who.toUpperCase() }} і спільні.</p>
    <ol><slot /></ol>
  </div>
</template>
