<script setup lang="ts">
/* Лекція 07: читач добирає пару ознак для логістичної регресії і бачить, коли друга ознака нічого не додає (двійники).
   Дані: tools/exp_lec07_modalities.py pairs → lec07_pairs.json; AUC — середнє 25 фолдів, показано по 110 знімків класу. */
import { computed, ref } from 'vue'
import data from '../../data/lec07_pairs.json'

type Set = { names: string[]; one: number[]; pairs: Record<string, number[]>; y: number[]; z: number[][]; all: number }
const SETS = [
  { id: 'rx', title: 'Рентген: туберкульоз', yes: 'туберкульоз', no: 'норма', from: 1, d: data.rx as Set },
  { id: 'us', title: 'УЗД: потрібна площина', yes: 'потрібна площина', no: 'інший кадр', from: 2, d: data.us as Set },
]
const which = ref(0), a = ref(0), b = ref(1)
const best = ref([0, 0])
const s = computed(() => SETS[which.value]), d = computed(() => s.value.d)
const f = (v: number) => v.toFixed(3).replace('.', ',').replace('-', '−')
const key = computed(() => (a.value < b.value ? `${a.value}${b.value}` : `${b.value}${a.value}`))
const cur = computed(() => {
  const [q, u, v, c, r] = d.value.pairs[key.value]
  return { auc: q, wa: a.value < b.value ? u : v, wb: a.value < b.value ? v : u, c, r }
})
const top = computed(() => Math.max(...Object.values(d.value.pairs).map(q => q[0])))
const strong = computed(() => Math.max(d.value.one[a.value], d.value.one[b.value]))
const gain = computed(() => Math.round(1000 * cur.value.auc) - Math.round(1000 * strong.value))
const X = (v: number) => 210 + v * 62, Y = (v: number) => 210 - v * 62
/* пряма p = 0,5, обрізана рамкою ±3 */
const cut = computed(() => {
  const { wa, wb, c } = cur.value, p: [number, number][] = []
  for (const t of [-3, 3]) {
    const v = -(c + wa * t) / wb, u = -(c + wb * t) / wa
    if (Math.abs(v) <= 3) p.push([t, v])
    if (Math.abs(u) <= 3) p.push([u, t])
  }
  return p.slice(0, 2)
})
function note() { best.value = best.value.map((q, i) => (i === which.value ? Math.max(q, cur.value.auc) : q)) }
function set(axis: 'a' | 'b', i: number) {
  if (axis === 'a') { if (i === b.value) b.value = a.value; a.value = i } else { if (i === a.value) a.value = b.value; b.value = i }
  note()
}
function tab(i: number) { which.value = i; a.value = 0; b.value = SETS[i].from; note() }
note()
</script>

