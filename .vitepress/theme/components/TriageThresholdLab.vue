<script setup lang="ts">
/* Поріг рішення на 162 тестових знімках (лекція 08). Дані: tools/gen_lec08_threshold.py. */
import { computed, ref } from 'vue'
import data from '../../data/lec08_threshold.json'

const p = data.p as number[]
const y = data.y as number[]
const thr = ref(50)
const t = computed(() => thr.value / 100)
const X = (v: number) => 30 + v * 700
const BASE = 142

const dots = (() => {
  const cnt: Record<string, number> = {}
  return p.map((v, i) => ({ v, sick: y[i] === 1 })).sort((a, b) => a.v - b.v).map(d => {
    const b = Math.round(d.v * 87), key = `${d.sick}${b}`
    const k = cnt[key] = (cnt[key] || 0) + 1
    return { ...d, x: X(b / 87), y: BASE + (d.sick ? -1 : 1) * (9 + (k - 1) * 7.4) }
  })
})()
const sick = dots.filter(d => d.sick).length
const well = dots.length - sick
const found = computed(() => dots.filter(d => d.sick && d.v >= t.value).length)
const alarms = computed(() => dots.filter(d => !d.sick && d.v >= t.value).length)
</script>

<template>
  <div class="uk-sf tt">
    <div class="dg-wrap">
      <svg class="dg narrow" viewBox="0 0 760 250" role="img" :aria-label="`Поріг ${thr} %: знайдено ${found} знімків із туберкульозом із ${sick}, хибних тривог ${alarms}`">
        <rect :x="X(t)" y="8" :width="X(1) - X(t) + 14" height="206" rx="8" class="tt-zone" />
        <line :x1="X(0)" :x2="X(1)" :y1="BASE" :y2="BASE" class="ln thin" />
        <circle v-for="(d, i) in dots" :key="i" :cx="d.x" :cy="d.y" r="3.5"
                :class="[d.sick ? 'fill-pink' : 'fill-enc', { miss: d.sick === (d.v < t) }]" />
        <line :x1="X(t)" :x2="X(t)" y1="8" y2="214" class="ln train fat" />
        <text x="30" y="60" class="b txt-pink">туберкульоз</text><text x="30" y="212" class="b txt-enc">норма</text>
        <text :x="t > 0.8 ? X(t) - 8 : X(t) + 8" y="24" :class="['b', 'txt-train', { r: t > 0.8 }]">викликати →</text>
        <text :x="X(0)" y="244" class="c sm">0</text><text :x="X(0.5)" y="244" class="c sm">0,5</text><text :x="X(1)" y="244" class="c sm">1</text>
      </svg>
    </div>
    <label class="tt-ctl"><span>Поріг: <b>{{ (thr / 100).toFixed(2).replace('.', ',') }}</b></span>
      <input v-model.number="thr" type="range" min="5" max="95" step="5" aria-label="Поріг рішення" /></label>
    <div class="tt-out">
      <div class="ok"><b>{{ found }} з {{ sick }}</b>знімків із туберкульозом знайдено</div>
      <div class="bad"><b>{{ sick - found }}</b>знімків із туберкульозом пропущено</div>
      <div class="warn"><b>{{ alarms }} з {{ well }}</b>знімків норми дали хибну тривогу</div>
    </div>
  </div>
</template>

<style scoped>
.tt-zone { fill: color-mix(in srgb, var(--f-train) 9%, transparent); }
circle { transition: opacity .15s; opacity: .32; }
circle.miss { opacity: 1; stroke: var(--f-text); stroke-width: 1.4; }
.tt-ctl { display: flex; align-items: center; gap: 16px; margin-top: 12px; font-size: 16px; }
.tt-ctl span { min-width: 110px; } .tt-ctl b { font-family: var(--vp-font-family-mono); }
.tt-ctl input { flex: 1; min-width: 0; height: 40px; accent-color: var(--f-train); }
.tt-out { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 8px; }
.tt-out div { padding: 10px 14px; border: 1px solid var(--f-line); border-left-width: 4px; border-radius: 12px; font-size: 14.5px; line-height: 1.4; color: var(--f-text-2); background: var(--f-surface); }
.tt-out b { display: block; font-size: 21px; color: var(--f-text); font-variant-numeric: tabular-nums; }
.tt-out .ok { border-left-color: var(--f-out); } .tt-out .bad { border-left-color: var(--f-pink); } .tt-out .warn { border-left-color: var(--f-enc); }
@media (max-width: 640px) { .tt .dg text { font-size: 25px; } .tt-out { grid-template-columns: 1fr; gap: 6px; } .tt-out b { display: inline; margin-right: 8px; } .tt-ctl span { min-width: 96px; } }
</style>
