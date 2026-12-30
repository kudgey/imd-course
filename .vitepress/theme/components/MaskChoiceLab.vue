<script setup lang="ts">
/* Поріг імовірності й чистка маски на валідаційному знімку (лекція 10). Дані: tools/gen_lec10_choice.py. */
import { computed, ref } from 'vue'
import data from '../../data/lec10_choice.json'

type Cell = { d: string; n: number; dice: number; hd: number; cm2: number; mDice: number; mHd: number }
const rows = data.rows as { t: number; raw: Cell; clean: Cell }[]
const k = ref(rows.findIndex(r => r.t === 0.5))
const tidy = ref(false)
const row = computed(() => rows[k.value])
const now = computed(() => (tidy.value ? row.value.clean : row.value.raw))
const n = (v: number, d: number) => v.toFixed(d).replace('.', ',').replace('-', '−')
/* 1 частина, 2–4 частини, 5 частин */
const parts = computed(() => { const v = now.value.n, d = v % 10, h = v % 100; return d === 1 && h !== 11 ? 'окрема частина' : d > 1 && d < 5 && (h < 12 || h > 14) ? 'окремі частини' : 'окремих частин' })
const err = computed(() => {
  const e = now.value.cm2 - data.cm2
  return `${e < 0 ? '−' : '+'}${n(Math.abs(e), 1)} см²`
})
</script>

<template>
  <div class="uk-sf mc">
    <div class="mc-top">
      <div class="dg-wrap">
        <svg class="dg narrow" viewBox="0 0 256 256" role="img" :aria-label="`Поріг ${n(row.t, 2)}: ${now.n} ${parts}, Dice ${n(now.dice, 3)}, HD95 ${n(now.hd, 1)} мм`">
          <path :d="now.d" class="fill-out" fill-opacity=".4" fill-rule="evenodd" />
          <path :d="data.ref" class="ln enc" />
        </svg>
      </div>
      <div class="mc-side">
        <label class="mc-ctl"><span>Поріг: <b>{{ n(row.t, 2) }}</b></span>
          <input v-model.number="k" type="range" min="0" :max="rows.length - 1" step="1" aria-label="Поріг імовірності" :aria-valuetext="n(row.t, 2)" /></label>
        <label class="mc-chk"><input v-model="tidy" type="checkbox" /><span>лишити дві найбільші частини й заповнити дірки</span></label>
        <div class="mc-out">
          <div class="d"><b>{{ n(now.dice, 3) }}</b>Dice</div>
          <div class="h"><b>{{ n(now.hd, 1) }} мм</b>HD95</div>
          <div class="a"><b>{{ err }}</b>похибка площі, еталон {{ n(data.cm2, 1) }}&nbsp;см²</div>
          <div class="n"><b>{{ now.n }}</b>{{ parts }}, а легень дві</div>
        </div>
      </div>
    </div>
    <div class="mc-all">Середнє по 37 валідаційних знімках: Dice <b>{{ n(now.mDice, 4) }}</b>, HD95 <b>{{ n(now.mHd, 1) }} мм</b></div>
    <div class="mc-key"><i class="r" />межа еталона<i class="m" />маска моделі<span class="mc-src">Контур еталона: SCR, CC BY 4.0</span></div>
  </div>
</template>

<style scoped>
.mc-top { display: grid; grid-template-columns: minmax(0, 300px) minmax(0, 1fr); gap: 20px; align-items: start; }
.mc-ctl { display: flex; align-items: center; gap: 14px; font-size: 16px; }
.mc-ctl span { min-width: 104px; } .mc-ctl b { font-family: var(--vp-font-family-mono); }
.mc-ctl input { flex: 1; min-width: 0; height: 40px; accent-color: var(--f-train); }
.mc-chk { display: flex; align-items: flex-start; gap: 10px; min-height: 40px; padding: 6px 0; font-size: 15px; line-height: 1.45; cursor: pointer; }
.mc-chk input { width: 20px; height: 20px; margin: 1px 0 0; flex: none; accent-color: var(--f-train); }
.mc-out { display: grid; gap: 8px; margin-top: 6px; }
.mc-out div { display: flex; align-items: baseline; gap: 10px; padding: 8px 14px; border: 1px solid var(--f-line); border-left-width: 4px; border-radius: 12px; font-size: 14.5px; line-height: 1.4; color: var(--f-text-2); background: var(--f-surface); }
.mc-out b { min-width: 92px; font-size: 20px; color: var(--f-text); font-variant-numeric: tabular-nums; white-space: nowrap; }
.mc-out .d { border-left-color: var(--f-out); } .mc-out .h { border-left-color: var(--f-pink); } .mc-out .a { border-left-color: var(--f-unc); } .mc-out .n { border-left-color: var(--f-train); }
.mc-all { margin: 12px 0 0; padding: 10px 14px; border-radius: 12px; background: color-mix(in srgb, var(--f-train) 9%, var(--f-surface)); font-size: 15.5px; line-height: 1.5; }
.mc-all b { font-variant-numeric: tabular-nums; }
.mc-key { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 8px 0 0; font-size: 14px; line-height: 1.4; color: var(--f-text-2); }
.mc-key i { width: 24px; } .mc-key .r { border-top: 2.4px solid var(--f-enc); }
.mc-key .m { height: 12px; margin-left: 14px; border-radius: 3px; background: color-mix(in srgb, var(--f-out) 40%, transparent); }
.mc-src { margin-left: auto; }
@media (max-width: 640px) { .mc-top { grid-template-columns: 1fr; gap: 12px; } .mc-top .dg-wrap { max-width: 300px; margin: 0 auto; width: 100%; } }
</style>
