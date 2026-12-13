import type { PokemonResource } from '@/entities/pokemon/@x/pokeball'

import { PokeBallFullError } from '../errors'

export const POKE_BALL_CAPACITY = 3

/** 捕獲の状況。数は保存せず、捕獲済みの一覧から計算する */
export type PokeBallSummary = {
  captured: number
  capacity: number
}

export const summarize = (captured: PokemonResource[]): PokeBallSummary => ({
  captured: captured.length,
  capacity: POKE_BALL_CAPACITY,
})

export const isCaptured = (captured: PokemonResource[], name: string) =>
  captured.some((pokemon) => pokemon.name === name)

export function assertCanCapture(captured: PokemonResource[]) {
  if (captured.length >= POKE_BALL_CAPACITY) {
    throw new PokeBallFullError(POKE_BALL_CAPACITY)
  }
}
