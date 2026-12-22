<script setup lang="ts">
/* Повноекранний показ лекції. Сцена 1280 × 720 масштабується під екран.
   → пробіл PageDown — далі (спершу кроки, потім наступний екран), ← PageUp — назад,
   Home/End, O — огляд, F — на весь екран, T — тема, B — затемнити.
   Esc — на крок назовні: затемнення → огляд → повний екран → текст лекції. */
import { computed, onBeforeUnmount, onMounted, provide, reactive, ref, watch } from 'vue'
import { Content, useData, useRouter, withBase } from 'vitepress'
import FigDefs from '../components/FigDefs.vue'
import { deckKey, goFull, type SlideMeta } from './state'
import './deck.css'

const { frontmatter, isDark } = useData()
const router = useRouter()
const meta = computed(() => (frontmatter.value.slides || []) as SlideMeta[])
const total = computed(() => meta.value.length)
const st = reactive({ cur: 1, step: 0, all: false, seen: { 1: true } as Record<number, boolean> })
provide(deckKey, st)
const now = computed(() => meta.value[st.cur - 1] || { t: '', part: '', kind: '', min: 0, max: 0 })
const scale = ref(1), over = ref(false), black = ref(false), full = ref(false), idle = ref(false), print = ref(false), ready = ref(false), canFull = ref(true)
const partsList = computed(() => {
  const r: { t: string; from: number }[] = []
  meta.value.forEach((m, i) => { if (m.part && r[r.length - 1]?.t !== m.part) r.push({ t: m.part, from: i + 1 }) })
  return r
})
watch([over, print], () => { st.all = over.value || print.value })

function to(n: number, last = false) {
  st.cur = Math.max(1, Math.min(total.value, n))
  st.step = last ? now.value.max : now.value.min
  st.seen[st.cur] = true
  history.replaceState(history.state, '', `#s${st.cur}`)
}
function next() { if (st.step < now.value.max) st.step++; else if (st.cur < total.value) to(st.cur + 1) }
function prev() { if (st.step > now.value.min) st.step--; else if (st.cur > 1) to(st.cur - 1, true) }
function overview(v = !over.value) {
  over.value = v
  if (v) requestAnimationFrame(() => document.getElementById(`s${st.cur}`)?.scrollIntoView({ block: 'center' }))
}
function screen() {
  if (document.fullscreenElement) document.exitFullscreen()
  else goFull()
}
function leave() {
  if (document.fullscreenElement) document.exitFullscreen()
  router.go(withBase(`/lectures/${frontmatter.value.lecture}`))
}
/* З повного екрана браузер виходить сам, і деякі віддають те саме натискання ще й сторінці:
   воно не має заодно закрити показ. Утримана клавіша (repeat) теж рахується за одне натискання. */
