<script setup lang="ts">
/** Рядок під вступом лекції: що прочитати спершу і де тема продовжується.
 *  Зв’язки — .vitepress/relations.json: лише ті, про які прямо сказано в тексті лекцій («у темі про…»). Назви — з course.json. */
import { withBase } from 'vitepress'
import course from '../../course.json'
import rel from '../../relations.json'

const props = defineProps<{ n: string }>()
const name = Object.fromEntries(course.blocks.flatMap(b => b.lectures.map(l => [l.n, l.t])))
const r = (rel as Record<string, { before?: string[]; after?: string[] }>)[props.n] ?? {}
const rows = ([['Спочатку прочитайте', r.before], ['Продовження теми', r.after]] as const).filter(x => x[1]?.length)
</script>

<template>
  <nav v-if="rows.length" class="uk-rel" aria-label="Пов’язані лекції">
    <p v-for="[label, list] in rows" :key="label"><span>{{ label }}</span>
      <a v-for="k in list" :key="k" class="uk-rel__a" :href="withBase(`/lectures/${k}`)">{{ k }} · {{ name[k] }}</a></p>
  </nav>
</template>
