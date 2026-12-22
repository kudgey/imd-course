<script setup lang="ts">
/* Лекція 11: контур голови плода на УЗД-відео лишають на місці або несуть за рухом; лікар перемальовує його
   кожні n кадрів. Дані: tools/figs/11_mod_assets.py (Zenodo 17655183, CC BY 4.0). */
import { withBase } from 'vitepress'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import data from '../../data/lec11_track.json'

type Clip = { src: string; n: number; cols: number; w: number; step: number; hand: number[][]; line: Record<string, number[][]>; dice: Record<string, number[]> }
const clips = [data.a, data.b] as unknown as Clip[]
const which = ref(0), k = ref(0), carry = ref(0), every = ref(0), playing = ref(false), ready = ref(false), failed = ref(false)
const cv = ref<HTMLCanvasElement | null>(null)
const images: Record<string, HTMLImageElement> = {}
const clip = computed(() => clips[which.value])
const fr = computed(() => k.value * clip.value.step)
const LAST = 70
const refOf = (j: number, n: number) => (n && j ? Math.floor((j - 1) / n) * n : 0)
const from = computed(() => refOf(fr.value, every.value))
const path = (p: number[]) => { let d = ''; for (let i = 0; i < p.length; i += 2) d += `${i ? 'L' : 'M'}${p[i]} ${p[i + 1]}`; return d + 'Z' }
const mine = computed(() => path(carry.value ? clip.value.line[from.value / 10][(fr.value - from.value) / clip.value.step] : clip.value.hand[from.value / 10]))
const truth = computed(() => (fr.value % 10 === 0 ? path(clip.value.hand[fr.value / 10]) : ''))
const run = (way: number) => [1, 2, 3, 4, 5, 6, 7].map(q => clip.value.dice[`${refOf(q * 10, every.value) / 10}-${q}`][way])
const dice = computed(() => [run(0), run(1)])
const now = computed(() => dice.value[carry.value])
const worst = computed(() => Math.min(...now.value))
const drawn = computed(() => (every.value ? Math.ceil(LAST / every.value) : 1))
const f = (v: number) => v.toFixed(3).replace('.', ',')
const X = (j: number) => 40 + j / LAST * 386, Y = (v: number) => 162 - (v - 0.4) / 0.6 * 134
const marks = computed(() => (every.value ? Array.from({ length: drawn.value }, (_, i) => i * every.value) : [0]))
let timer: ReturnType<typeof setInterval> | undefined

function draw() {
  const c = clip.value, im = images[c.src], x = cv.value?.getContext('2d')
  if (x && im?.complete && im.naturalWidth) x.drawImage(im, (k.value % c.cols) * c.w, Math.floor(k.value / c.cols) * c.w, c.w, c.w, 0, 0, c.w, c.w)
}
function load() {
  const src = withBase(clip.value.src), key = clip.value.src
  ready.value = !!images[key]?.naturalWidth; failed.value = false
  if (images[key]) return draw()
  const im = images[key] = new Image()
  im.onload = () => { if (clip.value.src === key) { ready.value = true; draw() } }
  im.onerror = () => { delete images[key]; if (clip.value.src === key) failed.value = true }
  im.src = src
}
function stop() { clearInterval(timer); playing.value = false }
function play() {
  if (playing.value) return stop()
  if (k.value >= clip.value.n - 1) k.value = 0
  playing.value = true
  timer = setInterval(() => { if (k.value >= clip.value.n - 1) stop(); else k.value++ }, 1000 / 12)
}
function choose(i: number) { stop(); which.value = i; k.value = 0; load() }
watch(k, draw)
onMounted(load)
onBeforeUnmount(stop)
</script>

