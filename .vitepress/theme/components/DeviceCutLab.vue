<script setup lang="ts">
/* УЗД-відео з тесту авторів набору й два пороги однієї моделі (лекція 17).
   Дані: tools/figs/17_mod_assets.py → lec17_cine.json; відео типові: точність найближча до медіан групи. */
import { withBase } from 'vitepress'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import raw from '../../data/lec17_cine.json'

type Clip = { src: string; n: number; cols: number; rows: number; w: number; fps: number; z: number[]; y: number[] }
const data = raw as unknown as { short: Clip; long: Clip; cut: number }
const clips = [{ ...data.short, title: 'Відео 1: коротке ім’я файла' }, { ...data.long, title: 'Відео 2: довге ім’я файла' }]
const which = ref(0), k = ref(0), local = ref(false), playing = ref(false), ready = ref(false)
const cv = ref<HTMLCanvasElement | null>(null), images: Record<number, HTMLImageElement> = {}
const c = computed(() => clips[which.value]), cut = computed(() => (local.value ? data.cut : 0))
const LO = -10, HI = 16
const X = (i: number) => 14 + ((i + .5) / c.value.n) * 432, Y = (z: number) => 106 - ((Math.min(Math.max(z, LO), HI) - LO) / (HI - LO)) * 98
const cell = computed(() => 432 / c.value.n)
const path = computed(() => c.value.z.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(''))
const says = computed(() => c.value.z.map(v => v >= cut.value))
const right = computed(() => says.value.filter((s, i) => s === (c.value.y[i] === 1)).length)
const miss = computed(() => says.value.filter((s, i) => !s && c.value.y[i] === 1).length)
const fake = computed(() => says.value.filter((s, i) => s && c.value.y[i] !== 1).length)
let timer: ReturnType<typeof setInterval> | undefined

function draw() {
  const q = c.value, im = images[which.value], ctx = cv.value?.getContext('2d')
  if (!ctx || !im?.complete || !im.naturalWidth) return
  ctx.drawImage(im, (k.value % q.cols) * q.w, Math.floor(k.value / q.cols) * q.w, q.w, q.w, 0, 0, q.w, q.w)
}
function load() {
  const i = which.value
  ready.value = !!images[i]?.naturalWidth
  if (images[i]) return draw()
  const im = images[i] = new Image()
  im.onload = () => { if (which.value === i) { ready.value = true; draw() } }
  im.src = withBase(clips[i].src)
}
function stop() { clearInterval(timer); playing.value = false }
function play() {
  if (playing.value) return stop()
  if (k.value >= c.value.n - 1) k.value = 0
  playing.value = true
  timer = setInterval(() => { if (k.value >= c.value.n - 1) stop(); else k.value++ }, 1000 / c.value.fps)
}
function choose(i: number) { stop(); which.value = i; k.value = 0; load() }
watch(k, draw)
onMounted(load)
onBeforeUnmount(stop)
</script>

