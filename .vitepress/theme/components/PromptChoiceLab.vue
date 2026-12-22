<script setup lang="ts">
/* Яку підказку й модель обрати, коли рука хибить (лекція 12). Дані: tools/gen_lec12_choice.py. */
import { computed, ref } from 'vue'
import data from '../../data/lec12_choice.json'

type Kind = 'box_shift' | 'box_expand' | 'point1' | 'point3'
type Row = { med: number[]; bad: number[] }
const KINDS: [Kind, string][] = [['box_shift', 'зсунута рамка'], ['box_expand', 'завелика рамка'], ['point1', 'одна точка'], ['point3', 'три точки']]
const kind = ref<Kind>('box_shift')
const k = ref(0)
const D = data.d as number[]
const d = computed(() => D[k.value])
const models = data.models as Record<string, Record<Kind, Row>>
const row = (m: string) => models[m][kind.value]
const n = (v: number, s: number) => v.toFixed(s).replace('.', ',')
const ex = data.example
const lung = 'M' + ex.contour.map(p => p.join(' ')).join('L') + 'Z'
const boxes = computed(() => {
  const [a, b, c, e] = ex.box, q = d.value
  return kind.value === 'box_shift' ? [[a + q, b, c - a, e - b]] : kind.value === 'box_expand' ? [[a - q, b - q, c - a + 2 * q, e - b + 2 * q]] : []
})
const points = computed(() => (kind.value === 'point1' ? [ex.p1] : kind.value === 'point3' ? ex.p3 : []).map(([x, y]) => [x + d.value, y]))
const X = (v: number) => 330 + v / 24 * 310
const Y = (v: number) => 208 - v * 1.72
/* підписи ліній біля правого краю, не ближче 28 одиниць один до одного */
const tag = computed(() => {
  const a = Y(row('SAM').bad[8]), b = Y(row('MedSAM').bad[8]), mid = (a + b) / 2, h = Math.max(28, Math.abs(a - b)) / 2, up = a <= b ? -1 : 1
  return { SAM: Math.min(206, Math.max(44, mid + up * h)) + 6, MedSAM: Math.min(206, Math.max(44, mid - up * h)) + 6 }
})
const path = (m: string) => 'M' + row(m).bad.map((v, i) => `${X(D[i]).toFixed(1)} ${Y(v).toFixed(1)}`).join('L')
</script>

<template>
  <div class="uk-sf pc">
    <div class="pc-kind" role="group" aria-label="Чим показати легеню">
      <button v-for="[id, name] in KINDS" :key="id" type="button" class="sf-btn" :class="{ on: kind === id }" :aria-pressed="kind === id" @click="kind = id">{{ name }}</button>
    </div>
    <div class="dg-wrap">
      <svg class="dg narrow" viewBox="0 0 760 250" role="img" :aria-label="`Похибка ${d} пікселів: Dice нижчий за 0,8 у ${n(row('SAM').bad[k], 0)} % масок SAM і ${n(row('MedSAM').bad[k], 0)} % масок MedSAM`">
        <g transform="translate(66 6)">
          <path :d="lung" class="pc-lung" />
          <rect v-for="(b, i) in boxes" :key="i" :x="b[0]" :y="b[1]" :width="b[2]" :height="b[3]" class="ln unc fat" />
          <circle v-for="(p, i) in points" :key="i" :cx="p[0]" :cy="p[1]" r="6" class="fill-pink pc-dot" />
        </g>
        <line v-for="v in [0, 50, 100]" :key="v" :x1="X(0)" :x2="X(24)" :y1="Y(v)" :y2="Y(v)" class="ln thin" />
        <text v-for="v in [0, 50, 100]" :key="v" :x="X(0) - 10" :y="Y(v) + 6" class="sm r">{{ v }} %</text>
        <line :x1="X(d)" :x2="X(d)" :y1="Y(100)" :y2="Y(0)" class="ln dash" />
        <path :d="path('SAM')" class="ln enc fat" /><path :d="path('MedSAM')" class="ln cyan fat" />
        <circle :cx="X(d)" :cy="Y(row('SAM').bad[k])" r="7" class="fill-enc" /><circle :cx="X(d)" :cy="Y(row('MedSAM').bad[k])" r="7" class="fill-cyan" />
        <text :x="X(0)" y="240" class="c sm">0</text><text :x="X(12)" y="240" class="c sm">12</text><text :x="X(24)" y="240" class="c sm">24 px</text>
        <text :x="X(24) + 10" :y="tag.SAM" class="b txt-enc">SAM</text><text :x="X(24) + 10" :y="tag.MedSAM" class="b txt-cyan">MedSAM</text>
        <text x="485" y="22" class="b c">масок із Dice &lt; 0,8</text>
      </svg>
    </div>
    <label class="pc-ctl"><span>Похибка: <b>{{ d }} px ≈ {{ n(d * data.mm, 0) }} мм</b></span>
      <input v-model.number="k" type="range" min="0" :max="D.length - 1" step="1" aria-label="Похибка підказки в пікселях" /></label>
    <div class="pc-out">
      <div v-for="m in ['SAM', 'MedSAM']" :key="m" :class="m.toLowerCase()">
        <b>{{ m }}: {{ n(row(m).bad[k], 0) }} %</b>масок на переробку; медіана Dice {{ n(row(m).med[k], 3) }}</div>
    </div>
    <p class="pc-note">44 легені на 22 знімках Montgomery. Рамка й точки — з ручної маски, потім їх навмисно зіпсовано. Точку читали в режимі «одна маска». На переробку — маски з Dice, нижчим за 0,8. MedSAM — рання версія, яскравості розтягнуто від 0 до 1.</p>
  </div>
