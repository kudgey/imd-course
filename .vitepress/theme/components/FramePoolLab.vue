<script setup lang="ts">
/* Лекція 14: 12 оцінок кадрів → одна відповідь на відео. 84 УЗД-відео навчального апарата (Zenodo 17655183),
   відповіді готової мережі; дані — tools/figs/14_mod_assets.py. */
import { computed, ref } from 'vue'
import data from '../../data/lec14_pool.json'

const Y = data.y as number[], P = data.p as number[][]
const rules = [
  { id: 'one', t: 'один кадр', d: 'береться шостий кадр із дванадцяти', f: (p: number[]) => p[5] },
  { id: 'max', t: 'максимум', d: 'найбільша з дванадцяти оцінок', f: (p: number[]) => Math.max(...p) },
  { id: 'mean', t: 'середнє', d: 'середнє дванадцяти оцінок', f: (p: number[]) => p.reduce((a, b) => a + b, 0) / p.length },
  { id: 'vote', t: 'голосування', d: 'частка кадрів з оцінкою від 0,5', f: (p: number[]) => p.filter(v => v >= 0.5).length / p.length },
]
const rule = ref('max'), thr = ref(0.5), sel = ref(-1)
const r = computed(() => rules.find(q => q.id === rule.value)!)
const S = computed(() => P.map(r.value.f))
const N1 = Y.filter(Boolean).length, N0 = Y.length - N1
const found = computed(() => S.value.filter((v, i) => Y[i] && v >= thr.value).length)
const false_ = computed(() => S.value.filter((v, i) => !Y[i] && v >= thr.value).length)
const auc = computed(() => {
  let u = 0
  S.value.forEach((a, i) => { if (Y[i]) S.value.forEach((b, j) => { if (!Y[j]) u += a > b ? 1 : a === b ? 0.5 : 0 }) })
  return u / N1 / N0
})
const c = (v: number, d = 3) => v.toFixed(d).replace('.', ',')
const X = (v: number) => 20 + v * 560
/* однакові оцінки лягають стовпчиком */
const dots = computed(() => {
  const seen: Record<string, number> = {}
  return S.value.map((v, i) => {
    const b = Math.round(v * 46), k = `${Y[i]}-${b}`, n = seen[k] = (seen[k] ?? -1) + 1
    const step = 6
    return { i, x: X(b / 46), y: Y[i] ? 112 - (n % 16) * step : 128 + (n % 16) * step, dx: Math.floor(n / 16) * 6 }
  })
})
</script>

<template>
  <div class="uk-sf fp">
    <div class="fp-tabs" role="group" aria-label="Правило"><button v-for="q in rules" :key="q.id" type="button" class="sf-btn" :class="{ primary: rule === q.id }" :aria-pressed="rule === q.id" @click="rule = q.id">{{ q.t }}</button></div>
    <div class="fp-d">Відповідь на відео — {{ r.d }}. Крапка — одне відео; натисніть на неї, щоб побачити його кадри.</div>
    <div class="fp-main">
    <div><svg class="dg narrow" viewBox="0 0 640 238" role="img" :aria-label="`Правило ${r.t}: AUC ${c(auc)}`">
      <text x="20" y="14" class="b sm txt-out">є потрібна площина: {{ N1 }} відео</text><text x="20" y="234" class="b sm txt-pink">немає: {{ N0 }} відео</text>
      <line x1="16" x2="606" y1="120" y2="120" class="ln thin" />
      <rect :x="X(thr)" y="18" :width="606 - X(thr)" height="204" class="fill-train" opacity=".08" />
      <line :x1="X(thr)" :x2="X(thr)" y1="18" y2="222" class="ln train fat" />
      <circle v-for="d in dots" :key="d.i" :cx="d.x + d.dx" :cy="d.y" :r="sel === d.i ? 6 : 3.6" :class="Y[d.i] ? 'fill-out' : 'fill-pink'" :opacity="S[d.i] >= thr ? 1 : .55" class="fp-dot" @click="sel = d.i" />
    </svg>
    <label class="fp-thr"><span>поріг {{ c(thr, 2) }}</span><input v-model.number="thr" type="range" min="0.02" max="0.98" step="0.02" aria-label="Поріг"></label></div>
    <div class="fp-out">
      <div><span>AUC</span><b>{{ c(auc) }}</b></div>
      <div><span>знайдено</span><b>{{ found }}</b>із {{ N1 }}</div>
      <div><span>хибних тривог</span><b>{{ false_ }}</b>із {{ N0 }}</div>
      <div class="fp-one"><template v-if="sel >= 0"><span>кадри вибраного відео, {{ Y[sel] ? 'площина є' : 'площини немає' }}</span><div class="fp-bars"><i v-for="(v, k) in P[sel]" :key="k" :style="{ height: `${4 + v * 36}px` }" :class="{ hot: v >= 0.5, yes: Y[sel] }" /></div></template><span v-else>тут з’являться кадри вибраного відео</span></div>
    </div>
    </div>
  </div>
</template>

<style scoped>
.fp-tabs { display: flex; flex-wrap: wrap; gap: 8px; } .fp-d { margin: 8px 0; font-size: 15px; color: var(--f-text-2); }
.fp svg { width: 100%; height: auto; } .fp-dot { cursor: pointer; }
.fp-thr { display: flex; align-items: center; gap: 14px; font-size: 16px; font-weight: 700; } .fp-thr span { min-width: 92px; } .fp-thr input { flex: 1; }
.fp-out { display: grid; grid-template-columns: repeat(3, 1fr) 1.9fr; gap: 10px; margin-top: 10px; }
.fp-out > div { padding: 8px 12px; border: 1px solid var(--f-line); border-radius: 10px; background: var(--f-surface); font-size: 15px; }
.fp-out span { display: block; font-size: 13.5px; color: var(--f-text-2); } .fp-out b { margin-right: 6px; font-size: 24px; }
.fp-bars { display: flex; align-items: flex-end; gap: 3px; height: 42px; } .fp-bars i { flex: 1; border-radius: 2px 2px 0 0; background: var(--f-frozen); opacity: .6; } .fp-bars i.hot { background: var(--f-pink); opacity: 1; } .fp-bars i.hot.yes { background: var(--f-out); }
.fp { container-type: inline-size; }
@container (min-width: 900px) { .fp-main { display: grid; grid-template-columns: minmax(0, 2.3fr) minmax(0, 1fr); gap: 18px; align-items: center; } .fp-main .fp-out { grid-template-columns: 1fr; margin: 0; } }
@media (max-width: 640px) { .fp svg text { font-size: 23px; } .fp-out { grid-template-columns: repeat(3, 1fr); } .fp-one { grid-column: 1 / -1; } }
</style>
