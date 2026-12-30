<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { withBase } from 'vitepress'

defineProps<{ src: string; alt?: string }>()

const zoomed = ref<string | null>(null), box = ref<HTMLDialogElement | null>(null)

/* справжній dialog: Esc, фокус усередині й повернення на рисунок робить сам браузер */
async function open(src: string) {
  zoomed.value = src
  await nextTick()
  box.value?.showModal()
}
</script>

<template>
  <figure class="uk-figure">
    <div class="uk-figure__frame" role="button" tabindex="0" :aria-label="'Збільшити: ' + (alt || 'рисунок')" @click="open(withBase(src))" @keydown.enter.prevent="open(withBase(src))" @keydown.space.prevent="open(withBase(src))" :title="'Збільшити: ' + (alt || '')">
      <img :src="withBase(src)" :alt="alt" loading="lazy" />
    </div>
    <figcaption class="uk-figure__caption">
      <slot />
    </figcaption>
  </figure>

  <Teleport to="body">
    <dialog v-if="zoomed" ref="box" class="uk-lightbox" :aria-label="alt || 'Збільшений рисунок'" @click="box?.close()" @close="zoomed = null">
      <img :src="zoomed" :alt="alt" />
      <button type="button" class="uk-lightbox__x" aria-label="Закрити">×</button>
    </dialog>
  </Teleport>
</template>
