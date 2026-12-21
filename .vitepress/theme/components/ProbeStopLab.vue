<script setup lang="ts">
/* Лекція 01: коли зупинити датчик УЗД. Модель відповідає на кожен кадр, датчик спиняє правило
   «k відповідей “так” поспіль». Дані: tools/figs/01_mod_assets.py (відео) і tools/exp_lec01_stop.py (195 відео;
   четверте число — контроль без моделі: ті самі моменти зупинки, розподілені між відео навмання). */
import { withBase } from 'vitepress'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import data from '../../data/lec01_probe.json'

const which = ref(0), wait = ref(1), t = ref(0), playing = ref(false), ready = ref(false)
const clip = computed(() => data.clips[which.value])
const yes = computed(() => clip.value.p.map(v => v >= 0.5))
const cv = ref<HTMLCanvasElement | null>(null)
const images: Record<string, HTMLImageElement> = {}
const stopAt = computed(() => { let c = 0; for (let i = 0; i < clip.value.n; i++) { c = yes.value[i] ? c + 1 : 0; if (c === wait.value) return i } return -1 })
const end = computed(() => (stopAt.value < 0 ? clip.value.n - 1 : stopAt.value))
const done = computed(() => !playing.value && t.value === end.value)
const verdict = computed(() => (stopAt.value < 0 ? 'none' : clip.value.y[stopAt.value] ? 'ok' : 'bad'))
const words = { ok: 'потрібна площина', bad: 'зупинка не там', none: 'відео скінчилося без зупинки' }
const rule = computed(() => data.rule[wait.value - 1])
const cw = computed(() => 600 / clip.value.n)
let timer: ReturnType<typeof setInterval> | undefined

function draw() {
  const c = clip.value, im = images[c.src], x = cv.value?.getContext('2d')
  if (x && im?.complete && im.naturalWidth) x.drawImage(im, (t.value % c.cols) * c.w, Math.floor(t.value / c.cols) * c.w, c.w, c.w, 0, 0, c.w, c.w)
}
function load() {
  const src = clip.value.src
  if (images[src]) { ready.value = true; draw(); return }
  ready.value = false
  const im = images[src] = new Image()
  im.onload = () => { if (clip.value.src === src) { ready.value = true; draw() } }
  im.src = withBase(src)
}
function halt() { clearInterval(timer); playing.value = false }
function go() {
  halt(); t.value = 0; playing.value = true
  timer = setInterval(() => { if (t.value >= end.value) halt(); else t.value++ }, 110)
}
function choose(i: number) { halt(); which.value = i; t.value = 0; load(); go() }
watch(t, draw)
watch(wait, () => { halt(); t.value = end.value })
onMounted(() => { load(); t.value = end.value })
onBeforeUnmount(halt)
</script>

