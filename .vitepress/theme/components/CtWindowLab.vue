<script setup lang="ts">
/* Вікно КТ на серії LIDC-IDRI-0001 (лекція 03). Дані: tools/gen_lec03_window.py.
   Вікно — функція LINEAR стандарту DICOM (PS3.3 C.11.2.1.2.1). Еталонний зріз z = −117,5 мм (512 × 512, ≈ 0,3 МБ
   стиснутим) вантажиться одразу; уся серія в чотири рази грубішій сітці (≈ 2,4 МБ) — лише коли читач гортає
   зрізи або міняє площину. Частки чорного й білого — за точною гістограмою еталонного зрізу. */
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { useData, withBase } from 'vitepress'
import data from '../../data/lec03_window.json'

type Plane = 'axial' | 'coronal' | 'sagittal'
const [NZ, NY, NX] = data.shape as number[]
const [FY, FX] = data.full as number[]
const [SY, SX, SZ] = data.spacing as number[]
const presets = (data.presets as { label: string; c: number; w: number }[]).filter(p => p.label)
const tissues = data.tissues as { name: string; hu: number }[]
const hist = data.hist as number[]
const K = data.k_ref as number

const deck = useData().frontmatter.value.layout === 'deck'   // показ на весь екран: без другорядного
const c = ref(-600), w = ref(1600)
const plane = ref<Plane>('axial')
const pos = ref<Record<Plane, number>>({ axial: K, coronal: Math.round(data.nodule[1] / data.step), sagittal: Math.round(data.nodule[0] / data.step) })
const vol = shallowRef<Int16Array | null>(null), slice0 = shallowRef<Int16Array | null>(null)
const state = ref<'idle' | 'loading' | 'ok' | 'error'>('loading')
const canvas = ref<HTMLCanvasElement | null>(null)
const hover = ref<number | null>(null)

const num = (v: number, d = 0) => v.toFixed(d).replace('.', ',').replace('-', '−')
const lo = computed(() => c.value - 0.5 - (w.value - 1) / 2)
const hi = computed(() => c.value - 0.5 + (w.value - 1) / 2)
const gray = (x: number) => x <= lo.value ? 0 : x > hi.value ? 255 : Math.round(((x - (c.value - 0.5)) / (w.value - 1) + 0.5) * 255)

const share = computed(() => {
  let black = 0, white = 0
  hist.forEach((n, i) => { const hu = data.hist_lo + i; const g = gray(hu); if (g === 0) black += n; else if (g === 255) white += n })
  return { black: 100 * black / data.n_fov, white: 100 * white / data.n_fov }
})
const [, fat, muscle] = tissues
const gap = computed(() => gray(muscle.hu) - gray(fat.hu))

/* переріз: еталонний зріз — у повній роздільності, решта — з грубішого об’єму */
const isRef = computed(() => plane.value === 'axial' && pos.value.axial === K)
const dims = computed(() => isRef.value ? [FX, FY] : plane.value === 'axial' ? [NX, NY] : plane.value === 'coronal' ? [NX, NZ] : [NY, NZ])
const ratio = computed(() => plane.value === 'axial' ? '1 / 1' : `${(plane.value === 'coronal' ? NX * SX : NY * SY).toFixed(1)} / ${(NZ * SZ).toFixed(1)}`)
function hu(x: number, y: number): number | null {
  if (isRef.value) return slice0.value ? slice0.value[y * FX + x] : null
  const v = vol.value, p = pos.value
  if (!v) return null
  if (plane.value === 'axial') return v[(p.axial * NY + y) * NX + x]
  const k = NZ - 1 - y
  return plane.value === 'coronal' ? v[(k * NY + p.coronal) * NX + x] : v[(k * NY + x) * NX + p.sagittal]
}
const ready = computed(() => isRef.value ? !!slice0.value : !!vol.value)

