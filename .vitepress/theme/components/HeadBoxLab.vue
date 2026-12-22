<script setup lang="ts">
/* Лекція 09: рамка голови плода на УЗД-відео — нова рамка кожного кадру або суміш із попередньою.
   Дані: tools/figs/09_mod_assets.py (рамка навколо маски моделі ckpt/us_unet.pt). Відео: Zenodo 17655183, CC BY 4.0. */
import { withBase } from 'vitepress'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import data from '../../data/lec09_boxes.json'

type Box = [number, number, number, number]
type Clip = { src: string; n: number; cols: number; w: number; title: string; box: (Box | null)[]; ref: { t: number; b: Box }[] }
const clips = data.clips as unknown as Clip[]
const which = ref(0), k = ref(0), a = ref(3), playing = ref(false), ready = ref(false), failed = ref(false)
const clip = computed(() => clips[which.value])
const cv = ref<HTMLCanvasElement | null>(null)
const images: Record<string, HTMLImageElement> = {}
let timer: ReturnType<typeof setInterval> | undefined

function mix(w: number) {
  let last: Box | null = null
  return clip.value.box.map((b) => (last = !b ? last : !last ? b : (b.map((v, i) => w * v + (1 - w) * (last as Box)[i]) as Box)))
}
const track = computed(() => mix(a.value / 10))
function iou(p: Box | null, q: Box) {
  if (!p) return 0
  const w = Math.max(0, Math.min(p[2], q[2]) - Math.max(p[0], q[0])), h = Math.max(0, Math.min(p[3], q[3]) - Math.max(p[1], q[1]))
  return (w * h) / ((p[2] - p[0]) * (p[3] - p[1]) + (q[2] - q[0]) * (q[3] - q[1]) - w * h)
}
function shake(t: (Box | null)[]) {
  const d = t.slice(1).flatMap((b, i) => (b && t[i] ? [b.reduce((s, v, j) => s + Math.abs(v - (t[i] as Box)[j]), 0) / 4] : []))
  return d.reduce((s, v) => s + v, 0) / d.length
}
const mean = (t: (Box | null)[]) => clip.value.ref.reduce((s, r) => s + iou(t[r.t], r.b), 0) / clip.value.ref.length
const lost = computed(() => clip.value.box.filter((b) => !b).length)
const truth = computed(() => clip.value.ref.find((r) => r.t === k.value))
const f1 = (v: number, d = 1) => v.toFixed(d).replace('.', ',')
const right = (t: (Box | null)[]) => t.map((b) => (b ? b[2] : null))
const range = computed(() => { const v = [...right(clip.value.box).filter((x): x is number => x !== null), ...clip.value.ref.map((r) => r.b[2])]; return [Math.min(...v) - 4, Math.max(...v) + 4] })
const X = (i: number) => 14 + (i / (clip.value.n - 1)) * 414
const Y = (v: number) => 138 - ((v - range.value[0]) / (range.value[1] - range.value[0])) * 122
const curve = (t: (Box | null)[]) => { let pen = 'M'; return right(t).map((v, i) => { if (v === null) { pen = 'M'; return '' } const s = `${pen}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`; pen = 'L'; return s }).join('') }
const rect = (b: Box) => ({ x: b[0], y: b[1], width: b[2] - b[0], height: b[3] - b[1] })

function draw() {
  const c = clip.value, im = images[c.src], ctx = cv.value?.getContext('2d')
  if (!ctx || !im?.complete || !im.naturalWidth) return
  ctx.drawImage(im, (k.value % c.cols) * c.w, Math.floor(k.value / c.cols) * c.w, c.w, c.w, 0, 0, c.w, c.w)
}
function load() {
  const src = clip.value.src
  ready.value = !!images[src]?.naturalWidth; failed.value = false
  if (images[src]) { draw(); return }
  const im = images[src] = new Image()
  im.onload = () => { if (clip.value.src === src) { ready.value = true; draw() } }
  im.onerror = () => { delete images[src]; if (clip.value.src === src) failed.value = true }
  im.src = withBase(src)
}
function stop() { clearInterval(timer); playing.value = false }
function play() {
  if (playing.value) return stop()
  if (k.value >= clip.value.n - 1) k.value = 0
  playing.value = true
  timer = setInterval(() => { if (k.value >= clip.value.n - 1) stop(); else k.value++ }, 125)
}
function choose(i: number) { stop(); which.value = i; k.value = 0; load() }
watch(k, draw)
onMounted(load)
onBeforeUnmount(stop)
</script>

