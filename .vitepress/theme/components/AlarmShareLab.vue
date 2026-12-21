<script setup lang="ts">
/* Сто тривог однієї моделі за різної поширеності (лекція 01). Числа пораховано в tools/gen_lec01_alarms.py. */
import { computed, ref } from 'vue'
import stops from '../../data/lec01_alarms.json'

const i = ref(0)
const s = computed(() => stops[i.value])
const dots = Array.from({ length: 100 }, (_, k) => ({ x: 20 + (k % 25) * 30, y: 20 + Math.floor(k / 25) * 30 }))
</script>

<template>
  <div class="uk-sf al">
    <div class="dg-wrap">
      <svg class="dg narrow" viewBox="0 0 760 130" role="img" :aria-label="`Хворих ${s.prev}: зі ста тривог справжніх ${s.true}`">
        <circle v-for="(d, k) in dots" :key="k" :cx="d.x" :cy="d.y" r="11.5" :class="k < s.true ? 'fill-pink' : 'fill-enc off'" />
      </svg>
      <p class="al-key"><span><i class="k-pink" />справжня тривога</span><span><i class="k-enc" />хибна тривога</span></p>
    </div>
    <label class="al-ctl"><span>Хворих серед обстежених: <b>{{ s.prev }}</b> <em>{{ s.place }}</em></span>
      <input v-model.number="i" type="range" min="0" :max="stops.length - 1" step="1" aria-label="Поширеність хвороби" :aria-valuetext="`${s.prev} ${s.place}`" /></label>
    <div class="al-out">
      <div class="ok"><span>Справжніх тривог</span><b>{{ s.true }} зі 100</b></div>
      <div class="warn"><span>Хибних на 10 000 людей</span><b>{{ s.fp }}</b></div>
      <div class="bad"><span>Пропущено хворих</span><b>{{ s.fn }} із {{ s.sick }}</b></div>
    </div>
  </div>
</template>

<style scoped>
circle { transition: fill .15s, opacity .15s; } .off { opacity: .38; }
.al .al-key { display: flex; flex-wrap: wrap; gap: 4px 20px; margin: 12px 0 0; font-size: 14.5px; line-height: 1.4; color: var(--f-text-2); }
.al-key span { white-space: nowrap; } .al-key i { display: inline-block; width: 12px; height: 12px; margin-right: 8px; border-radius: 99px; } .al-key .k-pink { background: var(--f-pink); } .al-key .k-enc { background: var(--f-enc); opacity: .5; }
.al-ctl { display: block; margin-top: 14px; font-size: 16px; line-height: 1.5; }
.al-ctl b { font-family: var(--vp-font-family-mono); white-space: nowrap; } .al-ctl em { font-style: normal; color: var(--f-text-2); }
.al-ctl input { display: block; width: 100%; height: 40px; margin: 0; accent-color: var(--f-train); }
.al-out { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 6px; }
.al-out div { padding: 10px 14px; border: 1px solid var(--f-line); border-left-width: 4px; border-radius: 12px; font-size: 14.5px; line-height: 1.4; color: var(--f-text-2); background: var(--f-surface); }
.al-out b { display: block; font-size: 21px; color: var(--f-text); font-variant-numeric: tabular-nums; }
.al-out .ok { border-left-color: var(--f-pink); } .al-out .warn { border-left-color: var(--f-enc); } .al-out .bad { border-left-color: var(--f-unc); }
@media (max-width: 640px) { .al-out { grid-template-columns: 1fr; gap: 6px; } .al-out div { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; } .al-out b { font-size: 19px; white-space: nowrap; } .al-ctl em { display: block; min-height: 1.5em; } }
</style>
