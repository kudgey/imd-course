<script setup lang="ts">
/* Лекція 05: відступ маски сектора на кадрі УЗД і дві оцінки тієї самої моделі.
   Дані: tools/figs/05_mod_assets.py (runs/lec08_modalities.json); кадр — Zenodo 17655183, CC BY 4.0. */
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import data from '../../data/lec05_sector.json'

type Step = { m: number | null; inner: number; outer: number; left: number; poly: number[][] }
const steps = data.steps as Step[]
const k = ref(0)
const s = computed(() => steps[k.value])
const uk = (v: number, d = 3) => v.toFixed(d).replace('.', ',')
const path = (p: number[][]) => p.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('') + 'Z'
const veil = computed(() => s.value.poly.length ? `M0 0H1V1H0Z${path(s.value.poly)}` : '')
const LO = 0.65, W = 300, H = 150, X = (i: number) => 34 + i * 50, Y = (v: number) => 128 - (v - LO) / (1 - LO) * 112
const curve = (key: 'inner' | 'outer') => steps.map((q, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(q[key]).toFixed(1)}`).join('')
const note = computed(() => s.value.m === null
  ? 'Маски немає. Зверніть увагу на квадрат біля датчика: такі позначки й підказують відповідь.'
  : s.value.m === 0 ? 'Маска точно по краю сектора. Квадрата вже немає, а сам край ще видно.'
  : s.value.m <= 8 ? 'Зник і край. Оцінка на нових обстеженнях нижча, ніж без маски, а на тесті авторів — вища.'
  : 'Маска забирає дедалі більше анатомії, і на тесті авторів оцінка знову нижча.')
</script>

<template>
  <div class="uk-sf smk">
    <div class="sm-tabs" role="group" aria-label="Відступ маски від краю сектора">
      <span>відступ, пікселів:</span>
      <button v-for="(q, i) in steps" :key="i" type="button" class="sf-btn" :class="{ primary: i === k }" :aria-pressed="i === k" @click="k = i">{{ q.m === null ? 'без маски' : q.m }}</button>
    </div>
    <div class="sm-body">
      <div class="sm-pic">
        <img :src="withBase(data.src)" alt="Кадр УЗД-відео під час пологів" />
        <svg viewBox="0 0 1 1" aria-hidden="true">
          <path v-if="veil" :d="veil" fill-rule="evenodd" class="veil" /><path v-if="veil" :d="path(s.poly)" class="edge" />
          <circle v-else :cx="data.square[0]" :cy="data.square[1] + .012" r=".045" class="ring" />
        </svg>
      </div>
      <div class="sm-side">
        <div class="sm-num">
          <div class="t in"><span>нові обстеження</span><b>{{ uk(s.inner) }}</b><small>той самий апарат</small></div>
          <div class="t out"><span>тест авторів</span><b>{{ uk(s.outer) }}</b><small>три апарати, два нові</small></div>
        </div>
        <svg class="dg narrow sm-plot" :viewBox="`0 0 ${W} ${H}`" role="img" aria-label="Дві оцінки AUC залежно від відступу маски">
          <line x1="24" :x2="W - 6" :y1="Y(.7)" :y2="Y(.7)" class="ln thin" /><line x1="24" :x2="W - 6" :y1="Y(1)" :y2="Y(1)" class="ln thin" />
          <text x="0" :y="Y(.7) + 4" class="sm">0,7</text><text x="8" :y="Y(1) + 4" class="sm">1</text>
          <path :d="curve('inner')" class="c in" /><path :d="curve('outer')" class="c out" />
          <circle :cx="X(k)" :cy="Y(s.inner)" r="5" class="d in" /><circle :cx="X(k)" :cy="Y(s.outer)" r="5" class="d out" />
          <text v-for="(q, i) in steps" :key="i" :x="X(i)" y="146" class="c sm">{{ q.m === null ? 'немає' : q.m }}</text>
        </svg>
        <p>Лишилося світла з кадру: <b>{{ uk(100 * s.left, 0) }} %</b></p>
        <p class="sm-note" aria-live="polite">{{ note }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sm-tabs { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 12px; font-size: 15px; color: var(--f-text-2); } .sm-tabs .sf-btn { min-width: 46px; padding: 0 12px; }
.sm-body { display: grid; grid-template-columns: min(360px, 47%) minmax(0, 1fr); gap: 20px; padding: 14px; border: 1px solid var(--f-line); border-radius: 16px; background: var(--f-surface); box-shadow: var(--f-shadow); }
.sm-pic { position: relative; align-self: start; }
.sm-pic img { display: block; width: 100%; aspect-ratio: 1; margin: 0; border-radius: 10px; background: #000; }
.sm-pic svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.veil { fill: #e84393; fill-opacity: .45; } .edge { fill: none; stroke: #fff; stroke-width: .005; } .ring { fill: none; stroke: #f2a93b; stroke-width: .01; }
.sm-side { display: flex; flex-direction: column; gap: 8px; font-size: 15.5px; color: var(--f-text-2); } .sm-side p { margin: 0; line-height: 1.45; } .sm-side p b { color: var(--f-text); }
.sm-num { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.t { display: flex; flex-direction: column; padding: 8px 12px; border: 1px solid var(--f-line); border-top: 4px solid var(--f-pink); border-radius: 12px; } .t.out { border-top-color: var(--f-out); }
.t span, .t small { font-size: 14px; line-height: 1.35; } .t b { font-size: 28px; line-height: 1.2; color: var(--f-text); font-variant-numeric: tabular-nums; }
.sm-plot { width: 100%; max-width: 420px; height: auto; } .sm-plot text { font-size: 13px; }
.sm-plot .c.in, .sm-plot .c.out { fill: none; stroke-width: 2.5; } .c.in { stroke: var(--f-pink); } .c.out { stroke: var(--f-out); } .d.in { fill: var(--f-pink); } .d.out { fill: var(--f-out); }
.sm-note { min-height: 2.9em; }
@media (max-width: 640px) { .sm-body { grid-template-columns: 1fr; padding: 10px; } }
</style>