<template>
  <div class="uk-sf hb">
    <div class="hb-row">
      <div class="hb-tabs" role="group" aria-label="Відео">
        <button v-for="(c, i) in clips" :key="c.src" type="button" class="sf-btn" :class="{ primary: i === which }" :aria-pressed="i === which" @click="choose(i)">{{ c.title }}</button>
      </div>
      <label class="hb-mix">частка нової рамки <b>{{ f1(a / 10) }}</b>
        <input v-model.number="a" type="range" min="1" max="10" step="1" aria-label="Частка нової рамки у суміші з попередньою">
      </label>
    </div>
    <div class="hb-body">
      <div class="hb-pic">
        <canvas ref="cv" :width="clip.w" :height="clip.w" role="img" :aria-label="`Кадр ${k + 1} з ${clip.n}`" />
        <svg viewBox="0 0 256 256" aria-hidden="true">
          <rect v-if="truth" v-bind="rect(truth.b)" class="r" />
          <rect v-if="track[k]" v-bind="rect(track[k] as Box)" class="h" :class="{ hold: !clip.box[k], raw: a === 10 }" />
        </svg>
        <span v-if="!ready" class="hb-wait">{{ failed ? 'Відео не завантажилося' : 'Завантаження…' }}</span>
        <b class="hb-n">кадр {{ k + 1 }} / {{ clip.n }}</b>
      </div>
      <div class="hb-side">
        <svg class="dg narrow" viewBox="0 0 440 176" role="img" aria-label="Правий край рамки на кожному кадрі">
          <line x1="14" x2="428" y1="140" y2="140" class="ln thin" />
          <path :d="curve(clip.box)" class="ln enc" /><path v-if="a < 10" :d="curve(track)" class="ln unc fat" />
          <circle v-for="r in clip.ref" :key="r.t" :cx="X(r.t)" :cy="Y(r.b[2])" r="5.5" class="fill-out" />
          <line :x1="X(k)" :x2="X(k)" y1="10" y2="140" class="ln train" />
          <text x="14" y="166" class="sm">правий край рамки: синє — модель, жовте — суміш, зелене — лікар</text>
        </svg>
        <div class="hb-ctl">
          <button type="button" class="sf-btn primary" @click="play">{{ playing ? 'Пауза' : 'Увімкнути' }}</button>
          <input v-model.number="k" type="range" min="0" :max="clip.n - 1" step="1" aria-label="Номер кадру" @input="stop">
        </div>
        <div class="hb-out" aria-live="off">
          <div class="j"><span>тремтіння сторони</span><b>{{ f1(shake(track), 2) }} px</b>за кадр, без суміші {{ f1(shake(clip.box), 2) }}</div>
          <div class="d"><span>IoU з лікарем</span><b>{{ f1(mean(track), 3) }}</b>без суміші {{ f1(mean(clip.box), 3) }}, кадрів {{ clip.ref.length }}</div>
          <div class="t"><span>кадрів без рамки</span><b>{{ lost }}</b>{{ lost ? 'там тримаємо попередню' : 'рамка є на кожному' }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.hb-row { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px 18px; margin-bottom: 12px; }
.hb-tabs { display: flex; flex-wrap: wrap; gap: 8px; }
.hb-mix { display: flex; align-items: center; gap: 10px; font-size: 14.5px; color: var(--f-text-2); } .hb-mix b { min-width: 28px; color: var(--f-text); font-variant-numeric: tabular-nums; }
.hb-mix input { width: 150px; height: 40px; accent-color: var(--f-unc); }
.hb-body { display: grid; grid-template-columns: minmax(200px, max(320px, 36%)) minmax(0, 1fr); gap: 18px; padding: 14px; border: 1px solid var(--f-line); border-radius: 16px; background: var(--f-surface); box-shadow: var(--f-shadow); }
.hb-pic { position: relative; align-self: start; }
.hb-pic canvas { display: block; width: 100%; height: auto; aspect-ratio: 1; border-radius: 10px; background: #000; }
.hb-pic svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.hb-pic rect { fill: none; stroke-width: 2; } .hb-pic .h { stroke: #ffb300; } .hb-pic .raw { stroke: #58a3f2; } .hb-pic .hold { stroke-dasharray: 3 4; } .hb-pic .r { stroke: #35c069; stroke-dasharray: 6 4; }
.hb-n { position: absolute; left: 8px; bottom: 8px; padding: 2px 8px; border-radius: 6px; background: rgba(0, 0, 0, .65); color: #fff; font: 600 13px var(--vp-font-family-mono); }
.hb-wait { position: absolute; inset: 0; display: grid; place-items: center; color: #cfcfe0; font-size: 14px; }
.hb-ctl { display: flex; align-items: center; gap: 14px; margin-top: 8px; } .hb-ctl .sf-btn { min-width: 118px; }
.hb-ctl input { flex: 1; min-width: 0; height: 40px; accent-color: var(--f-train); }
.hb-out { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 8px; }
.hb-out div { padding: 8px 12px; border: 1px solid var(--f-line); border-left-width: 4px; border-radius: 12px; font-size: 13.5px; line-height: 1.35; color: var(--f-text-2); }
.hb-out span { display: block; font-size: 12.5px; } .hb-out b { display: block; font-size: 20px; color: var(--f-text); font-variant-numeric: tabular-nums; }
.hb-out .j { border-left-color: var(--f-pink); } .hb-out .d { border-left-color: var(--f-out); } .hb-out .t { border-left-color: var(--f-unc); }
@media (max-width: 640px) { .hb-body { grid-template-columns: 1fr; padding: 10px; } .hb-out { grid-template-columns: 1fr; } .hb-out b, .hb-out span { display: inline; margin-right: 8px; } .hb .dg text { font-size: 15px; } }
</style>