function draw() {
  const cv = canvas.value, ctx = cv?.getContext('2d')
  if (!cv || !ctx || !ready.value) return
  const [W, H] = dims.value
  cv.width = W; cv.height = H
  const lut = Uint8ClampedArray.from({ length: data.vmax - data.vmin + 1 }, (_, i) => gray(data.vmin + i))
  const img = ctx.createImageData(W, H)
  for (let y = 0, q = 0; y < H; y++) for (let x = 0; x < W; x++, q += 4) {
    img.data[q] = img.data[q + 1] = img.data[q + 2] = lut[(hu(x, y) as number) - data.vmin]
    img.data[q + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
}
watch([vol, slice0, plane, pos, c, w, canvas], draw, { flush: 'post', deep: true })

async function load(url: string): Promise<Int16Array> {
  const res = await fetch(withBase(url))
  if (!res.ok) throw new Error(String(res.status))
  const dv = new DataView(await res.arrayBuffer())
  return Int16Array.from({ length: dv.byteLength / 2 }, (_, i) => dv.getInt16(2 * i, true))
}
async function get(target: typeof vol, url: string) {
  state.value = 'loading'
  try { target.value = await load(url); state.value = 'ok' } catch { state.value = 'error' }
}
onMounted(() => get(slice0, data.ref_bin))
const needVolume = () => { if (!vol.value && !(state.value === 'loading' && slice0.value)) get(vol, data.bin) }
function choose(p: Plane) { plane.value = p; if (!isRef.value) needVolume() }
const PLANES: [Plane, string][] = [['axial', 'упоперек тіла'], ['coronal', 'спереду'], ['sagittal', 'збоку']]
const EDGES: Record<Plane, string[]> = { axial: ['перед', 'спина', 'П', 'Л'], coronal: ['голова', 'ноги', 'П', 'Л'], sagittal: ['голова', 'ноги', 'перед', 'спина'] }
const index = computed({
  get: () => pos.value[plane.value],
  set: (v: number) => { pos.value = { ...pos.value, [plane.value]: v }; if (!isRef.value) needVolume() },
})
const last = computed(() => plane.value === 'axial' ? NZ - 1 : NX - 1)

function onMove(e: PointerEvent) {
  const r = canvas.value!.getBoundingClientRect(), [W, H] = dims.value
  const x = Math.floor((e.clientX - r.left) / r.width * W), y = Math.floor((e.clientY - r.top) / r.height * H)
  hover.value = ready.value && x >= 0 && y >= 0 && x < W && y < H ? hu(x, y) : null
}

/* гістограма: кошики по 20 HU, висота — логарифм кількості */
const A = -1100, B = 900, BIN = 20, BASE = 150
const X = (v: number) => 14 + (Math.min(Math.max(v, A), B) - A) / (B - A) * 372
const bars = (() => {
  const n = new Array((B - A) / BIN).fill(0)
  hist.forEach((v, i) => { const b = Math.floor((data.hist_lo + i - A) / BIN); if (b >= 0 && b < n.length) n[b] += v })
  const top = Math.log10(Math.max(...n) + 1)
  return n.map((v, i) => ({ x: X(A + i * BIN), h: Math.log10(v + 1) / top * 112 }))
})()
</script>

<template>
  <div class="uk-sf cw cw-ct">
    <div class="dg-wrap cw-grid">
      <div>
        <div class="cw-frame" :style="{ aspectRatio: ratio }">
          <canvas ref="canvas" aria-label="Переріз грудної клітки у вибраному вікні" @pointerdown="onMove" @pointermove="onMove" @pointerleave="hover = null" />
          <span v-for="(t, i) in EDGES[plane]" :key="i" :class="`e${i}`">{{ t }}</span>
          <div v-if="!ready" class="cw-wait">{{ state === 'error' ? 'не вдалося завантажити дані' : 'завантаження…' }}</div>
        </div>
      </div>
      <div class="cw-side">
        <svg class="dg narrow" viewBox="0 0 400 240" role="img" :aria-label="`Вікно від ${num(lo)} до ${num(hi)} HU на гістограмі зрізу`">
          <text x="14" y="16" class="k">пікселів на кожні 20 HU, логарифм</text>
          <rect v-for="(b, i) in bars" :key="i" :x="b.x" :y="BASE - b.h" width="3.4" :height="b.h" class="cw-bar" />
          <rect :x="X(lo)" y="28" :width="Math.max(2, X(hi) - X(lo))" :height="BASE - 28" rx="5" class="cw-win" />
          <line x1="14" x2="386" :y1="BASE" :y2="BASE" class="ln thin" />
          <g v-for="t in tissues" :key="t.name">
            <line :x1="X(t.hu)" :x2="X(t.hu)" :y1="BASE" :y2="BASE + 10" class="ln thin" />
          </g>
          <g v-for="(t, i) in tissues" :key="'s' + t.name">
            <line :x1="X(t.hu)" :x2="[56, 214, 326][i]" :y1="BASE + 10" :y2="BASE + 24" class="ln thin" />
            <rect :x="[24, 182, 294][i]" :y="BASE + 24" width="64" height="26" rx="5" class="cw-chip" :style="{ fill: `rgb(${gray(t.hu)},${gray(t.hu)},${gray(t.hu)})` }" />
            <text :x="[56, 214, 326][i]" :y="BASE + 68" class="c b">{{ t.name }}</text>
            <text :x="[56, 214, 326][i]" :y="BASE + 85" class="c sm">{{ num(t.hu) }} → {{ gray(t.hu) }}</text>
          </g>
        </svg>
        <div class="cw-hu">{{ hover === null ? 'Укажіть точку на знімку, щоб побачити HU' : `Тут ${num(hover)} HU → рівень сірого ${gray(hover)}` }}</div>
      </div>
    </div>

    <div class="cw-row">
      <button v-for="p in presets" :key="p.c" type="button" class="sf-btn" :class="{ on: c === p.c && w === p.w }" @click="c = p.c; w = p.w">{{ p.label }}</button>
    </div>
    <label class="cw-ctl"><span>Центр: <b>{{ num(c) }}</b></span><input v-model.number="c" type="range" min="-1000" max="600" step="5" aria-label="Центр вікна, HU" /></label>
    <label class="cw-ctl"><span>Ширина: <b>{{ w }}</b></span><input v-model.number="w" type="range" min="50" max="2500" step="50" aria-label="Ширина вікна, HU" /></label>

    <div class="cw-out">
      <div class="black"><b>{{ num(share.black, 1) }} %</b>зрізу стало суцільно чорним</div>
      <div class="white"><b>{{ num(share.white, 1) }} %</b>зрізу стало суцільно білим</div>
      <div class="gap"><b>{{ gap }} із 255</b>рівнів сірого між жиром і м’язом</div>
    </div>

    <p v-if="!deck" class="cw-note">Відсотки — від пікселів зрізу {{ K }} без порожніх кутів кадру.</p>

    <details v-if="!deck" class="cw-more">
      <summary>Погортати всю серію</summary>
      <div class="cw-row">
        <button v-for="[id, name] in PLANES" :key="id" type="button" class="sf-btn" :class="{ on: plane === id }" @click="choose(id)">{{ name }}</button>
      </div>
      <label class="cw-ctl"><span>Переріз: <b>{{ index }}</b></span><input v-model.number="index" type="range" min="0" :max="last" step="1" aria-label="Номер перерізу" /></label>
      <p>Решта зрізів показана в чотири рази грубшою сіткою; перше гортання завантажить {{ num(data.bin_gzip / 1e6, 1) }} МБ. Графік і відсотки й далі стосуються зрізу {{ K }}.</p>
    </details>
  </div>
</template>

<style scoped>
.cw-grid { display: grid; grid-template-columns: minmax(0, 300px) minmax(0, 1fr); gap: 18px; align-items: center; }
.cw-frame { position: relative; background: #000; border-radius: 10px; overflow: hidden; }
.cw-frame canvas { display: block; width: 100%; height: 100%; cursor: crosshair; touch-action: pan-y; }
.cw-frame span { position: absolute; font: 600 13px var(--vp-font-family-base); color: #fff; text-shadow: 0 0 4px #000, 0 0 4px #000; pointer-events: none; }
.e0 { top: 5px; left: 50%; transform: translateX(-50%); } .e1 { bottom: 5px; left: 50%; transform: translateX(-50%); }
.e2 { left: 8px; top: 50%; transform: translateY(-50%); } .e3 { right: 8px; top: 50%; transform: translateY(-50%); }
.cw-wait { position: absolute; inset: 0; display: grid; place-items: center; color: #ddd; font-size: 14.5px; }
.cw-bar { fill: var(--f-text-3); opacity: .55; }
.cw-win { fill: color-mix(in srgb, var(--f-train) 16%, transparent); stroke: var(--f-train); stroke-width: 1.8; }
.cw-chip { stroke: var(--f-line); stroke-width: 1.2; }
.cw-hu { min-height: 24px; font-size: 14.5px; color: var(--f-text-2); text-align: center; }
.cw-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.cw-row .on { border-color: var(--f-train); color: var(--f-train); background: color-mix(in srgb, var(--f-train) 9%, var(--f-surface)); }
.cw-ctl { display: flex; align-items: center; gap: 16px; margin-top: 6px; font-size: 16px; }
.cw-ctl span { min-width: 130px; } .cw-ctl b { font-family: var(--vp-font-family-mono); }
.cw-ctl input { flex: 1; min-width: 0; height: 40px; accent-color: var(--f-train); }
.cw-out { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 8px; }
.cw-out div { padding: 10px 14px; border: 1px solid var(--f-line); border-left-width: 4px; border-radius: 12px; font-size: 14.5px; line-height: 1.4; color: var(--f-text-2); background: var(--f-surface); }
.cw-out b { display: block; font-size: 21px; color: var(--f-text); font-variant-numeric: tabular-nums; }
.cw-out .black { border-left-color: var(--f-text); } .cw-out .white { border-left-color: var(--f-line); } .cw-out .gap { border-left-color: var(--f-train); }
.cw-more { margin-top: 12px; font-size: 15px; } .cw-more summary { cursor: pointer; font-weight: 600; }
.cw-more p, .cw-note { margin: 8px 0 0; font-size: 14.5px; line-height: 1.45; color: var(--f-text-2); }
/* у показі на весь екран графік і ручки мають вміститися разом */
:global(.dk-zoom .cw-ct .cw-grid) { grid-template-columns: 290px 480px; justify-content: center; gap: 60px; }
:global(.dk-zoom .cw-ct .cw-ctl input) { height: 30px; }
@media (max-width: 640px) {
  .cw-grid { grid-template-columns: 1fr; } .cw .dg text.sm { font-size: 15px; }
  .cw-out { grid-template-columns: 1fr; gap: 6px; } .cw-out b { display: inline; margin-right: 8px; } .cw-ctl span { min-width: 112px; }
}
</style>
