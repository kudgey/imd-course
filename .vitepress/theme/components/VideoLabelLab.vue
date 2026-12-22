<script setup lang="ts">
/* Лекція 04: читач сам позначає, з якого по який кадр видно потрібну площину, і порівнює себе з фахівцями.
   Два відео з тесту авторів набору (Zenodo 17655183, CC BY 4.0). Дані: tools/figs/04_mod_assets.py. */
import { computed, onMounted, ref, watch } from 'vue'
import { withBase } from 'vitepress'
import data from '../../data/lec04_frames.json'

const said = ref('')
const which = ref(0), k = ref(0), from = ref(0), to = ref(39), shown = ref(false), ready = ref(false), failed = ref(false)
const clip = computed(() => data.clips[which.value])
const n = computed(() => clip.value.n)
const cv = ref<HTMLCanvasElement | null>(null)
const images: Record<string, HTMLImageElement> = {}
const mine = computed(() => clip.value.y.map((_, i) => (i >= from.value && i <= to.value ? 1 : 0)))
const same = computed(() => mine.value.filter((v, i) => v === clip.value.y[i]).length)
const kappa = computed(() => {
  const m = n.value, a = mine.value.reduce((s, v) => s + v, 0) / m, b = clip.value.y.reduce((s, v) => s + v, 0) / m
  const pe = a * b + (1 - a) * (1 - b), po = same.value / m
  return pe === 1 ? 0 : (po - pe) / (1 - pe)
})
const f = (v: number, d = 2) => v.toFixed(d).replace('.', ',').replace('-', '−')
const cell = computed(() => 736 / n.value)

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
function choose(i: number) { which.value = i; k.value = 0; from.value = 0; to.value = data.clips[i].n - 1; shown.value = false; said.value = ''; load() }
function mark(end: 'from' | 'to') {
  if (end === 'from') { from.value = k.value; if (to.value < from.value) to.value = n.value - 1 }
  else { to.value = k.value; if (from.value > to.value) from.value = 0 }
  said.value = `${end === 'from' ? 'початок' : 'кінець'} — кадр ${k.value + 1}`
}
watch(k, draw)
onMounted(load)
</script>

<template>
  <div class="uk-sf vl"><div class="vl-in">
    <div class="vl-top">
      <div class="vl-pic">
        <canvas ref="cv" :width="clip.w" :height="clip.w" role="img" :aria-label="`Кадр ${k + 1} з ${n}`" />
        <span v-if="!ready">{{ failed ? 'Відео не завантажилося' : 'Завантаження…' }}</span>
      </div>
      <div class="vl-side">
        <div class="vl-row" role="group" aria-label="Відео">
          <button v-for="(c, i) in data.clips" :key="c.src" type="button" class="sf-btn" :class="{ primary: i === which }" :aria-pressed="i === which" @click="choose(i)">{{ c.title }}</button>
        </div>
        <p>Потрібна площина: <b>угорі світлий овал</b> лобкового зчеплення, <b>під ним дуга</b> голови плода, обидва видно повністю.</p>
        <label class="vl-ctl"><span>кадр <b>{{ k + 1 }}</b> / {{ n }}</span><input v-model.number="k" type="range" min="0" :max="n - 1" step="1" aria-label="Кадр" /></label>
        <div class="vl-row">
          <button type="button" class="sf-btn" @click="mark('from')">Звідси видно</button>
          <button type="button" class="sf-btn" @click="mark('to')">Досі видно</button>
          <button type="button" class="sf-btn primary" :aria-pressed="shown" @click="shown = !shown">{{ shown ? 'Сховати фахівців' : 'Порівняти з фахівцями' }}</button>
        </div>
      </div>
    </div>
    <div class="dg-wrap">
      <svg class="dg narrow" viewBox="0 0 760 118" role="img" :aria-label="`Ваші кадри ${from + 1}–${to + 1}`">
        <text x="12" y="16" class="b">ви: кадри {{ from + 1 }}–{{ to + 1 }}{{ said ? `, позначено ${said}` : '' }}</text>
        <rect v-for="(v, i) in mine" :key="`m${i}`" :x="12 + i * cell" y="24" :width="cell - 2" height="24" rx="3" :class="v ? 'fill-train' : 'fill-frozen'" :opacity="v ? .85 : .3" />
        <text x="12" y="72" class="b">фахівці{{ shown ? '' : ': натисніть «Порівняти»' }}</text>
        <template v-if="shown"><rect v-for="(v, i) in clip.y" :key="`y${i}`" :x="12 + i * cell" y="80" :width="cell - 2" height="24" rx="3" :class="v ? 'fill-out' : 'fill-frozen'" :opacity="v ? .85 : .3" /></template>
        <line :x1="12 + (k + .5) * cell - 1" :x2="12 + (k + .5) * cell - 1" y1="20" y2="52" class="ln pink fat" />
        <line v-if="shown" :x1="12 + (k + .5) * cell - 1" :x2="12 + (k + .5) * cell - 1" y1="76" y2="108" class="ln pink fat" />
      </svg>
    </div>
    <div class="vl-out" aria-live="polite">
      <div><b>{{ shown ? `${same} з ${n}` : '—' }}</b>кадрів з однаковою міткою</div>
      <div><b>{{ shown ? f(kappa) : '—' }}</b>каппа: згода без випадкових збігів</div>
    </div>
  </div></div>
</template>

<style scoped>
.vl { container-type: inline-size; }
.vl-top { display: grid; grid-template-columns: 240px 1fr; gap: 18px; align-items: start; }
.vl-pic { position: relative; background: #000; border-radius: 10px; overflow: hidden; line-height: 0; }
.vl-pic canvas { width: 100%; height: auto; }
.vl-pic span { position: absolute; inset: 0; display: grid; place-items: center; color: #fff; font-size: 14px; line-height: 1.3; }
.vl-side { display: grid; gap: 10px; }
.vl-side p { margin: 0; font-size: 15px; line-height: 1.45; color: var(--f-text-2); } .vl-side p b { color: var(--f-text); }
.vl-row { display: flex; flex-wrap: wrap; gap: 8px; }
.vl-ctl { display: flex; align-items: center; gap: 14px; font-size: 16px; }
.vl-ctl span { min-width: 104px; font-variant-numeric: tabular-nums; }
.vl-ctl input { flex: 1; min-width: 0; height: 36px; accent-color: var(--f-pink); }
.vl .dg-wrap { margin-top: 12px; }
.vl-out { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 6px; }
.vl-out div { padding: 8px 14px; border: 1px solid var(--f-line); border-left: 4px solid var(--f-out); border-radius: 12px; font-size: 14.5px; color: var(--f-text-2); background: var(--f-surface); }
.vl-out b { display: block; font-size: 21px; color: var(--f-text); font-variant-numeric: tabular-nums; }
/* на повному екрані кадр великий, а все решта — праворуч від нього */
@container (min-width: 900px) {
  .vl-in { display: grid; grid-template-columns: 390px 1fr; column-gap: 24px; align-content: center; align-items: center; }
  .vl-top { display: contents; }
  .vl-pic { grid-column: 1; grid-row: 1 / 4; } .vl-side, .vl .dg-wrap, .vl-out { grid-column: 2; }
  .vl .dg text { font-size: 19px; }
}
@media (max-width: 640px) { .vl-top { grid-template-columns: 1fr; } .vl-pic { max-width: 260px; margin: 0 auto; } .vl .dg text { font-size: 25px; } }
</style>
