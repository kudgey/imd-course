<script setup lang="ts">
/* Лекція 10: контур голови плода й лобкового симфізу на УЗД-відео — покадрово або зі згладжуванням у часі.
   Дані: tools/figs/10_mod_assets.py (модель ckpt/us_unet.pt). Відео: Zenodo 17655183, CC BY 4.0. */
import { withBase } from 'vitepress'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import data from '../../data/lec10_cine.json'

type Win = { h: string[]; s: string[]; a: (number | null)[]; jump: number; top: number; dice: number }
type Clip = { src: string; n: number; cols: number; w: number; fps: number; title: string; ref: { t: number; h: string; a: number }; win: Record<string, Win> }
const clips = data.clips as unknown as Clip[]
const sizes = data.windows as number[]
const which = ref(0), k = ref(0), wi = ref(0), playing = ref(false), ready = ref(false), failed = ref(false)
const clip = computed(() => clips[which.value])
const now = computed(() => clip.value.win[String(sizes[wi.value])])
const raw = computed(() => clip.value.win['1'])
const cv = ref<HTMLCanvasElement | null>(null)
const images: Record<string, HTMLImageElement> = {}
let timer: ReturnType<typeof setInterval> | undefined

const range = computed(() => {
  const v = raw.value.a.filter((x): x is number => x !== null).concat(clip.value.ref.a)
  const lo = Math.floor((Math.min(...v) - 3) / 10) * 10, hi = Math.ceil((Math.max(...v) + 3) / 10) * 10
  return [lo, Math.max(hi, lo + 20)]
})
const X = (i: number) => 40 + (i / (clip.value.n - 1)) * 388
const Y = (v: number) => 138 - ((v - range.value[0]) / (range.value[1] - range.value[0])) * 124
const ticks = computed(() => { const [lo, hi] = range.value, st = hi - lo > 60 ? 20 : 10; return Array.from({ length: Math.floor((hi - lo) / st) + 1 }, (_, i) => lo + i * st) })
const curve = (a: (number | null)[]) => { let pen = 'M'; return a.map((v, i) => { if (v === null) { pen = 'M'; return '' } const s = `${pen}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`; pen = 'L'; return s }).join('') }
const f1 = (v: number | null, d = 1) => (v === null ? '—' : v.toFixed(d).replace('.', ',').replace('-', '−'))
const late = computed(() => (sizes[wi.value] - 1) / 2)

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
  timer = setInterval(() => { if (k.value >= clip.value.n - 1) stop(); else k.value++ }, 1000 / clip.value.fps)
}
function choose(i: number) { stop(); which.value = i; k.value = 0; load() }
watch(k, draw)
onMounted(load)
onBeforeUnmount(stop)
</script>

