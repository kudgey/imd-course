<script setup lang="ts">
/* Поріг упевненості детектора поліпів на 200 валідаційних кадрах (лекція 09). Дані: tools/gen_lec09_val.py. */
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import data from '../../data/lec09_polyps.json'

const conf = data.conf as number[]
const hit = data.hit as number[]
const thr = ref(50)
const t = computed(() => thr.value / 100)
const found = computed(() => conf.reduce((s, c, i) => s + (c >= t.value ? hit[i] : 0), 0))
const alarms = computed(() => conf.reduce((s, c, i) => s + (c >= t.value ? 1 - hit[i] : 0), 0))
/* 1 поліп, 2–4 поліпи, 5 поліпів */
const polyps = (v: number) => { const d = v % 10, h = v % 100; return d === 1 && h !== 11 ? 'поліп' : d > 1 && d < 5 && (h < 12 || h > 14) ? 'поліпи' : 'поліпів' }
const uk = (v: number, d = 2) => v.toFixed(d).replace('.', ',')
const frames = computed(() => data.frames.map(f => {
  const boxes = f.pred.filter(p => p[4] >= t.value).map(([a, b, c, d, , h]) => ({ x: a, y: b, w: c - a, h: d - b, ok: h === 1 }))
  const ok = boxes.filter(b => b.ok).length
  return { ...f, boxes, ok, bad: boxes.length - ok }
}))
</script>

<template>
  <div class="uk-sf pt">
    <div class="dg-wrap">
      <div class="pt-row">
        <figure v-for="f in frames" :key="f.id">
          <svg :viewBox="`0 0 ${f.size[0]} ${f.size[1]}`" role="img" :aria-label="`Кадр: поліпів ${f.gt.length}, знайдено ${f.ok}, хибних рамок ${f.bad}`">
            <image :href="withBase(`/figs/steps/09_f_${f.id}.webp`)" :width="f.size[0]" :height="f.size[1]" />
            <g v-for="(g, i) in f.gt" :key="'g' + i" class="ref">
              <rect :x="g[0]" :y="g[1]" :width="g[2] - g[0]" :height="g[3] - g[1]" class="halo" />
              <rect :x="g[0]" :y="g[1]" :width="g[2] - g[0]" :height="g[3] - g[1]" />
            </g>
            <g v-for="(b, i) in f.boxes" :key="'b' + i" :class="b.ok ? 'ok' : 'bad'">
              <rect :x="b.x" :y="b.y" :width="b.w" :height="b.h" class="halo" />
              <rect :x="b.x" :y="b.y" :width="b.w" :height="b.h" />
            </g>
          </svg>
          <p><span><i class="ok" />знайдено {{ f.ok }} з {{ f.gt.length }}</span> <span><i class="bad" />хибних {{ f.bad }}</span></p>
        </figure>
      </div>
    </div>
    <label class="pt-ctl"><span>Поріг упевненості: <b>{{ uk(t) }}</b></span>
      <input v-model.number="thr" type="range" min="5" max="95" step="5" aria-label="Поріг упевненості детектора" /></label>
    <div class="pt-out">
      <div class="ok"><b>{{ found }} з {{ data.polyps }}</b>поліпів знайдено на всіх {{ data.n }} кадрах</div>
      <div class="miss"><b>{{ data.polyps - found }}</b>{{ polyps(data.polyps - found) }} пропущено</div>
      <div class="bad"><b>{{ uk(alarms / data.n) }}</b>хибної тривоги на кадр у середньому</div>
    </div>
  </div>
</template>

<style scoped>
.pt-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; align-items: start; }
.pt-row figure { margin: 0; } .pt-row svg { display: block; width: 100%; height: auto; border-radius: 6px; }
.pt-row p { margin: 6px 0 0; font-size: 14.5px; line-height: 1.4; text-align: center; color: var(--f-text-2); }
rect { fill: none; vector-effect: non-scaling-stroke; stroke-width: 2.6; } rect.halo { stroke: #fff; stroke-width: 5; opacity: .85; }
.ref rect:not(.halo) { stroke: var(--f-unc); stroke-dasharray: 5 4; } .ok rect:not(.halo) { stroke: var(--f-out); } .bad rect:not(.halo) { stroke: var(--f-pink); }
.pt-row p span { display: block; } .pt-row i { display: inline-block; width: 10px; height: 10px; margin-right: 6px; border-radius: 99px; } i.ok { background: var(--f-out); } i.bad { background: var(--f-pink); }
.pt-ctl { display: flex; align-items: center; gap: 16px; margin-top: 12px; font-size: 16px; }
.pt-ctl span { min-width: 210px; } .pt-ctl b { font-family: var(--vp-font-family-mono); }
.pt-ctl input { flex: 1; min-width: 0; height: 40px; accent-color: var(--f-train); }
.pt-out { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 8px; }
.pt-out div { padding: 10px 14px; border: 1px solid var(--f-line); border-left-width: 4px; border-radius: 12px; font-size: 14.5px; line-height: 1.4; color: var(--f-text-2); background: var(--f-surface); }
.pt-out b { display: block; font-size: 21px; color: var(--f-text); font-variant-numeric: tabular-nums; }
.pt-out .ok { border-left-color: var(--f-out); } .pt-out .miss { border-left-color: var(--f-unc); } .pt-out .bad { border-left-color: var(--f-pink); }
@media (max-width: 640px) { .pt-row { grid-template-columns: repeat(2, 1fr); } .pt-out { grid-template-columns: 1fr; gap: 6px; } .pt-out b { display: inline; margin-right: 8px; } .pt-ctl { flex-wrap: wrap; gap: 4px 12px; } .pt-ctl input { flex-basis: 100%; } }
</style>
