<script setup lang="ts">
/* Лекція 06: читач сам добирає поріг, відкриття й «лише найбільшу пляму» на МРТ (дві послідовності) та УЗД і бачить Dice
   з маскою фахівців. МРТ — MSD BRATS_457 (CC BY-SA 4.0), УЗД — Zenodo 17655183 (CC BY 4.0). Дані: tools/figs/06_mod_assets.py. */
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import data from '../../data/lec06_mask.json'

type Px = { v: Uint8ClampedArray; m: Uint8Array; w: Uint8Array }
const clips = data.clips
const which = ref(0), t = ref(clips[0].otsu), r = ref(0), big = ref(false), failed = ref(false)
const px = shallowRef<Px[]>([]), cv = ref<HTMLCanvasElement | null>(null)
const c = computed(() => clips[which.value])
const f = (v: number, d = 3) => v.toFixed(d).replace('.', ',')

const read = (src: string, n: number) => new Promise<Uint8ClampedArray>((ok, no) => {
  const im = new Image()
  im.onload = () => {
    const q = document.createElement('canvas'); q.width = q.height = n
    const x = q.getContext('2d', { willReadFrequently: true })!
    x.drawImage(im, 0, 0)
    const d = x.getImageData(0, 0, n, n).data
    ok(Uint8ClampedArray.from({ length: n * n }, (_, i) => d[4 * i]))
  }
  im.onerror = no; im.src = src
})

/* ерозія (all) чи дилатація (any) диском радіуса r */
function morph(a: Uint8Array, n: number, rad: number, all: boolean) {
  const off: [number, number][] = []
  for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) if (x * x + y * y <= rad * rad) off.push([y, x])
  const out = new Uint8Array(n * n)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let hit = all
    for (const [dy, dx] of off) {
      const i = y + dy, j = x + dx, v = i >= 0 && j >= 0 && i < n && j < n ? a[i * n + j] : 0
      if (all ? !v : v) { hit = !all; break }
    }
    out[y * n + x] = hit ? 1 : 0
  }
  return out
}
/* плями: сусідство через сторону; найбільша і кількість */
function blobs(a: Uint8Array, n: number) {
  const lab = new Int32Array(n * n); let k = 0, best = 0, size = 0
  for (let s = 0; s < n * n; s++) {
    if (!a[s] || lab[s]) continue
    k++; const stack = [s]; lab[s] = k; let q = 0
    while (stack.length) {
      const i = stack.pop()!, x = i % n; q++
      for (const j of [i - n, i + n, x ? i - 1 : -1, x < n - 1 ? i + 1 : -1]) if (j >= 0 && j < n * n && a[j] && !lab[j]) { lab[j] = k; stack.push(j) }
    }
    if (q > size) { size = q; best = k }
  }
  return { k, lab, best }
}
const mask = computed(() => {
  const p = px.value[which.value], n = c.value.n
  if (!p) return null
  let a = Uint8Array.from(p.v, (v, i) => (p.w[i] && (c.value.dark ? v <= t.value : v > t.value) ? 1 : 0))
  if (r.value) a = morph(morph(a, n, r.value, true), n, r.value, false)
  const b = blobs(a, n)
  if (big.value) a = a.map((v, i) => (v && b.lab[i] === b.best ? 1 : 0))
  let both = 0, s = 0, g = 0, z = 0
  for (let i = 0; i < n * n; i++) { both += a[i] & p.m[i]; s += a[i]; g += p.m[i]; z += p.w[i] }
  return { a, dice: s + g ? (2 * both) / (s + g) : 0, share: s / z, k: big.value ? Math.min(b.k, 1) : b.k }
})
function draw() {
  const x = cv.value?.getContext('2d'), p = px.value[which.value], q = mask.value, n = c.value.n
  if (!x || !p || !q) return
  const im = x.createImageData(n, n)
  for (let i = 0; i < n * n; i++) {
    const v = p.v[i], on = q.a[i], y = i % n
    const edge = p.m[i] && (!p.m[i - 1] || !p.m[i + 1] || !p.m[i - n] || !p.m[i + n] || y === 0)
    const col = edge ? [0, 190, 96] : on ? [v * .4 + 207 * .6, v * .4 + 63 * .6, v * .4 + 138 * .6] : [v, v, v]
    im.data.set([...col, 255], 4 * i)
  }
  x.putImageData(im, 0, 0)
}
function choose(i: number) { which.value = i; t.value = clips[i].otsu; r.value = 0; big.value = false }
watch([mask, cv], draw, { flush: 'post' })
onMounted(async () => {
  try {
    px.value = await Promise.all(clips.map(async q => {
      const [v, m, w] = await Promise.all([read(q.img, q.n), read(q.mask, q.n), read(q.where, q.n)])
      const bin = (a: Uint8ClampedArray) => Uint8Array.from(a, z => (z > 127 ? 1 : 0))
      return { v, m: bin(m), w: bin(w) }
    }))
  } catch { failed.value = true }
})
</script>

