<script setup lang="ts">
/** Головна: карта курсу за розділами силабусу. Назви — з .vitepress/course.json. */
import { withBase, useData } from 'vitepress'
import course from '../../course.json'
import { icon } from '../../look'

const { theme } = useData()
const published: string[] = theme.value.published ?? []
// Акцент кольором на двох словах назви; якщо назву змінять, вона лишиться без акценту.
const [before, after] = course.title.split('медичних зображень')
</script>

<template>
  <div class="uk-hero">
    <div class="uk-hero__eyebrow">КПІ ім. Ігоря Сікорського · бакалаврат, 4 курс · 2026/2027</div>
    <h1 v-if="after !== undefined">{{ before }}<em>медичних зображень</em>{{ after }}</h1>
    <h1 v-else>{{ course.title }}</h1>
    <p class="uk-hero__lead">
      Вісімнадцять лекцій про те, як із медичного зображення отримати діагностично
      корисну відповідь і як перевірити, що їй можна довіряти. Наскрізний приклад —
      грудна клітка: рентгенограми для скринінгу туберкульозу та КТ-серії легень
      у форматі DICOM. Кожен метод проходить один шлях: клінічна задача → дані
      та їхні дефекти → принцип методу → код → результат на відкритих даних →
      обмеження. Усі дані відкриті й деідентифіковані; прототипи курсу не є
      медичними виробами.
    </p>
    <p class="uk-hero__author">Kirill Riazanovskiy, PhD</p>
  </div>

  <div class="uk-blocks">
    <section v-for="b in course.blocks" :key="b.code" class="uk-block">
      <div class="uk-block__tag">Розділ {{ b.code }}</div>
      <h3>{{ b.name }}</h3>
      <p class="uk-block__lead">{{ b.lead }}</p>
      <div class="uk-tiles">
        <component :is="published.includes(l.n) ? 'a' : 'div'" v-for="l in b.lectures" :key="l.n" class="uk-tile"
          :href="published.includes(l.n) ? withBase(`/lectures/${l.n}`) : undefined">
          <span class="uk-tile__top"><span v-html="icon(l.n)" /><span class="uk-tile__n">{{ l.n }}</span></span>
          <b>{{ l.t }}</b>
        </component>
      </div>
    </section>
  </div>

  <section class="uk-sources">
    <h3>Джерела курсу</h3>
    <p>
      Основа курсу — довідники
      <a href="https://doi.org/10.1016/C2017-0-04608-6">Zhou, Rueckert, Fichtinger. Handbook of
      Medical Image Computing and Computer Assisted Intervention (2020)</a> та
      <a href="https://doi.org/10.1016/B978-0-12-373904-9.X0001-4">Bankman. Handbook of Medical
      Image Processing and Analysis (2009)</a>, підручник
      <a href="https://www.deeplearningbook.org/">Goodfellow, Bengio, Courville. Deep Learning (2016)</a>,
      стандарт <a href="https://www.dicomstandard.org/current">DICOM (NEMA)</a> і документація
      <a href="https://monai.readthedocs.io/en/stable/">MONAI</a>.
    </p>
    <p class="uk-sources__note">
      Статті, набори даних і документація до кожної теми — в останньому розділі кожної лекції.
    </p>
    <p class="uk-sources__note">
      <a :href="withBase('/docs/silabus.pdf')">Силабус дисципліни (PDF)</a>
    </p>
  </section>
</template>

<style scoped>
.uk-hero__author { margin-top: 18px; font-size: 16px; font-weight: 540; color: var(--vp-c-text-2); }
.uk-blocks { display: block; margin: 0; }
.uk-block, .uk-block:hover { border: 0; padding: 0; margin: 48px 0 0; background: none; transform: none; }
.uk-block__tag { font: 640 14px var(--vp-font-family-base); letter-spacing: 0; }
.uk-block__tag::first-letter { text-transform: uppercase; }
.uk-block h3 { margin: 4px 0 8px; font-size: 25px; line-height: 1.2; letter-spacing: -.02em; font-weight: 700; text-wrap: balance; }
.uk-block__lead { margin: 0 0 18px; max-width: 760px; font-size: 16px; line-height: 1.55; color: var(--vp-c-text-2); }
.uk-tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(215px, 1fr)); gap: 14px; }
.uk-tile { display: flex; flex-direction: column; justify-content: space-between; gap: 20px; min-height: 156px; padding: 18px; border: 0; border-radius: 24px; background: var(--uk-card); box-shadow: var(--nd-shadow); color: var(--vp-c-text-1); text-decoration: none; transition: transform .25s cubic-bezier(.3, 1.3, .5, 1), box-shadow .25s; }
a.uk-tile:hover { transform: translateY(-3px); color: var(--vp-c-text-1); box-shadow: 0 2px 4px rgba(0, 0, 0, .04), 0 18px 44px rgba(20, 20, 60, .13); }
a.uk-tile:focus-visible { outline: 3px solid var(--uk-accent); outline-offset: 2px; }
.uk-tile__top { display: flex; justify-content: space-between; align-items: flex-start; }
.uk-tile__top :deep(.ic) { width: 46px; height: 46px; border-radius: 14px; }
.uk-tile__n { font-size: 14px; font-weight: 540; color: var(--vp-c-text-3); font-variant-numeric: tabular-nums; }
.uk-tile b { font-size: 17px; line-height: 1.27; letter-spacing: -.012em; font-weight: 640; overflow-wrap: break-word; }
.uk-sources { margin-top: 56px; padding: 24px 28px; border-radius: 28px; background: var(--uk-card); box-shadow: var(--nd-shadow); }
.uk-sources h3 { margin: 0 0 10px; font-size: 20px; letter-spacing: -.015em; }
.uk-sources p { margin: 0 0 10px; font-size: 15.5px; line-height: 1.6; color: var(--vp-c-text-2); max-width: none; }
.uk-sources p:last-child { margin: 0; }
@media (max-width: 640px) {
  .uk-tiles { grid-template-columns: 1fr 1fr; gap: 10px; }
  .uk-tile { min-height: 148px; padding: 14px; } .uk-tile b { font-size: 15px; hyphens: auto; }
  .uk-sources { padding: 20px 18px; border-radius: 24px; }
}
@media print { .uk-tile, .uk-sources { box-shadow: none; } }
</style>
