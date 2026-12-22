<script setup lang="ts">
/* Лекція 02: лінія сканування на кадрі УЗД-відео та її історія в часі (M-режим).
   Дані: tools/figs/02_mod_assets.py; відео — Zenodo 17655183, CC BY 4.0. */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { withBase } from 'vitepress'
import data from '../../data/lec02_mmode.json'

type Clip = { src: string; n: number; cols: number; w: number; fps: number; deg: number }
const clips = [data.head, data.probe] as Clip[]
const names = ['Відео 1', 'Відео 2']
const rates = [1, 2, 4, 8]
const H = 200, R0 = 135 / 512, R1 = 560 / 512

const which = ref(0), deg = ref(clips[0].deg), k = ref(0), skip = ref(1), playing = ref(false), ready = ref(false), failed = ref(false)
const clip = computed(() => clips[which.value])
const frame = ref<HTMLCanvasElement | null>(null), hist = ref<HTMLCanvasElement | null>(null)
const gray: Record<string, Uint8Array> = {}
const images: Record<string, HTMLImageElement> = {}
let timer: ReturnType<typeof setInterval> | undefined

const at = (r: number) => {
  const a = deg.value * Math.PI / 180
  return [data.apex[0] + r * Math.sin(a), data.apex[1] + r * Math.cos(a)]
}
const p0 = computed(() => at(R0)), p1 = computed(() => at(R1))
const shown = computed(() => Math.floor(k.value / skip.value) * skip.value)
const cursor = computed(() => 100 * (shown.value + 0.5) / clip.value.n)
const uk = (v: number, d = 1) => v.toFixed(d).replace('.', ',').replace('-', '−')

function drawFrame() {
  const c = clip.value, im = images[c.src], ctx = frame.value?.getContext('2d')
  if (!ctx || !gray[c.src]) return
  ctx.drawImage(im, (shown.value % c.cols) * c.w, Math.floor(shown.value / c.cols) * c.w, c.w, c.w, 0, 0, c.w, c.w)
}
function drawHist() {
  const c = clip.value, g = gray[c.src], ctx = hist.value?.getContext('2d')
  if (!ctx || !g) return
  const out = ctx.createImageData(c.n, H), W = c.w * c.cols
  for (let i = 0; i < c.n; i++) {
    const s = Math.floor(i / skip.value) * skip.value, ox = (s % c.cols) * c.w, oy = Math.floor(s / c.cols) * c.w
    for (let j = 0; j < H; j++) {
      const [u, v] = at(R0 + (R1 - R0) * j / (H - 1))
      const x = u * c.w - 0.5, y = v * c.w - 0.5, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0
      let val = 0
      if (x0 >= 0 && y0 >= 0 && x0 < c.w - 1 && y0 < c.w - 1) {
        const q = (oy + y0) * W + ox + x0
        val = (g[q] * (1 - fx) + g[q + 1] * fx) * (1 - fy) + (g[q + W] * (1 - fx) + g[q + W + 1] * fx) * fy
      }
      const o = 4 * (j * c.n + i)
      out.data[o] = out.data[o + 1] = out.data[o + 2] = val; out.data[o + 3] = 255
    }
  }
  ctx.putImageData(out, 0, 0)
}
function draw() { drawFrame(); drawHist() }
function load() {
  const c = clip.value
  ready.value = !!gray[c.src]; failed.value = false
  if (ready.value) { draw(); return }
  if (images[c.src]) return
  const im = images[c.src] = new Image()
  im.onload = () => {
    const cv = document.createElement('canvas')
    cv.width = im.naturalWidth; cv.height = im.naturalHeight
    const ctx = cv.getContext('2d', { willReadFrequently: true })!
    ctx.drawImage(im, 0, 0)
    const px = ctx.getImageData(0, 0, cv.width, cv.height).data, g = new Uint8Array(cv.width * cv.height)
    for (let i = 0; i < g.length; i++) g[i] = px[4 * i]
    gray[c.src] = g
    if (clip.value.src === c.src) { ready.value = true; draw() }
  }
  im.onerror = () => { delete images[c.src]; if (clip.value.src === c.src) failed.value = true }
  im.src = withBase(c.src)
}
function stop() { clearInterval(timer); playing.value = false }
function play() {
  if (playing.value) return stop()
  if (k.value >= clip.value.n - 1) k.value = 0
  playing.value = true
  timer = setInterval(() => { if (k.value >= clip.value.n - 1) stop(); else k.value++ }, 1000 / clip.value.fps)
}
function choose(i: number) { stop(); which.value = i; k.value = 0; deg.value = clips[i].deg; load() }
watch(shown, drawFrame)
watch([deg, skip], draw)
onMounted(load)
onBeforeUnmount(stop)
</script>

