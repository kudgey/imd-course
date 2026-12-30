<script setup lang="ts">
/* Товщина зрізу і два вузли (лекція 02). Дані й вирізки: tools/gen_lec02_partial.py. */
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import data from '../../data/lec02_partial.json'

const mm = data.thickness_mm as number[]
const SLICES = 133
const i = ref(0)
const uk = (v: number) => String(v).replace('.', ',')
const small = computed(() => data.stats.small[i.value][2])
const big = computed(() => data.stats.big[i.value][2])
const part = (key: 'small' | 'big') => Math.round(100 * data.stats[key][i.value][2] / data.stats[key][0][2])
const without = computed(() => data.without[i.value])
const brighter = computed(() => data.brighter[i.value])
const count = computed(() => Math.ceil(SLICES / (i.value + 1)))
const tile = (key: 'small' | 'big') => ({
  backgroundImage: `url(${withBase(data.png[key])})`,
  backgroundPosition: `${100 * i.value / (mm.length - 1)}% 0`,
})
</script>

<template>
  <div class="uk-sf st">
    <div class="st-pics">
      <figure>
        <div class="st-pic" :style="tile('small')" role="img" :aria-label="`Місце вузла, меншого за 3 мм, на зрізі ${uk(mm[i])} мм: контраст ${small} HU`"><i /></div>
        <figcaption>місце вузла, меншого за 3 мм</figcaption>
      </figure>
      <figure>
        <div class="st-pic" :style="tile('big')" role="img" :aria-label="`Вузол близько 24 мм на зрізі ${uk(mm[i])} мм: контраст ${big} HU`" />
        <figcaption>вузол близько 24 мм</figcaption>
      </figure>
    </div>
    <label class="st-ctl"><span>Зріз: <b>{{ uk(mm[i]) }} мм</b></span>
      <input v-model.number="i" type="range" min="0" :max="mm.length - 1" step="1" aria-label="Товщина зрізу" :aria-valuetext="`${uk(mm[i])} мм`" /></label>
    <div class="st-out">
      <div class="bad"><b>{{ small }} HU</b>найяскравіший піксель у колі проти легені, {{ part('small') }} % від початкового</div>
      <div class="ok"><b>{{ big }} HU</b>великий вузол проти легені, {{ part('big') }} % від початкового</div>
      <div class="warn"><b>{{ count }}</b>зрізів треба переглянути в усій серії</div>
    </div>
    <p class="st-end" aria-live="polite">
      <template v-if="without === null">У колі видно світлу крапку — це вузол. Стежте, що лишиться від неї на товщих зрізах.</template>
      <template v-else>У колі вже не крапка, а смужка: до середнього потрапила сусідня судина. Без зрізу з вузлом тут однаково було б {{ without }} HU.
        <template v-if="brighter">Та й у легені поруч є яскравіший піксель.</template> Число ще є, а вузла вже не впізнати.</template>
    </p>
  </div>
</template>

<style scoped>
.st-pics { display: grid; grid-template-columns: repeat(2, minmax(0, 260px)); justify-content: center; gap: 18px; }
.st-pics figure { margin: 0; }
.st-pics figcaption { margin-top: 6px; text-align: center; font-size: 14.5px; color: var(--f-text-2); }
.st-pic { position: relative; aspect-ratio: 1; border-radius: 10px; background-size: 600% 100%; background-repeat: no-repeat; box-shadow: inset 0 0 0 2px #77778a; }
.st-pic i { position: absolute; left: 50%; top: 50%; width: 22%; height: 22%; transform: translate(-50%, -50%); border: 2px solid var(--f-out); border-radius: 50%; }
.st-ctl { display: flex; align-items: center; gap: 16px; margin-top: 12px; font-size: 16px; }
.st-ctl span { min-width: 130px; } .st-ctl b { font-family: var(--vp-font-family-mono); }
.st-ctl input { flex: 1; min-width: 0; height: 40px; accent-color: var(--f-train); }
.st-out { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 8px; }
.st-out div { padding: 10px 14px; border: 1px solid var(--f-line); border-left-width: 4px; border-radius: 12px; font-size: 14.5px; line-height: 1.4; color: var(--f-text-2); background: var(--f-surface); }
.st-out b { display: block; font-size: 21px; color: var(--f-text); font-variant-numeric: tabular-nums; }
.st-out .ok { border-left-color: var(--f-out); } .st-out .bad { border-left-color: var(--f-pink); } .st-out .warn { border-left-color: var(--f-enc); }
.st .st-end { min-height: 4.6em; margin: 10px 0 0; font-size: 15.5px; line-height: 1.5; color: var(--f-text); }
@media (max-width: 640px) { .st-pics { gap: 10px; } .st-out { grid-template-columns: 1fr; gap: 6px; } .st-out b { display: inline; margin-right: 8px; } .st-ctl span { min-width: 112px; } }
</style>
