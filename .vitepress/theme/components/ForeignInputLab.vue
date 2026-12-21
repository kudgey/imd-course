<script setup lang="ts">
/* Чужа модальність на вході (лекція 16): вибираємо зображення й модель, бачимо справжню відповідь.
   Дані: tools/figs/16_mod_assets.py → .vitepress/data/lec16_foreign.json. */
import { withBase } from 'vitepress'
import { computed, ref } from 'vue'
import raw from '../../data/lec16_foreign.json'

type Ans = [string, number]
const data = raw as unknown as { cases: Record<string, Record<string, Ans[]>>; group: Record<string, Record<string, [string, number, number]>>; n: Record<string, number> }
const kinds = ['рентген', 'КТ', 'МРТ', 'УЗД'], models = ['рентген', 'КТ', 'МРТ']
const what: Record<string, string> = { рентген: 'туберкульоз чи ні', КТ: 'котрий з 11 класів', МРТ: 'котра з 3 пухлин' }
const kind = ref(1), model = ref('МРТ')
const f = (v: number, d = 2) => v.toFixed(d).replace('.', ',')
const THR = 0.0829                                    // поріг курсу для моделі рентгену
const ans = computed(() => data.cases[kinds[kind.value]][model.value])
const own = computed(() => kinds[kind.value] === model.value)
const head = computed(() => {
  if (model.value !== 'рентген') return { t: ans.value[0][0], p: ans.value[0][1] }
  const p = ans.value.find(a => a[0] === 'туберкульоз')![1]
  return { t: p >= THR ? 'туберкульоз' : 'не туберкульоз', p }
})
const grp = computed(() => data.group[model.value]?.[kinds[kind.value]])
</script>

<template>
  <div class="uk-sf fi">
    <div class="fi-row">
      <div class="fi-in" role="group" aria-label="Зображення на вході">
        <button v-for="(k, i) in kinds" :key="k" type="button" :class="{ on: i === kind }" :aria-pressed="i === kind" @click="kind = i">
          <img :src="withBase(`/figs/steps/16_in_${i}.webp`)" :alt="`Зображення: ${k}`" loading="lazy" /><span>{{ k }}</span>
        </button>
      </div>
      <div class="fi-out">
        <div class="fi-tabs" role="group" aria-label="Модель"><span>Модель:</span>
          <button v-for="m in models" :key="m" type="button" class="sf-btn" :class="{ primary: m === model }" :aria-pressed="m === model" @click="model = m">{{ m }}</button>
          <em>{{ what[model] }}</em>
        </div>
        <div class="fi-ans" :class="{ own }" aria-live="polite">
          <p>{{ own ? 'свій вхід' : 'чужий вхід' }}, відповідь моделі:</p>
          <strong>{{ head.t }}</strong><b>{{ model === 'рентген' ? 'p(туберкульоз)' : 'p' }} = {{ f(head.p) }}</b>
        </div>
        <div class="fi-bars">
          <div v-for="a in ans" :key="a[0]"><span>{{ a[0] }}</span><i><u :style="{ width: `${a[1] * 100}%` }" /></i><b>{{ f(a[1]) }}</b></div>
        </div>
        <p class="fi-grp"><template v-if="grp && !own">{{ kinds[kind] === 'МРТ' ? `${data.n['МРТ']} зрізів з іншого набору` : `Усі ${data.n[kinds[kind]]} таких зображень` }}: «{{ grp[0] }}» — <b>{{ Math.round(grp[1] * 100) }} %</b></template><template v-else-if="own && model === 'рентген'">Знімок NIH; чи є тут туберкульоз, набір не каже</template><template v-else-if="own && model === 'МРТ'">Зріз з іншого набору; насправді тут гліома</template><template v-else>Правильна відповідь: печінка</template></p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fi-row { display: grid; grid-template-columns: 300px 1fr; gap: 26px; align-items: center; }
.fi-in { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.fi-in button { position: relative; padding: 0; border: 3px solid transparent; border-radius: 12px; overflow: hidden; background: #000; cursor: pointer; }
.fi-in button.on { border-color: var(--f-train); } .fi-in img { display: block; width: 100%; aspect-ratio: 1; margin: 0; border-radius: 8px; }
.fi-in span { position: absolute; left: 6px; bottom: 6px; padding: 1px 8px; border-radius: 6px; font-size: 14px; font-weight: 600; color: #fff; background: rgba(0, 0, 0, .66); }
.fi-tabs { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 16px; } .fi-tabs em { font-style: normal; color: var(--f-text-2); font-size: 15px; }
.fi-ans { margin: 14px 0 10px; padding: 12px 18px; border-radius: 14px; border-left: 5px solid var(--f-pink); background: color-mix(in srgb, var(--f-pink) 9%, var(--f-surface)); }
.fi-ans.own { border-left-color: var(--f-enc); background: color-mix(in srgb, var(--f-enc) 9%, var(--f-surface)); }
.fi-ans p { margin: 0; font-size: 15px; color: var(--f-text-2); } .fi-ans strong { display: block; font-size: 27px; line-height: 1.3; } .fi-ans b { font-family: var(--vp-font-family-mono); font-size: 18px; }
.fi-bars { display: grid; gap: 6px; } .fi-bars div { display: grid; grid-template-columns: 170px 1fr 48px; gap: 10px; align-items: center; font-size: 15px; }
.fi-bars i { height: 12px; border-radius: 6px; background: var(--f-surface-2); overflow: hidden; } .fi-bars u { display: block; height: 100%; background: var(--f-train); border-radius: 6px; transition: width .25s; }
.fi-bars b { font-family: var(--vp-font-family-mono); text-align: right; } .fi-grp { min-height: 26px; margin: 12px 0 0; font-size: 16px; }
@media (max-width: 640px) { .fi-row { grid-template-columns: 1fr; } .fi-in { grid-template-columns: repeat(4, 1fr); gap: 6px; } .fi-in span { font-size: 12px; } .fi-bars div { grid-template-columns: 128px 1fr 44px; } }
</style>
<style>
.dk .fi .fi-grp { font-size: 17px; line-height: 1.35; }
</style>
