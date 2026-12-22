<script setup lang="ts">
/* Лекція 11: T1 і T2 одного зрізу; SSD, NCC і взаємну інформацію рахує браузер для кожного кута.
   Дані: tools/figs/11_mod_assets.py (R — T1, G — T2, B — пікселі далеко від краю мозку). */
import { withBase } from 'vitepress'
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import data from '../../data/lec11_align.json'

type Score = { ssd: number; ncc: number; mi: number }
const N = data.n, B = 32, TOP = 15
const angles = Array.from({ length: 2 * TOP + 1 }, (_, i) => i - TOP)
const other = ref(true), inside = ref(true), angle = ref(0), ready = ref(false), failed = ref(false)
const view = ref<HTMLCanvasElement | null>(null), hist = ref<HTMLCanvasElement | null>(null)
let t1 = new Float32Array(0), t2 = new Float32Array(0), deep = new Uint8Array(0)
const curves = ref<Score[]>([])
const f = (v: number, d = 3) => v.toFixed(d).replace('.', ',').replace('-', '−')

function turn(a: Float32Array, deg: number) {
  if (!deg) return a
  const o = new Float32Array(N * N), c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180), m = (N - 1) / 2
  for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k++) {
    const u = c * (x - m) + s * (y - m) + m, v = c * (y - m) - s * (x - m) + m   // той самий напрям, що в блоці коду
    const i = Math.floor(u), j = Math.floor(v)
    if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) continue
    const p = u - i, q = v - j, z = j * N + i
    o[k] = (a[z] * (1 - p) + a[z + 1] * p) * (1 - q) + (a[z + N] * (1 - p) + a[z + N + 1] * p) * q
  }
  return o
}
function joint(b: Float32Array) {
  const h = new Float32Array(B * B)
  let n = 0, sa = 0, sb = 0, aa = 0, bb = 0, ab = 0, d = 0
  for (let k = 0; k < N * N; k++) {
    if (inside.value && !deep[k]) continue
    const x = t1[k], y = b[k]
    n++; sa += x; sb += y; aa += x * x; bb += y * y; ab += x * y; d += (x - y) ** 2
    h[Math.min(B - 1, Math.floor(x * B)) * B + Math.min(B - 1, Math.floor(y * B))]++
  }
  const pa = new Float32Array(B), pb = new Float32Array(B)
  h.forEach((v, k) => { pa[Math.floor(k / B)] += v / n; pb[k % B] += v / n })
  let mi = 0
  h.forEach((v, k) => { if (v) mi += v / n * Math.log(v / n / (pa[Math.floor(k / B)] * pb[k % B])) })
  return { h, s: { ssd: d / n, ncc: (ab / n - sa * sb / n / n) / Math.sqrt((aa / n - (sa / n) ** 2) * (bb / n - (sb / n) ** 2)), mi } }
}
const moving = () => (other.value ? t2 : t1)
function paint() {
  const c = view.value?.getContext('2d'), h = hist.value?.getContext('2d')
  if (!c || !h || !ready.value) return
  const b = turn(moving(), angle.value), im = c.createImageData(data.w, data.h), size = 29
  for (let y = 0, k = 0; y < data.h; y++) for (let x = 0; x < data.w; x++, k += 4) {
    const z = (y + data.y0) * N + x + data.x0, mine = (Math.floor(x / size) + Math.floor(y / size)) % 2 === 0
    const v = 255 * (mine ? t1[z] : b[z])
    im.data[k] = im.data[k + 1] = im.data[k + 2] = v; im.data[k + 3] = 255
  }
  c.putImageData(im, 0, 0)
  const g = joint(b).h, top = Math.log(1 + Math.max(...g)), q = h.createImageData(B, B)
  for (let a = 0; a < B; a++) for (let e = 0; e < B; e++) {
    const z = 4 * ((B - 1 - e) * B + a), v = 255 * (1 - Math.log(1 + g[a * B + e]) / top)
    q.data[z] = q.data[z + 1] = q.data[z + 2] = v; q.data[z + 3] = 255
  }
  h.putImageData(q, 0, 0)
}
function sweep() { curves.value = angles.map(a => joint(turn(moving(), a)).s); paint() }
const MEASURES = [
  { key: 'ssd', name: 'SSD', best: 'найменша', sign: -1, role: 'pink' },
  { key: 'ncc', name: 'NCC', best: 'найбільша', sign: 1, role: 'cyan' },
  { key: 'mi', name: 'MI', best: 'найбільша', sign: 1, role: 'out' },
] as const
const X = (a: number) => 60 + (a + TOP) / (2 * TOP) * 304
const rows = computed(() => MEASURES.map((m, i) => {
  if (!curves.value.length) return null
  const v = curves.value.map(s => s[m.key]), lo = Math.min(...v), hi = Math.max(...v), y = (q: number) => 58 + i * 74 - (q - lo) / (hi - lo || 1) * 44
  const at = v.reduce((a, q, k) => (m.sign * q > m.sign * v[a] ? k : a), 0)
  return { ...m, d: v.map((q, k) => `${k ? 'L' : 'M'}${X(angles[k]).toFixed(1)} ${y(q).toFixed(1)}`).join(''), at: angles[at], bx: X(angles[at]), by: y(v[at]), now: v[angle.value + TOP], ny: y(v[angle.value + TOP]), base: 58 + i * 74 }
}).filter(q => q !== null))
const deg = (a: number) => `${a < 0 ? '−' : ''}${Math.abs(a)}°`

