import type { PokemonRepository } from '@/domain/pokemon/pokemonRepository'
import { createDependency } from '@/shared/lib'

export const [PokemonRepositoryProvider, usePokemonRepository] =
  createDependency<PokemonRepository>('PokemonRepository')
