<script setup lang="ts">
/* Жива згортка: одне ядро 3 × 3 на знімку з чотирьох модальностей. Усе рахує браузер на копії 128 × 128. */
import { withBase } from 'vitepress'
import { computed, onMounted, ref, watch } from 'vue'

const N = 128
const pics = [['Рентген', '08_cxr'], ['КТ', '08_ct'], ['МРТ', '08_mr_flair'], ['УЗД', '08_us']]
const kernels = [
  { t: 'край ліворуч → праворуч', k: [-1, 0, 1, -1, 0, 1, -1, 0, 1], d: 1 },
  { t: 'край згори → вниз', k: [-1, -1, -1, 0, 0, 0, 1, 1, 1], d: 1 },
  { t: 'розмиття', k: [1, 1, 1, 1, 1, 1, 1, 1, 1], d: 9 },
  { t: 'різкість', k: [0, -1, 0, -1, 5, -1, 0, -1, 0], d: 1 },
]
const which = ref(0), kn = ref(0), px = ref(70), py = ref(60), ready = ref(false)
const src = ref<HTMLCanvasElement | null>(null), dst = ref<HTMLCanvasElement | null>(null)
const cache: Record<number, Float32Array> = {}
const gray = ref<Float32Array>(new Float32Array(N * N))
const ker = computed(() => kernels[kn.value])
const win = computed(() => Array.from({ length: 9 }, (_, i) => Math.round(gray.value[(py.value + Math.floor(i / 3)) * N + px.value + (i % 3)] || 0)))
const sum = computed(() => win.value.reduce((s, v, i) => s + v * ker.value.k[i], 0))
const ans = computed(() => Math.round(sum.value / ker.value.d))
const signed = computed(() => kn.value < 2)
const minus = (v: number) => String(v).replace('-', '−')

function paint() {
  const a = gray.value, s = src.value?.getContext('2d'), d = dst.value?.getContext('2d')
  if (!s || !d) return
  const A = s.createImageData(N, N), B = d.createImageData(N, N), { k, d: div } = ker.value
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = (y * N + x) * 4, v = a[y * N + x]
    A.data.set([v, v, v, 255], o)
    let r = 0
    if (x > 0 && y > 0 && x < N - 1 && y < N - 1) for (let i = 0; i < 9; i++) r += k[i] * a[(y - 1 + Math.floor(i / 3)) * N + x - 1 + (i % 3)]
    r /= div
    if (signed.value) { const m = Math.min(1, Math.abs(r) / 260), c = r >= 0 ? [37, 125, 224] : [207, 63, 138]; B.data.set([255 - m * (255 - c[0]), 255 - m * (255 - c[1]), 255 - m * (255 - c[2]), 255], o) }
    else B.data.set([r, r, r, 255], o)
  }
  s.putImageData(A, 0, 0); d.putImageData(B, 0, 0)
}
function load() {
  const i = which.value
  if (cache[i]) { gray.value = cache[i]; paint(); return }
  const im = new Image()
  im.onload = () => {
    const c = document.createElement('canvas'); c.width = c.height = N
    const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, N, N)
    const p = x.getImageData(0, 0, N, N).data, g = new Float32Array(N * N)
    for (let j = 0; j < g.length; j++) g[j] = p[j * 4]
    cache[i] = g; ready.value = true
    if (which.value === i) { gray.value = g; paint() }
  }
  im.src = withBase(`/figs/steps/${pics[i][1]}.webp`)
}
function move(e: PointerEvent) {
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect(), lim = (v: number) => Math.max(0, Math.min(N - 3, Math.round(v * N) - 1))
  px.value = lim((e.clientX - r.left) / r.width); py.value = lim((e.clientY - r.top) / r.height)
}
function arrows(e: KeyboardEvent) {
  const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, number[]>)[e.key]
  if (!d) return
  e.preventDefault(); e.stopPropagation()
  const lim = (v: number) => Math.max(0, Math.min(N - 3, v)), k = e.shiftKey ? 10 : 1
  px.value = lim(px.value + d[0] * k); py.value = lim(py.value + d[1] * k)
}
watch(which, load); watch(kn, paint); onMounted(load)
const mark = computed(() => ({ left: `${(px.value / N) * 100}%`, top: `${(py.value / N) * 100}%` }))
</script>

