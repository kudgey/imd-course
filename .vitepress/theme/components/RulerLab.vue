<script setup lang="ts">
/* Лекція 03: той самий відрізок у пікселях — скільки це міліметрів на рентгенограмі, КТ, МРТ і УЗД.
   Дані: tools/figs/03_mod_assets.py. Відстань трубка — детектор 180 см прийнято. */
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import data from '../../data/lec03_ruler.json'

type Item = { key: string; name: string; src: string; grid: number; what: string; seg: number[]; down: boolean; tag: number | null; true: number | null; orig?: number; depth_px?: number }
const items = data.items as Item[]
const i = ref(0), base = ref(items[0].seg[2]), gap = ref(10), depth = ref(16), half = ref(false)  // base — довжина в пікселях вихідного знімка
const it = computed(() => items[i.value])
const len = computed({ get: () => base.value / (half.value ? 2 : 1), set: v => { base.value = v * (half.value ? 2 : 1) } })
const what = computed(() => base.value === it.value.seg[2] ? it.value.what : 'відрізок')           // зсунутий відрізок — уже не орган
const word = computed(() => {
  if (len.value % 1) return 'пікселя'
  const a = len.value % 10, b = len.value % 100
  return a === 1 && b !== 11 ? 'піксель' : a > 1 && a < 5 && (b < 12 || b > 14) ? 'пікселі' : 'пікселів'
})
const uk = (v: number, d = 0) => v.toFixed(d).replace('.', ',')
const px = computed(() => uk(len.value, len.value % 1 ? 1 : 0))
const mag = computed(() => data.sdd / (data.sdd - gap.value))
const step = computed(() => it.value.key === 'us' ? depth.value * 10 / it.value.depth_px! : it.value.key === 'xr' ? it.value.true! / mag.value : it.value.true! * (half.value ? 2 : 1))
const real = computed(() => len.value * step.value)
const byTag = computed(() => it.value.tag === null ? null : len.value * it.value.tag)
const same = computed(() => byTag.value !== null && Math.abs(byTag.value - real.value) < 0.05)
const max = computed(() => {
  const full = Math.floor(it.value.grid * (it.value.down ? 0.7 : 0.55))
  return half.value ? Math.floor(full / 2) : full
})
const seg = computed(() => {
  const [x, y, l] = it.value.seg, d = (base.value - l) / 2, g = it.value.grid
  return it.value.down ? { x1: x / g, x2: x / g, y1: y / g, y2: (y + base.value) / g } : { x1: (x - d) / g, x2: (x + l + d) / g, y1: y / g, y2: y / g }
})
const why = computed(() => {
  const m = it.value                                     // у УЗД кроку немає, тож рядки з ним складаємо лише для свого знімка
  if (m.key === 'us') return 'Відео збережено без службових записів. Глибину можна лише припустити, і міліметри змінюються разом із нею.'
  if (m.key === 'xr') return `Крок ${uk(m.tag!, 3)} мм у таблиці набору — для оригіналу з ${m.orig} стовпців. Файл зменшено до ${m.grid}, тож піксель став ${uk(m.true!, 3)} мм. І це ще на детекторі.`
  if (half.value) return 'Кожен піксель тепер накриває два старі, а тег цього не знає.'
  return m.key === 'ct' ? 'Крок записано для самого тіла. Тегу можна вірити, доки розмір знімка не змінили.' : 'Крок записано для самого тіла, як у КТ. Без одиниць тут лише яскравість.'
})
function choose(k: number) { i.value = k; half.value = false; base.value = items[k].seg[2] }
</script>

