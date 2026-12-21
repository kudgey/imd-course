<script setup lang="ts">
/* Лекція 08: два УЗД-відео з тесту авторів набору (Zenodo 17655183). Дані: tools/figs/08_mod_assets.py. */
import { withBase } from 'vitepress'
import CinePlayer from './CinePlayer.vue'
import data from '../../data/lec08_cine.json'

const t = { yes: 'та площина', no: 'не та площина' }
const clips = [
  { ...data.good, ...t, src: withBase(data.good.src), title: 'Відео 1' },
  { ...data.bad, ...t, src: withBase(data.bad.src), title: 'Відео 2' },
]
</script>
<template><CinePlayer :clips="clips" /></template>