onMounted(() => {
  const im = new Image()
  im.onerror = () => { failed.value = true }
  im.onload = async () => {
    const c = document.createElement('canvas'); c.width = data.w; c.height = data.h
    const x = c.getContext('2d', { willReadFrequently: true })!
    x.drawImage(im, 0, 0)
    const d = x.getImageData(0, 0, data.w, data.h).data
    t1 = new Float32Array(N * N); t2 = new Float32Array(N * N); deep = new Uint8Array(N * N)
    for (let i = 0; i < data.w * data.h; i++) {
      const z = (Math.floor(i / data.w) + data.y0) * N + i % data.w + data.x0
      t1[z] = d[4 * i] / 255; t2[z] = d[4 * i + 1] / 255; deep[z] = d[4 * i + 2] > 127 ? 1 : 0
    }
    ready.value = true
    await nextTick(); sweep()
  }
  im.src = withBase(data.src)
})
watch([other, inside], sweep)
watch(angle, paint)
</script>

<template>
  <div class="uk-sf al al-align">
    <div class="al-tabs">
      <span role="group" aria-label="Рухомий знімок">
        <button type="button" class="sf-btn" :class="{ primary: !other }" :aria-pressed="!other" @click="other = false">T1 на T1</button>
        <button type="button" class="sf-btn" :class="{ primary: other }" :aria-pressed="other" @click="other = true">T2 на T1</button>
      </span>
      <label><input v-model="inside" type="checkbox" /> лише пікселі всередині мозку</label>
    </div>
    <div class="al-body">
      <figure><canvas ref="view" :width="data.w" :height="data.h" role="img" :aria-label="`Шахівниця з двох знімків, поворот ${deg(angle)}`" /><figcaption>клітинки T1 і {{ other ? 'T2' : 'T1' }} через одну</figcaption></figure>
      <div class="al-side">
        <svg class="dg narrow" viewBox="0 0 440 236" role="img" :aria-label="`Кут ${deg(angle)}`">
          <line :x1="X(0)" :x2="X(0)" y1="6" y2="212" class="ln dash thin" />
          <template v-for="r in rows" :key="r.key">
            <text x="4" :y="r.base - 14" class="b">{{ r.name }}</text>
            <path :d="r.d" :class="['ln', 'fat', r.role]" />
            <circle :cx="r.bx" :cy="r.by" r="7" :class="`fill-${r.role}`" />
            <text x="436" :y="r.base - 14" :class="['b', 'r', `txt-${r.role}`]">{{ deg(r.at) }}</text>
          </template>
          <line :x1="X(angle)" :x2="X(angle)" y1="6" y2="212" class="ln train fat" />
          <text :x="X(-15)" y="232" class="sm c">−15°</text><text :x="X(0)" y="232" class="sm c">0°</text><text :x="X(15)" y="232" class="sm c">15°</text>
        </svg>
        <figure class="al-h"><canvas ref="hist" :width="B" :height="B" role="img" aria-label="Спільна гістограма" /><figcaption><b>спільна гістограма</b> → яскравість фіксованого T1<br />↑ яскравість рухомого {{ other ? 'T2' : 'T1' }}</figcaption></figure>
      </div>
    </div>
    <label class="al-ctl"><span>поворот <b>{{ deg(angle) }}</b></span><input v-model.number="angle" type="range" :min="-TOP" :max="TOP" step="1" aria-label="Поворот рухомого знімка, градуси" /></label>
    <div class="al-out">
      <div v-for="r in rows" :key="r.key" :class="Math.abs(r.at) <= 1 ? 'ok' : 'bad'"><span>{{ r.name }} зараз</span><b>{{ f(r.now) }}</b>{{ r.best }} — на {{ deg(r.at) }}</div>
      <p v-if="failed">Знімок не завантажився.</p>
    </div>
  </div>
