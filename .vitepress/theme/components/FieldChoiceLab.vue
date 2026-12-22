<script setup lang="ts">
/* Яке поле додати до знімка і чи вірити приросту (лекція 14). Дані: tools/gen_lec14_fields.py.
   Рядок даних: [знімків, приріст AUC, межі 95 % інтервалу, у скількох із 10 повторів інтервал вищий від нуля, AUC знімка, AUC зі зданим полем]. */
import { computed, ref, watch } from 'vue'
import data from '../../data/lec14_fields.json'

type Row = [number, number, number, number, number, number, number]
const D = data as unknown as Record<string, Record<string, Row>>
const fields = [
  { key: 'вік', name: 'вік', when: 'до знімка' },
  { key: 'стать', name: 'стать', when: 'до знімка' },
  { key: 'вік і стать', name: 'вік і стать', when: 'до знімка' },
  { key: 'місце збору', name: 'місце збору', when: 'до знімка' },
  { key: 'висновок', name: 'висновок рентгенолога', when: 'після знімка' },
] as const
const verdict: Record<string, [string, string]> = {
  'вік': ['Рано. Нуль лежить в інтервалі: такий приріст міг вийти й випадково. Вік дешевий і відомий заздалегідь, тож його варто перевірити на більшому наборі, але обіцяти поліпшення не можна.',
    'Обережне рішення. Нуль лежить в інтервалі, тож користь не доведено. Це не доказ, що віку не треба: на більшому наборі відповідь може змінитися.'],
  'стать': ['Рано. Нуль лежить в інтервалі, а в Montgomery приріст узагалі від’ємний.',
    'Так. Нуль лежить в інтервалі, а в Montgomery приріст від’ємний. Користі ці дані не показали.'],
  'вік і стать': ['Ризиковано. У цьому повторі інтервал ледь вищий від нуля, а у восьми з десяти містить його. Приріст видно лише в Shenzhen, тож новій лікарні потрібна власна перевірка.',
    'Обґрунтовано. У цьому повторі інтервал ледь вищий від нуля, але у восьми з десяти містить його. Точніше сказати «не доведено», ніж «не допомагає».'],
  'місце збору': ['Не варто. Приросту немає: саме місце майже не пов’язане з міткою (AUC 0,526). А в третій лікарні це поле не матиме змісту.',
    'Так. Приросту немає: саме місце майже не пов’язане з міткою (AUC 0,526). До того ж у третій лікарні це поле не матиме змісту.'],
  'висновок': ['Не можна, хоч інтервал і чудовий. Висновок пишуть після знімка, і в ньому вже лежить мітка. Інтервал міряє випадковість, а витоку мітки не бачить.',
    'Так, і саме тому, що висновок пишуть після знімка і в ньому вже лежить мітка. Інтервал міряє випадковість, а витоку мітки не бачить.'],
}
const pick = ref('вік'), take = ref<boolean | null>(null)
watch(pick, () => { take.value = null })

const LIM = 0.03, X0 = 380, W = 350
const x = (v: number) => X0 + W * Math.max(-1, Math.min(1, v / LIM))
const num = (v: number, d = 3) => Math.abs(v).toFixed(d).replace('.', ',')
const sg = (v: number) => { const t = num(v); return t === '0,000' ? t : (v > 0 ? '+' : '−') + t }
const names = { 'усі': 'усі знімки', Montgomery: 'Montgomery', Shenzhen: 'Shenzhen' } as const
const rows = computed(() => Object.entries(names).map(([k, name], i) => {
  const [n, d, lo, hi] = D[pick.value][k]
  return { name: `${name}, ${n}`, d, lo, hi, off: lo > LIM, y: 36 + 82 * i }
}))
const all = computed(() => D[pick.value]['усі'])
const cur = computed(() => fields.find(f => f.key === pick.value)!)
const label = computed(() => `${cur.value.name}: ` + rows.value.map(r => `${r.name} знімків, приріст ${sg(r.d)}, інтервал від ${sg(r.lo)} до ${sg(r.hi)}`).join('; '))
</script>

