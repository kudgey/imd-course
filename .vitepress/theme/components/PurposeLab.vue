<script setup lang="ts">
/* Одна мережа, шість призначень: клас ризику й вимоги (лекція 18). Дані: tools/gen_lec18_purpose.py. */
import { computed, ref } from 'vue'
import data from '../../data/lec18_purpose.json'

const goals = [['queue', 'радить, кому аналіз першому'], ['screen', 'шукає хворобу на скринінгу'], ['archive', 'рахує підозрілі знімки за рік']]
const people = [['adult', 'люди від 15 років'], ['child', 'діти до 15 років']]
const classes = ['не виріб', 'I', 'IIa', 'IIb', 'III']
const goal = ref('queue'), who = ref('adult')
const find = (g: string, w: string) => data.find(d => d.goal === g && d.who === w)!
const base = find('queue', 'adult')
const now = computed(() => find(goal.value, who.value))
const rows = computed(() => ([
  ['Нотифікований орган', now.value.body, base.body],
  ['Вимоги AI Act до високого ризику', now.value.ai, base.ai],
  ['Звіт про безпеку', now.value.report, base.report],
  ['Клінічні випробування', now.value.trial, base.trial],
  ['Мінімум ВООЗ: знайдено хворих, не потривожено здорових', now.value.target, base.target],
  ['Закони про персональні дані', 'діють', 'діють'],
  ['Чого бракує в даних прототипу', now.value.lack, base.lack],
]).map(([name, v, b]) => ({ name, v, changed: v !== b, minor: name.startsWith('Закони') || name.startsWith('Клінічні') })))
const count = computed(() => rows.value.filter(r => r.changed).length + (now.value.mdr !== base.mdr ? 1 : 0))
</script>

<template>
  <div class="uk-sf pl">
    <div class="pl-box">
      <div class="pl-ctl">
      <div class="pl-q">Програма…</div>
      <div class="pl-row" role="radiogroup" aria-label="Що робить програма">
        <button v-for="[k, t] in goals" :key="k" type="button" role="radio" :aria-checked="goal === k" :class="{ on: goal === k }" @click="goal = k">{{ t }}</button>
      </div>
      <div class="pl-q">Для кого</div>
      <div class="pl-row" role="radiogroup" aria-label="Для кого програма">
        <button v-for="[k, t] in people" :key="k" type="button" role="radio" :aria-checked="who === k" :class="{ on: who === k }" @click="who = k">{{ t }}</button>
      </div>
      </div>
      <div class="pl-res">
      <div class="pl-scale" aria-live="polite" :aria-label="now.mdr === 'не виріб' ? 'Не медичний виріб' : `Клас ризику ${now.mdr}`">
        <span v-for="c in classes" :key="c" :class="{ on: c === now.mdr }">{{ c }}</span>
      </div>
      <dl>
        <div v-for="r in rows" :key="r.name" :class="{ changed: r.changed, minor: r.minor }"><dt>{{ r.name }}</dt><dd>{{ r.v }}</dd></div>
      </dl>
      <div class="pl-note">{{ count ? `Рожева смуга — інше, ніж у сортування дорослих. Мережа та сама.` : 'Початкове призначення: сортування дорослих.' }}</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pl-box { padding: 16px 18px; border: 1px solid var(--f-line); border-radius: 16px; background: var(--f-surface); box-shadow: var(--f-shadow); }
.pl-q { margin: 0 0 6px; font-size: 14px; color: var(--f-text-2); }
.pl-row { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
.pl-row button { min-height: 40px; padding: 6px 14px; border: 1px solid var(--f-line); border-radius: 10px; background: var(--f-surface); color: var(--f-text); font-size: 15px; line-height: 1.3; cursor: pointer; }
.pl-row button.on { border-color: var(--f-train); background: color-mix(in srgb, var(--f-train) 14%, var(--f-surface)); font-weight: 600; }
.pl-row button:focus-visible { outline: 2px solid var(--f-train); outline-offset: 2px; }
.pl-scale { display: grid; grid-template-columns: 1.6fr repeat(4, 1fr); gap: 6px; margin: 4px 0 12px; }
.pl-scale span { padding: 8px 0; border-radius: 8px; border: 1px dashed var(--f-line); text-align: center; font-size: 17px; color: var(--f-text-2); }
.pl-scale span.on { border: 1px solid var(--f-train); background: var(--f-train); color: var(--f-surface); font-weight: 700; }
dl { margin: 0; } dl > div { display: grid; grid-template-columns: 250px 1fr; gap: 4px 16px; padding: 7px 10px; border-top: 1px solid var(--f-line); border-left: 4px solid transparent; }
dl > div.changed { border-left-color: var(--f-pink); background: color-mix(in srgb, var(--f-pink) 7%, var(--f-surface)); }
dt { font-size: 14.5px; font-weight: 400; color: var(--f-text-2); } dd { margin: 0; font-size: 15px; color: var(--f-text); }
.pl-note { margin: 10px 0 0; font-size: 14px; color: var(--f-text-2); }
/* на весь екран: ліворуч вибір, праворуч наслідки; два рядки, які майже не змінюються, лишаються в тексті лекції */
:global(.dk-zoom .pl-box) { display: grid; grid-template-columns: 236px minmax(0, 1fr); gap: 0 22px; align-items: center; }
:global(.dk-zoom .pl-ctl .pl-row) { flex-direction: column; } :global(.dk-zoom .pl-ctl .pl-row button) { text-align: left; }
:global(.dk-zoom .pl-res dl > div) { grid-template-columns: 172px minmax(0, 1fr); } :global(.dk-zoom .pl-res .minor) { display: none; }
@media (max-width: 640px) { .pl-box { padding: 12px; } dl > div { grid-template-columns: 1fr; gap: 0; } .pl-row button { flex: 1 1 100%; text-align: left; } }
</style>
