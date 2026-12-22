<script setup lang="ts">
/* Одна зміна знімка і три різні відповіді: клас, легені, рамка (лекція 05). Дані: tools/gen_lec05_choice.py. */
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import data from '../../data/lec05_choice.json'

const N = data.side, C = N / 2
const step = ref(2)
const flip = ref(false)
const swap = ref(false)   // мітки 3 і 4 поміняно місцями
const row = computed(() => data.angles[step.value])
const f = (v: number, n: number) => v.toFixed(n).replace('.', ',')

type P = [number, number]
const move = ([x, y]: P): P => {
  const t = row.value.angle * Math.PI / 180, a = (flip.value ? N - x : x) - C, b = y - C
  return [C + a * Math.cos(t) - b * Math.sin(t), C + a * Math.sin(t) + b * Math.cos(t)]
}
const tr = computed(() => `rotate(${row.value.angle} ${C} ${C})` + (flip.value ? ` translate(${N} 0) scale(-1 1)` : ''))
const [x0, y0, x1, y1] = data.box
const corners = computed(() => ([[x0, y0], [x1, y0], [x1, y1], [x0, y1]] as P[]).map(move))
const box = computed(() => {
  const xs = corners.value.map(p => p[0]), ys = corners.value.map(p => p[1])
  const x = Math.min(...xs), y = Math.min(...ys)
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }
})
const marks = computed(() => ([[150, 215], [372, 215]] as P[]).map((p, i) => {
  const [x, y] = move(p), isLeft = (i === 1) !== swap.value
  return { x, y, name: isLeft ? 'ліва' : 'права', cls: isLeft ? 'ac-l' : 'ac-r' }
}))

const cls = computed(() => flip.value ? ['warn', 'мітка та сама', 'але всі органи тепер з іншого боку: таких людей майже не буває']
  : row.value.angle > 15 ? ['warn', 'мітка та сама', `але так криво не знімають, і ${f(row.value.lost, 0)} % кадру випало за край`]
    : ['ok', 'мітка та сама', row.value.angle ? `за край випало ${f(row.value.lost, 0)} % кадру` : 'знімок не змінено'])
const lungs = computed(() => flip.value !== swap.value ? ['bad', 'мітки хибні', '«ліва» стоїть там, де в усіх інших права'
  + (flip.value ? ': їх треба поміняти місцями' : ': міняти мітки без дзеркала не можна')]
  : ['ok', 'мітки правильні', flip.value ? '«ліва» знову там, де в усіх інших' : row.value.angle ? 'маску повернуто разом зі знімком' : 'знімок не змінено'])
const extra = computed(() => f(100 * (1 - 1 / row.value.grow), 0))   // частка нової рамки поза повернутою старою
const frame = computed(() => row.value.angle ? [row.value.angle > 15 ? 'bad' : 'warn', `рамка ×${f(row.value.grow, 2)}`,
  `рамка не вміє нахилятися, тож ${extra.value} % її площі — зайве`]
    : ['ok', 'рамка точна', flip.value ? 'переїхала разом зі знімком' : 'знімок не змінено'])
</script>