</template>

<style scoped>
.pc-kind { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
.pc-kind .on { border-color: var(--f-train); background: color-mix(in srgb, var(--f-train) 14%, var(--f-surface)); }
.pc-dot { stroke: var(--f-surface); stroke-width: 1.6; }
.pc-lung { fill: color-mix(in srgb, var(--f-out) 26%, transparent); stroke: var(--f-out); stroke-width: 1.8; }
.pc-ctl { display: flex; align-items: center; gap: 16px; margin-top: 12px; font-size: 16px; }
.pc-ctl span { min-width: 208px; } .pc-ctl b { font-family: var(--vp-font-family-mono); }
.pc-ctl input { flex: 1; min-width: 0; height: 40px; accent-color: var(--f-train); }
.pc-out { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-top: 8px; }
.pc-out div { padding: 10px 14px; border: 1px solid var(--f-line); border-left-width: 4px; border-radius: 12px; font-size: 14.5px; line-height: 1.4; color: var(--f-text-2); background: var(--f-surface); }
.pc-out b { display: block; font-size: 21px; color: var(--f-text); font-variant-numeric: tabular-nums; }
.pc-note { margin: 10px 0 0; font-size: 14.5px; line-height: 1.45; color: var(--f-text-2); }
.pc-out .sam { border-left-color: var(--f-enc); } .pc-out .medsam { border-left-color: var(--f-cyan); }
@media (max-width: 640px) {
  .pc .dg text { font-size: 25px; } .pc-ctl { display: block; } .pc-ctl input { width: 100%; margin: 0; }
  .pc-out { grid-template-columns: 1fr; gap: 6px; }
}
</style>

<style>
/* на екрані показу: числа праворуч, щоб усе вмістилося по висоті */
.dk-zoom .pc { display: grid; grid-template-columns: minmax(0, 1fr) 216px; gap: 0 18px; align-items: center; }
.dk-zoom .pc .pc-kind, .dk-zoom .pc .pc-note { grid-column: 1 / -1; } .dk-zoom .pc .dg-wrap { grid-column: 1; } .dk-zoom .pc .pc-ctl { grid-column: 1; }
.dk-zoom .pc .pc-out { grid-column: 2; grid-row: 2 / span 2; grid-template-columns: 1fr; margin: 0; } .dk-zoom .pc .pc-note { font-size: 13.5px; line-height: 1.4; }
</style>
