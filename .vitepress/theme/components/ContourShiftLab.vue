<script setup lang="ts">
/* Той самий зсув маски на чотирьох модальностях: що каже Dice (показ лекції 10). Dice пораховано в tools/figs/10_mod_assets.py. */
import { withBase } from 'vitepress'
import { computed, ref } from 'vue'
import data from '../../data/lec10_shift.json'

type Item = { t: string; img: string; n: number; d: string; px: number; dice: number[] }
const items = data.items as Item[]
const which = ref(0), s = ref(3)
const it = computed(() => items[which.value])
const f = (v: number, d = 3) => v.toFixed(d).replace('.', ',')
</script>

<template>
  <div class="uk-sf cs">
    <div class="cs-tabs" role="group" aria-label="Знімок"><button v-for="(q, i) in items" :key="q.t" type="button" class="sf-btn" :class="{ primary: i === which }" :aria-pressed="i === which" @click="which = i">{{ q.t }}</button></div>
    <div class="cs-body">
      <div class="cs-pic">
        <img :src="withBase(`/figs/steps/${it.img}`)" :alt="it.t" />
        <svg :viewBox="`0 0 ${it.n} ${it.n}`" aria-hidden="true"><path :d="it.d" class="r" vector-effect="non-scaling-stroke" /><path :d="it.d" class="m" vector-effect="non-scaling-stroke" :transform="`translate(${s} 0)`" /></svg>
      </div>
      <div class="cs-side">
        <label><span>зсув маски: <b>{{ s }} px</b></span><input v-model.number="s" type="range" min="0" :max="it.dice.length - 1" step="1" aria-label="Зсув маски в пікселях" /></label>
        <div class="cs-big"><b>{{ f(it.dice[s]) }}</b>Dice із незсунутим еталоном</div>
        <ul><li v-for="(q, i) in items" :key="q.t" :class="{ on: i === which }"><span>{{ q.t }}</span><i :style="{ width: `${q.dice[s] * 100}%` }" /><b>{{ f(q.dice[s], 2) }}</b></li></ul>
        <p>ділянка: {{ it.px.toLocaleString('uk-UA') }} px на показаному знімку</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cs-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
.cs-body { display: grid; grid-template-columns: 340px minmax(0, 1fr); gap: 24px; align-items: center; }
.cs-pic { position: relative; } .cs-pic img { display: block; width: 100%; aspect-ratio: 1; border-radius: 10px; }
.cs-pic svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: hidden; } .cs-pic path { fill: none; stroke-width: 2.6; } .cs-pic .r { stroke: #35c069; } .cs-pic .m { stroke: #ffb300; fill: #ffb300; fill-opacity: .22; }
.cs label { display: flex; align-items: center; gap: 14px; font-size: 17px; } .cs label span { min-width: 150px; } .cs input { flex: 1; min-width: 0; height: 40px; accent-color: var(--f-train); }
.cs-big { margin: 10px 0 14px; padding: 10px 16px; border: 1px solid var(--f-line); border-left: 4px solid var(--f-out); border-radius: 12px; color: var(--f-text-2); font-size: 15px; } .cs-big b { display: block; font-size: 40px; line-height: 1.15; color: var(--f-text); font-variant-numeric: tabular-nums; }
.cs ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 7px; } .cs li { display: grid; grid-template-columns: 150px 1fr 46px; gap: 10px; align-items: center; margin: 0; font-size: 15px; color: var(--f-text-2); } .cs li.on { color: var(--f-text); font-weight: 640; }
.cs li i { height: 12px; border-radius: 6px; background: var(--f-enc); opacity: .55; transition: width .2s; } .cs li.on i { background: var(--f-train); opacity: 1; } .cs li b { font-variant-numeric: tabular-nums; }
.cs p { margin: 12px 0 0; font-size: 14px; color: var(--f-text-2); }
@media (max-width: 640px) { .cs-body { grid-template-columns: 1fr; } }
</style>