<template>
  <div class="uk-sf mm">
    <div class="mm-top">
      <div class="mm-tabs" role="group" aria-label="Відео">
        <button v-for="(t, i) in names" :key="t" type="button" class="sf-btn" :class="{ primary: i === which }" :aria-pressed="i === which" @click="choose(i)">{{ t }}</button>
      </div>
      <div class="mm-tabs" role="group" aria-label="Кадрів за секунду">
        <span>кадрів за секунду:</span>
        <button v-for="r in rates" :key="r" type="button" class="sf-btn mm-r" :class="{ primary: r === skip }" :aria-pressed="r === skip" @click="skip = r">{{ clip.fps / r }}</button>
      </div>
    </div>
    <div class="mm-body">
      <div class="mm-pic">
        <canvas ref="frame" :width="clip.w" :height="clip.w" role="img" :aria-label="`Кадр ${shown + 1} з ${clip.n}`" />
        <svg viewBox="0 0 1 1" aria-hidden="true"><line :x1="p0[0]" :y1="p0[1]" :x2="p1[0]" :y2="p1[1]" /></svg>
        <span v-if="!ready" class="mm-wait">{{ failed ? 'Відео не завантажилося' : 'Завантаження…' }}</span>
        <b class="mm-n">кадр {{ shown + 1 }} / {{ clip.n }}</b>
      </div>
      <div class="mm-side">
        <div class="mm-hist">
          <canvas ref="hist" :width="clip.n" :height="H" role="img" :aria-label="`Історія лінії під кутом ${uk(deg)}°: час зліва направо, глибина згори вниз`" />
          <i :style="{ left: cursor + '%' }" />
        </div>
        <div class="mm-axis"><span>0 с</span><span>час →</span><span>{{ uk(clip.n / clip.fps) }} с</span></div>
      </div>
    </div>
    <div class="mm-ctl">
      <button type="button" class="sf-btn primary" @click="play">{{ playing ? 'Пауза' : 'Увімкнути' }}</button>
      <label>час <input v-model.number="k" type="range" min="0" :max="clip.n - 1" step="1" aria-label="Номер кадру" @input="stop" /></label>
      <label>лінія, {{ uk(deg) }}° <input v-model.number="deg" type="range" min="-20" max="20" step="0.5" aria-label="Кут лінії сканування" /></label>
    </div>
  </div>
</template>

<style scoped>
.mm-top { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px 16px; margin-bottom: 12px; }
.mm-tabs { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 15px; color: var(--f-text-2); } .mm-r { min-width: 46px; padding: 0 10px; }
.mm-body { display: grid; grid-template-columns: minmax(0, 300px) minmax(0, 1fr); gap: 16px; padding: 14px; border: 1px solid var(--f-line); border-radius: 16px; background: var(--f-surface); box-shadow: var(--f-shadow); }
.mm-pic { position: relative; align-self: start; }
.mm-pic canvas { display: block; width: 100%; height: auto; aspect-ratio: 1; border-radius: 10px; background: #000; }
.mm-pic svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.mm-pic line { stroke: #f2a93b; stroke-width: .009; }
.mm-n { position: absolute; left: 8px; bottom: 8px; padding: 2px 8px; border-radius: 6px; background: rgba(0, 0, 0, .65); color: #fff; font: 600 13px var(--vp-font-family-mono); }
.mm-wait { position: absolute; inset: 0; display: grid; place-items: center; color: #cfcfe0; font-size: 14px; }
.mm-side { display: flex; flex-direction: column; }
.mm-hist { position: relative; flex: 1; min-height: 180px; }
.mm-hist canvas { position: absolute; inset: 0; width: 100%; height: 100%; border-radius: 10px; background: #000; image-rendering: pixelated; }
.mm-hist i { position: absolute; top: 0; bottom: 0; width: 2px; background: #f2a93b; }
.mm-axis { display: flex; justify-content: space-between; margin-top: 4px; font-size: 13.5px; color: var(--f-text-2); }
.mm-ctl { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 18px; margin-top: 12px; font-size: 15px; color: var(--f-text-2); }
.mm-ctl .sf-btn { min-width: 118px; }
.mm-ctl label { display: flex; flex: 1 1 200px; align-items: center; gap: 10px; white-space: nowrap; font-variant-numeric: tabular-nums; }
.mm-ctl input { flex: 1; min-width: 0; height: 40px; accent-color: var(--f-train); }
@media (max-width: 640px) { .mm-body { grid-template-columns: 1fr; padding: 10px; } .mm-ctl label { flex-basis: 100%; } }
</style>