let offFull = -1e9
function escape(e: KeyboardEvent) {
  if (e.repeat) return
  if (black.value) black.value = false
  else if (document.fullscreenElement) document.exitFullscreen()
  else if (performance.now() - offFull < 250) return
  else if (over.value) overview(false)
  else leave()
}
function key(e: KeyboardEvent) {
  if (e.metaKey || e.ctrlKey || e.altKey) return
  const el = e.target as HTMLElement
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(el?.tagName) && !['PageDown', 'PageUp', 'Escape'].includes(e.key)) return
  if (el?.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return
  const k = e.key.length === 1 ? e.code : e.key        // літери — за клавішею, щоб працювало й на українській розкладці
  const acts: Record<string, () => void> = {
    ArrowRight: next, ArrowDown: next, PageDown: next, Space: next, Enter: () => (over.value ? overview(false) : next()),
    ArrowLeft: prev, ArrowUp: prev, PageUp: prev, Backspace: prev,
    Home: () => to(1), End: () => to(total.value), KeyO: () => overview(), KeyF: screen, KeyT: () => { isDark.value = !isDark.value },
    KeyB: () => { black.value = !black.value }, Escape: () => escape(e),
  }
  if (!acts[k]) return
  e.preventDefault()
  if (black.value && k !== 'KeyB' && k !== 'Escape') { black.value = false; return }
  acts[k]()
}
/* після миші фокус не лишається на повзунку чи кнопці: інакше стрілка рухала б їх, а не показ */
function release() { setTimeout(() => (document.activeElement as HTMLElement | null)?.blur?.(), 0) }
function pickCell(e: MouseEvent) {
  if (!over.value) return
  const cell = (e.target as HTMLElement).closest('.dk-cell')
  if (cell) { e.preventDefault(); e.stopPropagation(); overview(false); to(Number(cell.id.slice(1))) }
}
let timer: ReturnType<typeof setTimeout>, x0 = 0, y0 = 0, pinch = false
function wake() { idle.value = false; clearTimeout(timer); timer = setTimeout(() => { idle.value = true }, 2500) }
/* миша будить кнопки рухом, палець — дотиком; після самого натискання, щоб не влучити в кнопку, якої ще не видно */
function hover(e: PointerEvent) { if (e.pointerType === 'mouse') wake() }
function fit() { scale.value = Math.min(innerWidth / 1280, innerHeight / 720) }
function onFull() {
  const was = full.value
  full.value = !!document.fullscreenElement
  if (was && !full.value) { offFull = performance.now(); wake() }       // кнопки видно одразу, зокрема «До лекції»
}
function down(e: TouchEvent) { pinch = e.touches.length > 1; x0 = e.changedTouches[0].clientX; y0 = e.changedTouches[0].clientY }
function up(e: TouchEvent) {
  const t = e.target as HTMLElement, dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0
  if (pinch || (visualViewport?.scale || 1) > 1.05) return          // два пальці або збільшений екран: це не гортання
  if (over.value || t.closest('input, canvas, .dk-scroll') || Math.abs(dx) < 50 || Math.abs(dx) < 1.5 * Math.abs(dy)) return
  dx < 0 ? next() : prev()
}
const before = () => { print.value = true }, after = () => { print.value = false }
onMounted(() => {
  const n = Number(/^#s(\d+)$/.exec(location.hash)?.[1] || 1)
  to(n); fit(); wake(); onFull(); ready.value = true; canFull.value = !!document.fullscreenEnabled
  // решта рисунків — наперед: на лекції екран не має чекати мережі
  setTimeout(() => document.querySelectorAll<HTMLImageElement>('.dk img[loading="lazy"]').forEach(i => { i.loading = 'eager' }), 800)
  addEventListener('keydown', key); addEventListener('resize', fit); addEventListener('pointermove', hover); addEventListener('click', wake)
  addEventListener('beforeprint', before); addEventListener('afterprint', after); document.addEventListener('fullscreenchange', onFull)
  document.documentElement.classList.add('dk-on')
})
onBeforeUnmount(() => {
  removeEventListener('keydown', key); removeEventListener('resize', fit); removeEventListener('pointermove', hover); removeEventListener('click', wake)
  removeEventListener('beforeprint', before); removeEventListener('afterprint', after); document.removeEventListener('fullscreenchange', onFull)
  clearTimeout(timer); document.documentElement.classList.remove('dk-on')
})
</script>

<template>
  <div class="dk" :class="{ over, idle }" :style="{ '--sc': scale }" @pointerup="release" @touchstart.passive="down" @touchend.passive="up" @click.capture="pickCell">
    <FigDefs />
    <main class="dk-stage"><Content /></main>
    <div v-if="!over" class="dk-bar" aria-hidden="true"><i :style="{ width: `${(st.cur / Math.max(1, total)) * 100}%` }" /></div>
    <p v-if="!over" class="dk-turn">Поверніть телефон боком — екран стане більшим. Гортайте пальцем ліворуч і праворуч.</p>
    <nav class="dk-nav" aria-label="Керування показом">
      <button type="button" title="Назад (←)" aria-label="Назад" @click="prev">‹</button>
      <button type="button" title="Далі (→)" aria-label="Далі" @click="next">›</button>
      <button type="button" title="Огляд (O)" @click="overview()">{{ over ? 'Закрити огляд' : 'Огляд' }}</button>
      <button v-if="canFull" type="button" title="На весь екран (F)" @click="screen">{{ full ? 'Вийти з екрана' : 'На весь екран' }}</button>
      <button type="button" title="Тема (T)" @click="isDark = !isDark">{{ ready && isDark ? 'Світла' : 'Темна' }}</button>
      <button type="button" title="До тексту лекції (Esc)" @click="leave">До лекції</button>
    </nav>
    <div v-if="over" class="dk-parts"><button v-for="p in partsList" :key="p.from" type="button" @click="overview(false); to(p.from)">{{ p.t }}</button></div>
    <div v-if="black" class="dk-black" @click="black = false" />
  </div>
</template>
