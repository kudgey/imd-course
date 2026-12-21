<script setup lang="ts">
/* Поріг усередині тіла, LIDC-IDRI-0001 проти маски легень LUNA16 (лекція 06). Дані: tools/gen_lec06_otsu.py. */
import { computed, ref } from 'vue'
import data from '../../data/lec06_otsu.json'

const LO = data.lo as number
const lung = data.lung_body as number[]
const rest = data.other_body as number[]
const NL = data.n_lungs as number
const OTSU = data.otsu as number
const ML = 0.703125 ** 2 * 2.5 / 1000
const t = ref(OTSU)

const T0 = -1000, T1 = 200, STEP = 20, BASE = 126
const X = (h: number) => 30 + ((h - T0) / (T1 - T0)) * 700
const sum = (a: number[], from: number, to: number) => { let s = 0; for (let i = from - LO; i < to - LO; i++) s += a[i] || 0; return s }
const bars = Array.from({ length: (T1 - T0) / STEP }, (_, k) => T0 + k * STEP)
const hill = (a: number[], h: number) => { const v = bars.map(b => sum(a, b, b + STEP)), m = Math.max(...v); return v.map(q => (q / m) * h) }
const up = hill(lung, 104), down = hill(rest, 84)

const got = computed(() => sum(lung, LO, t.value + 1))
const extra = computed(() => sum(rest, LO, t.value + 1))
const dice = computed(() => (2 * got.value) / (got.value + extra.value + NL))
const num = (v: number, d = 0) => v.toFixed(d).replace('.', ',').replace('-', '−')
</script>

<template>
  <div class="uk-sf od">
    <div class="dg-wrap">
      <svg class="dg narrow" viewBox="0 0 760 250" role="img" :aria-label="`Поріг ${t} HU: Dice ${num(dice, 3)}, пропущено легень ${num((NL - got) * ML)} мл, зайвого ${num(extra * ML)} мл`">
        <rect :x="X(T0)" y="8" :width="X(t) - X(T0)" height="206" rx="8" class="od-zone" />
        <template v-for="(b, k) in bars" :key="b">
          <rect :x="X(b)" :y="BASE - 2 - up[k]" width="10.4" :height="up[k]" :class="b + STEP / 2 <= t ? 'fill-out' : 'fill-pink'" />
          <rect :x="X(b)" :y="BASE + 2" width="10.4" :height="down[k]" :class="b + STEP / 2 <= t ? 'fill-pink' : 'fill-frozen'" />
        </template>
        <line :x1="X(T0)" :x2="X(T1)" :y1="BASE" :y2="BASE" class="ln thin" />
        <line :x1="X(t)" :x2="X(t)" y1="8" y2="214" class="ln train fat" />
        <text x="190" y="72" class="b txt-out">легені</text>
        <text x="520" y="196" class="b r">решта тіла</text>
        <text :x="t < -640 ? X(t) + 8 : X(t) - 8" y="28" :class="['b', 'txt-train', { r: t >= -640 }]">← у масці</text>
        <text :x="X(-900)" y="242" class="c sm">−900</text><text :x="X(OTSU)" y="242" class="c sm">Оцу: {{ num(OTSU) }}</text><text :x="X(-100)" y="242" class="c sm">−100 HU</text>
      </svg>
    </div>
    <label class="od-ctl"><span>Поріг: <b>{{ num(t) }} HU</b></span>
      <input v-model.number="t" type="range" min="-900" max="-100" step="1" aria-label="Поріг, HU" /></label>
    <div class="od-out">
      <div class="ok"><b>{{ num(dice, 3) }}</b>Dice з маскою LUNA16</div>
      <div class="bad"><b>{{ num((NL - got) * ML) }} мл</b>легень не потрапило в маску</div>
      <div class="bad"><b>{{ num(extra * ML) }} мл</b>зайвого в масці, не легені</div>
    </div>
    <p class="od-note">Висота стовпця — скільки вокселів мають таке значення. Верхня і нижня половини в різному масштабі. Рожеве — помилка маски.</p>
  </div>
</template>

<style scoped>
.od-zone { fill: color-mix(in srgb, var(--f-train) 9%, transparent); }
.od-ctl { display: flex; align-items: center; gap: 16px; margin-top: 12px; font-size: 16px; }
.od-ctl span { min-width: 150px; } .od-ctl b { font-family: var(--vp-font-family-mono); }
.od-ctl input { flex: 1; min-width: 0; height: 40px; accent-color: var(--f-train); }
.od-out { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 8px; }
.od-out div { padding: 10px 14px; border: 1px solid var(--f-line); border-left-width: 4px; border-radius: 12px; font-size: 14.5px; line-height: 1.4; color: var(--f-text-2); background: var(--f-surface); }
.od-out b { display: block; font-size: 21px; color: var(--f-text); font-variant-numeric: tabular-nums; }
.od-out .ok { border-left-color: var(--f-out); } .od-out .bad { border-left-color: var(--f-pink); }
.od-note { margin: 10px 0 0; font-size: 14px; line-height: 1.5; color: var(--f-text-2); }
@media (max-width: 640px) { .od .dg text { font-size: 25px; } .od-out { grid-template-columns: 1fr; gap: 6px; } .od-out b { display: inline; margin-right: 8px; } .od-ctl span { min-width: 132px; } }
</style>
