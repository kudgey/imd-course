import type { InjectionKey } from 'vue'

export type SlideMeta = { t: string; part: string; kind: string; min: number; max: number }
export type DeckState = { cur: number; step: number; all: boolean; seen: Record<number, boolean>; reveal: () => void }
export const deckKey: InjectionKey<DeckState> = Symbol('deck')