<template>
  <div class="uk-sf mb">
    <div class="mb-tabs" role="group" aria-label="Знімок">
      <button v-for="(q, i) in clips" :key="q.title" type="button" class="sf-btn" :class="{ primary: i === which }" :aria-pressed="i === which" @click="choose(i)">{{ q.title }}</button>
    </div>
    <div class="mb-top">
      <div class="mb-pic">
        <canvas ref="cv" :width="c.n" :height="c.n" role="img" :aria-label="`${c.title}: Dice ${mask ? f(mask.dice) : '—'}`" />
        <span v-if="!px.length">{{ failed ? 'Знімок не завантажився' : 'Завантаження…' }}</span>
      </div>
      <div class="mb-side">
        <p>Шукаємо: <b>{{ c.what }}</b>. <i class="g" /> контур фахівців, <i class="p" /> ваша маска.</p>
        <label class="mb-ctl"><span>{{ c.dark ? 'темніше за' : 'світліше за' }} <b>{{ t }}</b></span><input v-model.number="t" type="range" min="0" max="255" step="1" aria-label="Поріг" /></label>
        <label class="mb-ctl"><span>відкриття <b>{{ r }}</b> px</span><input v-model.number="r" type="range" min="0" max="4" step="1" aria-label="Радіус відкриття, пікселів" /></label>
        <div class="mb-tabs">
          <button type="button" class="sf-btn" :aria-pressed="big" :class="{ primary: big }" @click="big = !big">Лише найбільша пляма</button>
          <button type="button" class="sf-btn" @click="choose(which)">Поріг Оцу: {{ c.otsu }}</button>
        </div>
        <div class="mb-out" aria-live="polite">
          <div class="ok"><b>{{ mask ? f(mask.dice) : '—' }}</b>Dice з маскою фахівців</div>
          <div><b>{{ mask ? `${f(100 * mask.share, 0)} %` : '—' }}</b>у масці, {{ c.zone }} — 100 %</div>
          <div><b>{{ mask ? mask.k : '—' }}</b>окремих плям</div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.mb-tabs { display: flex; flex-wrap: wrap; gap: 8px; }
.mb-top { display: grid; grid-template-columns: 300px 1fr; gap: 20px; align-items: center; margin-top: 12px; }
.mb-pic { position: relative; background: #000; border-radius: 10px; overflow: hidden; line-height: 0; }
.mb-pic canvas { width: 100%; height: auto; image-rendering: pixelated; }
.mb-pic span { position: absolute; inset: 0; display: grid; place-items: center; color: #fff; font-size: 14px; line-height: 1.3; }
.mb-side { display: grid; gap: 10px; }
.mb-side p { margin: 0; font-size: 15px; line-height: 1.5; color: var(--f-text-2); } .mb-side p b { color: var(--f-text); }
.mb-side i { display: inline-block; width: 14px; height: 12px; border-radius: 3px; vertical-align: -1px; } .mb-side i.g { border: 2.5px solid rgb(0, 190, 96); } .mb-side i.p { background: var(--f-pink); opacity: .75; }
.mb-ctl { display: flex; align-items: center; gap: 14px; font-size: 16px; }
.mb-ctl span { min-width: 140px; font-variant-numeric: tabular-nums; }
.mb-ctl input { flex: 1; min-width: 0; height: 32px; accent-color: var(--f-train); }
.mb-out { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.mb-out div { padding: 8px 12px; border: 1px solid var(--f-line); border-left: 4px solid var(--f-pink); border-radius: 12px; font-size: 14px; line-height: 1.35; color: var(--f-text-2); background: var(--f-surface); }
.mb-out .ok { border-left-color: var(--f-out); }
.mb-out b { display: block; font-size: 21px; color: var(--f-text); font-variant-numeric: tabular-nums; }
@media (max-width: 640px) { .mb-top { grid-template-columns: 1fr; } .mb-pic { max-width: 300px; margin: 0 auto; } .mb-out { grid-template-columns: 1fr; gap: 6px; } .mb-out b { display: inline; margin-right: 8px; } .mb-ctl span { min-width: 124px; } }
</style>
