import type { InjectionKey } from 'vue'

export type SlideMeta = { t: string; part: string; kind: string }
export type DeckState = { cur: number; all: boolean; over: boolean; print: boolean; seen: Record<number, boolean> }
/* На весь екран. На телефоні ще й боком: Android повертає екран сам, iPhone такого не дозволяє — там є підказка. */
export function goFull() {
  document.documentElement.requestFullscreen?.().then(() => {
    if (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600) return (screen.orientation as any)?.lock?.('landscape')
  }).catch(() => {})
}
export const deckKey: InjectionKey<DeckState> = Symbol('deck')