<template>
  <div class="uk-sf ut">
    <div class="ut-tabs">
      <span role="group" aria-label="Відео"><button v-for="i in 2" :key="i" type="button" class="sf-btn" :class="{ primary: which === i - 1 }" :aria-pressed="which === i - 1" @click="choose(i - 1)">Відео {{ i }}</button></span>
      <span role="group" aria-label="Що робити з контуром"><button v-for="(t, i) in ['лишити на місці', 'нести за рухом']" :key="t" type="button" class="sf-btn" :class="{ primary: carry === i }" :aria-pressed="carry === i" @click="carry = i">{{ t }}</button></span>
    </div>
    <div class="ut-body">
      <div class="ut-pic">
        <canvas ref="cv" :width="clip.w" :height="clip.w" role="img" :aria-label="`Кадр ${fr} з ${LAST}`" />
        <svg viewBox="0 0 512 512" aria-hidden="true"><path v-if="truth" :d="truth" class="hand" /><path :d="mine" :class="carry ? 'flow' : 'copy'" /></svg>
        <span v-if="!ready" class="ut-wait">{{ failed ? 'Відео не завантажилося' : 'Завантаження…' }}</span>
        <b class="ut-n">кадр {{ fr }} / {{ LAST }}</b>
      </div>
      <div class="ut-side">
        <svg class="dg narrow" viewBox="0 0 440 172" role="img" :aria-label="`Dice на семи кадрах, найгірший ${f(worst)}`">
          <text x="40" y="14" class="b">Dice на семи обведених кадрах</text>
          <template v-for="v in [0.4, 0.6, 0.8, 1]" :key="v"><line :x1="X(0)" :x2="X(70)" :y1="Y(v)" :y2="Y(v)" class="ln thin" /><text x="34" :y="Y(v) + 5" class="sm r">{{ v.toFixed(1).replace('.', ',') }}</text></template>
          <line v-for="m in marks" :key="m" :x1="X(m)" :x2="X(m)" :y1="Y(1)" :y2="Y(.4)" class="ln unc dash" />
          <template v-for="w in [0, 1]" :key="w"><circle v-for="(v, i) in dice[w]" :key="i" :cx="X((i + 1) * 10)" :cy="Y(v)" :r="w === carry ? 7 : 4.5" :class="w ? 'fill-out' : 'fill-pink'" :opacity="w === carry ? 1 : .4" /></template>
          <line :x1="X(fr)" :x2="X(fr)" :y1="Y(1)" :y2="Y(.4)" class="ln train fat" />
        </svg>
        <p class="ut-leg"><i class="c" />на місці <i class="m" />за рухом <i class="h" />лікар</p>
        <div class="ut-ctl"><button type="button" class="sf-btn primary" @click="play">{{ playing ? 'Пауза' : 'Увімкнути' }}</button><input v-model.number="k" type="range" min="0" :max="clip.n - 1" step="1" aria-label="Номер кадру" @input="stop" /></div>
        <div class="ut-again" role="group" aria-label="Як часто лікар обводить заново"><span>лікар обводить заново:</span>
          <button v-for="n in [0, 40, 20, 10]" :key="n" type="button" class="sf-btn" :class="{ primary: every === n }" :aria-pressed="every === n" @click="every = n">{{ n ? `кожні ${n}` : 'ніколи' }}</button></div>
      </div>
    </div>
    <div class="ut-out">
      <div><b>{{ drawn }}</b>{{ drawn === 1 ? 'контур' : drawn < 5 ? 'контури' : 'контурів' }} від лікаря на 71 кадр</div>
      <div :class="worst >= .9 ? 'ok' : 'bad'"><b>{{ f(worst) }}</b>найгірший Dice на відео</div>
      <div :class="now[6] >= .9 ? 'ok' : 'bad'"><b>{{ f(now[6]) }}</b>Dice на кадрі 70</div>
    </div>
  </div>
</template>

<style scoped>
.ut-tabs { display: flex; flex-wrap: wrap; gap: 8px 24px; margin-bottom: 12px; } .ut-tabs span { display: flex; flex-wrap: wrap; gap: 8px; }
.ut-body { display: grid; grid-template-columns: minmax(200px, 5fr) minmax(0, 6fr); gap: 18px; padding: 14px; border: 1px solid var(--f-line); border-radius: 16px; background: var(--f-surface); box-shadow: var(--f-shadow); }
.ut-pic { position: relative; align-self: start; } .ut-pic canvas { display: block; width: 100%; height: auto; aspect-ratio: 1; border-radius: 10px; background: #000; }
.ut-pic svg { position: absolute; inset: 0; width: 100%; height: 100%; } .ut-pic path { fill: none; stroke-width: 5; stroke-linejoin: round; }
.ut-pic .hand { stroke: #ffc53d; stroke-width: 7; } .ut-pic .copy { stroke: #ff6fc0; } .ut-pic .flow { stroke: #4be08a; }
.ut-n { position: absolute; left: 8px; bottom: 8px; padding: 2px 8px; border-radius: 6px; background: rgba(0, 0, 0, .65); color: #fff; font: 600 13px var(--vp-font-family-mono); }
.ut-wait { position: absolute; inset: 0; display: grid; place-items: center; color: #cfcfe0; font-size: 14px; }
.ut-leg { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 7px; margin: 4px 0 0; font-size: 14px; line-height: 1.4; color: var(--f-text-2); } .ut-leg i { width: 18px; height: 5px; border-radius: 3px; } .ut-leg i:not(:first-child) { margin-left: 9px; } .ut-leg .c { background: #ff6fc0; } .ut-leg .m { background: #35c676; } .ut-leg .h { background: #ffb71c; }
.ut-ctl { display: flex; align-items: center; gap: 14px; margin-top: 6px; } .ut-ctl .sf-btn { min-width: 112px; } .ut-ctl input { flex: 1; min-width: 0; height: 40px; accent-color: var(--f-train); }
.ut-again { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 8px; font-size: 14.5px; } .ut-again span { width: 100%; color: var(--f-text-2); } .ut-again .sf-btn { padding-inline: 11px; }
.ut-out { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 10px; }
.ut-out div { padding: 8px 14px; border: 1px solid var(--f-line); border-left-width: 4px; border-radius: 12px; background: var(--f-surface); font-size: 14.5px; line-height: 1.4; color: var(--f-text-2); }
.ut-out b { display: block; font-size: 21px; color: var(--f-text); font-variant-numeric: tabular-nums; } .ut-out .ok { border-left-color: var(--f-out); } .ut-out .bad { border-left-color: var(--f-pink); }
@media (max-width: 640px) { .ut-body { grid-template-columns: 1fr; padding: 10px; } .ut-out { gap: 6px; } .ut-out div { padding: 7px 9px; font-size: 13px; } .ut-out b { font-size: 18px; } .ut .dg text { font-size: 16px; } }
</style>

<style>
/* на екрані показу: числа праворуч, щоб усе вмістилося по висоті */
.dk-zoom .ut { display: grid; grid-template-columns: minmax(0, 1fr) 190px; gap: 0 16px; align-items: center; }
.dk-zoom .ut .ut-tabs { grid-column: 1 / -1; } .dk-zoom .ut .ut-out { grid-template-columns: 1fr; margin: 0; } .dk-zoom .ut .ut-leg { font-size: 14px; line-height: 1.4; }
</style>
