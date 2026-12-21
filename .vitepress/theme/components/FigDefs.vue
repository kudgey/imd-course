<script setup lang="ts">
/* Спільні градієнти й наконечники стрілок для схем .dg — один раз на сторінку. */
const roles = ['enc', 'train', 'out', 'unc', 'cyan', 'pink']
</script>
<template>
  <svg class="uk-defs" aria-hidden="true" focusable="false">
    <defs>
      <marker v-for="r in ['', ...roles]" :id="r ? `mk-arr-${r}` : 'mk-arr'" :key="r" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" /></marker>
      <linearGradient v-for="r in roles" :id="`gr-${r}`" :key="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" :class="`g0-${r}`" /><stop offset="1" :class="`g1-${r}`" /></linearGradient>
      <linearGradient id="gr-plain" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="g0-plain" /><stop offset="1" class="g1-plain" /></linearGradient>
    </defs>
  </svg>
</template>
