<script setup lang="ts">
/* Тисяча людей: поріг і частка хворих (лекція 15). Дані: tools/gen_lec15_crowd.py. */
import { computed, ref } from 'vue'
import data from '../../data/lec15_crowd.json'

const shares = [1, 2, 5, 10, 15, 20, 30, 50]
const ti = ref(9)
const pi = ref(4)
const t = computed(() => String(data.t[ti.value]).replace('.', ','))
const sick = computed(() => shares[pi.value] * 10)
const well = computed(() => 1000 - sick.value)
const se = computed(() => data.tp[ti.value] / data.n[0])
const fa = computed(() => data.fp[ti.value] / data.n[1])
const found = computed(() => Math.round(sick.value * se.value))
const alarms = computed(() => Math.round(well.value * fa.value))
const missed = computed(() => sick.value - found.value)
const ppv = computed(() => Math.round(100 * sick.value * se.value / (sick.value * se.value + well.value * fa.value)))

const ROWS = 20, STEP = 14.8
const spots = Array.from({ length: 1000 }, (_, i) => ({ x: 17 + Math.floor(i / ROWS) * STEP, y: 14 + (i % ROWS) * STEP }))
const kind = (i: number) => i < found.value ? 'hit' : i < sick.value ? 'miss' : i < sick.value + alarms.value ? 'alarm' : 'calm'
</script>

<template>
  <div class="uk-sf cw">
    <div class="cw-ctl">
      <label><span>Поріг: <b>{{ t }}</b></span>
        <input v-model.number="ti" type="range" min="0" :max="data.t.length - 1" step="1" aria-label="Поріг рішення" :aria-valuetext="t" /></label>
      <label><span>Хворих: <b>{{ shares[pi] }} %</b></span>
        <input v-model.number="pi" type="range" min="0" :max="shares.length - 1" step="1" aria-label="Частка хворих серед обстежених" :aria-valuetext="`${shares[pi]} %`" /></label>
    </div>
    <div class="cw-main">
    <div class="dg-wrap">
      <svg class="dg narrow" viewBox="0 0 760 310" role="img" :aria-label="`Тисяча людей, хворих ${sick}: знайдено ${found}, пропущено ${missed}, даремно потривожено ${alarms}`">
        <circle v-for="(s, i) in spots" :key="i" :cx="s.x" :cy="s.y" r="5.4" :class="kind(i)" />
      </svg>
    </div>
    <div class="cw-out">
      <div class="hit"><b>{{ found }}</b>хворих знайдено</div>
      <div class="miss"><b>{{ missed }}</b>хворих пропущено</div>
      <div class="alarm"><b>{{ alarms }}</b>здорових потривожено даремно</div>
      <div class="calm"><b>{{ well - alarms }}</b>здорових не чіпали</div>
    </div>
    </div>
    <div class="cw-sum">Зі ста викликаних на аналіз справді хворі приблизно <b>{{ ppv }}</b>.</div>
    <div class="cw-note">Тисяча уявних людей. Частки помилок узято з валідаційної частини: 50 хворих і 49 здорових.</div>
  </div>
</template>

<style scoped>
circle { transition: fill .15s, opacity .15s; }
circle.hit { fill: var(--f-out); } circle.miss { fill: var(--f-pink); } circle.alarm { fill: var(--f-enc); } circle.calm { fill: var(--f-enc); opacity: .16; }
.cw-ctl { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 28px; margin-bottom: 8px; font-size: 16px; }
.cw-ctl label { display: flex; align-items: center; gap: 14px; }
.cw-ctl span { min-width: 126px; } .cw-ctl b { font-family: var(--vp-font-family-mono); }
.cw-ctl input { flex: 1; min-width: 0; height: 40px; accent-color: var(--f-train); }
.cw-out { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 10px; }
.cw-out div { padding: 10px 14px; border: 1px solid var(--f-line); border-left-width: 4px; border-radius: 12px; font-size: 14.5px; line-height: 1.4; color: var(--f-text-2); background: var(--f-surface); }
.cw-out b { display: block; font-size: 21px; color: var(--f-text); font-variant-numeric: tabular-nums; }
.cw-out .hit { border-left-color: var(--f-out); } .cw-out .miss { border-left-color: var(--f-pink); } .cw-out .alarm { border-left-color: var(--f-enc); }
.cw-out .calm { border-left-color: color-mix(in srgb, var(--f-enc) 30%, transparent); }
.cw-sum { margin: 12px 0 0; font-size: 17px; color: var(--f-text); } .cw-sum b { font-variant-numeric: tabular-nums; }
.cw-note { margin: 4px 0 0; font-size: 14px; line-height: 1.45; color: var(--f-text-2); }
.cw { container-type: inline-size; }
@container (min-width: 900px) { .cw-main { display: grid; grid-template-columns: minmax(0, 2.9fr) minmax(0, 1fr); gap: 14px; align-items: stretch; } .cw-main .dg-wrap { display: flex; align-items: center; } .cw-main .cw-out { grid-template-columns: 1fr; margin: 0; } .cw-main .cw-out div { font-size: 16px; } .cw-out b { font-size: 24px; } }
@media (max-width: 640px) { .cw-ctl { grid-template-columns: 1fr; } .cw-out { grid-template-columns: 1fr; gap: 6px; } .cw-out b { display: inline; margin-right: 8px; } }
</style>