<template>
  <div class="uk-sf pb">
    <div class="pb-box">
      <div class="pb-pic" :class="done ? verdict : ''">
        <canvas ref="cv" :width="clip.w" :height="clip.w" role="img" :aria-label="`Кадр ${t + 1} з ${clip.n}`" />
        <b class="pb-n">кадр {{ t + 1 }} / {{ clip.n }}</b>
        <b v-if="done" class="pb-v">{{ words[verdict] }}</b>
      </div>
      <div class="pb-side">
        <div class="pb-row">
          <button type="button" class="sf-btn primary" @click="go">{{ playing ? 'Спочатку' : 'Вести датчик' }}</button>
          <button v-for="(c, i) in data.clips" :key="c.src" type="button" class="sf-btn" :aria-pressed="i === which" :class="{ on: i === which }" @click="choose(i)">Відео {{ i + 1 }}</button>
        </div>
        <label class="pb-ctl"><span>Спинити після стількох «так» поспіль: <b>{{ wait }}</b></span>
          <input v-model.number="wait" type="range" min="1" max="15" step="1" aria-label="Скільки відповідей «так» поспіль чекати" /></label>
        <svg class="dg narrow" viewBox="0 0 700 74" role="img" aria-label="Відповіді моделі та розмітка фахівця для кожного кадру">
          <text x="0" y="24" class="b">модель</text><text x="0" y="58" class="b">фахівець</text>
          <rect v-for="(v, i) in yes" :key="`m${i}`" :x="96 + i * cw" y="6" :width="cw - 2" height="26" rx="3" :class="v ? 'fill-train' : 'fill-frozen'" :opacity="i > t ? .12 : v ? .9 : .3" />
          <rect v-for="(v, i) in clip.y" :key="`y${i}`" :x="96 + i * cw" y="40" :width="cw - 2" height="26" rx="3" :class="v ? 'fill-out' : 'fill-frozen'" :opacity="i > t ? .12 : v ? .85 : .3" />
          <rect :x="95 + t * cw" y="2" :width="cw" height="68" rx="4" class="ln fat" :class="done ? (verdict === 'ok' ? 'out' : 'pink') : 'train'" />
        </svg>
        <p class="pb-q">Те саме правило на {{ data.away }} відео:</p>
        <div class="pb-bar" aria-hidden="true"><i class="ok" :style="{ flexGrow: rule[0] }" /><i class="bad" :style="{ flexGrow: rule[1] }" /><i class="none" :style="{ flexGrow: rule[2] }" /><u :style="{ left: `${100 * rule[3] / data.away}%` }" /></div>
        <div class="pb-out" aria-live="polite">
          <div class="ok"><b>{{ rule[0] }}</b><span>потрібна площина</span></div>
          <div class="bad"><b>{{ rule[1] }}</b><span>не та</span></div>
          <div class="none"><b>{{ rule[2] }}</b><span>без зупинки</span></div>
        </div>
        <p class="pb-q">Без моделі, ті самі моменти навмання (риска): <b>{{ rule[3] }}</b>. Завжди останній кадр: <b>{{ data.last }}</b>.</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pb-box { display: grid; grid-template-columns: minmax(200px, 290px) minmax(0, 1fr); gap: 18px; padding: 14px; border: 1px solid var(--f-line); border-radius: 16px; background: var(--f-surface); box-shadow: var(--f-shadow); }
.pb-pic { position: relative; align-self: start; padding: 4px; border-radius: 14px; background: var(--f-line); } .pb-pic.ok { background: var(--f-out); } .pb-pic.bad { background: var(--f-pink); } .pb-pic.none { background: var(--f-unc); }
.pb-pic canvas { display: block; width: 100%; height: auto; aspect-ratio: 1; border-radius: 10px; background: #000; }
.pb-n, .pb-v { position: absolute; left: 12px; padding: 2px 8px; border-radius: 6px; background: rgba(0, 0, 0, .7); color: #fff; font: 600 13px var(--vp-font-family-base); }
.pb-n { top: 12px; font-family: var(--vp-font-family-mono); } .pb-v { bottom: 12px; font-size: 14px; }
.pb-row { display: flex; flex-wrap: wrap; gap: 8px; } .pb-row .on { border-color: var(--f-train); font-weight: 650; }
.pb-ctl { display: block; margin: 10px 0 6px; font-size: 16px; line-height: 1.4; } .pb-ctl b { font: 700 20px var(--vp-font-family-mono); }
.pb-ctl input { display: block; width: 100%; height: 36px; margin: 0; accent-color: var(--f-train); }
.pb .pb-q { margin: 10px 0 6px; font-size: 15px; line-height: 1.4; color: var(--f-text-2); }
.pb-bar { position: relative; display: flex; gap: 2px; height: 16px; } .pb-bar u { position: absolute; top: -4px; bottom: -4px; width: 3px; border-radius: 2px; background: var(--f-text); transition: left .2s; } .pb-bar i { flex-basis: 0; border-radius: 3px; transition: flex-grow .2s; }
.pb-bar .ok { background: var(--f-out); } .pb-bar .bad { background: var(--f-pink); } .pb-bar .none { background: var(--f-frozen, #9a97a8); opacity: .6; }
.pb-out { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 8px; }
.pb-out div { padding: 6px 12px; border: 1px solid var(--f-line); border-left-width: 4px; border-radius: 12px; }
.pb-out b { font-size: 22px; font-variant-numeric: tabular-nums; } .pb-out span { display: block; font-size: 14px; line-height: 1.3; color: var(--f-text-2); }
.pb-out .ok { border-left-color: var(--f-out); } .pb-out .bad { border-left-color: var(--f-pink); }
@media (max-width: 640px) { .pb-box { grid-template-columns: 1fr; padding: 10px; } .pb-out div { padding: 6px 8px; } }
</style>