<template>
  <div class="uk-sf kl">
    <div class="kl-tabs" role="group" aria-label="Знімок"><button v-for="(p, i) in pics" :key="p[1]" type="button" class="sf-btn" :class="{ primary: i === which }" :aria-pressed="i === which" @click="which = i">{{ p[0] }}</button></div>
    <div class="kl-tabs" role="group" aria-label="Ядро"><button v-for="(k, i) in kernels" :key="k.t" type="button" class="sf-btn" :class="{ primary: i === kn }" :aria-pressed="i === kn" @click="kn = i">{{ k.t }}</button></div>
    <div class="kl-row">
      <figure><div class="kl-pic" tabindex="0" role="group" aria-label="Віконце 3 × 3: рухайте стрілками" @keydown="arrows" @pointermove="move" @pointerdown="move"><canvas ref="src" :width="N" :height="N" role="img" :aria-label="pics[which][0]" /><i :style="mark" /></div><figcaption>знімок: ведіть віконце мишею або стрілками</figcaption></figure>
      <div class="kl-calc">
        <div class="kl-m"><span v-for="(v, i) in win" :key="i" :style="{ background: `rgb(${v},${v},${v})`, color: v > 130 ? '#111' : '#fff' }">{{ v }}</span></div>
        <b>×</b>
        <div class="kl-m k"><span v-for="(v, i) in ker.k" :key="i" :class="{ p: v > 0, n: v < 0 }">{{ minus(v) }}</span></div>
        <p>сума <strong>{{ minus(sum) }}</strong><template v-if="ker.d > 1"> : {{ ker.d }} = <strong>{{ minus(ans) }}</strong></template></p>
      </div>
      <figure><div class="kl-pic"><canvas ref="dst" :width="N" :height="N" role="img" aria-label="Карта ознак" /><i :style="mark" /></div><figcaption>{{ signed ? 'карта ознак: синє — плюс, рожеве — мінус' : 'карта ознак' }}</figcaption></figure>
    </div>
  </div>
</template>

<style scoped>
.kl-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 8px; }
.kl-row { display: grid; grid-template-columns: 1fr 190px 1fr; gap: 18px; align-items: center; margin-top: 8px; }
.kl figure { margin: 0; } .kl figcaption { margin-top: 6px; text-align: center; }
.kl-pic { position: relative; touch-action: none; cursor: crosshair; } .kl-pic canvas { display: block; width: 100%; aspect-ratio: 1; border-radius: 10px; image-rendering: pixelated; border: 1px solid var(--f-line); }
.kl-pic i { position: absolute; width: 2.34%; height: 2.34%; outline: 2px solid #ffb300; box-shadow: 0 0 0 4px rgba(0, 0, 0, .45); pointer-events: none; }
.kl-calc { display: grid; justify-items: center; gap: 8px; } .kl-calc > b { font-size: 22px; } .kl-calc p { margin: 0; font-size: 17px; text-align: center; } .kl-calc strong { font-size: 24px; font-variant-numeric: tabular-nums; }
.kl-m { display: grid; grid-template-columns: repeat(3, 46px); gap: 3px; } .kl-m span { height: 36px; display: grid; place-items: center; border-radius: 6px; font: 600 15px var(--vp-font-family-mono); background: var(--f-surface-2); }
.kl-m .p { background: color-mix(in srgb, var(--f-train) 26%, var(--f-surface)); } .kl-m .n { background: color-mix(in srgb, var(--f-pink) 24%, var(--f-surface)); }
@media (max-width: 640px) { .kl-row { grid-template-columns: 1fr; } }
</style>
