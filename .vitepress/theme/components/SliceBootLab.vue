<script setup lang="ts">
/* Лекція 15: бутстреп за зрізами проти бутстрепу за пацієнтами. 47 пацієнтів тесту МРТ, чутливість до менінгіоми.
   Дані (клас, зрізів, правильних) — tools/exp_lec15_modalities.py; перевибірки рахує браузер, зерно стале. */
import { computed, ref } from 'vue'
import data from '../../data/lec15_slices.json'

type P = { c: number; n: number; ok: number }
const people: P[] = (data.p as number[][]).map(([c, n, ok]) => ({ c, n, ok })).sort((a, b) => a.c - b.c || b.n - a.n)
const slices = people.flatMap((p, i) => Array.from({ length: p.n }, (_, k) => ({ i, k, c: p.c, ok: k < p.ok })))
const start = people.reduce((a, p) => { a.push(a[a.length - 1] + p.n); return a }, [0])
const BIN = 40
const names = ['зрізи', 'людей']
const who = ref(0)
const times = ref<number[]>(slices.map(() => 1))
const last = ref<number | null>(null)
const runs = ref<number[][]>([[], []])
let seed = [20260924, 20260925]
function rnd(m: number) {                                     // mulberry32: та сама послідовність щоразу
  let t = (seed[m] = (seed[m] + 0x6d2b79f5) | 0)
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
function one(m: number) {
  const w = new Array(slices.length).fill(0)
  if (m === 0) for (let j = 0; j < slices.length; j++) w[Math.floor(rnd(0) * slices.length)]++
  else for (let j = 0; j < people.length; j++) { const q = Math.floor(rnd(1) * people.length); for (let s = start[q]; s < start[q + 1]; s++) w[s]++ }
  let a = 0, b = 0
  slices.forEach((s, j) => { if (s.c === 0) { b += w[j]; if (s.ok) a += w[j] } })
  return { w, v: b ? a / b : 0 }
}
function draw(n: number) {
  const add: number[] = []
  let r = one(who.value); add.push(r.v)
  for (let k = 1; k < n; k++) { r = one(who.value); add.push(r.v) }
  times.value = r.w; last.value = r.v
  runs.value[who.value] = [...runs.value[who.value], ...add].slice(-6000)
}
function pick(m: number) { who.value = m; times.value = slices.map(() => 1); last.value = null }
const f2 = (v: number) => v.toFixed(2).replace('.', ',')
const range = (v: number[]) => { const s = [...v].sort((a, b) => a - b), q = (p: number) => s[Math.min(s.length - 1, Math.floor(p * s.length))]; return [q(.025), q(.975)] }
const out = computed(() => runs.value.map(v => (v.length < 200 ? null : range(v))))
const bars = computed(() => runs.value.map(v => { const h = new Array(BIN).fill(0); v.forEach(x => h[Math.min(BIN - 1, Math.floor(x * BIN))]++); const m = Math.max(1, ...h); return h.map(q => q / m) }))
const X = (i: number) => 14 + i * 15.6 + (people[i].c) * 12
const labels = data.names.map((t, c) => ({ t, n: people.filter(p => p.c === c).length, x: X(people.findIndex(p => p.c === c)) }))
const fade = (n: number) => (n === 0 ? .1 : Math.min(1, .55 + .15 * n))
</script>

<template>
  <div class="uk-sf sb">
    <div class="sb-ctl">
      <div role="group" aria-label="Що перевибирати"><button v-for="(t, m) in ['Перевибирати зрізи', 'Перевибирати людей']" :key="t" type="button" class="sf-btn" :class="{ primary: who === m }" :aria-pressed="who === m" @click="pick(m)">{{ t }}</button></div>
      <div><button type="button" class="sf-btn" @click="draw(1)">Одна перевибірка</button> <button type="button" class="sf-btn" @click="draw(1000)">Ще тисяча</button></div>
    </div>
    <div class="sb-main">
    <div class="dg-wrap">
      <svg class="dg" viewBox="0 0 784 226" role="img" aria-label="47 пацієнтів, кожна клітинка — зріз: синій упізнано, рожевий ні">
        <text v-for="l in labels" :key="l.t" :x="l.x" y="16" class="b">{{ l.t }}: людей {{ l.n }}</text>
        <rect v-for="(s, j) in slices" :key="j" :x="X(s.i)" :y="28 + s.k * 5.4" width="12.4" height="4.4" rx="1" :class="s.ok ? 'fill-enc' : 'fill-pink'" :opacity="fade(times[j])" />
      </svg>
    </div>
    <div class="sb-row">
      <div v-for="(t, m) in names" :key="t" class="sb-hist" :class="['h' + m, { on: who === m }]">
        <div class="sb-h">Перевибирали {{ t }}, разів: <b>{{ runs[m].length }}</b></div>
        <svg viewBox="0 0 400 92" class="dg narrow" role="img" :aria-label="`Розподіл чутливості, перевибирали ${t}`">
          <rect v-for="(h, i) in bars[m]" :key="i" :x="i * 10 + .6" :y="70 - 66 * h" width="8.8" :height="66 * h" :class="m ? 'fill-train' : 'fill-frozen'" opacity=".8" />
          <line x1="0" x2="400" y1="70" y2="70" class="ln thin" /><text x="2" y="87" class="sm">0</text><text x="200" y="87" class="sm c">0,5</text><text x="398" y="87" class="sm r">1</text>
        </svg>
        <strong v-if="out[m]">від {{ f2(out[m]![0]) }} до {{ f2(out[m]![1]) }}</strong><strong v-else>—</strong>
      </div>
    </div>
    </div>
    <div class="sb-note"><template v-if="last !== null">Остання перевибірка: чутливість до менінгіоми <b>{{ f2(last) }}</b>. Бліді зрізи цього разу не потрапили. </template><template v-else>Синя клітинка — зріз упізнано, рожева — ні. </template>Гістограми — чутливість до менінгіоми; межі 95 % з’являються після 200 перевибірок.</div>
  </div>
</template>

<style scoped>
.sb-ctl { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; margin-bottom: 10px; } .sb-ctl > div { display: flex; flex-wrap: wrap; gap: 8px; }
.sb-row { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 12px; }
.sb-hist { padding: 10px 14px; border: 1px solid var(--f-line); border-left-width: 4px; border-radius: 12px; background: var(--f-surface); }
.sb-hist.h0 { border-left-color: var(--f-frozen); } .sb-hist.h1 { border-left-color: var(--f-train); } .sb-h { margin: 0 0 4px; font-size: 15px; } .sb-hist svg { min-width: 0; }
.sb-hist svg text { font-size: 18px; } .sb-hist strong { display: block; font-size: 22px; font-variant-numeric: tabular-nums; }
.sb-note { margin: 10px 0 0; font-size: 14.5px; line-height: 1.5; color: var(--f-text-2); }
.sb { container-type: inline-size; }
@container (min-width: 900px) { .sb-main { display: grid; grid-template-columns: minmax(0, 2.5fr) minmax(0, 1fr); gap: 14px; align-items: stretch; } .sb-main .dg-wrap { display: flex; align-items: center; } .sb-main .sb-row { grid-template-columns: 1fr; margin: 0; } }
@media (max-width: 640px) { .sb-row { grid-template-columns: 1fr; } }
</style>
