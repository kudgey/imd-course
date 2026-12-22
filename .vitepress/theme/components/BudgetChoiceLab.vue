<script setup lang="ts">
/* Правило вибору знімків проти випадкового при заданому бюджеті (лекція 13). Дані: tools/gen_lec13_choice.py. */
import { computed, ref } from 'vue'
import data from '../../data/lec13_choice.json'

type Rule = { auc: number[]; lo: number[]; hi: number[]; d: number[][] }
const names = ['ентропія', 'BALD', 'core-set'] as const
const rule = ref<(typeof names)[number]>('ентропія')
const k = ref(5)                                     // скільки кіл пройдено: 10 + 8·k міток
const STEP = 60, W = 14, ZERO = 498                  // вісь −0,2…+0,1; точки складаються стовпчиками по 0,006
const f = (v: number) => Math.abs(v).toFixed(3).replace('.', ',')
const sg = (v: number) => (Math.abs(v) < 0.0005 ? '' : v > 0 ? '+' : '−') + f(v)
const X = (v: number) => ZERO + v * 1e4 / STEP * W

const view = computed(() => {
  const r = (data.rules as Record<string, Rule>)[rule.value], d = r.d[k.value], seen: Record<number, number> = {}
  const dots = [...d].sort((a, b) => a - b).map(v => {
    const b = Math.round(v / STEP), i = seen[b] = (seen[b] ?? 0) + 1
    return { x: ZERO + b * W, y: 178 - (i - 1) * W, win: v > 0, tie: v === 0 }
  })
  const mean = d.reduce((a, b) => a + b, 0) / d.length / 1e4
  return { n: 10 + 8 * k.value, dots, mean, mx: X(mean), lo: r.lo[k.value], hi: r.hi[k.value], a: r.auc[k.value], b: data.random[k.value], win: d.filter(v => v > 0).length }
})
const label = computed(() => `${rule.value}, ${view.value.n} міток: краще за випадковий вибір у ${view.value.win} з 20 повторів`)
</script>

<template>
  <div class="uk-sf bc">
    <div class="bc-tabs" role="group" aria-label="Правило вибору знімків">
      <button v-for="n in names" :key="n" type="button" :class="{ on: n === rule }" :aria-pressed="n === rule" @click="rule = n">{{ n }}</button>
    </div>
    <label class="bc-ctl"><span>Бюджет: <b>{{ view.n }} міток</b></span>
      <input v-model.number="k" type="range" min="1" max="15" step="1" aria-label="Скільки міток поставить лікар" /></label>
    <div class="bc-main">
    <div class="dg-wrap">
      <svg class="dg narrow" viewBox="0 0 760 236" role="img" :aria-label="label">
        <text x="478" y="22" class="r">випадковий вибір кращий</text>
        <text x="518" y="22">правило краще</text>
        <path d="M20 190 L740 190" class="ln" /><path :d="`M${ZERO} 8 L${ZERO} 198`" class="ln dash" />
        <circle v-for="(d, i) in view.dots" :key="i" :cx="d.x" :cy="d.y" r="6.4" :class="d.win ? 'win' : d.tie ? 'tie' : 'lose'" />
        <path :d="`M${X(view.lo)} 203 L${X(view.hi)} 203`" class="ci" />
        <path :d="`M${view.mx} 194 l-8 14 h16 z`" class="mean" />
        <text v-for="t in [-0.2, -0.1, 0, 0.1]" :key="t" :x="X(t)" y="230" class="c">{{ sg(t).replace(/0+$/, '').replace(/,$/, '') }}</text>
      </svg>
    </div>
    <div class="bc-out">
      <div><span>AUC за правилом</span><b>{{ f(view.a) }}</b></div>
      <div><span>AUC навмання</span><b>{{ f(view.b) }}</b></div>
      <div><span>різниця {{ sg(view.mean) }}, інтервал</span><b>{{ sg(view.lo) }} … {{ sg(view.hi) }}</b></div>
      <div><span>правило краще</span><b>у {{ view.win }} з 20</b></div>
    </div>
    </div>
    <div class="bc-key">Валідаційна AUC, щоразу ті самі 128 знімків. Точка — один повтор із 20: різниця з випадковим вибором. Трикутник — середнє, смуга — його 95 % інтервал.</div>
  </div>
</template>

<style scoped>
.bc-tabs { display: flex; flex-wrap: wrap; gap: 8px; }
.bc-tabs button { min-height: 40px; padding: 6px 18px; border: 1px solid var(--f-line); border-radius: 10px; font-size: 16px; color: var(--f-text); background: var(--f-surface); cursor: pointer; }
.bc-tabs button.on { border-color: var(--f-train); box-shadow: inset 0 0 0 1px var(--f-train); font-weight: 600; }
.bc-ctl { display: flex; align-items: center; gap: 16px; margin: 8px 0; font-size: 16px; }
.bc-ctl span { min-width: 172px; } .bc-ctl b { font-variant-numeric: tabular-nums; }
.bc-ctl input { flex: 1; min-width: 0; height: 40px; accent-color: var(--f-train); }
circle.win { fill: var(--f-enc); } circle.lose { fill: var(--f-pink); } circle.tie { fill: var(--f-text-2); opacity: .5; }
.mean { fill: var(--f-text); } .ci { stroke: var(--f-text); stroke-width: 5; opacity: .45; }
.bc-key { margin: 6px 0 10px; font-size: 14px; line-height: 1.5; color: var(--f-text-2); }
.bc-out { display: grid; grid-template-columns: 1fr 1.2fr 1.4fr 1.2fr; gap: 10px; }
.bc-out > div { padding: 8px 14px; border: 1px solid var(--f-line); border-radius: 12px; background: var(--f-surface); }
.bc-out span { display: block; font-size: 14px; color: var(--f-text-2); }
.bc-out b { font-size: 19px; color: var(--f-text); font-variant-numeric: tabular-nums; white-space: nowrap; }
.bc { container-type: inline-size; } .bc-out { margin-top: 10px; }
@container (min-width: 900px) { .bc-main { display: grid; grid-template-columns: minmax(0, 2.6fr) minmax(0, 1fr); gap: 16px; align-items: stretch; } .bc-main .dg-wrap { display: flex; align-items: center; } .bc-main .bc-out { grid-template-columns: 1fr; margin: 0; } }
@media (max-width: 640px) { .bc .dg text { font-size: 28px; } .bc-out { grid-template-columns: 1fr 1fr; gap: 6px; } .bc-out b { font-size: 16.5px; } .bc-ctl { flex-wrap: wrap; gap: 0; } .bc-ctl input { flex: 1 1 100%; } }
</style>