<template>
  <div class="uk-sf ac">
    <div class="dg-wrap ac-pics">
      <figure class="ac-src">
        <svg class="dg narrow" viewBox="0 0 512 512" role="img" aria-label="Вихідний знімок: права легеня ліворуч на кадрі, ліва праворуч, рамка навколо газового міхура шлунка">
          <image :href="withBase('/figs/steps/05_cxr.webp')" width="512" height="512" />
          <rect :x="x0" :y="y0" :width="x1 - x0" :height="y1 - y0" class="ln pink fat" />
          <text x="150" y="215" class="b c ac-r">права</text><text x="372" y="215" class="b c ac-l">ліва</text>
        </svg>
        <figcaption>вихідний знімок</figcaption>
      </figure>
      <figure>
        <svg class="dg narrow" viewBox="0 0 512 512" role="img" :aria-label="`Поворот ${row.angle}°, ${flip ? 'з віддзеркаленням' : 'без віддзеркалення'}: ${cls[1]}; ${lungs[1]}; ${frame[1]}`">
          <rect width="512" height="512" fill="#000" />
          <g :transform="tr"><image :href="withBase('/figs/steps/05_cxr.webp')" width="512" height="512" /></g>
          <polygon :points="corners.map(p => p.join()).join(' ')" class="ln pink dash ac-tilt" />
          <rect :x="box.x" :y="box.y" :width="box.w" :height="box.h" class="ln pink fat" />
          <text v-for="(m, i) in marks" :key="i" :x="m.x" :y="m.y" :class="['b c', m.cls]">{{ m.name }}</text>
        </svg>
        <figcaption>{{ flip ? 'після зміни: літера L читається, бо у файлі вона дзеркальна' : 'після зміни' }}</figcaption>
      </figure>
    </div>
    <label class="ac-ctl"><span>Поворот: <b>{{ row.angle }}°</b></span>
      <input v-model.number="step" type="range" min="0" :max="data.angles.length - 1" step="1" aria-label="Кут повороту" :aria-valuetext="`${row.angle}°`" /></label>
    <div class="ac-checks">
      <label class="ac-ctl ac-flip"><input v-model="flip" type="checkbox" /> <span>віддзеркалити</span></label>
      <label class="ac-ctl ac-flip"><input v-model="swap" type="checkbox" /> <span>поміняти мітки 3 ↔ 4</span></label>
    </div>
    <div class="ac-out" aria-live="polite">
      <div v-for="[name, v] in ([['Є знахідка чи немає', cls], ['Ліва і права легені', lungs], ['Рамка навколо об’єкта', frame]] as [string, string[]][])" :key="name" :class="v[0]">
        <i>{{ name }}</i><b>{{ v[1] }}</b>{{ v[2] }}
      </div>
    </div>
  </div>
</template>

<style scoped>
.ac-pics { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.ac-pics figure { margin: 0; min-width: 0; }
.ac-pics svg { border-radius: 8px; }
.ac-pics figcaption { margin-top: 6px; text-align: center; font-size: 14.5px; color: var(--f-text-2); }
.ac .dg text { font-size: 30px; paint-order: stroke; stroke: #000; stroke-width: 6px; stroke-linejoin: round; }
.ac .dg text.ac-r { fill: #e5aa3a; } .ac .dg text.ac-l { fill: #58a3f2; }
.ac .dg .ln.pink { stroke: #ff7cc0; } .ac .dg .ln.fat { stroke-width: 5; } .ac .dg .ac-tilt { stroke-width: 3; stroke-dasharray: 9 7; }
.ac-ctl { display: flex; align-items: center; gap: 16px; margin-top: 12px; font-size: 16px; }
.ac-ctl span { min-width: 130px; } .ac-ctl b { font-family: var(--vp-font-family-mono); }
.ac-ctl input[type=range] { flex: 1; min-width: 0; height: 40px; accent-color: var(--f-train); }
.ac-checks { display: flex; flex-wrap: wrap; gap: 0 28px; margin-top: 2px; }
.ac-flip { gap: 10px; min-height: 40px; margin-top: 0; cursor: pointer; } .ac-flip span { min-width: 0; } .ac-flip input { width: 22px; height: 22px; accent-color: var(--f-train); }
.ac-out { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 8px; }
.ac-out div { padding: 10px 14px; border: 1px solid var(--f-line); border-left-width: 4px; border-radius: 12px; font-size: 14.5px; line-height: 1.4; color: var(--f-text-2); background: var(--f-surface); }
.ac-out i { display: block; font-style: normal; } .ac-out b { display: block; font-size: 19px; color: var(--f-text); font-variant-numeric: tabular-nums; }
.ac-out .ok { border-left-color: var(--f-out); } .ac-out .bad { border-left-color: var(--f-pink); } .ac-out .warn { border-left-color: var(--f-unc); }
/* показ на весь екран: знімки ліворуч, керування й три відповіді праворуч */
:global(.dk-zoom .ac) { display: grid; grid-template-columns: 660px minmax(0, 1fr); grid-template-rows: auto auto 1fr; gap: 0 20px; align-items: start; }
:global(.dk-zoom .ac .ac-pics) { grid-row: 1 / 4; } :global(.dk-zoom .ac .ac-out) { grid-template-columns: 1fr; gap: 8px; } :global(.dk-zoom .ac .ac-ctl) { margin-top: 0; }
@media (max-width: 640px) { .ac-pics { grid-template-columns: 1fr; } .ac-src { display: none; } .ac-out { grid-template-columns: 1fr; gap: 6px; } }
</style>
