<script setup lang="ts">
/* Межа тривоги H накопиченої суми: хибні тривоги проти запізнення (лекція 17). Дані: tools/gen_lec17_limit.py. */
import { computed, ref } from 'vue'
import data from '../../data/lec17_limit.json'

const K = 0.5, OWN = 99, X0 = 14, W = 732, TOP = 15               // допуск; своїх знімків; поле графіка; верх шкали
const H = ref(5)
const names = ['Несхожість на опорні знімки', 'Відповідь моделі']
const bases = [150, 300], HIGH = 112
const step = W / data.x[0].length
const px = (i: number) => +(X0 + (i + 0.5) * step).toFixed(1)
const f1 = (v: number) => String(v).replace('.', ',')
const change = X0 + OWN * step

const view = computed(() => data.x.map((x, j) => {
  let up = 0, down = 0
  const y = (s: number) => +(bases[j] - Math.min(s, TOP) / TOP * HIGH).toFixed(1)
  const pts: string[] = [], hits: { x: number, y: number, early: boolean }[] = []
  x.forEach((v, i) => {
    up = Math.max(0, up + v - K); down = Math.max(0, down - v - K)
    const s = Math.max(up, down)
    pts.push(`${px(i)},${y(s)}`)
    if (s > H.value) { hits.push({ x: px(i), y: y(s), early: i < OWN }); up = down = 0 }
  })
  const [early, seen, wait] = data.t[j][data.H.indexOf(H.value)]
  return { name: names[j], base: bases[j], limit: y(H.value), pts: pts.join(' '),
           hits: [...hits.filter(h => h.early), ...hits.filter(h => !h.early).slice(0, 1)], early: early / 2, seen: seen / 2, wait }
}))
const label = computed(() => view.value.map(v => `${v.name}: хибна тривога в ${f1(v.early)} % потоків, зміну помічено в ${f1(v.seen)} %`).join('. '))
</script>

<template>
  <div class="uk-sf al al-limit">
    <div class="dg-wrap">
      <svg class="dg narrow" viewBox="0 0 760 312" role="img" :aria-label="label">
        <text :x="X0" y="18" class="b txt-unc">Shenzhen</text>
        <text :x="change + 6" y="18" class="b txt-cyan">Montgomery</text>
        <g v-for="v in view" :key="v.name">
          <text :x="X0" :y="v.base - HIGH - 4 + 10" class="sm">{{ v.name.replace(' на опорні знімки', '') }}</text>
          <line :x1="X0" :x2="X0 + W" :y1="v.base" :y2="v.base" class="ax" />
          <polyline :points="v.pts" class="sum" />
          <line :x1="X0" :x2="X0 + W" :y1="v.limit" :y2="v.limit" class="lim" />
          <circle v-for="(h, i) in v.hits" :key="i" :cx="h.x" :cy="h.y" r="6" :class="h.early ? 'bad' : 'good'" />
        </g>
        <line :x1="change" :x2="change" y1="26" y2="304" class="chg" />
      </svg>
    </div>
    <div class="al-key"><span><i class="bad" />хибна тривога</span><span><i class="good" />перша тривога після зміни лікарні</span></div>
    <label class="al-ctl"><span>Межа H: <b>{{ f1(H) }}</b></span>
      <input v-model.number="H" type="range" min="3" max="12" step="0.5" aria-label="Межа тривоги H" /></label>
    <div class="al-out">
      <div v-for="v in view" :key="v.name">
        <p class="al-name">{{ v.name }}</p>
        <p>хибна тривога — у <b>{{ f1(v.early) }} %</b> потоків</p>
        <p>зміну помічено — у <b>{{ f1(v.seen) }} %</b></p>
        <p v-if="v.seen >= 50">типово на <b>{{ v.wait }}</b>-му чужому знімку</p>
        <p v-else>здебільшого чужу лікарню не помічено</p>
      </div>
    </div>
    <p class="al-note">Графік — один потік. Числа — 200 порядків тих самих 237 знімків: 99 своїх, потім 138 чужих. Номер — медіана лише тих потоків, де зміну помічено. На нових знімках частка хибних тривог може бути іншою.</p>
  </div>
</template>

<style scoped>
.sum { fill: none; stroke: var(--f-enc); stroke-width: 1.8; stroke-linejoin: round; }
.ax { stroke: var(--f-line); stroke-width: 1; } .chg { stroke: var(--f-text-2); stroke-width: 1.2; stroke-dasharray: 2 4; }
.lim { stroke: var(--f-train); stroke-width: 2.2; stroke-dasharray: 7 5; }
circle.bad { fill: var(--f-pink); } circle.good { fill: var(--f-out); }
.al-key { display: flex; flex-wrap: wrap; gap: 4px 18px; margin-top: 8px; font-size: 14px; color: var(--f-text-2); }
.al-key span { display: inline-flex; align-items: center; gap: 7px; }
.al-key i { width: 12px; height: 12px; border-radius: 50%; } .al-key .bad { background: var(--f-pink); } .al-key .good { background: var(--f-out); }
.al-ctl { display: flex; align-items: center; gap: 16px; margin-top: 10px; font-size: 16px; }
.al-ctl span { min-width: 120px; } .al-ctl b { font-family: var(--vp-font-family-mono); }
.al-ctl input { flex: 1; min-width: 0; height: 40px; accent-color: var(--f-train); }
.al-out { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-top: 8px; }
.al-out > div { padding: 10px 14px; border: 1px solid var(--f-line); border-left: 4px solid var(--f-train); border-radius: 12px; font-size: 14.5px; color: var(--f-text-2); background: var(--f-surface); }
.al-out p { margin: 0; line-height: 1.6; } .al-out b { color: var(--f-text); font-variant-numeric: tabular-nums; }
.al-out .al-name { font-weight: 600; color: var(--f-text); }
.al-note { margin: 8px 0 0; font-size: 13.5px; color: var(--f-text-2); }
@media (max-width: 640px) { .al .dg text { font-size: 24px; } .al-out { grid-template-columns: 1fr; gap: 6px; } }
</style>
<style>
/* на екрані показу: графік ліворуч, межа й числа праворуч */
.dk .al-limit { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); gap: 10px 26px; align-items: center; }
.dk .al-limit > .dg-wrap { grid-row: 1 / span 3; } .dk .al-limit .dg text { font-size: 22px; } .dk .al-limit > .al-out { grid-template-columns: 1fr; }
.dk .al-limit > .al-note { grid-column: 1 / -1; margin: 0; font-size: 14px; line-height: 1.4; }
</style>
