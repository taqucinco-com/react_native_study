import { PokeBallFullError } from '../errors'
import type { PokemonResource } from '../pokemon/pokemon'

export const POKE_BALL_CAPACITY = 3

export const isCaptured = (captured: PokemonResource[], name: string) =>
  captured.some((pokemon) => pokemon.name === name)

export function assertCanCapture(captured: PokemonResource[]) {
  if (captured.length >= POKE_BALL_CAPACITY) {
    throw new PokeBallFullError(POKE_BALL_CAPACITY)
  }
}