<template>
  <div class="uk-sf uc">
    <div class="uc-row">
      <div class="uc-tabs" role="group" aria-label="Відео">
        <button v-for="(c, i) in clips" :key="c.src" type="button" class="sf-btn" :class="{ primary: i === which }" :aria-pressed="i === which" @click="choose(i)">{{ c.title }}</button>
      </div>
      <div class="uc-tabs" role="group" aria-label="Скільки кадрів усереднювати">
        <span>усереднити кадрів:</span>
        <button v-for="(w, i) in sizes" :key="w" type="button" class="sf-btn w" :class="{ primary: i === wi }" :aria-pressed="i === wi" @click="wi = i">{{ w }}</button>
      </div>
    </div>
    <div class="uc-body">
      <div class="uc-pic">
        <canvas ref="cv" :width="clip.w" :height="clip.w" role="img" :aria-label="`Кадр ${k + 1} з ${clip.n}`" />
        <svg viewBox="0 0 512 512" aria-hidden="true">
          <path v-if="k === clip.ref.t" :d="clip.ref.h" class="r" />
          <path :d="now.h[k]" class="h" /><path :d="now.s[k]" class="s" />
        </svg>
        <span v-if="!ready" class="uc-wait">{{ failed ? 'Відео не завантажилося' : 'Завантаження…' }}</span>
        <b class="uc-n">кадр {{ k + 1 }} / {{ clip.n }}</b>
      </div>
      <div class="uc-side">
        <svg class="dg narrow" viewBox="0 0 440 176" role="img" :aria-label="`Кут на кадрі ${k + 1}: ${f1(now.a[k])} градусів`">
          <g v-for="t in ticks" :key="t"><line x1="40" x2="428" :y1="Y(t)" :y2="Y(t)" class="ln thin" /><text x="34" :y="Y(t) + 5" class="sm r">{{ t }}°</text></g>
          <path :d="curve(raw.a)" class="ln frozen" /><path v-if="wi" :d="curve(now.a)" class="ln enc fat" />
          <circle :cx="X(clip.ref.t)" :cy="Y(clip.ref.a)" r="6" class="fill-out" />
          <line :x1="X(k)" :x2="X(k)" y1="10" y2="140" class="ln train" /><circle v-if="now.a[k] !== null" :cx="X(k)" :cy="Y(now.a[k] as number)" r="5.5" class="fill-train" />
          <text x="40" y="166" class="sm">кут на кожному кадрі: сіре — покадрово, зелена точка — лікар</text>
        </svg>
        <div class="uc-ctl">
          <button type="button" class="sf-btn primary" @click="play">{{ playing ? 'Пауза' : 'Увімкнути' }}</button>
          <input v-model.number="k" type="range" min="0" :max="clip.n - 1" step="1" aria-label="Номер кадру" @input="stop" />
        </div>
        <div class="uc-out" aria-live="off">
          <div class="j"><span>стрибок між сусідніми кадрами</span><b>{{ f1(now.jump) }}°</b>найбільший {{ f1(now.top) }}°</div>
          <div class="d"><span>Dice голови</span><b>{{ f1(now.dice, 3) }}</b>на кадрі {{ clip.ref.t + 1 }}, де є еталон</div>
          <div class="t"><span>запізнення</span><b>{{ late }}</b>{{ late ? `${late === 1 ? 'кадр' : 'кадри'} наперед, ${Math.round((late / 24) * 1000)} мс` : 'кадрів, відповідь одразу' }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.uc-row { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px 18px; margin-bottom: 12px; }
.uc-tabs { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; } .uc-tabs span { font-size: 14.5px; color: var(--f-text-2); }
.uc-tabs .w { min-width: 44px; padding: 0 10px; }
.uc-body { display: grid; grid-template-columns: minmax(200px, max(320px, 36%)) minmax(0, 1fr); gap: 18px; padding: 14px; border: 1px solid var(--f-line); border-radius: 16px; background: var(--f-surface); box-shadow: var(--f-shadow); }
.uc-pic { position: relative; align-self: start; }
.uc-pic canvas { display: block; width: 100%; height: auto; aspect-ratio: 1; border-radius: 10px; background: #000; }
.uc-pic svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.uc-pic path { fill: none; stroke-width: 3.4; stroke-linejoin: round; } .uc-pic .h { stroke: #58a3f2; } .uc-pic .s { stroke: #e5aa3a; } .uc-pic .r { stroke: #35c069; stroke-dasharray: 8 6; }
.uc-n { position: absolute; left: 8px; bottom: 8px; padding: 2px 8px; border-radius: 6px; background: rgba(0, 0, 0, .65); color: #fff; font: 600 13px var(--vp-font-family-mono); }
.uc-wait { position: absolute; inset: 0; display: grid; place-items: center; color: #cfcfe0; font-size: 14px; }
.uc-ctl { display: flex; align-items: center; gap: 14px; margin-top: 8px; } .uc-ctl .sf-btn { min-width: 118px; }
.uc-ctl input { flex: 1; min-width: 0; height: 40px; accent-color: var(--f-train); }
.uc-out { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 8px; }
.uc-out div { padding: 8px 12px; border: 1px solid var(--f-line); border-left-width: 4px; border-radius: 12px; font-size: 13.5px; line-height: 1.35; color: var(--f-text-2); }
.uc-out span { display: block; font-size: 12.5px; } .uc-out b { display: block; font-size: 20px; color: var(--f-text); font-variant-numeric: tabular-nums; }
.uc-out .j { border-left-color: var(--f-pink); } .uc-out .d { border-left-color: var(--f-out); } .uc-out .t { border-left-color: var(--f-unc); }
@media (max-width: 640px) { .uc-body { grid-template-columns: 1fr; padding: 10px; } .uc-out { grid-template-columns: 1fr; } .uc-out b, .uc-out span { display: inline; margin-right: 8px; } .uc .dg text { font-size: 15px; } }
</style>