<template>
  <div class="uk-sf dc">
    <div class="dc-tabs">
      <span role="group" aria-label="Відео"><button v-for="(q, i) in clips" :key="i" type="button" class="sf-btn" :class="{ primary: i === which }" :aria-pressed="i === which" @click="choose(i)">{{ q.title }}</button></span>
      <span role="group" aria-label="Поріг"><button type="button" class="sf-btn" :class="{ primary: !local }" :aria-pressed="!local" @click="local = false">Поріг 0,5</button><button type="button" class="sf-btn" :class="{ primary: local }" :aria-pressed="local" @click="local = true">Місцевий поріг</button></span>
    </div>
    <div class="dc-body">
      <div class="dc-pic">
        <canvas ref="cv" :width="c.w" :height="c.w" role="img" :aria-label="`Кадр ${k + 1} з ${c.n}`" />
        <span v-if="!ready" class="dc-wait">Завантаження…</span>
        <b>кадр {{ k + 1 }} / {{ c.n }}</b>
        <strong :class="says[k] === (c.y[k] === 1) ? 'ok' : 'bad'">{{ says[k] ? 'модель: та площина' : 'модель: не та' }}</strong>
      </div>
      <div class="dc-side">
        <svg class="dg narrow" viewBox="0 0 460 186" role="img" :aria-label="`Правильних кадрів ${right} з ${c.n}`">
          <line x1="14" x2="446" :y1="Y(cut)" :y2="Y(cut)" class="ln train dash" /><text x="446" :y="Y(cut) + 17" class="sm r">поріг</text>
          <path :d="path" class="ln enc fat" />
          <line :x1="X(k)" :x2="X(k)" y1="6" y2="183" class="ln" />
          <text x="14" y="126" class="sm dc-halo">сказала модель</text><text x="14" y="162" class="sm dc-halo">позначив фахівець</text>
          <g v-for="(v, i) in c.y" :key="i">
            <rect :x="X(i) - cell / 2" y="131" :width="cell + .3" height="14" :class="says[i] ? (v ? 'fill-out' : 'fill-pink') : 'fill-frozen'" :opacity="says[i] ? .9 : .3" />
            <rect :x="X(i) - cell / 2" y="167" :width="cell + .3" height="14" :class="v ? 'fill-out' : 'fill-frozen'" :opacity="v ? .9 : .3" />
          </g>
          <circle :cx="X(k)" :cy="Y(c.z[k])" r="6" class="fill-train" />
        </svg>
        <div class="dc-ctl"><button type="button" class="sf-btn primary" @click="play">{{ playing ? 'Пауза' : 'Увімкнути' }}</button>
          <input v-model.number="k" type="range" min="0" :max="c.n - 1" step="1" aria-label="Номер кадру" @input="stop" /></div>
        <div class="dc-out" aria-live="polite">
          <div><b>{{ right }} з {{ c.n }}</b>правильно</div><div class="bad"><b>{{ fake }}</b>хибно «та площина»</div><div class="miss"><b>{{ miss }}</b>пропущено</div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dc { container-type: inline-size; }
.dc-tabs { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px 20px; margin-bottom: 12px; } .dc-tabs span { display: inline-flex; flex-wrap: wrap; gap: 8px; }
.dc-body { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); gap: 18px; padding: 14px; border: 1px solid var(--f-line); border-radius: 16px; background: var(--f-surface); box-shadow: var(--f-shadow); }
.dc-pic { position: relative; align-self: start; } .dc-pic canvas { display: block; width: 100%; height: auto; aspect-ratio: 1; border-radius: 10px; background: #000; }
.dc-pic b, .dc-pic strong { position: absolute; left: 8px; padding: 2px 9px; border-radius: 6px; color: #fff; font-size: 13px; font-weight: 600; }
.dc-pic b { bottom: 8px; background: rgba(0, 0, 0, .66); font-family: var(--vp-font-family-mono); } .dc-pic strong { top: 8px; } .dc-pic .ok { background: #12734a; } .dc-pic .bad { background: #a81f6c; }
.dc-halo { paint-order: stroke; stroke: var(--f-surface); stroke-width: 6px; }
.dc-wait { position: absolute; inset: 0; display: grid; place-items: center; color: #cfcfe0; font-size: 14px; }
.dc-ctl { display: flex; align-items: center; gap: 14px; margin-top: 6px; } .dc-ctl .sf-btn { min-width: 118px; } .dc-ctl input { flex: 1; min-width: 0; height: 40px; accent-color: var(--f-train); }
.dc-out { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 6px; }
.dc-out div { padding: 7px 12px; border: 1px solid var(--f-line); border-left: 4px solid var(--f-out); border-radius: 12px; font-size: 14px; line-height: 1.35; color: var(--f-text-2); }
.dc-out .bad { border-left-color: var(--f-pink); } .dc-out .miss { border-left-color: var(--f-unc); } .dc-out b { display: block; font-size: 21px; white-space: nowrap; color: var(--f-text); font-variant-numeric: tabular-nums; }
@container (max-width: 760px) { .dc-body .dg text { font-size: 18px; } .dc-ctl .sf-btn { min-width: 104px; } .dc-out div { padding: 6px 8px; font-size: 13px; } .dc-out b { font-size: 18px; } }
@media (max-width: 640px) { .dc-body { grid-template-columns: 1fr; padding: 10px; } .dc-body .dg text { font-size: 16px; } .dc-out div { padding: 6px 8px; font-size: 13px; } }
</style>