<template>
  <div class="uk-sf tf">
    <div class="tf-row" role="group" aria-label="Задача">
      <button v-for="(q, i) in SETS" :key="q.id" type="button" class="sf-btn" :class="{ primary: i === which }" :aria-pressed="i === which" @click="tab(i)">{{ q.title }}</button>
    </div>
    <div class="tf-top">
      <svg class="dg narrow" viewBox="0 0 420 420" role="img" :aria-label="`${d.names[a]} і ${d.names[b]}: AUC ${f(cur.auc)}`">
        <rect x="24" y="24" width="372" height="372" rx="10" class="box" />
        <line x1="210" x2="210" y1="24" y2="396" class="ln thin" /><line x1="24" x2="396" y1="210" y2="210" class="ln thin" />
        <circle v-for="(v, i) in d.y" :key="i" :cx="X(d.z[a][i])" :cy="Y(d.z[b][i])" r="4.6" :class="v ? 'fill-pink' : 'fill-enc'" opacity=".62" />
        <line v-if="cut.length === 2" :x1="X(cut[0][0])" :y1="Y(cut[0][1])" :x2="X(cut[1][0])" :y2="Y(cut[1][1])" class="ln fat" />
      </svg>
      <div class="tf-side">
        <div v-for="ax in (['a', 'b'] as const)" :key="ax">
          <p>{{ ax === 'a' ? '→ вправо' : '↑ вгору' }}</p>
          <div class="tf-chips" role="group" :aria-label="ax === 'a' ? 'Ознака по горизонталі' : 'Ознака по вертикалі'">
            <button v-for="(n, i) in d.names" :key="n" type="button" :aria-pressed="(ax === 'a' ? a : b) === i" @click="set(ax, i)">{{ n }}</button>
          </div>
        </div>
        <p class="tf-leg"><i class="p" /> {{ s.yes }} <i class="e" /> {{ s.no }} <span><i class="l" /> межа 0,5</span></p>
      </div>
    </div>
    <div class="tf-out" aria-live="polite">
      <div><b>{{ f(strong) }}</b>сильніша з двох поодинці; кореляція між ними {{ cur.r.toFixed(2).replace('.', ',').replace('-', '−') }}</div>
      <div :class="gain >= 10 ? 'ok' : 'bad'"><b>{{ f(cur.auc) }}</b>{{ gain >= 10 ? `разом: друга додала ${f(gain / 1000)}` : 'разом: друга майже нічого не додала' }}</div>
      <div><b>{{ f(best[which]) }}</b>{{ best[which] >= top ? 'ваш рекорд: кращої пари немає' : 'ваш рекорд: є краща пара' }}</div>
    </div>
  </div>
</template>

<style scoped>
.tf-row { display: flex; flex-wrap: wrap; gap: 8px; }
.tf-top { display: grid; grid-template-columns: minmax(0, 330px) 1fr; gap: 20px; align-items: center; margin-top: 12px; }
.tf-side { display: grid; gap: 12px; } .tf-side p { margin: 0 0 6px; font-size: 14px; font-weight: 640; color: var(--f-text-2); }
.tf-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.tf-chips button { min-height: 34px; padding: 0 9px; border: 1px solid var(--f-line); border-radius: 10px; background: var(--f-surface); color: var(--f-text); font: 500 13px var(--vp-font-family-base); cursor: pointer; text-align: left; }
.tf-chips button[aria-pressed='true'] { border-color: var(--f-train); box-shadow: inset 0 0 0 1px var(--f-train); color: var(--f-train); font-weight: 640; }
.tf-chips button:focus-visible { outline: 2px solid var(--f-train); outline-offset: 2px; }
.tf-side .tf-leg { margin: 0; font-weight: 400; } .tf-leg i { display: inline-block; width: 12px; height: 12px; border-radius: 99px; margin-left: 10px; vertical-align: -1px; } .tf-leg > i:first-child { margin-left: 0; } .tf-leg span { white-space: nowrap; }
.tf-leg i.p { background: var(--f-pink); } .tf-leg i.e { background: var(--f-enc); } .tf-leg i.l { height: 3px; width: 20px; border-radius: 2px; background: var(--f-text-2); vertical-align: 4px; }
.tf-out { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 12px; }
.tf-out div { padding: 8px 12px; border: 1px solid var(--f-line); border-left-width: 4px; border-radius: 12px; font-size: 14px; line-height: 1.35; color: var(--f-text-2); background: var(--f-surface); }
.tf-out .ok { border-left-color: var(--f-out); } .tf-out .bad { border-left-color: var(--f-pink); }
.tf-out b { display: block; font-size: 21px; color: var(--f-text); font-variant-numeric: tabular-nums; }
@media (max-width: 640px) { .tf-chips { display: grid; grid-template-columns: 1fr 1fr; } .tf-chips button { min-height: 42px; line-height: 1.2; } .tf-top { grid-template-columns: 1fr; } .tf-out { grid-template-columns: 1fr; gap: 6px; } .tf-out b { display: inline; margin-right: 8px; } }
</style>
