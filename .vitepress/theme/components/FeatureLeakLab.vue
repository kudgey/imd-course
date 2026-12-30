<script setup lang="ts">
/* Відбір 20 ознак із чистого шуму до фолдів або всередині (лекція 07). Дані: tools/gen_lec07_leak.py, k = 20. */
import { computed, ref } from 'vue'
import data from '../../data/lec07_leak.json'

const NS = data.N as number[]
const cell = (n: number, mode: string) => (data.noise as Record<string, number[]>)[`${n}_20_${mode}`]
const ni = ref(0)
const mode = ref<'before' | 'inside'>('before')
const n = computed(() => NS[ni.value])
const cur = computed(() => cell(n.value, mode.value))
const f3 = (v: number) => v.toFixed(3).replace('.', ',').replace('-', '−')
const big = (v: number) => String(v).replace(/(\d)(?=(\d{3})+$)/g, '$1 ')
const X = (i: number) => 92 + i * 122
const Y = (v: number) => 200 - (v - 0.4) * 440
const path = (m: string) => 'M' + NS.map((q, i) => `${X(i)} ${Y(cell(q, m)[0]).toFixed(1)}`).join(' L')
const r3 = (v: number) => Math.round(v * 1000) / 1000 // різниця показаних чисел, щоб її можна було повторити
const gap = computed(() => r3(cell(n.value, 'before')[0]) - r3(cell(n.value, 'inside')[0]))
</script>

<template>
  <div class="uk-sf fl">
    <div class="dg-wrap">
      <svg class="dg narrow" viewBox="0 0 760 246" role="img" :aria-label="`${n} стовпців шуму, відбір ${mode === 'before' ? 'на всіх знімках' : 'усередині фолду'}: AUC у звіті ${f3(cur[0])}`">
        <g v-for="v in [0.5, 0.6, 0.7, 0.8]" :key="v">
          <line x1="66" x2="740" :y1="Y(v)" :y2="Y(v)" :class="['ln', v === 0.5 ? 'out dash' : 'thin']" />
          <text x="56" :y="Y(v) + 5" class="r sm">{{ String(v).replace('.', ',') }}</text>
        </g>
        <text x="740" :y="Y(0.5) + 32" class="r b txt-out">0,5 — чесна відповідь</text>
        <path :d="path('before')" :class="['ln fat pink', { off: mode !== 'before' }]" />
        <path :d="path('inside')" :class="['ln fat enc', { off: mode !== 'inside' }]" />
        <line :x1="X(ni)" :x2="X(ni)" :y1="Y(cur[0] - cur[1])" :y2="Y(cur[0] + cur[1])" class="ln fat" />
        <circle :cx="X(ni)" :cy="Y(cur[0])" r="8" :class="mode === 'before' ? 'fill-pink' : 'fill-enc'" />
        <text v-for="(q, i) in NS" :key="q" :x="X(i)" y="236" :class="['c', i === ni ? 'b' : 'sm']">{{ big(q) }}</text>
      </svg>
    </div>
    <label class="fl-ctl"><span>Стовпців шуму: <b>{{ big(n) }}</b></span>
      <input v-model.number="ni" type="range" min="0" :max="NS.length - 1" step="1" aria-label="Кількість стовпців шуму" :aria-valuetext="big(n)" /></label>
    <div class="fl-ctl"><span>Де відібрати 20 найкращих:</span>
      <div class="fl-pick" role="group" aria-label="Місце відбору">
        <button type="button" :aria-pressed="mode === 'before'" @click="mode = 'before'">на всіх знімках</button>
        <button type="button" :aria-pressed="mode === 'inside'" @click="mode = 'inside'">усередині фолду</button>
      </div></div>
    <div class="fl-out" aria-live="polite">
      <div :class="mode === 'before' ? 'bad' : 'ok'"><b>{{ f3(cur[0]) }} ± {{ f3(cur[1]) }}</b>AUC у звіті, ± розкид п’яти повторів</div>
      <div :class="mode === 'before' ? 'bad' : 'ok'"><b>{{ mode === 'before' ? '+' + f3(gap) : 'немає' }}</b>{{ mode === 'before' ? 'завищення проти відбору всередині фолду' : 'завищення: у шумі немає знань, і звіт це каже' }}</div>
    </div>
  </div>
</template>

<style scoped>
.ln { transition: opacity .2s; } .off { opacity: .18; }
.fl-ctl { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 16px; margin-top: 12px; font-size: 16px; }
.fl-ctl span { min-width: 210px; } .fl-ctl b { font-family: var(--vp-font-family-mono); }
.fl-ctl input { flex: 1; min-width: 160px; height: 40px; accent-color: var(--f-train); }
.fl-pick { display: flex; gap: 8px; }
.fl-pick button { min-height: 40px; padding: 0 14px; border: 1px solid var(--f-line); border-radius: 10px; background: var(--f-surface); color: var(--f-text); font: 600 15px var(--vp-font-family-base); cursor: pointer; }
.fl-pick button[aria-pressed='true'] { border-color: var(--f-train); box-shadow: inset 0 0 0 1px var(--f-train); color: var(--f-train); }
.fl-pick button:focus-visible { outline: 2px solid var(--f-train); outline-offset: 2px; }
.fl-out { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 12px; }
.fl-out div { padding: 10px 14px; border: 1px solid var(--f-line); border-left-width: 4px; border-radius: 12px; font-size: 14.5px; line-height: 1.4; color: var(--f-text-2); background: var(--f-surface); }
.fl-out b { display: block; font-size: 21px; color: var(--f-text); font-variant-numeric: tabular-nums; }
.fl-out .bad { border-left-color: var(--f-pink); } .fl-out .ok { border-left-color: var(--f-out); }
@media (max-width: 640px) { .fl .dg text { font-size: 25px; } .fl-out { grid-template-columns: 1fr; gap: 6px; } .fl-pick button { padding: 0 10px; font-size: 14px; } }
</style>
