import type { InjectionKey } from 'vue'

export type SlideMeta = { t: string; part: string; kind: string; min: number; max: number }
export type DeckState = { cur: number; step: number; all: boolean; seen: Record<number, boolean>; reveal: () => void }
/* На весь екран. На телефоні ще й боком: Android повертає екран сам, iPhone такого не дозволяє — там є підказка. */
export function goFull() {
  document.documentElement.requestFullscreen?.().then(() => {
    if (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600) return (screen.orientation as any)?.lock?.('landscape')
  }).catch(() => {})
}
export const deckKey: InjectionKey<DeckState> = Symbol('deck')
