<script setup lang="ts">
/* Програвач короткого медичного відео: кадри — у спрайті, під ними — ймовірність моделі
   для кожного кадру і розмітка фахівця. Дані готує tools/figs/NN_mod_assets.py. */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

type Clip = { src: string; n: number; cols: number; rows: number; w: number; fps: number; p: number[]; y: number[]; title: string; yes: string; no: string }
const props = defineProps<{ clips: Clip[] }>()

const which = ref(0), k = ref(0), playing = ref(false), ready = ref(false), failed = ref(false)
const clip = computed(() => props.clips[which.value])
const cv = ref<HTMLCanvasElement | null>(null)
const images: Record<string, HTMLImageElement> = {}
const X = (i: number) => 12 + (i / (clip.value.n - 1)) * 416
const Y = (v: number) => 118 - v * 100
const path = computed(() => clip.value.p.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(''))
const cell = computed(() => 416 / (clip.value.n - 1))
const says = computed(() => clip.value.p[k.value] >= 0.5)
const truth = computed(() => clip.value.y[k.value] === 1)
const right = computed(() => clip.value.p.filter((v, i) => (v >= 0.5) === (clip.value.y[i] === 1)).length)
const f2 = (v: number) => v.toFixed(2).replace('.', ',')
let timer: ReturnType<typeof setInterval> | undefined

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
  im.src = src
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
  <div class="uk-sf cine">
    <div class="cine-tabs" role="group" aria-label="Відео">
      <button v-for="(c, i) in clips" :key="c.src" type="button" class="sf-btn" :class="{ primary: i === which }" :aria-pressed="i === which" @click="choose(i)">{{ c.title }}</button>
    </div>
    <div class="cine-body">
      <div class="cine-pic">
        <canvas ref="cv" :width="clip.w" :height="clip.w" role="img" :aria-label="`Кадр ${k + 1} з ${clip.n}`" />
        <span v-if="!ready" class="cine-wait">{{ failed ? 'Відео не завантажилося' : 'Завантаження…' }}</span>
        <b class="cine-n">кадр {{ k + 1 }} / {{ clip.n }}</b>
      </div>
      <div class="cine-side">
        <svg class="dg narrow" viewBox="0 0 440 172" role="img" :aria-label="`Імовірність моделі на кадрі ${k + 1}: ${f2(clip.p[k])}`">
          <line x1="12" x2="428" :y1="Y(.5)" :y2="Y(.5)" class="ln dash thin" /><text x="428" :y="Y(.5) - 5" class="sm r">поріг 0,5</text>
          <path :d="path" class="ln enc fat" />
          <rect v-for="(v, i) in clip.y" :key="i" :x="X(i) - cell / 2" y="130" :width="cell + .3" height="14" :class="v ? 'fill-out' : 'fill-frozen'" :opacity="v ? .85 : .3" />
          <line :x1="X(k)" :x2="X(k)" y1="10" y2="148" class="ln train fat" /><circle :cx="X(k)" :cy="Y(clip.p[k])" r="6" class="fill-train" />
          <text x="12" y="166" class="sm">зелене — кадри, які фахівці позначили як «{{ clip.yes }}»</text>
        </svg>
        <div class="cine-ctl">
          <button type="button" class="sf-btn primary" @click="play">{{ playing ? 'Пауза' : 'Увімкнути' }}</button>
          <input v-model.number="k" type="range" min="0" :max="clip.n - 1" step="1" aria-label="Номер кадру" @input="stop" />
        </div>
        <div class="cine-out" aria-live="off">
          <div><span>модель</span><b>{{ f2(clip.p[k]) }}</b>{{ says ? clip.yes : clip.no }}</div>
          <div><span>розмітка</span><b>{{ truth ? 'так' : 'ні' }}</b>{{ truth ? clip.yes : clip.no }}</div>
          <div :class="says === truth ? 'ok' : 'bad'"><span>цей кадр</span><b>{{ says === truth ? 'збіг' : 'помилка' }}</b>за все відео {{ right }} з {{ clip.n }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cine-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
.cine-body { display: grid; grid-template-columns: minmax(200px, 300px) minmax(0, 1fr); gap: 18px; padding: 14px; border: 1px solid var(--f-line); border-radius: 16px; background: var(--f-surface); box-shadow: var(--f-shadow); }
.cine-pic { position: relative; align-self: start; }
.cine-pic canvas { display: block; width: 100%; height: auto; aspect-ratio: 1; border-radius: 10px; background: #000; }
.cine-n { position: absolute; left: 8px; bottom: 8px; padding: 2px 8px; border-radius: 6px; background: rgba(0, 0, 0, .65); color: #fff; font: 600 13px var(--vp-font-family-mono); }
.cine-wait { position: absolute; inset: 0; display: grid; place-items: center; color: #cfcfe0; font-size: 14px; }
.cine-ctl { display: flex; align-items: center; gap: 14px; margin-top: 8px; }
.cine-ctl .sf-btn { min-width: 118px; }
.cine-ctl input { flex: 1; min-width: 0; height: 40px; accent-color: var(--f-train); }
.cine-out { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 8px; }
.cine-out div { padding: 8px 12px; border: 1px solid var(--f-line); border-left-width: 4px; border-radius: 12px; font-size: 14px; line-height: 1.35; color: var(--f-text-2); }
.cine-out span { display: block; font-size: 12.5px; }
.cine-out b { display: block; font-size: 20px; color: var(--f-text); font-variant-numeric: tabular-nums; }
.cine-out .ok { border-left-color: var(--f-out); } .cine-out .bad { border-left-color: var(--f-pink); }
@media (max-width: 640px) { .cine-body { grid-template-columns: 1fr; padding: 10px; } .cine-out { grid-template-columns: 1fr; } .cine-out b, .cine-out span { display: inline; margin-right: 8px; } .cine .dg text { font-size: 15px; } }
</style>
