<script setup lang="ts">
/* Лекція 01: готові системи за країнами. Хто вирішує і чим це перевірено; джерела — у тексті лекції. */
import { withBase } from 'vitepress'
import { computed, ref } from 'vue'
import data from '../../data/lec01_systems.json'

const levels = ['лікар сам, програма чистить знімок', 'лікар із підказкою', 'програма ділить роботу, читає лікар', 'програма відповідає сама']
const id = ref('ua')
const now = computed(() => data.find(d => d.id === id.value)!)
const same = computed(() => data.filter(d => d.who === now.value.who && d.id !== id.value).map(d => d.where))
</script>

<template>
  <div class="uk-sf sysmap">
    <div class="sm-box">
      <div class="sm-row" role="radiogroup" aria-label="Країна">
        <button v-for="d in data" :key="d.id" type="button" role="radio" :aria-checked="id === d.id" :class="{ on: id === d.id }" @click="id = d.id"><b>{{ d.where }}</b><span>{{ d.mod }}</span></button>
      </div>
      <div class="sm-main" aria-live="polite">
        <div class="sm-pic"><img v-if="now.img" :src="withBase(`/figs/steps/${now.img}`)" :alt="`Приклад знімка: ${now.mod}`"><b v-else>{{ now.mod }}</b></div>
        <div class="sm-txt">
          <p class="sm-what">{{ now.what }}</p>
          <p class="sm-q">Хто вирішує</p>
          <div class="sm-scale"><span v-for="(l, i) in levels" :key="l" :class="{ on: i === now.who }">{{ l }}</span></div>
          <p class="sm-same">{{ same.length ? `Так само влаштовано: ${same.join(', ')}` : 'Інших таких прикладів тут немає' }}</p>
          <dl><div><dt>Чим підтверджено</dt><dd>{{ now.proof }}</dd></div><div><dt>Що відомо</dt><dd>{{ now.fact }}</dd></div></dl>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sm-box { padding: 14px; border: 1px solid var(--f-line); border-radius: 16px; background: var(--f-surface); box-shadow: var(--f-shadow); }
.sm-row { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 6px; }
.sm-row button { min-height: 48px; padding: 4px 2px; border: 1px solid var(--f-line); border-radius: 10px; background: var(--f-surface); color: var(--f-text); line-height: 1.25; cursor: pointer; }
.sm-row b { display: block; font-size: 14px; } .sm-row span { font-size: 12.5px; color: var(--f-text-2); }
.sm-row .on { border-color: var(--f-train); background: color-mix(in srgb, var(--f-train) 14%, var(--f-surface)); } .sm-row button:focus-visible { outline: 2px solid var(--f-train); outline-offset: 2px; }
.sm-main { display: grid; grid-template-columns: 210px minmax(0, 1fr); gap: 18px; margin-top: 14px; align-items: start; }
.sm-pic { display: grid; place-items: center; aspect-ratio: 1; border-radius: 12px; overflow: hidden; background: #000; color: #fff; font-size: 18px; } .sm-pic img { width: 100%; height: 100%; margin: 0; object-fit: contain; }
.sm-txt p { margin: 0; line-height: 1.45; } .sysmap .sm-what { min-height: 2.9em; font-size: 17px; font-weight: 600; } .sysmap .sm-q { margin: 8px 0 6px; font-size: 14px; color: var(--f-text-2); }
.sm-scale { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; } .sm-scale span { padding: 7px 8px; border: 1px dashed var(--f-line); border-radius: 8px; font-size: 13.5px; line-height: 1.3; color: var(--f-text-2); }
.sm-scale .on { border: 1px solid var(--f-train); background: var(--f-train); color: var(--f-surface); font-weight: 650; }
.sysmap .sm-same { margin: 6px 0 8px; font-size: 14px; color: var(--f-text-2); }
dl { margin: 0; } dl > div { display: grid; grid-template-columns: 150px 1fr; gap: 12px; padding: 7px 0; border-top: 1px solid var(--f-line); } dt { font-size: 14px; font-weight: 400; color: var(--f-text-2); } dd { margin: 0; font-size: 15.5px; line-height: 1.4; }
@media (max-width: 1150px) { .sm-row { grid-template-columns: repeat(4, minmax(0, 1fr)); } .sm-scale { grid-template-columns: 1fr 1fr; } }
@media (max-width: 640px) { .sm-row { grid-template-columns: repeat(4, minmax(0, 1fr)); } .sm-main { grid-template-columns: 1fr; } .sm-pic { aspect-ratio: 16 / 9; } .sm-scale { grid-template-columns: 1fr 1fr; } dl > div { grid-template-columns: 1fr; gap: 0; } }
</style>