</template>

<style scoped>
.al-tabs { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 22px; margin-bottom: 12px; }
.al-tabs span { display: flex; gap: 8px; } .al-tabs label { display: flex; align-items: center; gap: 8px; min-height: 40px; font-size: 15.5px; } .al-tabs input { width: 18px; height: 18px; accent-color: var(--f-train); }
.al-body { display: grid; grid-template-columns: minmax(150px, 2fr) minmax(0, 3fr); gap: 18px; align-items: center; padding: 14px; border: 1px solid var(--f-line); border-radius: 16px; background: var(--f-surface); box-shadow: var(--f-shadow); }
.al-body figure { margin: 0; } .al-body canvas { display: block; width: 100%; height: auto; border-radius: 8px; background: #000; }
.al-body .al-h { display: flex; align-items: center; gap: 14px; margin-top: 8px; } .al-body .al-h canvas { width: 104px; flex: none; image-rendering: pixelated; background: #fff; border: 1px solid var(--f-line); border-radius: 4px; }
.al-body .al-h figcaption { margin: 0; text-align: left; } .al-h b { display: block; color: var(--f-text); }
.al-body figcaption { margin-top: 6px; font-size: 13px; line-height: 1.3; text-align: center; color: var(--f-text-2); }
.al-ctl { display: flex; align-items: center; gap: 14px; margin-top: 10px; font-size: 16px; } .al-ctl span { min-width: 116px; } .al-ctl b { font-family: var(--vp-font-family-mono); }
.al-ctl input { flex: 1; min-width: 0; height: 40px; accent-color: var(--f-train); }
.al-out { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 6px; }
.al-out div { padding: 8px 14px; border: 1px solid var(--f-line); border-left-width: 4px; border-radius: 12px; background: var(--f-surface); font-size: 14.5px; line-height: 1.4; color: var(--f-text-2); }
.al-out span { display: block; font-size: 13px; } .al-out b { display: block; font-size: 21px; color: var(--f-text); font-variant-numeric: tabular-nums; }
.al-out .ok { border-left-color: var(--f-out); } .al-out .bad { border-left-color: var(--f-pink); }
@media (max-width: 640px) { .al-body { grid-template-columns: 1fr; padding: 10px; gap: 10px; } .al-body > figure { width: 62%; margin: 0 auto; } .al-out { gap: 6px; } .al-out div { padding: 7px 9px; font-size: 13px; } .al-out b { font-size: 18px; } .al .dg text { font-size: 17px; } .al-ctl span { min-width: 104px; } }
</style>

<style>
/* на екрані показу: числа праворуч, щоб усе вмістилося по висоті */
.dk-zoom .al-align { display: grid; grid-template-columns: minmax(0, 1fr) 200px; gap: 0 16px; align-items: center; }
.dk-zoom .al-align .al-body { grid-template-columns: minmax(150px, 1.55fr) minmax(0, 3fr); padding: 12px 14px; }
.dk-zoom .al-align .al-side svg.dg { max-height: 246px; }
.dk-zoom .al-align .al-tabs, .dk-zoom .al-align .al-ctl { grid-column: 1 / -1; } .dk-zoom .al-align .al-out { grid-area: 2 / 2; grid-template-columns: 1fr; margin: 0; }
</style>
