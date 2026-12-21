<script setup lang="ts">
/* Лекція 18: спробуйте підробити журнал. Хеші рахує браузер так само, як код сторінки: SHA-256 від [запис, попередній хеш].
   Дані й початкові хеші: tools/gen_lec18_log.py. */
import { computed, ref } from 'vue'
import data from '../../data/lec18_log.json'

const n = data.scores.length, zero = '0'.repeat(64), anchor = data.marks[n - 1]
const agree = ref<boolean[]>(Array(n).fill(true)), marks = ref<string[]>([...data.marks]), fits = ref<boolean[]>(Array(n).fill(true)), apart = ref(true)
const num = (v: number) => v.toFixed(4).replace('.', ',')

async function seal(i: number, prev: string) {
  const text = `[{"лікар": "${agree.value[i] ? 'згоден' : 'не згоден'}", "оцінка": ${data.scores[i]}}, "${prev}"]`
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('')
}
async function check() {
  const r: boolean[] = []
  for (let i = 0; i < n; i++) r.push(await seal(i, i ? marks.value[i - 1] : zero) === marks.value[i])
  fits.value = r
}
async function flip(i: number) { agree.value[i] = !agree.value[i]; await check() }
async function reseal() {
  const m: string[] = []
  for (let i = 0; i < n; i++) m.push(await seal(i, i ? m[i - 1] : zero))
  marks.value = m
  await check()
}
function reset() { agree.value = Array(n).fill(true); marks.value = [...data.marks]; fits.value = Array(n).fill(true) }

const edited = computed(() => agree.value.some(a => !a)), broken = computed(() => fits.value.findIndex(q => !q))
const met = computed(() => marks.value[n - 1] === anchor)
const state = computed(() => broken.value >= 0 ? 'seen' : !met.value && apart.value ? 'seen' : edited.value ? 'missed' : 'clean')
const words = computed(() => broken.value >= 0 ? `Видно: запис ${broken.value + 1} не відповідає своєму хешеві.`
  : !met.value && apart.value ? 'Видно: ланцюжок цілий, але останній хеш не збігся з якорем.'
    : edited.value ? 'Перевірка мовчить. Підробка пройшла.' : 'Журнал цілий. Змініть будь-яку відповідь лікаря.')
</script>

<template>
  <div class="uk-sf lc">
    <div class="lc-box">
      <div class="lc-chain">
        <div v-for="(s, i) in data.scores" :key="i" class="lc-rec" :class="{ bad: !fits[i], new: marks[i] !== data.marks[i] }">
          <span class="lc-k">запис {{ i + 1 }}</span>
          <b>{{ num(s) }}</b>
          <button type="button" class="lc-ans" :class="{ no: !agree[i] }" :aria-pressed="!agree[i]" :aria-label="`Запис ${i + 1}: лікар ${agree[i] ? 'згоден' : 'не згоден'}. Змінити`" @click="flip(i)">{{ agree[i] ? 'згоден' : 'не згоден' }}</button>
          <code>{{ marks[i].slice(0, 6) }}</code>
          <span class="lc-m">{{ fits[i] ? '✓' : '✗' }}</span>
        </div>
      </div>
      <div class="lc-row">
        <button type="button" class="sf-btn primary" @click="reseal">Перерахувати хеші</button>
        <button type="button" class="sf-btn" :aria-pressed="apart" :class="{ on: apart }" @click="apart = !apart">Якір у другої сторони: {{ apart ? 'так' : 'ні' }}</button>
        <button type="button" class="sf-btn" @click="reset">Спочатку</button>
        <span v-if="apart" class="lc-an" :class="met ? 'ok' : 'no'">якір <code>{{ anchor.slice(0, 6) }}</code> {{ met ? 'збігся' : 'не збігся' }}</span>
      </div>
      <div class="lc-v" :class="state" aria-live="polite">{{ words }}</div>
    </div>
  </div>
</template>

<style scoped>
.lc-box { padding: 16px 18px; border: 1px solid var(--f-line); border-radius: 16px; background: var(--f-surface); box-shadow: var(--f-shadow); }
.lc-chain { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; }
.lc-rec { display: flex; flex-direction: column; align-items: center; gap: 5px; padding: 10px 4px; border: 1px solid var(--f-line); border-top: 4px solid var(--f-out); border-radius: 10px; text-align: center; color: var(--f-text); }
.lc-rec.bad { border-color: var(--f-pink); border-top-color: var(--f-pink); background: color-mix(in srgb, var(--f-pink) 8%, var(--f-surface)); }
.lc-k { font-size: 13px; color: var(--f-text-2); }
.lc-rec b { font-size: 16px; }
.lc-rec code, .lc-an code { padding: 0; background: none; font-size: 13.5px; color: var(--f-text-2); }
.lc-rec.new code { color: var(--f-train); font-weight: 700; }
.lc-m { font-size: 18px; font-weight: 700; line-height: 1; color: var(--f-out); } .bad .lc-m { color: var(--f-pink); }
.lc-ans { min-height: 38px; width: 100%; padding: 4px 2px; border: 1px dashed var(--f-line); border-radius: 8px; background: transparent; color: var(--f-text); font-size: 13.5px; line-height: 1.2; cursor: pointer; }
.lc-ans.no { border-style: solid; border-color: var(--f-unc); background: color-mix(in srgb, var(--f-unc) 16%, var(--f-surface)); font-weight: 700; }
.lc-ans:focus-visible { outline: 2px solid var(--f-train); outline-offset: 2px; }
.lc-row { display: flex; flex-wrap: wrap; gap: 8px 10px; align-items: center; margin-top: 14px; }
.lc-an { font-size: 14.5px; font-weight: 600; } .lc-an.ok { color: var(--f-out); } .lc-an.no { color: var(--f-pink); }
.lc-v { margin: 12px 0 0; padding: 10px 14px; border-radius: 10px; font-size: 17px; font-weight: 600; color: var(--f-text); background: color-mix(in srgb, var(--f-text) 6%, transparent); }
.lc-v.seen { background: color-mix(in srgb, var(--f-out) 16%, var(--f-surface)); } .lc-v.missed { background: color-mix(in srgb, var(--f-pink) 18%, var(--f-surface)); }
@media (max-width: 640px) { .lc-box { padding: 12px; } .lc-chain { grid-template-columns: repeat(3, 1fr); } }
</style>
