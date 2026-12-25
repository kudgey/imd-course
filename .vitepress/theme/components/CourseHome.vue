<script setup lang="ts">
/** Головна: карта курсу за розділами силабусу. Назви — з .vitepress/course.json. */
import { withBase, useData } from 'vitepress'
import course from '../../course.json'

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
      <h2>{{ b.name }}</h2>
      <p class="uk-block__lead">{{ b.lead }}</p>
      <div class="uk-tiles">
        <component :is="published.includes(l.n) ? 'a' : 'div'" v-for="l in b.lectures" :key="l.n" class="uk-tile" :class="`t-${l.n}`"
          :href="published.includes(l.n) ? withBase(`/lectures/${l.n}`) : undefined">
          <span class="uk-tile__n">Лекція {{ l.n }}</span>
          <span class="uk-tile__t">{{ l.t }}</span>
        </component>
      </div>
    </section>
  </div>

  <div class="uk-facts">
    <div class="uk-fact"><b>18</b><span>лекцій</span></div>
    <div class="uk-fact"><b>5</b><span>лабораторних</span></div>
  </div>

  <section class="uk-sources">
    <h2>Джерела курсу</h2>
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
