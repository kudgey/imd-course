<script setup lang="ts">
/* Гнучкість поля demons на POPI: складки проти похибки (лекція 11). Дані: tools/gen_lec11_flex.py. */
import { computed, ref } from 'vue'
import data from '../../data/lec11_flex.json'

const rows = data.rows
const i = ref(rows.length - 1)
const r = computed(() => rows[i.value])
const f = (v: number, d = 2) => v.toFixed(d).replace('.', ',')
const C = 20, GX = 24, GY = 236                       // клітинка й лівий нижній кут сітки
const sx = (v: number) => GX + v * C
const sy = (v: number) => GY - v * C                  // вісь z іде вгору, до голови
const lines = computed(() => {
  const g = r.value.grid as number[][], nx = data.nx, nz = data.nz
  const at = (a: number, b: number) => `${sx(g[b * nx + a][0]).toFixed(1)} ${sy(g[b * nx + a][1]).toFixed(1)}`
  const run = (n: number, p: (k: number) => string) => 'M' + Array.from({ length: n }, (_, k) => p(k)).join('L')
  return Array.from({ length: nz }, (_, b) => run(nx, a => at(a, b))).join('')
    + Array.from({ length: nx }, (_, a) => run(nz, b => at(a, b))).join('')
})
const bad = computed(() => (r.value.neg as number[]).map(k => (r.value.grid as number[][])[k]))
const X = (v: number) => 372 + v * 26
const BASE = 236
const dots = computed(() => {
  const cnt: Record<number, number> = {}
  return [...(r.value.tre as number[])].sort((a, b) => a - b).map(v => {
    const b = Math.round(v / 0.36)
    cnt[b] = (cnt[b] || 0) + 1
    return { x: X(b * 0.36), y: BASE - 6 - (cnt[b] - 1) * 9.2 }
  })
})
const best = (key: 'mse' | 'dice' | 'mean', sign: number) => rows.reduce((a, b) => (sign * b[key] > sign * a[key] ? b : a))
const bestSsd = best('mse', -1), bestDice = best('dice', 1), bestTre = best('mean', -1)
</script>

<template>
  <div class="uk-sf ff">
    <div class="dg-wrap">
      <svg class="dg narrow" viewBox="0 -12 760 302" role="img" :aria-label="`σ = ${f(r.sd)}: складок ${f(r.fold, 1)} %, середня похибка ${f(r.mean)} мм`">
        <clipPath id="ff-clip"><rect x="4" y="22" width="320" height="230" rx="8" /></clipPath>
        <text x="4" y="14" class="b">шматок поля</text>
        <g clip-path="url(#ff-clip)">
          <path :d="lines" class="ln enc" style="stroke-width: 1.3" />
          <circle v-for="(q, k) in bad" :key="k" :cx="sx(q[0])" :cy="sy(q[1])" r="4" class="fill-pink" />
        </g>
        <text x="4" y="278" :class="['b', bad.length ? 'txt-pink' : 'txt-out']">{{ bad.length ? 'рожеве — складки' : 'складок немає' }}</text>
        <rect :x="X(0)" y="22" :width="X(2) - X(0)" height="214" class="fill-out" opacity=".12" />
        <text :x="X(0)" y="14" class="b">40 орієнтирів</text>
        <line :x1="X(0)" :x2="X(14.4)" :y1="BASE" :y2="BASE" class="ln thin" />
        <circle v-for="(d, k) in dots" :key="k" :cx="d.x" :cy="d.y" r="4.4" class="fill-train" opacity=".85" />
        <line :x1="X(r.mean)" :x2="X(r.mean)" y1="60" :y2="BASE + 4" class="ln train fat" />
        <text v-for="v in [0, 2, 6, 10]" :key="v" :x="X(v)" y="278" class="c sm">{{ v }}</text>
        <text x="748" y="278" class="r sm">14 мм</text>
      </svg>
    </div>
    <label class="ff-ctl"><span>σ = <b>{{ f(r.sd) }}</b> вокселя</span><small>гнучко</small>
      <input v-model.number="i" type="range" min="0" :max="rows.length - 1" step="1" aria-label="Ширина згладжування σ у вокселях" /><small>жорстко</small></label>
    <div class="ff-out">
      <div class="info"><b>{{ Math.round(r.mse) }}</b>SSD, HU²<em v-if="r === bestSsd">найкраща</em></div>
      <div class="info"><b>{{ f(r.dice, 3) }}</b>Dice легень<em v-if="r === bestDice">найкращий</em></div>
      <div :class="r.fold > 0 ? 'bad' : 'ok'"><b>{{ f(r.fold, 1) }} %</b>вокселів легень складено</div>
      <div class="mm"><b>{{ f(r.mean) }} мм</b>середня TRE; найбільша {{ f(r.max) }}<em v-if="r === bestTre">найменша</em></div>
    </div>
  </div>
</template>

<style scoped>
.ff-ctl { display: flex; align-items: center; gap: 12px; margin-top: 12px; font-size: 16px; }
.ff-ctl span { min-width: 142px; } .ff-ctl b { font-family: var(--vp-font-family-mono); } .ff-ctl small { font-size: 13.5px; color: var(--f-text-2); }
.ff-ctl input { flex: 1; min-width: 0; height: 40px; accent-color: var(--f-train); }
.ff-out { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 8px; }
.ff-out div { padding: 10px 14px; border: 1px solid var(--f-line); border-left-width: 4px; border-radius: 12px; font-size: 14.5px; line-height: 1.4; color: var(--f-text-2); background: var(--f-surface); }
.ff-out b { display: block; font-size: 21px; color: var(--f-text); font-variant-numeric: tabular-nums; }
.ff-out em { display: block; font-style: normal; font-weight: 650; color: var(--f-enc); }
.ff-out .info { border-left-color: var(--f-enc); } .ff-out .ok { border-left-color: var(--f-out); } .ff-out .bad { border-left-color: var(--f-pink); } .ff-out .mm { border-left-color: var(--f-train); }
@media (max-width: 640px) { .ff .dg text { font-size: 25px; } .ff-out { grid-template-columns: 1fr 1fr; gap: 6px; } .ff-out div { padding: 8px 10px; font-size: 13.5px; } .ff-ctl { gap: 8px; } .ff-ctl span { min-width: 76px; max-width: 76px; } }
</style>

<style>
/* на екрані показу: числа праворуч, щоб усе вмістилося по висоті */
.dk-zoom .ff { display: grid; grid-template-columns: minmax(0, 1fr) 200px; gap: 0 16px; align-items: center; }
.dk-zoom .ff .ff-ctl { grid-area: 2 / 1; } .dk-zoom .ff .ff-out { grid-area: 1 / 2 / 3 / 3; grid-template-columns: 1fr; margin: 0; }
</style>
