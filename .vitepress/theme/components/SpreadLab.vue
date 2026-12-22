<script setup lang="ts">
/* Лекція 13: 50 міток від кількох чи від багатьох людей. 30 повторів досліду на МРТ і УЗД,
   дані — tools/exp_lec13_modalities.py через tools/figs/13_mod.py. */
import { computed, ref } from 'vue'
import data from '../../data/lec13_spread.json'

type Row = { take: number; people: number; auc: number[] }
const mod = ref<'mr' | 'us'>('mr'), k = ref(4)
const rows = computed(() => (data as Record<string, Row[]>)[mod.value])
const r = computed(() => rows.value[k.value])
const roles = ['enc', 'train', 'out', 'unc', 'cyan', 'pink', 'frozen']
const people = computed(() => Math.round(r.value.people))
const cells = computed(() => Array.from({ length: 50 }, (_, i) => Math.floor((i * people.value) / 50)))
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length
const c = (v: number) => v.toFixed(3).replace('.', ',')
const lo = computed(() => Math.floor(Math.min(...rows.value.flatMap(q => q.auc)) * 20) / 20)
const X = (v: number) => 20 + ((v - lo.value) / (1 - lo.value)) * 520
const ticks = computed(() => { const s = 1 - lo.value > 0.3 ? 0.1 : 0.05, t = []; for (let v = 1; v >= lo.value - 1e-9; v -= s) t.push(+v.toFixed(2)); return t })
const what = computed(() => mod.value === 'mr' ? { one: 'зрізів', from: 'пацієнта', last: 'усі зрізи' } : { one: 'кадрів', from: 'обстеження', last: 'до 24 кадрів' })
const take = computed(() => k.value === 4 ? what.value.last : `${r.value.take}`)
</script>

<template>
  <div class="uk-sf sp">
    <div class="sp-top"><button type="button" class="sf-btn" :class="{ primary: mod === 'mr' }" :aria-pressed="mod === 'mr'" @click="mod = 'mr'">МРТ: три пухлини</button><button type="button" class="sf-btn" :class="{ primary: mod === 'us' }" :aria-pressed="mod === 'us'" @click="mod = 'us'">УЗД: чи є площина</button></div>
    <label class="sp-r"><span>Скільки {{ what.one }} узяти від одного {{ what.from }}: <b>{{ take }}</b></span><input v-model.number="k" type="range" min="0" max="4" step="1" :aria-valuetext="take"></label>
    <div class="sp-main">
      <div>
        <svg class="dg narrow" viewBox="0 0 250 128" role="img" :aria-label="`50 міток від ${people} людей`"><rect v-for="(p, i) in cells" :key="i" :x="4 + (i % 10) * 24.5" :y="4 + Math.floor(i / 10) * 24.5" width="21.5" height="21.5" rx="4" :class="'fill-' + roles[p % 7]" :opacity="0.95 - 0.13 * (Math.floor(p / 7) % 6)" /></svg>
        <div class="sp-n"><b>50 міток</b>, {{ mod === 'mr' ? 'людей' : 'обстежень' }}: <b>{{ r.people % 1 ? '≈ ' : '' }}{{ people }}</b></div>
      </div>
      <div>
        <svg class="dg narrow" viewBox="0 0 560 128" role="img" :aria-label="`AUC у 30 повторах, середнє ${c(mean(r.auc))}`">
          <g v-for="t in ticks" :key="t"><line :x1="X(t)" :x2="X(t)" y1="12" y2="96" class="ln thin" /><text :x="X(t)" y="116" class="c sm">{{ t.toFixed(2).replace('.', ',') }}</text></g>
          <circle v-for="(v, i) in rows[0].auc" :key="'a' + i" :cx="X(v)" :cy="30" r="5" class="fill-frozen" opacity=".28" />
          <line :x1="X(mean(rows[0].auc))" :x2="X(mean(rows[0].auc))" y1="18" y2="42" class="ln frozen fat" />
          <circle v-for="(v, i) in r.auc" :key="'b' + i" :cx="X(v)" :cy="72" r="5.5" class="fill-train sp-dot" opacity=".5" />
          <line :x1="X(mean(r.auc))" :x2="X(mean(r.auc))" y1="56" y2="88" class="ln train fat" />
        </svg>
        <div class="sp-n">AUC у 30 повторах, риска — середнє. Сірі: по одному зображенню від людини.</div>
      </div>
    </div>
    <div class="sp-out"><div><span>середня AUC</span><b>{{ c(mean(r.auc)) }}</b></div><div><span>найгірший повтор</span><b>{{ c(Math.min(...r.auc)) }}</b></div><div><span>проти «по одному»</span><b>{{ (mean(r.auc) - mean(rows[0].auc) < -0.0005 ? '−' : '') + c(Math.abs(mean(r.auc) - mean(rows[0].auc))) }}</b></div></div>
  </div>
</template>

<style scoped>
.sp-top { display: flex; flex-wrap: wrap; gap: 8px; } .sp-r { display: block; margin: 12px 0 6px; font-size: 16px; } .sp-r input { width: 100%; margin-top: 6px; }
.sp-main { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 20px; align-items: start; } .sp-main svg { width: 100%; height: auto; }
.sp-n { margin: 4px 0 0; font-size: 14.5px; line-height: 1.45; color: var(--f-text-2); } .sp-n b { color: var(--f-text); } .sp-dot { transition: cx .35s; }
.sp-out { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 12px; }
.sp-out > div { padding: 8px 12px; border: 1px solid var(--f-line); border-radius: 10px; background: var(--f-surface); } .sp-out span { display: block; font-size: 13.5px; color: var(--f-text-2); } .sp-out b { font-size: 24px; }
@media (max-width: 640px) { .sp-main { grid-template-columns: 1fr; } .sp-main > div:first-child { max-width: 260px; } }
</style>
