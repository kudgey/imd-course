<script setup lang="ts">
/* Частка знімків, переданих лікарю за незгодою прогонів MI (лекція 16). Дані: tools/gen_lec16_share.py. */
import { computed, ref } from 'vue'
import data from '../../data/lec16_share.json'

const share = ref(20)
const f3 = (v: number) => (v - 1e-9).toFixed(3).replace('.', ',')  // 25 з 80 = 0,3125: як у замірі, 0,312
const STEP = 25, R = 9
const sets = [
  { key: 'test', name: 'Тест Shenzhen', y: 40 },
  { key: 'external', name: 'Montgomery', y: 208 },
] as const

const view = computed(() => sets.map(s => {
  const codes = [...(data as Record<string, string>)[s.key]].map(Number)
  const n = codes.length, sent = Math.floor(share.value * n / 100 + 0.5), last = n - sent
  const c = [0, 0, 0, 0]
  codes.slice(0, last).forEach(v => c[v]++)
  const dots = codes.map((v, i) => ({ v, sent: i >= last, x: 32 + STEP * Math.floor(i / 5), y: s.y + 14 + STEP * (i % 5) }))
  return { ...s, n, sent, dots, alarms: c[2], missed: c[3], spec: c[0] / (c[0] + c[2]), sens: c[1] / (c[1] + c[3]) }
}))
const label = computed(() => view.value.map(v => `${v.name}: лікарю ${v.sent} знімків, у моделі лишилося ${v.alarms} хибних тривог і ${v.missed} пропущених хворих`).join('. '))
</script>

<template>
  <div class="uk-sf rs">
    <div class="dg-wrap">
      <svg class="dg narrow" viewBox="0 0 760 344" role="img" :aria-label="label">
        <g v-for="s in view" :key="s.key">
          <text x="20" :y="s.y - 8" class="b">{{ s.name }}</text>
          <g v-for="(d, i) in s.dots" :key="i" :class="{ gone: d.sent }">
            <circle :cx="d.x" :cy="d.y" :r="R" :class="['ok', 'ok', 'alarm', 'miss'][d.v]" />
          </g>
        </g>
      </svg>
    </div>
    <div class="rs-key"><span><i class="alarm" />хибна тривога</span><span><i class="miss" />пропущений хворий</span><span><i class="ok" />правильно</span><span><i class="sent" />порожнє коло — передано лікарю</span></div>
    <label class="rs-ctl"><span>Лікарю: <b>{{ share }} %</b></span>
      <input v-model.number="share" type="range" min="0" max="50" step="5" aria-label="Частка знімків, переданих лікарю" /></label>
    <div class="rs-out">
      <div v-for="s in view" :key="s.key">
        <p>{{ s.name }}: лікар читає <b>{{ s.sent }} з {{ s.n }}</b></p>
        <p>хибних тривог лишилося <b>{{ s.alarms }}</b>, пропущених хворих — <b>{{ s.missed }}</b></p>
        <p>специфічність <b>{{ f3(s.spec) }}</b>, чутливість <b>{{ f3(s.sens) }}</b></p>
      </div>
    </div>
  </div>
</template>

<style scoped>
circle { fill: var(--c); stroke: var(--c); stroke-width: 2; }
circle.ok { --c: color-mix(in srgb, var(--f-enc) 42%, var(--f-surface)); } circle.alarm { --c: var(--f-pink); } circle.miss { --c: var(--f-unc); }
.gone circle { fill: transparent; }
.rs-key { display: flex; flex-wrap: wrap; gap: 4px 18px; margin-top: 8px; font-size: 14px; color: var(--f-text-2); }
.rs-key span { display: inline-flex; align-items: center; gap: 7px; }
.rs-key i { width: 13px; height: 13px; border-radius: 50%; background: var(--f-enc); opacity: .4; }
.rs-key .alarm { background: var(--f-pink); opacity: 1; } .rs-key .miss { background: var(--f-unc); opacity: 1; }
.rs-key .sent { background: none; border: 2px solid var(--f-text-2); opacity: 1; }
.rs-ctl { display: flex; align-items: center; gap: 16px; margin-top: 10px; font-size: 16px; }
.rs-ctl span { min-width: 120px; } .rs-ctl b { font-family: var(--vp-font-family-mono); }
.rs-ctl input { flex: 1; min-width: 0; height: 40px; accent-color: var(--f-train); }
.rs-out { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-top: 8px; }
.rs-out > div { padding: 10px 14px; border: 1px solid var(--f-line); border-left: 4px solid var(--f-train); border-radius: 12px; font-size: 14.5px; color: var(--f-text-2); background: var(--f-surface); }
.rs-out p { margin: 0; line-height: 1.6; } .rs-out b { color: var(--f-text); font-variant-numeric: tabular-nums; }
@media (max-width: 640px) { .rs .dg text { font-size: 26px; } .rs-out { grid-template-columns: 1fr; gap: 6px; } }
</style>
<style>
/* на екрані показу: точки ліворуч, важіль і числа праворуч */
.dk .rs { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr); gap: 10px 26px; align-items: center; }
.dk .rs > .dg-wrap { grid-row: 1 / span 3; } .dk .rs .dg text { font-size: 22px; } .dk .rs > .rs-out { grid-template-columns: 1fr; }
</style>