<template>
  <div class="uk-sf rl">
    <div class="rl-tabs" role="group" aria-label="Модальність">
      <button v-for="(m, k) in items" :key="m.key" type="button" class="sf-btn" :class="{ primary: k === i }" :aria-pressed="k === i" @click="choose(k)">{{ m.name }}</button>
    </div>
    <div class="rl-body">
      <div class="rl-pic">
        <img :src="withBase(it.src)" :alt="`${it.name}: ${it.what}`" :class="{ half }" />
        <svg viewBox="0 0 1 1" aria-hidden="true">
          <line v-bind="seg" />
          <template v-if="it.down"><line :x1="seg.x1 - .025" :x2="seg.x1 + .025" :y1="seg.y1" :y2="seg.y1" /><line :x1="seg.x1 - .025" :x2="seg.x1 + .025" :y1="seg.y2" :y2="seg.y2" /></template>
          <template v-else><line :x1="seg.x1" :x2="seg.x1" :y1="seg.y1 - .025" :y2="seg.y1 + .025" /><line :x1="seg.x2" :x2="seg.x2" :y1="seg.y1 - .025" :y2="seg.y1 + .025" /></template>
        </svg>
      </div>
      <div class="rl-side">
        <p class="rl-what">{{ what }}: <b>{{ px }} {{ word }}</b></p>
        <div class="rl-num">
          <div class="rl-tile tag"><span>за записаним кроком</span><b>{{ byTag === null ? '—' : uk(byTag) + ' мм' }}</b><small>{{ it.tag === null ? 'кроку у файлі немає' : `${px} · ${uk(it.tag, 3)}` }}</small></div>
          <div class="rl-tile real" :class="{ same }"><span>{{ it.key === 'us' ? 'якщо глибина ' + depth + ' см' : it.key === 'xr' ? 'у тілі' : 'насправді' }}</span><b>{{ uk(real) }} мм</b><small>{{ px }} · {{ uk(step, 3) }}</small></div>
        </div>
        <p class="rl-why" aria-live="polite">{{ why }}</p>
        <label>відрізок, пікселів <input v-model.number="len" type="range" :key="`${it.key}${half}`" :min="half ? 4 : 8" :max="max" step="1" aria-label="Довжина відрізка в пікселях" /></label>
        <label v-if="it.key === 'xr'">серце від детектора, {{ gap }} см <input v-model.number="gap" type="range" min="0" max="30" step="1" aria-label="Відстань від детектора, см" /></label>
        <label v-else-if="it.key === 'us'">глибина кадру, {{ depth }} см <input v-model.number="depth" type="range" min="12" max="22" step="1" aria-label="Глибина кадру, см" /></label>
        <button v-else type="button" class="sf-btn" :class="{ primary: half }" :aria-pressed="half" @click="half = !half">{{ half ? 'Повернути розмір' : 'Зменшити знімок удвічі, тег не міняти' }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.rl-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
.rl-body { display: grid; grid-template-columns: min(330px, 43%) minmax(0, 1fr); gap: 20px; padding: 14px; border: 1px solid var(--f-line); border-radius: 16px; background: var(--f-surface); box-shadow: var(--f-shadow); }
.rl-pic { position: relative; align-self: start; }
.rl-pic img { display: block; width: 100%; aspect-ratio: 1; border-radius: 10px; background: #000; margin: 0; }
.rl-pic img.half { image-rendering: pixelated; }
.rl-pic svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.rl-pic line { stroke: #f2a93b; stroke-width: .009; }
.rl-side { display: flex; flex-direction: column; gap: 10px; font-size: 15.5px; }
.rl-side p { margin: 0; }
.rl-num { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.rl-tile { display: flex; flex-direction: column; gap: 2px; padding: 10px 12px; border-radius: 12px; border: 1px solid var(--f-line); border-top: 4px solid var(--f-unc); }
.rl-tile.real { border-top-color: var(--f-out); }
.rl-tile span { font-size: 14px; line-height: 1.35; color: var(--f-text-2); }
.rl-tile b { font-size: 30px; line-height: 1.15; white-space: nowrap; font-variant-numeric: tabular-nums; }
.rl-tile small { font-size: 14px; color: var(--f-text-2); font-variant-numeric: tabular-nums; }
.rl-why { min-height: 4.4em; line-height: 1.45; color: var(--f-text-2); }
.rl-side label { display: grid; gap: 2px; font-size: 15px; color: var(--f-text-2); font-variant-numeric: tabular-nums; }
.rl-side input { width: 100%; height: 32px; accent-color: var(--f-train); }
@media (max-width: 640px) { .rl-body { grid-template-columns: 1fr; padding: 10px; } .rl-tile b { font-size: 25px; } }
</style>