<template>
  <div class="uk-sf fc">
    <div class="fc-pick" role="group" aria-label="Поле, яке додають до знімка">
      <button v-for="f in fields" :key="f.key" type="button" class="sf-btn" :class="{ on: pick === f.key }" :aria-pressed="pick === f.key" @click="pick = f.key">{{ f.name }}</button>
    </div>
    <div class="fc-when">Поле відоме <b>{{ cur.when }}</b>. AUC на всіх 638 знімках: лише знімок {{ num(all[5], 4) }}, разом із полем {{ num(all[6], 4) }}. Вище від нуля інтервал лежить у {{ all[4] }} з 10 повторів; показано перший.</div>
    <div class="fc-main">
    <div class="dg-wrap">
      <svg class="dg narrow" viewBox="0 0 760 292" role="img" :aria-label="label">
        <line :x1="X0" y1="14" :x2="X0" y2="258" class="zero" />
        <text :x="X0" y="282" class="c b">0</text><text :x="x(-0.02)" y="282" class="c">−0,02</text><text :x="x(0.02)" y="282" class="c">+0,02</text>
        <g v-for="r in rows" :key="r.name">
          <text x="16" :y="r.y" class="b">{{ r.name }}</text>
          <text x="744" :y="r.y" class="r b">{{ sg(r.d) }}</text>
          <template v-if="!r.off">
            <line :x1="x(r.lo)" :y1="r.y + 24" :x2="x(r.hi)" :y2="r.y + 24" class="iv" :class="{ hit: r.lo <= 0 && r.hi >= 0 }" />
            <circle :cx="x(r.d)" :cy="r.y + 24" r="8" class="pt" :class="{ hit: r.lo <= 0 && r.hi >= 0 }" />
          </template>
          <text v-else x="744" :y="r.y + 28" class="r">за шкалою →</text>
        </g>
      </svg>
    </div>
    <div class="fc-side">
    <div class="fc-ask"><span>Додати це поле до моделі?</span>
      <button type="button" class="sf-btn" :class="{ on: take === true }" @click="take = true">Беру</button>
      <button type="button" class="sf-btn" :class="{ on: take === false }" @click="take = false">Не беру</button></div>
    <div class="fc-out" aria-live="polite">{{ take === null ? 'Праворуч — приріст AUC, відрізок — його 95 % інтервал. Рожевий відрізок містить нуль, зелений — ні.' : verdict[pick][take ? 0 : 1] }}</div>
    <div class="fc-when">Вибір найкращого з п’яти полів на тих самих знімках — теж підглядання: обране поле перевіряють на нових.</div>
    </div>
    </div>
  </div>
</template>

<style scoped>
.fc-pick, .fc-ask { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.fc .sf-btn.on { border-color: var(--f-train); background: color-mix(in srgb, var(--f-train) 16%, var(--f-surface)); }
.fc-when { margin: 10px 2px; font-size: 15px; line-height: 1.5; color: var(--f-text-2); } .fc-when b { color: var(--f-text); }
.zero { stroke: var(--f-text-2); stroke-width: 1.6; stroke-dasharray: 5 4; }
.iv { stroke: var(--f-out); stroke-width: 6; stroke-linecap: round; } .iv.hit { stroke: var(--f-pink); }
.pt { fill: var(--f-out); stroke: var(--f-surface); stroke-width: 2; } .pt.hit { fill: var(--f-pink); }
.fc-ask { margin-top: 12px; font-size: 16px; font-weight: 600; } .fc-ask span { margin-right: 6px; }
.fc-out { min-height: 5em; margin: 10px 0 0; padding: 10px 14px; border: 1px solid var(--f-line); border-left: 4px solid var(--f-train); border-radius: 12px; font-size: 15px; line-height: 1.55; background: var(--f-surface); }
.fc { container-type: inline-size; }
@container (min-width: 900px) { .fc-main { display: grid; grid-template-columns: minmax(0, 1.75fr) minmax(0, 1fr); gap: 18px; align-items: center; } .fc-side .fc-ask { margin-top: 0; } }
@media (max-width: 640px) { .fc .dg text { font-size: 24px; } .fc .sf-btn { font-size: 14px; } .fc-out { min-height: 9em; } }
</style>
