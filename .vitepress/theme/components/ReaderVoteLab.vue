<script setup lang="ts">
/* Скільки читачів мають обвести воксель, щоб він належав вузлу (лекція 04). Дані: tools/gen_lec04_votes.py. */
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import data from '../../data/lec04_votes.json'

const k = ref(3)
const rule = computed(() => data.rules[k.value - 1])
const W = 280, S = W / data.side
const mask = computed(() => (data.level as number[][][]).slice(k.value - 1).flat()
  .map(([r, a, b]) => `M${14 + a * S} ${36 + r * S}H${14 + b * S}V${36 + (r + 1) * S}H${14 + a * S}Z`).join(''))
const role = ['enc', 'unc', 'cyan', 'pink']
const best = computed(() => rule.value.dice.indexOf(Math.max(...rule.value.dice)))
const worst = computed(() => rule.value.dice.indexOf(Math.min(...rule.value.dice)))
const f = (v: number, n: number) => v.toFixed(n).replace('.', ',')
const L = (v: number) => (v - 0.7) / 0.3 * 300
</script>

<template>
  <div class="uk-sf rv">
    <div class="dg-wrap">
      <svg class="dg narrow" viewBox="0 0 760 330" role="img" :aria-label="`Щонайменше ${k} з 4: об’єм ${f(rule.mm3, 1)} мм³, найближчий до еталона читач ${best + 1}, Дайс ${f(rule.dice[best], 3)}`">
        <text x="14" y="24" class="b">еталон на одному зрізі</text>
        <image :href="withBase('/figs/steps/04_nod.webp')" x="14" y="36" :width="W" :height="W" />
        <path :d="mask" class="fill-train rv-mask" />
        <text x="330" y="24" class="b">Дайс — для всього вузла</text>
        <g v-for="(d, i) in rule.dice" :key="i" :class="{ dim: i !== best }">
          <text x="330" :y="68 + 62 * i" class="b">{{ i + 1 }}-й</text>
          <rect x="386" :y="46 + 62 * i" width="300" height="32" rx="6" class="rv-bg" />
          <rect x="386" :y="46 + 62 * i" :width="L(d)" height="32" rx="6" :class="`fill-${role[i]}`" />
          <text x="750" :y="69 + 62 * i" class="b r">{{ f(d, 2) }}</text>
        </g>
        <text x="386" y="312" class="sm">0,7</text><text x="686" y="312" class="sm r">1</text>
      </svg>
    </div>
    <label class="rv-ctl"><span>Щонайменше <b>{{ k }}</b> з 4</span>
      <input v-model.number="k" type="range" min="1" max="4" step="1" aria-label="Скільки читачів мають обвести воксель" /></label>
    <div class="rv-out">
      <div class="warn"><b>{{ f(rule.mm3, 1) }} мм³</b>об’єм вузла за цим правилом</div>
      <div class="ok"><b>читач {{ best + 1 }}</b>найближчий до еталона, Дайс {{ f(rule.dice[best], 3) }}</div>
      <div class="bad"><b>читач {{ worst + 1 }}</b>найдалі від еталона, Дайс {{ f(rule.dice[worst], 3) }}</div>
    </div>
  </div>
</template>

<style scoped>
.rv-mask { fill-opacity: .55; }
.rv-bg { fill: color-mix(in srgb, var(--f-text) 8%, transparent); }
.rv g rect, .rv g text { transition: opacity .15s, width .2s; }
.rv g.dim rect, .rv g.dim text { opacity: .5; }
:global(.dk-zoom .rv .dg-wrap) { width: 100%; max-width: 940px; margin: 0 auto; }
.rv-ctl { display: flex; align-items: center; gap: 16px; margin-top: 12px; font-size: 16px; }
.rv-ctl span { min-width: 150px; } .rv-ctl b { font-family: var(--vp-font-family-mono); }
.rv-ctl input { flex: 1; min-width: 0; height: 40px; accent-color: var(--f-train); }
.rv-out { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 8px; }
.rv-out div { padding: 10px 14px; border: 1px solid var(--f-line); border-left-width: 4px; border-radius: 12px; font-size: 14.5px; line-height: 1.4; color: var(--f-text-2); background: var(--f-surface); }
.rv-out b { display: block; font-size: 21px; color: var(--f-text); font-variant-numeric: tabular-nums; }
.rv-out .ok { border-left-color: var(--f-out); } .rv-out .bad { border-left-color: var(--f-pink); } .rv-out .warn { border-left-color: var(--f-enc); }
@media (max-width: 640px) { .rv .dg text { font-size: 25px; } .rv-out { grid-template-columns: 1fr; gap: 6px; } .rv-out b { display: inline; margin-right: 8px; } .rv-ctl span { min-width: 132px; } }
</style>
