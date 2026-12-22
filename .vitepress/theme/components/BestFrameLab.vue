<script setup lang="ts">
/* Лекція 15: вибрати в УЗД-відео один придатний кадр і порівняти себе з моделлю та правилом «останній кадр».
   Кадри й оцінки (тест авторів набору, Zenodo 17655183) — tools/figs/15_mod_assets.py. */
import { computed, onMounted, ref, watch } from 'vue'
import { withBase } from 'vitepress'
import data from '../../data/lec15_frames.json'

type Clip = { src: string; n: number; cols: number; rows: number; w: number; y: number[]; best: number; p: number[] }
const clips = data as Clip[]
const k = ref(0)
const at = ref(clips.map(c => Math.floor(c.n / 2)))
const open = ref(clips.map(() => false))
const canvas = ref<HTMLCanvasElement | null>(null)
const pics: (HTMLImageElement | undefined)[] = []
const c = computed(() => clips[k.value])
function draw() {
  const el = canvas.value, i = k.value, q = clips[i]
  if (!el) return
  if (!pics[i]) { const m = new Image(); m.onload = draw; m.src = withBase(q.src); pics[i] = m; return }
  if (!pics[i]!.complete) return
  const f = at.value[i]
  el.getContext('2d')!.drawImage(pics[i]!, (f % q.cols) * q.w, Math.floor(f / q.cols) * q.w, q.w, q.w, 0, 0, el.width, el.height)
}
onMounted(draw)
watch([k, at], draw, { deep: true })
const move = (d: number) => { if (!open.value[k.value]) at.value[k.value] = Math.max(0, Math.min(c.value.n - 1, at.value[k.value] + d)) }
const look = (f: number) => { at.value[k.value] = f }
const mine = ref<number[]>(clips.map(() => -1))
function check() { mine.value[k.value] = at.value[k.value]; open.value[k.value] = true }
const rows = computed(() => [
  { t: 'ви', role: 'train', f: mine.value[k.value] },
  { t: 'модель', role: 'enc', f: c.value.best },
  { t: 'останній', role: 'unc', f: c.value.n - 1 },
])
const score = computed(() => {
  const d = clips.map((q, i) => i).filter(i => open.value[i])
  const s = (f: (i: number) => number) => d.filter(i => clips[i].y[f(i)] === 1).length
  return { n: d.length, me: s(i => mine.value[i]), model: s(i => clips[i].best), last: s(i => clips[i].n - 1) }
})
</script>

<template>
  <div class="uk-sf bf">
    <div class="bf-tabs" role="group" aria-label="Яке відео"><button v-for="(q, i) in clips" :key="i" type="button" class="sf-btn" :class="{ primary: k === i }" :aria-pressed="k === i" @click="k = i">Відео {{ i + 1 }}</button></div>
    <div class="bf-main">
      <canvas ref="canvas" width="520" height="520" role="img" :aria-label="`Кадр ${at[k] + 1} з ${c.n}`" />
      <div class="bf-side">
        <div class="bf-q">За яким кадром ви міряли б? Має бути видно і лобкове зчеплення вгорі, і голову плода.</div>
        <div class="bf-n">кадр {{ at[k] + 1 }} <span>із {{ c.n }}</span></div>
        <input type="range" min="0" :max="c.n - 1" :value="at[k]" aria-label="Номер кадру" @input="look(+($event.target as HTMLInputElement).value)">
        <div v-if="!open[k]" class="bf-btns"><button type="button" class="sf-btn" aria-label="Попередній кадр" @click="move(-1)">←</button><button type="button" class="sf-btn" aria-label="Наступний кадр" @click="move(1)">→</button><button type="button" class="sf-btn primary" @click="check">Беру цей кадр</button></div>
        <template v-else>
          <div class="bf-strip" aria-label="Розмітка експерта"><i v-for="(y, f) in c.y" :key="f" :class="{ y }" /></div>
          <div class="bf-key"><i class="y" /> потрібна площина за розміткою експерта</div>
          <button v-for="r in rows" :key="r.t" type="button" class="bf-row" :class="'r-' + r.role" @click="look(r.f)"><span>{{ r.t }}</span><span>кадр {{ r.f + 1 }}</span><b :class="c.y[r.f] ? 'ok' : 'no'">{{ c.y[r.f] ? 'придатний' : 'ні' }}</b></button>
        </template>
      </div>
    </div>
    <div class="bf-sum"><template v-if="score.n">Рахунок після {{ score.n }} відео: ви {{ score.me }}, модель {{ score.model }}, останній кадр {{ score.last }}. </template>Три відео нічого не доводять: ці підібрано, щоб показати різні випадки.</div>
  </div>
</template>

<style scoped>
.bf { container-type: inline-size; }
@container (min-width: 900px) { .bf-main { grid-template-columns: 372px minmax(0, 1fr) !important; } }
.bf-tabs { display: flex; gap: 8px; margin-bottom: 10px; }
.bf-main { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); gap: 18px; align-items: center; }
.bf canvas { width: 100%; height: auto; border-radius: 12px; background: #000; display: block; }
.bf-q { margin: 0 0 8px; font-size: 15.5px; line-height: 1.45; } .bf-n { font-size: 26px; font-weight: 700; } .bf-n span { font-size: 16px; font-weight: 400; color: var(--f-text-2); }
.bf input { width: 100%; margin: 8px 0 12px; } .bf-btns { display: flex; gap: 8px; }
.bf-strip { display: flex; gap: 2px; } .bf-strip i { flex: 1; height: 16px; border-radius: 2px; background: var(--f-frozen); opacity: .45; } .bf-strip i.y { background: var(--f-out); opacity: 1; }
.bf-key { margin: 4px 0 8px; font-size: 14px; color: var(--f-text-2); } .bf-key i { display: inline-block; width: 12px; height: 12px; border-radius: 2px; background: var(--f-out); vertical-align: -1px; }
.bf-row { display: grid; grid-template-columns: 1.3fr 1fr 1fr; width: 100%; padding: 6px 12px; margin-top: 6px; border: 1px solid var(--f-line); border-left-width: 4px; border-radius: 9px; background: var(--f-surface); font-size: 15.5px; text-align: left; cursor: pointer; }
.r-train { border-left-color: var(--f-train); } .r-enc { border-left-color: var(--f-enc); } .r-unc { border-left-color: var(--f-unc); }
.bf-row .ok { color: var(--f-out); } .bf-row .no { color: var(--f-pink); }
.bf-sum { margin: 10px 0 0; font-size: 14.5px; line-height: 1.5; color: var(--f-text-2); }
@media (max-width: 640px) { .bf-main { grid-template-columns: 1fr; } .bf canvas { max-width: 300px; margin: 0 auto; } }
</style>
